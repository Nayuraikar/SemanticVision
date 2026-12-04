"""Budgeted allocator (SPEC 5.8): per palette group choose a tier by MCKP under budget_ms, run only those tiers via core/solver.
Costs/benefits come from measured tables (tables.py) or an online LinUCB bandit; importance weights the benefit."""
from __future__ import annotations
import time
from dataclasses import dataclass, field, replace
import numpy as np
from core.perception import color as C, distance as Dst
from core.perception.threshold import tau as tau_fn
from core.solver.problem import Problem, Scene, SolverConfig
from core.solver.solver import Solution, _package, changed_groups, display_colors, screen_check
from . import mckp
from .tables import Tables, load_tables, N_TIERS
from .tiers import GroupCache, default_tiers, group_keys

TIER_NAMES = ("skip", "reuse", "learned", "coarse", "fine")
GUARD_CONFUSION = False       # guard_confusion is DISABLED in the live path (docs/SCOPE.md)


@dataclass
class Plan:
    tiers: np.ndarray                 # (E,) chosen tier per palette group
    benefit: np.ndarray               # (E,T) estimated (importance-weighted)
    cost: np.ndarray                  # (E,T) estimated ms
    X: np.ndarray                     # (E,F) group features
    budget_ms: float                  # budget handed to the MCKP
    est_cost: float
    est_benefit: float
    alloc_ms: float
    method: str
    hits: dict = field(default_factory=dict)


def group_stats(pb: Problem):
    """-> D0 (1,M,P), deficit (E,), deg (E,), critical-pair mask (P,). Deficit = weighted mean over incident pairs of
    mean_m max(0, 1 - D/tau) on the ORIGINAL palette (train observers)."""
    D0 = pb.distance_tensor(pb.lab0[None])
    E, P = pb.E, len(pb.pairs)
    if not P:
        return D0, np.zeros(E), np.zeros(E), np.zeros(0, bool)
    pdef = np.maximum(0.0, 1.0 - D0[0] / np.maximum(pb.tau, 1e-9)).mean(0)
    w = pb.w
    num, den, deg = np.zeros(E), np.zeros(E), np.zeros(E)
    for ends in (pb.ia, pb.ib):
        np.add.at(num, ends, w * pdef); np.add.at(den, ends, w); np.add.at(deg, ends, 1.0)
    return D0, num / np.maximum(den, 1e-12), deg, pdef > 0


def group_features(pb: Problem, deficit, deg):
    sz = pb.scene.palette()[1]
    return np.stack([np.ones(pb.E), deficit, deficit ** 2, np.log1p(deg), np.log(np.maximum(sz, 1e-3)),
                     pb.prot.astype(float)], 1)


def priority_groups(pb: Problem, D0):
    """Groups on an informative safety-lamp pair that some solver observer confuses on the original colours, ordered by
    how far below threshold their worst such pair is (most confused first)."""
    worst = np.zeros(pb.E)
    if pb.priority.any():
        gap = np.where(pb.priority, np.maximum(0.0, 1.0 - D0[0] / np.maximum(pb.tau, 1e-9)).max(0), 0.0)
        for ends in (pb.ia, pb.ib):
            np.maximum.at(worst, ends, gap)
    g = np.flatnonzero((worst > 0) & pb.free)
    return g[np.argsort(-worst[g], kind="stable")]


def guard_priority(pb: Problem, D0, P):
    """No NEW confusion between informative safety lamps: while a priority pair that every solver observer could
    separate originally is below threshold for any of them, the moved groups of that pair return to their original
    colour. -> (P, reverted group indices)."""
    P = np.array(P, float)
    reverted: set = set()
    if not pb.priority.any():
        return P, []
    fine = pb.priority & (D0[0] >= pb.tau).all(0)
    while True:
        D1 = pb.distance_tensor(pb.project(P[None]))[0]
        bad = np.flatnonzero(fine & (D1 < pb.tau).any(0))
        moved = np.abs(P - pb.lab0).max(-1) > 1e-6
        back = {int(g) for k in bad for g in pb.pairs[k] if moved[g]}
        if not back:
            return P, sorted(reverted)
        P[list(back)] = pb.lab0[list(back)]
        reverted |= back


