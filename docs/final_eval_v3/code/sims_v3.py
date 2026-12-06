"""Faithful re-implementations of the three CVD simulation models, from the papers (see ../RELATED_WORK.md). All take/return LINEAR sRGB (...,3).
S_BRE  Brettel, Vienot, Mollon 1997 (JOSA A 14(10)): Eqs 6-11 and the half-plane rule with anchors 475/575 nm (protan, deutan) and 485/660 nm (tritan). The paper's LMS
       transform is for its CRT; here LMS = Stockman-Sharpe 2-deg cone fundamentals (colour-science) via a least-squares 3x3 map from CIE 1931 XYZ to the fundamentals
       (the paper itself uses Stockman et al. fundamentals) composed with the sRGB (BT.709, D65) primaries; neutral axis = sRGB white (D65), as Vienot 1999 does.
       Severity by linear blend with the original is NOT in the paper (full dichromacy only); used only where an anomalous observer is needed and labelled so.
S_VIE  Vienot, Brettel, Mollon 1999 (Color Res Appl 24(4)): RGB->LMS matrix (Smith-Pokorny based, eq. 4), dichromat matrices (eq. 5), gamut-domain reduction (eq. 2), back by the
       inverse (eq. 6). Protan and deutan only: the paper has no tritan. Severity blend as above (not in the paper).
S_MAC  Machado, Oliveira, Fernandes 2009 (TVCG 15(6)): colour-science `matrix_cvd_Machado2009`, severity 0..1 (the paper's own severity parameter)."""
import warnings, numpy as np, colour
warnings.filterwarnings("ignore")
KIND_MAC = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
# ---- S_VIE (constants as printed in Vienot et al. 1999, eqs 2, 4, 5)
V_RGB2LMS = np.array([[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]])
V_DICH = {"protan": np.array([[0, 2.02344, -2.52581], [0, 1, 0], [0, 0, 1]]), "deutan": np.array([[1, 0, 0], [0.494207, 0, 1.24827], [0, 0, 1]])}
V_SCALE = {"protan": (0.992052, 0.003974), "deutan": (0.957237, 0.0213814)}
def s_vie(rgb_lin, kind, sev=1.0):
    if kind not in V_DICH: return np.full(np.shape(rgb_lin), np.nan)
    x = np.asarray(rgb_lin, float)
    if sev <= 0: return x.copy()
    a, b = V_SCALE[kind]; x2 = a * x + b                                    # eq. 2
    M = np.linalg.inv(V_RGB2LMS) @ V_DICH[kind] @ V_RGB2LMS                 # eqs 4, 5, 6
    full = np.clip(x2 @ M.T, 0, 1)
    return np.clip((1 - sev) * x + sev * full, 0, 1)
# ---- S_MAC
def s_mac(rgb_lin, kind, sev=1.0):
    return np.clip(np.asarray(rgb_lin, float) @ colour.blindness.matrix_cvd_Machado2009(KIND_MAC[kind], float(sev)).T, 0, 1)
# ---- S_BRE
_LMS = colour.colorimetry.MSDS_CMFS_LMS["Stockman & Sharpe 2 Degree Cone Fundamentals"].copy().align(colour.SpectralShape(390, 830, 1))
_XYZ = colour.colorimetry.MSDS_CMFS["CIE 1931 2 Degree Standard Observer"].copy().align(colour.SpectralShape(390, 830, 1))
_X2L, _res, *_ = np.linalg.lstsq(_XYZ.values, _LMS.values, rcond=None); XYZ2LMS = _X2L.T                 # LMS ~ XYZ2LMS @ XYZ (fit)
FIT_RESIDUAL = float(np.sqrt(np.mean((_XYZ.values @ _X2L - _LMS.values) ** 2)) / np.abs(_LMS.values).max())
RGB2LMS_B = XYZ2LMS @ colour.models.RGB_COLOURSPACES["sRGB"].matrix_RGB_to_XYZ
LMS2RGB_B = np.linalg.inv(RGB2LMS_B)
def _anchor(nm): return _LMS[nm] if False else np.asarray(_LMS.values[int(nm) - 390], float)
E_WHITE = RGB2LMS_B @ np.ones(3)
_ANCH = {"protan": (575, 475), "deutan": (575, 475), "tritan": (660, 485)}
def _plane(A):
    E = E_WHITE
    return np.array([E[1] * A[2] - E[2] * A[1], E[2] * A[0] - E[0] * A[2], E[0] * A[1] - E[1] * A[0]])   # eq. 8 (a, b, c)
def s_bre(rgb_lin, kind, sev=1.0):
    x = np.asarray(rgb_lin, float); sh = x.shape; q = (x.reshape(-1, 3) @ RGB2LMS_B.T)
    if sev <= 0: return x.copy()
    A1, A2 = _anchor(_ANCH[kind][0]), _anchor(_ANCH[kind][1]); E = E_WHITE; out = q.copy(); L, M, S = q[:, 0], q[:, 1], q[:, 2]
    # wing rule (paper, after eq. 11): protan S/M vs S_E/M_E -> 575 else 475; deutan S/L; tritan M/L -> 660 else 485
    if kind == "protan": cond = S / np.maximum(M, 1e-12) < E[2] / E[1]
    elif kind == "deutan": cond = S / np.maximum(L, 1e-12) < E[2] / E[0]
    else: cond = M / np.maximum(L, 1e-12) < E[1] / E[0]
    # the paper: "if S/M < S_E/M_E then A = 575 nm else 475 nm" (reading of the printed inequality sign is checked in tests: the two wings must meet on OE and cover the gamut)
    for use1, A in ((cond, A1), (~cond, A2)):
        a, b, c = _plane(A)
        if kind == "protan": out[use1, 0] = (-(b * M + c * S) / a)[use1]
        elif kind == "deutan": out[use1, 1] = (-(a * L + c * S) / b)[use1]
        else: out[use1, 2] = (-(a * L + b * M) / c)[use1]
    full = np.clip(out @ LMS2RGB_B.T, 0, 1).reshape(sh)
    return np.clip((1 - sev) * x + sev * full, 0, 1)
SIMS = {"S_BRE": s_bre, "S_VIE": s_vie, "S_MAC": s_mac}
class SimObs:
    """callable observer compatible with eval_v2 Obs (kind, sev attributes)"""
    def __init__(s, model, kind, sev): s.model, s.kind, s.sev = model, kind, float(sev)
    def __call__(s, rgb_lin): return SIMS[s.model](rgb_lin, s.kind, s.sev)
    def __repr__(s): return f"{s.model}:{s.kind}{s.sev:g}"
