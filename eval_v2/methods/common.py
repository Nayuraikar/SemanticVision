"""Shared problem definition for Track B methods. Object-level: per visible object a target colour; Tier 1 and invisible objects keep their colour (hard constraint T2).
The method sees ONE observer model (M1 during tuning). Output medD (n,3 linear sRGB) always passes through constraints.repair_one."""
import sys, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
from colours import de00, oklab, oklab_to_lin
import constraints as C
from observers2 import Obs
PAIR_TYP, TARGET_MIN, TARGET_MAX, MARGIN = 10.0, 12.0, 25.0, 1.0   # docs/CORRECTION_V2.md targets (min(25, max(12, typ)) + margin 1)
class Prob:
    def __init__(s, view, obs, margin=MARGIN, typ_min=PAIR_TYP):
        s.view, s.obs, s.n = view, obs, view.n; s.vis = view.vis; s.A = view.medA; s.ok0 = np.zeros((s.n, 3)); s.ok0[s.vis] = oklab(s.A[s.vis])
        s.mov = np.array([k for k in s.vis if not view.tier1[k]], int); s.ismov = np.zeros(s.n, bool); s.ismov[s.mov] = True
        P = [(i, j, t, b) for i, j, t, b in view.pairs if i in set(s.vis.tolist()) and j in set(s.vis.tolist())]
        s.P = np.array([(p[0], p[1]) for p in P], int).reshape(-1, 2); s.touch = np.array([p[2] for p in P], bool); s.bnd = np.array([p[3] for p in P], float)
        if len(s.P):
            s.typ = de00(s.A[s.P[:, 0]], s.A[s.P[:, 1]]); k = (s.typ >= typ_min) & (s.ismov[s.P[:, 0]] | s.ismov[s.P[:, 1]])
            s.P, s.typ, s.touch, s.bnd = s.P[k], s.typ[k], s.touch[k], s.bnd[k]
        else: s.typ = np.zeros(0)
        s.simA = s.simpair(s.A)
        s.target = np.minimum(TARGET_MAX, np.maximum(TARGET_MIN, s.typ)) + margin
        s.conf = (s.simA < TARGET_MIN) & (obs.sev > 0)       # confusable under the method's own observer; severity 0 = identity (nothing is confusable)
        s.area = view.cnt.astype(float) / max(view.cnt[s.vis].sum(), 1)
    def simpair(s, X): return de00(s.obs(X[s.P[:, 0]]), s.obs(X[s.P[:, 1]])) if len(s.P) else np.zeros(0)
    def components(s, only_conf=True):
        """connected components of movable objects joined by (confusable) pairs; objects without pairs are not touched"""
        idx = np.where(s.conf)[0] if only_conf else np.arange(len(s.P)); par = {int(k): int(k) for k in s.mov}
        def f(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        used = set()
        for p in idx:
            i, j = s.P[p]
            for k in (i, j):
                if s.ismov[k]: used.add(int(k))
            if s.ismov[i] and s.ismov[j]: par[f(int(i))] = f(int(j))
        comps = {}
        for k in used: comps.setdefault(f(k), []).append(k)
        return [sorted(v) for v in comps.values()]
    def finish(s, ok_new):
        """ok_new: dict k -> Oklab candidate. returns medD with every object repaired to the hard constraints"""
        out = s.A.copy()
        for k, ok in ok_new.items(): out[k] = C.repair_one(ok, s.ok0[k], s.view.nat[k])
        return out
def disp(ok, ok0): return np.linalg.norm(ok - ok0, axis=-1)