def guard_confusion(pb: Problem, P):
    """No NEW confusion on the displayed colours: every adjacent cross-group object pair that all solver observers
    separate on the original colours stays separated for all of them. While one does not, the moved group on the most
    such pairs returns to its original colour (one per pass, so this terminates). -> (P, reverted group indices)."""
    sc = pb.scene
    P = np.array(P, float)
    g = sc.groups
    moved = changed_groups(pb, P)
    if not moved.any():
        return P, []
    ia, ib = np.nonzero(np.triu(sc.adjacency | sc.adjacency.T, 1) & (g[:, None] != g[None, :]))
    near = moved[g[ia]] | moved[g[ib]]                       # a pair with no moved end cannot change
    ia, ib = ia[near], ib[near]
    size = np.minimum(sc.size_deg[ia], sc.size_deg[ib])
    taus = [tau_fn(size, sc.bg_lum, o.s_L, o.s_C, o.k) for o in pb.obs]

    def see(colors):                                         # per observer: perceived Lab per object
        return [C.linear_to_lab(Dst.perceived(colors, **sc.perceive_kw(o))) for o in pb.obs]

    def below(labs, sel):                                    # pair under threshold for any observer
        out = np.zeros(len(sel), bool)
        for lab, t in zip(labs, taus):
            out |= C.ciede2000(lab[ia[sel]], lab[ib[sel]]) < t[sel]
        return out

    every = np.arange(len(ia))
    lab0 = see(sc.colors)
    fine = ~below(lab0, every)
    ia, ib, taus = ia[fine], ib[fine], [t[fine] for t in taus]
    every = np.arange(len(ia))
    lab = see(display_colors(pb, P))
    bad = below(lab, every)
    reverted = []
    while True:
        count = np.zeros(pb.E)
        for ends in (ia, ib):
            np.add.at(count, g[ends[bad]], 1.0)
        count[~moved] = 0.0
        if not count.any():
            return P, sorted(reverted)
        e = int(np.argmax(count))
        P[e], moved[e] = pb.lab0[e], False
        reverted.append(e)
        mine = g == e
        for now, orig in zip(lab, lab0):                     # a reverted entry shows each object's own colour
            now[mine] = orig[mine]
        sel = np.flatnonzero(mine[ia] | mine[ib])
        bad[sel] = below(lab, sel)


def realised_gain(pb: Problem, D0, crit, P):
    """Per group: min over incident critical pairs of the observer-mean dE00 gain of palette P vs the original."""
    g = np.zeros(pb.E)
    if not crit.any():
        return g
    D1 = pb.distance_tensor(pb.project(np.asarray(P)[None]))
    d = (D1 - D0)[0].mean(0)
    best = np.full(pb.E, np.inf)
    for ends in (pb.ia, pb.ib):
        np.minimum.at(best, ends[crit], d[crit])
    return np.where(np.isfinite(best), best, 0.0)


def cache_keys(pb: Problem):
    """Per-group GroupCache keys. A cached correction is only valid for the observers it was solved for, so their
    perception and threshold parameters are part of the key (ids are not: equal parameters may share)."""
    who = tuple((o.model, o.kind, o.severity, o.k, o.s_L, o.s_C) for o in pb.obs)
    return [(who, k) for k in group_keys(pb.scene)]


