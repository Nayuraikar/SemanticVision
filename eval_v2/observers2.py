"""Observer models for Track B. M1 = repo Machado 2009 (colour-science matrices; shares the corrector's simulator). M2 = Vienot 1999 style dichromat
projection with fixed published LMS constants, severity by linear blend (constants from memory: verify citation; tritan uses the Vienot-style plane, approximation).
M3 = Brettel-style projection in Stockman-Sharpe 2-degree cone space from colour-science with cone-peak shift (eval/observers.m2_apply, relabelled M3).
All take/return linear sRGB (..., 3)."""
import sys, pathlib, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "eval"))
import warnings; warnings.filterwarnings("ignore")
from observers import m1_apply, m2_apply, population  # noqa: F401
V99_RGB2LMS = np.array([[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]])
V99 = {"protan": np.array([[0, 2.02344, -2.52581], [0, 1, 0], [0, 0, 1]]), "deutan": np.array([[1, 0, 0], [0.494207, 0, 1.24827], [0, 0, 1]]),
       "tritan": np.array([[1, 0, 0], [0, 1, 0], [-0.395913, 0.801109, 0]])}
_M = {k: np.linalg.inv(V99_RGB2LMS) @ V99[k] @ V99_RGB2LMS for k in V99}
def m2_vienot(rgb_lin, kind, sev):
    if sev <= 0: return np.asarray(rgb_lin, float)
    x = np.asarray(rgb_lin, float); full = x @ _M[kind].T
    return np.clip((1 - sev) * x + sev * full, 0, 1)
class Obs:
    """model in {M1, M2, M3}; shift_nm only for M3 (anomalous cone-peak shift)"""
    def __init__(s, model, kind, sev, shift_nm=0.0): s.model, s.kind, s.sev, s.shift = model, kind, float(sev), float(shift_nm)
    def __call__(s, rgb_lin):
        if s.model == "M1": return m1_apply(rgb_lin, s.kind, s.sev)
        if s.model == "M2": return m2_vienot(rgb_lin, s.kind, s.sev)
        return m2_apply(rgb_lin, s.kind, s.sev, s.shift)
    def __repr__(s): return f"{s.model}:{s.kind}{s.sev:g}" + (f"+{s.shift:g}nm" if s.shift else "")
MODELS = ("M1", "M2", "M3")
