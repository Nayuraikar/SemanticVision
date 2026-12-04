"""Scene -> palette-level problem; constraint projection; batched objective (SPEC 5.5).
Palette entries = semantic groups (same class+state+original colour cluster share one entry)."""
from __future__ import annotations
from dataclasses import dataclass, field
import numpy as np
from scipy.special import logsumexp
from core.perception import color as C, distance as Dst
from core.perception.graph import build_graph, bbox_adjacency
from core.lighting import LightField, object_lit, shadow_state

MEMORY_CLASSES = ("sky", "skin", "grass", "brand")
LAMP_CLASSES, SAFETY_TAGS = ("light", "indicator"), ("signal", "hazard")   # existing snapshot metadata
LIT = 0.05           # linear emission above this = lamp is on; emissions closer than this mean the same signal


def lamp_pairs(objects):
    """-> (informative, neutral) bool (N,N) over safety-lamp pairs (SceneObjects). A pair carries a distinction to
    protect only if at least one lamp is on and their emissions differ (on vs off, red vs amber). Two unlit lenses
    show no state, and two lamps emitting the same light mean the same thing (red signal, brake light): neutral."""
    lamp = np.array([o.cls in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(o.task_tags)) for o in objects], bool)
    em = np.array([o.emissive_rgb for o in objects], float).reshape(len(objects), 3)
    lit = em.max(1, initial=0.0) > LIT
    both = lamp[:, None] & lamp[None, :] & ~np.eye(len(objects), dtype=bool)
    differ = (np.abs(em[:, None] - em[None, :]).max(-1) > LIT) & (lit[:, None] | lit[None, :])
    return both & differ, both & ~differ


@dataclass
class SolverConfig:
    delta: float = 15.0          # max dE00 deviation per entry
    delta_mem: float = 3.0       # tight region for memory colours
    L_range: tuple = (8.0, 95.0)  # luminance (CIE L*) bounds
    cap: float = 2.0             # separation beyond cap*tau earns nothing
    beta: float = 1.0            # soft-min sharpness
    lam: float = 0.02            # naturalness penalty weight (mean dE00 deviation)
    grid: int = 5                # coarse-grid points per Lab axis
    sweeps: int = 2
    step0: float = 0.33          # initial CD step, fraction of delta
    step_min: float = 0.02
    max_iter: int = 60
    budget_ms: float = 1500.0
    retries: int = 3
    n_cues: int = 8
    risk: str = "softmin"        # softmin (legacy, pooled over observers) | cvar | worst  (SPEC 5.5 K2)
    alpha: float = 0.25          # CVaR tail fraction over the M observers (lowest ceil(alpha*M) separations)


def memory_mask(colors, classes=None, tags=None, brand=None, tol=3.0):
    """Protect sky/skin/grass/brand: by class/tag name, brand colour proximity, or Lab hue region."""
    c = np.asarray(colors, float)
    lab = C.linear_to_lab(c)
    L, a, b = lab[:, 0], lab[:, 1], lab[:, 2]
    h = np.degrees(np.arctan2(b, a)) % 360
    ch = np.hypot(a, b)
    m = ((h > 220) & (h < 270) & (L > 55) & (L < 90) & (ch > 12) & (ch < 50)) \
        | ((h > 110) & (h < 140) & (L > 35) & (L < 65) & (ch > 30) & (ch < 60)) \
        | ((h > 40) & (h < 70) & (L > 40) & (L < 80) & (ch > 15) & (ch < 35))
    if classes is not None:
        m |= np.array([str(x).split("/")[0] in MEMORY_CLASSES for x in classes], bool)
    if tags is not None:
        m |= np.array([bool(set(t) & set(MEMORY_CLASSES)) for t in tags], bool)
    if brand is not None and len(brand):
        bl = C.linear_to_lab(np.asarray(brand, float))
        m |= (C.ciede2000(lab[:, None], bl[None]) < tol).any(1)
    return m