class Allocator:
    def __init__(self, tables: Tables | None = "auto", method: str = "lagrangian", bandit=None, tiers=None,
                 cache: GroupCache | None = None, floor_groups: int = 4):
        self.floor_groups = floor_groups
        self.tables = load_tables() if isinstance(tables, str) else tables
        self.method, self.bandit = method, bandit
        self.tiers = tiers or default_tiers()
        self.cache = cache or GroupCache()
        self.rr = mckp.RoundRobin()
        self.overhead_ms = 1.0            # EMA of allocator's own latency (reserved from the budget)

    # ---- estimates ---------------------------------------------------------------------------------------
    def estimates(self, pb, scene_keys, deficit, deg, F, imp):
        n, T = pb.E, N_TIERS
        n_act = max(int(((deficit > 0) & (deg > 0) & pb.free).sum()), 1)
        cost = self.tables.cost_matrix(pb.E, len(pb.pairs), deg, 2.0 / n_act)   # ~half the active groups share a tier call
        gain = self.tables.gain_matrix(F)
        if self.bandit is not None:
            gain = self.bandit.estimate(F)
        hits = {}
        lam = float(self.tables.reuse.get("decay_de", 6.0))
        for g in range(n):
            h = self.cache.lookup(scene_keys[g], pb.lab0[g]) if deficit[g] > 0 else None
            if h is not None:
                de, _, _, ct = h
                hits[g] = (de, ct)
                gain[g, 1] = gain[g, max(ct, 2)] * np.exp(-de / lam)
        act = (deficit > 0) & (deg > 0) & pb.free
        ben = gain * imp[:, None] * act[:, None]
        cost = cost * act[:, None]
        ben[:, 0] = cost[:, 0] = 0.0
        for g in range(n):
            if g not in hits:
                ben[g, 1] = 0.0
        return ben, cost, hits

    def choose(self, ben, cost, B, method=None):
        m = method or self.method
        if m == "round_robin":
            return self.rr(ben, cost, B)
        if m == "bnb":
            return mckp.bnb(ben, cost, B)[0]
        return mckp.SOLVERS[m](ben, cost, B)

    def plan(self, pb: Problem, budget_ms: float, imp=None, method=None) -> Plan:
        t0 = time.perf_counter()
        D0, deficit, deg, crit = group_stats(pb)
        F = group_features(pb, deficit, deg)
        im = pb.scene.palette()[3] if imp is None else np.asarray(imp, float)
        keys = cache_keys(pb)
        ben, cost, hits = self.estimates(pb, keys, deficit, deg, F, im)
        B = max(budget_ms - self.overhead_ms, 0.0)
        ch = self.choose(ben, cost, B, method)
        ch[~pb.free] = 0                                      # fully held entries get no budget
        i = np.arange(pb.E)
        el = (time.perf_counter() - t0) * 1e3
        self.overhead_ms = 0.8 * self.overhead_ms + 0.2 * el
        pl = Plan(ch, ben, cost, F, B, float(cost[i, ch].sum()), float(ben[i, ch].sum()), el, method or self.method, hits)
        pl._stats = (D0, crit, keys)
        pl._active, pl._priority = (deficit > 0) & (deg > 0) & pb.free, (im, deficit)
        pl._critical = priority_groups(pb, D0)
        return pl

    def apply_floor(self, pl: Plan) -> Plan:
        """First, every group on a confused safety-lamp pair gets at least tier 1 (cache hit) or tier 2, whatever the
        estimate says. Then, while planned budget remains, the highest-importance confusable groups (ties: larger deficit)
        get the same. Neither is gated on the per-group cost estimate: tier 2 is one forward pass for the whole
        palette and the table extrapolates far beyond its calibrated scene sizes; the execution deadline still applies
        to the stages that can be interrupted."""
        if pl.budget_ms <= 0:
            return pl
        for g in pl._critical:
            if pl.tiers[g] == 0:
                pl.tiers[g] = 1 if g in pl.hits else 2
        i = np.arange(len(pl.tiers))
        pl.est_cost, pl.est_benefit = float(pl.cost[i, pl.tiers].sum()), float(pl.benefit[i, pl.tiers].sum())
        if pl.est_cost >= pl.budget_ms:
            return pl
        act = np.flatnonzero(pl._active)
        im, deficit = pl._priority
        top = act[np.lexsort((-deficit[act], -im[act]))][: self.floor_groups]
        for g in top:
            if pl.tiers[g] == 0:
                pl.tiers[g] = 1 if g in pl.hits else 2
        i = np.arange(len(pl.tiers))
        pl.est_cost, pl.est_benefit = float(pl.cost[i, pl.tiers].sum()), float(pl.benefit[i, pl.tiers].sum())
        return pl

    # ---- execution ---------------------------------------------------------------------------------------
    def execute(self, pb, plan: Plan, deadline=None):
        P = pb.lab0.copy()
        skipped = plan.tiers == 0
        keys = plan._stats[2]
        rank = np.full(pb.E, pb.E)                        # position among the confused safety-lamp groups
        rank[plan._critical] = np.arange(len(plan._critical))
        for t in range(1, N_TIERS):                       # cheap tiers first; within a tier safety lamps, then benefit
            gs = np.flatnonzero(plan.tiers == t)
            if not len(gs):
                continue
            gs = gs[np.lexsort((-plan.benefit[gs, t], rank[gs]))]
            P = self.tiers[t].run(pb, P, gs, deadline, self.cache, keys)
        P = np.array(P, float)
        P[skipped] = pb.lab0[skipped]                     # tiers re-project the whole palette; skipped stays original
        return P

    def remember(self, pb, plan, P):
        keys = plan._stats[2]
        for g in np.flatnonzero(plan.tiers >= 2):
            self.cache.put(keys[g], pb.lab0[g], P[g], int(plan.tiers[g]))

    def feedback(self, pb, plan, P):
        """Online learning: realised gain per (features, chosen tier) -> bandit."""
        if self.bandit is None:
            return
        D0, crit, _ = plan._stats
        r = realised_gain(pb, D0, crit, P)
        sel = np.flatnonzero(plan.tiers >= 1)
        self.bandit.update_batch(plan.X[sel], plan.tiers[sel], np.maximum(r[sel], 0.0))

    def solve(self, scene: Scene, observers, cfg: SolverConfig = SolverConfig(), seed=0, t_start=None, importance=None,
              method=None):
        """-> (Solution, info). cfg.budget_ms covers the CORRECTION stage only (planning + tier solving), counted from
        t_start (default: after the problem is built). Problem analysis and final screen verification / packaging are
        not charged to it; their times are returned in info."""
        ta = time.perf_counter()
        pb = Problem(scene, observers, cfg)
        t0 = time.perf_counter()
        analysis_ms = (t0 - ta) * 1e3
        t0 = t_start if t_start is not None else t0
        hard = t0 + cfg.budget_ms / 1e3
        if self.tables is None:                              # uncalibrated: exact fine tier for everything
            pl = self._fallback_plan(pb)
        else:
            pl = self.plan(pb, (hard - time.perf_counter()) * 1e3, importance, method)
            self.apply_floor(pl)
        tp = time.perf_counter()
        P = self.execute(pb, pl, hard)
        P, reverted = guard_priority(pb, pl._stats[0], P)
        if GUARD_CONFUSION:
            P, back = guard_confusion(pb, P)
            reverted = sorted({*reverted, *back})
        te = time.perf_counter()
        self.remember(pb, pl, P)
        self.feedback(pb, pl, P)
        sol = _package(scene, pb, P, float(pb.objective(P[None])[0]), ta, 1, observers)
        tv = time.perf_counter()
        cnt = {TIER_NAMES[t]: int((pl.tiers == t).sum()) for t in range(N_TIERS)}
        t2 = self.tiers[2]
        learned = dict(t2.last, rate=t2.fallback_rate) if (pl.tiers == 2).any() and getattr(t2, "last", None) else None
        return sol, dict(priority_groups=pl._critical.tolist(), reverted_groups=reverted, tier_counts=cnt, alloc_ms=pl.alloc_ms, method=pl.method, est_cost=pl.est_cost,
                         est_benefit=pl.est_benefit, plan=pl, learned=learned,
                         stage_ms=dict(analysis=analysis_ms, planning=(tp - t0) * 1e3, solving=(te - tp) * 1e3,
                                       correction=(te - t0) * 1e3, verify=(tv - te) * 1e3))

    def _fallback_plan(self, pb):
        E = pb.E
        ch = np.where(pb.active, 4, 0)
        z = np.zeros((E, N_TIERS))
        _, deficit, deg, crit = group_stats(pb)
        pl = Plan(ch, z, z, group_features(pb, deficit, deg), 0.0, 0.0, 0.0, 0.0, "uncalibrated")
        pl._stats = (pb.distance_tensor(pb.lab0[None]), crit, cache_keys(pb))
        pl._critical = priority_groups(pb, pl._stats[0])
        return pl

    # ---- prediction --------------------------------------------------------------------------------------
    @staticmethod
    def with_entering(scene: Scene, snap, boxes: dict, margin=0.3) -> Scene:
        """Adjacency recomputed with the predicted bbox of objects about to enter view, so their groups are planned
        (and cached for tier-1 reuse) before they appear."""
        if not boxes:
            return scene
        from core.perception.graph import bbox_adjacency
        bb = np.array([(o.bbox.x, o.bbox.y, o.bbox.w, o.bbox.h) for o in snap.objects], float)
        for k, o in enumerate(snap.objects):
            if o.id in boxes:
                bb[k] = boxes[o.id]
        xyxy = np.c_[bb[:, 0], bb[:, 1], bb[:, 0] + bb[:, 2], bb[:, 1] + bb[:, 3]]
        adj = scene.adjacency | bbox_adjacency(xyxy, margin)
        return replace(scene, adjacency=adj if scene.neutral is None else adj & ~scene.neutral)
