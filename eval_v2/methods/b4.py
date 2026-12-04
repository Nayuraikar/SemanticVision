"""B4 MDS / structure-preserving: choose colours so the observer-space distance matrix of the near-pair set matches the typical-vision (A-space) distance matrix (capped at 25): stress minimisation, L-BFGS-B, Tier 1 fixed."""
import numpy as np
from methods.optim import *
def sample(rng): return dict(lam_f=float(10 ** rng.uniform(-3, 0)), lam_r=float(rng.uniform(0.2, 1.5)), box=float(rng.uniform(0.1, 0.4)), iters=int(rng.integers(15, 60)), margin=float(rng.uniform(0, 3)), typ_min=float(rng.uniform(6, 14)))
def run(view, obs, p):
    P = Prob(view, obs, margin=p["margin"], typ_min=p["typ_min"]); P.conf = (P.simA < P.target - p["margin"]) & (obs.sev > 0)   # all near pairs enter the stress; conf marks the under-separated ones
    comps = P.components(only_conf=True); xs = [solve_lbfgs(P, c, dict(p, lam_r=1.0), mode="stress")[0] for c in comps]; return apply(P, comps, xs)
