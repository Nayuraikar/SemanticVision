"""Baseline helpers: palette-level (object median colour) application of published recolouring ideas. NONE of these knows Tier 1, meaning, hue caps or naturalness (as published):
a Tier-1 change by a baseline is counted, not prevented. Each module labels itself 'faithful' or 'approximation of <paper>' ('verify citation': written from memory)."""
import sys, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
from colours import de00, oklab, oklab_to_lin, lab
from observers2 import Obs, m2_vienot
from scipy.optimize import minimize
def objs(view): return np.array(view.vis)
def lin_from_ok(ok): return np.clip(oklab_to_lin(ok), 0, 1)
def sim_by(model, kind, sev): return Obs(model, kind, sev)
def stress_solve(view, obs, free_axes, gamma, iters=40, pair_cap=40.0, step_limit=None):
    """minimise sum_{i<j} (dE00(A_i,A_j) - dE00(sim(q_i), sim(q_j)))^2 + gamma sum |q_i - A_i|^2 over Oklab offsets restricted to free_axes (indices into L,a,b); gradient by finite differences"""
    v = objs(view); n = len(v); A = view.medA[v]; ok0 = oklab(A); iu = np.triu_indices(n, 1); dA = np.minimum(de00(A[iu[0]], A[iu[1]]), pair_cap)
    ax = list(free_axes)
    def cols(x): o = ok0.copy(); o[:, ax] += x.reshape(n, len(ax)); return lin_from_ok(o)
    def f(x):
        q = cols(x); s = obs(q); d = de00(s[iu[0]], s[iu[1]]); return float(((np.minimum(d, pair_cap) - dA) ** 2).mean() + gamma * (x ** 2).mean() * 100)
    r = minimize(f, np.zeros(n * len(ax)), method="L-BFGS-B", options=dict(maxiter=iters, eps=2e-3)); D = view.medA.copy(); D[v] = cols(r.x); return D
