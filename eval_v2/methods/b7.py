"""B7 spatially aware: B2 objective with pair weights from the rendered view: shared boundary pixels (adjacency) and the smaller object's screen share; pairs that are small or far apart count less."""
import numpy as np
from methods.optim import *
def sample(rng): return dict(lam_f=float(10 ** rng.uniform(-3, 0)), lam_r=float(rng.uniform(0, 2)), box=float(rng.uniform(0.1, 0.4)), iters=int(rng.integers(15, 60)), margin=float(rng.uniform(0, 3)), alpha=float(rng.uniform(0, 1.5)), beta=float(rng.uniform(0, 0.7)))
def pair_weights(P, p):
    a = np.minimum(P.area[P.P[:, 0]], P.area[P.P[:, 1]]) if len(P.P) else np.zeros(0)
    w = (1 + p["alpha"] * np.log1p(P.bnd)) * (np.maximum(a, 1e-4) / max(a.max(), 1e-4) if len(a) else a) ** p["beta"] * (np.where(P.touch, 1.5, 1.0) if p.get("touch_boost", True) else 1.0)
    return w / max(w.mean(), 1e-9) if len(w) else w
def run(view, obs, p):
    P = Prob(view, obs, margin=p["margin"]); w = pair_weights(P, p); comps = P.components(); xs = [solve_lbfgs(P, c, p, weights=w)[0] for c in comps]; return apply(P, comps, xs)
