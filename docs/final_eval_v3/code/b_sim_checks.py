"""Phase B simulator checks: S_BRE vs the colour-science Brettel-style model M3 and vs M1/M2 on 3000 seeded random colours; neutral-axis continuity; grey preservation."""
import sys, pathlib; R = pathlib.Path(__file__).resolve().parents[3]
for p in (R / "eval", R / "eval_v2", pathlib.Path(__file__).resolve().parent): sys.path.insert(0, str(p))
import numpy as np, sims_v3 as S
from observers2 import Obs
from colours import de00
print("XYZ->LMS fit relative RMS residual %.4f" % S.FIT_RESIDUAL)
rng = np.random.default_rng(31001); x = rng.random((3000, 3))
for k in ("protan", "deutan", "tritan"):
    b = S.s_bre(x, k)
    for m in ("M1", "M2", "M3"): print(k, "S_BRE vs", m, "mean dE00 %.2f" % de00(b, Obs(m, k, 1.0)(x)).mean())
    if k != "tritan": print(k, "S_VIE vs M2 mean dE00 %.2f" % de00(S.s_vie(x, k), Obs("M2", k, 1.0)(x)).mean(), "| S_MAC vs M1 %.4f" % de00(S.s_mac(x, k), Obs("M1", k, 1.0)(x)).mean())
    g = rng.random((2000, 1)) * 0.8 + 0.1; g = g * np.ones((1, 3)); p = g + 1e-4 * rng.standard_normal(g.shape)
    print(k, "jump near the neutral axis (max |s(p)-s(g)|) %.5f" % np.abs(S.s_bre(p, k) - S.s_bre(g, k)).max(), "| grey error %.5f" % np.abs(S.s_bre(g, k) - g).max())