def _cluster(lab, keys, tol):
    n = len(lab)
    par = list(range(n))

    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    same: dict = {}                              # key -> its rows, ascending
    for i, k in enumerate(keys):
        same.setdefault(k, []).append(i)
    done = dict.fromkeys(same, 0)
    for i in range(n):                           # unions in (i, j) order
        done[keys[i]] += 1
        later = np.array(same[keys[i]][done[keys[i]]:], int)
        if not len(later):
            continue
        de = C.ciede2000(lab[i], lab[later])
        close = de < tol
        for m in np.flatnonzero(np.abs(de - tol) < 1e-9):   # array and scalar maths may differ in the last bits
            close[m] = float(C.ciede2000(lab[i], lab[later[m]])) < tol
        for j in later[close]:
            par[f(i)] = f(int(j))
    roots = {}
    return np.array([roots.setdefault(f(i), len(roots)) for i in range(n)])


@dataclass
class Scene:
    colors: np.ndarray            # (N,3) lit linear RGB
    ids: list
    keys: list                    # class/state
    groups: np.ndarray            # (N,) palette entry index
    size_deg: np.ndarray
    area: np.ndarray
    importance: np.ndarray
    bg_lum: float
    adjacency: np.ndarray
    protected: np.ndarray         # (N,) bool memory colour
    far_weight: float = 0.0
    illum_xyz: np.ndarray | None = None   # scene white point (Y=1) -> CAT16 before CVD; None = no adaptation
    refl: np.ndarray | None = None        # (N,3) reflected part of the lit colour (HDR)
    emis: np.ndarray | None = None        # (N,3) emitted part (HDR), added separately
    gain: np.ndarray | None = None        # (N,3) irradiance * exposure
    shadow: list | None = None            # (N,) lit|penumbra|shadow
    exposure: float = 1.0
    alb0: np.ndarray | None = None        # (N,3) authored albedo / emission, returned verbatim for unchanged objects
    em0: np.ndarray | None = None
    informative: np.ndarray | None = None  # (N,N) bool safety-lamp pairs that carry a distinction (priority)
    neutral: np.ndarray | None = None      # (N,N) bool safety-lamp pairs with nothing to distinguish (not targets)
    hold: np.ndarray | None = None         # (N,) bool "do not change": shown as authored; clustering ignores it

    @property
    def n_groups(self):
        return int(self.groups.max()) + 1

    @classmethod
    def build(cls, colors, keys, size_deg, area, adjacency, importance=None, bg_lum=0.2, ids=None,
              protected=None, far_weight=0.0, cluster_tol=8.0, brand=None, tags=None):
        c = np.asarray(colors, float)
        n = len(c)
        lab = C.linear_to_lab(c)
        groups = _cluster(lab, list(keys), cluster_tol)
        prot = memory_mask(c, keys, tags, brand) if protected is None else np.asarray(protected, bool)
        return cls(c, list(range(n)) if ids is None else list(ids), list(keys), groups, np.asarray(size_deg, float),
                   np.asarray(area, float), np.ones(n) if importance is None else np.asarray(importance, float),
                   float(bg_lum), np.asarray(adjacency, bool), prot, far_weight)

    @classmethod
    def from_snapshot(cls, snap, fov=60.0, adj_margin=0.3, far_weight=0.0, bg_lum=0.2, brand=None,
                      lighting="lit", adapt=True, **kw):
        """lighting: 'lit' (SH-L2 + shadow + emissive, canonical) | 'albedo' (legacy: albedo as colour).
        adapt: CAT16 to the scene white point before CVD."""
        o = snap.objects
        fld = LightField.from_lighting(snap.lighting)
        parts = [object_lit(fld, x) for x in o]
        if lighting == "albedo":
            col = np.array([x.albedo_rgb for x in o], float)
        else:
            col = np.array([p[0] for p in parts], float)
        bb = np.array([(x.bbox.x, x.bbox.y, x.bbox.w, x.bbox.h) for x in o], float)              # x,y,w,h
        xyxy = np.c_[bb[:, 0], bb[:, 1], bb[:, 0] + bb[:, 2], bb[:, 1] + bb[:, 3]]
        area = np.maximum(bb[:, 2] * bb[:, 3], 1e-6)
        imp = np.array([2.0 if "hazard" in x.task_tags else 1.0 for x in o])
        sc = cls.build(col, [f"{x.cls}/{x.state}" for x in o], np.maximum(np.sqrt(area) * fov, 0.1), area,
                       bbox_adjacency(xyxy, adj_margin), imp, bg_lum, [x.id for x in o],
                       far_weight=far_weight, brand=brand, tags=[x.task_tags for x in o], **kw)
        sc.informative, sc.neutral = lamp_pairs(o)
        sc.adjacency = sc.adjacency & ~sc.neutral          # neutral pairs weigh nothing: not solved, checked or reported
        # a lit safety lamp's colour IS its meaning: hold it like a memory colour; unlit lenses carry the separation
        sc.protected = sc.protected | np.array([x.cls in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(x.task_tags))
                                                and max(x.emissive_rgb) > LIT for x in o], bool)
        sc.hold = np.array([x.hold for x in o], bool)
        sc.alb0 = np.array([x.albedo_rgb for x in o], float)
        sc.em0 = np.array([x.emissive_rgb for x in o], float)
        if lighting != "albedo":
            sc.refl, sc.emis = np.array([p[1] for p in parts]), np.array([p[2] for p in parts])
            sc.gain = np.array([p[3] * fld.exposure for p in parts])
            sc.shadow = [shadow_state(x.shadow_vis) for x in o]
            sc.exposure = fld.exposure
            if adapt:
                sc.illum_xyz = fld.white_xyz()
        return sc

    def perceive_kw(self, obs):
        """Perception kwargs for an observer: CVD model + CAT16 to the scene white point."""
        kw = dict(obs.sim_kwargs())
        if self.illum_xyz is not None:
            kw["illum_xyz"] = self.illum_xyz
        return kw

    def to_overrides(self, colors):
        """Corrected display colours (N,3) -> (albedo', emissive') per object, inverting clip(albedo*gain +
        emissive*exposure). Objects whose colour is the original lit colour get their exact authored values.
        Emissive-dominated objects change emission (never scaled by irradiance) and keep albedo; others change albedo
        and keep emission. Per channel, what the preferred term cannot reach goes to the other: below the reflected part
        -> no emission, lower albedo; below the emitted part -> no albedo, lower emission; above what albedo=1 can
        reflect -> added emission. A channel that stays clipped at 1 keeps its authored values (HDR preserved).
        Without lighting info: (colors, None)."""
        c = np.clip(np.asarray(colors, float), 0, 1)
        same = (np.abs(c - self.colors) <= 1e-9).all(1)[:, None]
        if self.refl is None:
            return (c if self.alb0 is None else np.where(same, self.alb0, c)), None
        yl = np.array([0.2126, 0.7152, 0.0722])
        g = np.maximum(self.gain, 1e-9)
        a0 = self.alb0 if self.alb0 is not None else np.clip(self.refl / g, 0, 1)
        e0 = self.em0 if self.em0 is not None else self.emis / self.exposure
        use_e = ((self.emis @ yl) > (self.refl @ yl))[:, None]
        # emissive-dominated: lit = refl + e
        low = c < self.refl
        alb_e = np.where(low, np.clip(c / g, 0, 1), a0)
        lit_e = np.where(low, 0.0, c - self.refl)
        # albedo-dominated: lit = albedo * gain + emis
        want = c - self.emis
        alb_a = np.clip(want / g, 0, 1)
        lit_a = np.where(want < 0, c, np.where(want > self.gain, c - self.gain, self.emis))
        alb = np.where(use_e, alb_e, alb_a)
        em = np.where(use_e, lit_e, lit_a) / self.exposure
        sat = (c >= 1 - 1e-9) & (self.refl + self.emis >= 1)
        alb, em = np.where(sat, a0, alb), np.where(sat, e0, em)
        return np.where(same, a0, alb), np.where(same, e0, em)

    def graph(self, obs, colors=None):
        return build_graph(self.colors if colors is None else colors, self.ids, self.size_deg, self.area,
                           self.importance, self.bg_lum, adjacency=self.adjacency, far_weight=self.far_weight,
                           s_L=obs.s_L, s_C=obs.s_C, k=obs.k, **self.perceive_kw(obs))

    def palette(self):
        """Group-level arrays: colour (area-weighted mean), min size, summed area, max importance, adjacency."""
        E = self.n_groups
        col = np.zeros((E, 3)); sz = np.zeros(E); ar = np.zeros(E); im = np.zeros(E); prot = np.zeros(E, bool)
        for e in range(E):
            m = self.groups == e
            w = self.area[m] / self.area[m].sum()
            col[e] = (w[:, None] * self.colors[m]).sum(0)
            sz[e], ar[e], im[e], prot[e] = self.size_deg[m].min(), self.area[m].sum(), self.importance[m].max(), self.protected[m].any()
        G = np.eye(E, dtype=bool)[self.groups]            # (N,E)
        adj = (G.T.astype(int) @ self.adjacency.astype(int) @ G.astype(int)) > 0
        np.fill_diagonal(adj, False)
        return col, sz, ar, im, adj, prot


