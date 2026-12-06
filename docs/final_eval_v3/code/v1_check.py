"""V1 (PREREG_V3_1 s.3): (a) M1 vs colour-science matrix_cvd_Machado2009, max abs diff; (c) from b_sim_checks.log. usage: v1_check.py"""
import sys, pathlib; R = pathlib.Path(__file__).resolve().parents[3]
for p in (R / "eval", R / "eval_v2", pathlib.Path(__file__).resolve().parent): sys.path.insert(0, str(p))
import numpy as np, colour
from observers2 import Obs
rng = np.random.default_rng(31001); x = rng.random((3000, 3)); worst = 0.0
for k in ("protan", "deutan", "tritan"):
    for s in (0.2, 0.4, 0.6, 0.8, 1.0):
        M = colour.blindness.matrix_cvd_Machado2009(k.capitalize() if k != "tritan" else "Tritanomaly", s) if False else colour.blindness.matrix_cvd_Machado2009({"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}[k], s)
        ref = np.clip(x @ M.T, 0, 1)
        got = Obs("M1", k, s)(x); worst = max(worst, float(np.abs(got - ref).max()))
print("V1(a) M1 vs colour-science matrix_cvd_Machado2009 (linear sRGB in/out, matrix product clipped to [0,1] as m1_apply does): max abs difference over 3 kinds x 5 severities = %.3e; pass criterion < 1e-9: %s" % (worst, worst < 1e-9))
