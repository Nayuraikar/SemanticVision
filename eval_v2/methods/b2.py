"""B2 constrained optimisation in Oklab (L-BFGS-B, bounded offsets) per confusable group; composite objective: simulated pair gain to target (hinge), keep-clear-pairs-clear (relationship), displacement (fidelity); naturalness/hue/lightness caps by bounds + repair; Tier 1 fixed."""
import numpy as np
from methods.optim import *
def sample(rng): return dict(lam_f=float(10 ** rng.uniform(-3, 0)), lam_r=float(rng.uniform(0, 2)), box=float(rng.uniform(0.1, 0.4)), iters=int(rng.integers(15, 60)), margin=float(rng.uniform(0, 3)))
def run(view, obs, p):
    P = Prob(view, obs, margin=p["margin"]); comps = P.components(); xs = [solve_lbfgs(P, c, p)[0] for c in comps]; return apply(P, comps, xs)