class Problem:
    """Palette-level objective under a set of (training) observers with per-observer thresholds."""

    def __init__(self, scene: Scene, observers, cfg: SolverConfig = SolverConfig()):
        self.scene, self.obs, self.cfg = scene, list(observers), cfg
        col, sz, ar, im, adj, prot = scene.palette()
        self.col0, self.prot = col, prot
        self.lab0 = C.linear_to_lab(col)
        self.E = len(col)
        self.delta = np.where(prot, cfg.delta_mem, cfg.delta)
        taus, W = [], None
        for o in self.obs:
            g = build_graph(col, None, sz, ar, im, scene.bg_lum, adjacency=adj, far_weight=scene.far_weight,
                            s_L=o.s_L, s_C=o.s_C, k=o.k, **scene.perceive_kw(o))
            taus.append(g.tau); W = g.weight
        iu = np.triu(W > 1e-9, 1)
        self.pairs = np.argwhere(iu)
        self.ia, self.ib = self.pairs[:, 0], self.pairs[:, 1]
        self.tau = np.array([t[iu] for t in taus]) if len(self.pairs) else np.zeros((len(self.obs), 0))
        w = W[iu] / max(W[iu].max(), 1e-12) if len(self.pairs) else np.zeros(0)
        self.w = np.maximum(w, 0.2)
        # informative safety-lamp pairs get full weight: lamps are tiny on screen, so size weighting would bury them
        self.priority = np.zeros(len(self.pairs), bool)
        if scene.informative is not None and len(self.pairs):
            G = np.eye(self.E, dtype=int)[scene.groups]
            self.priority = ((G.T @ scene.informative.astype(int) @ G) > 0)[self.ia, self.ib]
            self.w = np.where(self.priority, 1.0, self.w)
        self.boost = np.ones(len(self.pairs))
        self.active = np.zeros(self.E, bool)
        self.active[self.ia] = True; self.active[self.ib] = True
        # an entry is free to move if any member is not held; a fully held entry stays at its original colour
        self.free = np.ones(self.E, bool)
        if scene.hold is not None:
            self.free = np.bincount(scene.groups[~scene.hold], minlength=self.E) > 0
        self.active &= self.free
        self.beta = cfg.beta

    # --- constraints -------------------------------------------------------------------------
    def _rgb(self, lab):
        return C.xyz_to_linear(C.lab_to_xyz(lab))

    def _dev(self, X):
        d = C.ciede2000(X, self.lab0)
        lo, hi = np.zeros(d.shape), np.ones(d.shape)
        bad = d > self.delta
        if not bad.any():
            return X
        for _ in range(14):
            mid = 0.5 * (lo + hi)
            ok = C.ciede2000(self.lab0 + mid[..., None] * (X - self.lab0), self.lab0) <= self.delta
            lo, hi = np.where(ok, mid, lo), np.where(ok, hi, mid)
        return np.where(bad[..., None], self.lab0 + lo[..., None] * (X - self.lab0), X)

    def _gamut(self, X):
        def inside(L):
            r = self._rgb(L)
            return ((r >= -1e-4) & (r <= 1 + 1e-4)).all(-1)
        bad = ~inside(X)
        if not bad.any():
            return X
        lo, hi = np.zeros(bad.shape), np.ones(bad.shape)
        for _ in range(14):
            mid = 0.5 * (lo + hi)
            Y = np.stack([X[..., 0], X[..., 1] * mid, X[..., 2] * mid], -1)
            ok = inside(Y)
            lo, hi = np.where(ok, mid, lo), np.where(ok, hi, mid)
        Y = np.stack([X[..., 0], X[..., 1] * lo, X[..., 2] * lo], -1)
        return np.where(bad[..., None], Y, X)

    def project(self, P):
        """(…,E,3) Lab -> feasible Lab: L bounds, deviation ball, gamut (alternating, deviation last)."""
        X = np.array(P, float)
        X[..., 0] = np.clip(X[..., 0], *self.cfg.L_range)
        X = self._dev(self._gamut(self._dev(X)))
        return X

    def to_rgb(self, lab):
        return np.clip(self._rgb(lab), 0, 1)

    # --- objective ---------------------------------------------------------------------------
    def distance_tensor(self, X):
        """X (B,E,3) projected Lab -> uncapped perceived dE00 (B, M, P) under each observer's CVD."""
        B = X.shape[0]
        flat = self.to_rgb(X).reshape(-1, 3)
        out = []
        for o in self.obs:
            lab = C.linear_to_lab(Dst.perceived(flat, **self.scene.perceive_kw(o))).reshape(B, self.E, 3)
            out.append(C.ciede2000(lab[:, self.ia], lab[:, self.ib]))
        return np.stack(out, 1)

    def separation_tensor(self, X):
        """X (B,E,3) projected Lab -> capped distances (B, M, P) under each observer's CVD + threshold."""
        return np.minimum(self.distance_tensor(X), self.cfg.cap * self.tau[None])

    def separation_terms(self, X):
        """-> (B, M*P) pooled over observers."""
        V = self.separation_tensor(X)
        return V.reshape(V.shape[0], -1)

    def risk_terms(self, V):
        """(B,M,P) -> (B,P) per-pair risk over observers: worst case or CVaR_alpha (mean of the lowest tail)."""
        if self.cfg.risk == "worst":
            return V.min(1)
        k = max(1, int(np.ceil(self.cfg.alpha * V.shape[1] - 1e-9)))
        return np.partition(V, k - 1, axis=1)[:, :k].mean(1)

    def softmin(self, V):
        M = len(self.obs)
        lw = np.log(np.tile(self.w * self.boost, M))
        return -(logsumexp(-self.beta * V + lw, axis=1) - logsumexp(lw)) / self.beta

    def deviation(self, X):
        return C.ciede2000(X, self.lab0)

    def objective(self, P):
        """Maximise. P (B,E,3) Lab (unprojected ok) -> (B,)."""
        X = self.project(P)
        if not len(self.pairs):
            return -self.cfg.lam * self.deviation(X).mean(-1)
        dev = self.cfg.lam * self.deviation(X).mean(-1)
        if self.cfg.risk in ("cvar", "worst"):
            lw = np.log(self.w * self.boost)
            R = self.risk_terms(self.separation_tensor(X))
            return -(logsumexp(-self.beta * R + lw, axis=1) - logsumexp(lw)) / self.beta - dev
        return self.softmin(self.separation_terms(X)) - dev
