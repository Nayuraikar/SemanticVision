"""B6 hybrid: B1 maximin assignment as initialisation, then B2 L-BFGS-B refinement started from the B1 solution."""
import numpy as np
from methods import b1
from methods.optim import *
def sample(rng): return {**b1.sample(rng), **dict(lam_f=float(10 ** rng.uniform(-3, 0)), lam_r=float(rng.uniform(0, 2)), box=float(rng.uniform(0.1, 0.4)), iters=int(rng.integers(10, 40)), margin=float(rng.uniform(0, 3)))}
def run(view, obs, p):
    P = Prob(view, obs, margin=p["margin"]); init = b1.run(view, obs, p) if p.get("init", True) else view.medA.copy(); comps = P.components(); xs = []
    for c in comps:
        x0 = np.clip((oklab(init[c]) - P.ok0[c]).ravel(), [b[0] for b in bounds(c, p)], [b[1] for b in bounds(c, p)]); xs.append(solve_lbfgs(P, c, p, x0=x0)[0])
    return apply(P, comps, xs)
