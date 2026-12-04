"""Observer models. M1 = Machado 2009 (the repo's model; colour-science matrices, equal to viewer/src/cvd.ts at the 0.1 grid).
M2 = independent: Brettel-style dichromat projection in Stockman-Sharpe 2deg cone space (colour-science fundamentals), severity by
linear blend with identity (Vienot). Constants are derived here from colour-science data, not from the viewer. Approximation of
Brettel 1997; separating-plane choice follows the published description (verify faithfulness)."""
import numpy as np, colour
from functools import lru_cache
KIND = {"protan": "Protanomaly", "deutan": "Deuteranomaly", "tritan": "Tritanomaly"}
SRGB2XYZ = np.array(colour.models.RGB_COLOURSPACE_sRGB.matrix_RGB_to_XYZ)

def m1_matrix(kind, sev):
    return np.eye(3) if sev <= 0 else np.array(colour.matrix_cvd_Machado2009(KIND[kind], float(sev)))

@lru_cache(None)
def _cones():
    ss = colour.colorimetry.MSDS_CMFS["Stockman & Sharpe 2 Degree Cone Fundamentals"]
    cmf = colour.colorimetry.MSDS_CMFS["CIE 1931 2 Degree Standard Observer"]
    wl = np.arange(390, 831); S = ss.align(colour.SpectralShape(390, 830, 1)).values; C = cmf.align(colour.SpectralShape(390, 830, 1)).values
    X2L = np.linalg.lstsq(C, S, rcond=None)[0].T          # LMS = X2L @ XYZ (fit of SS fundamentals to CIE 1931 CMFs)
    return wl, S, X2L
def _anchor(nm): wl, S, _ = _cones(); return S[int(nm) - 390]

@lru_cache(None)
def _m2_full(kind, shift_nm=0.0):
    """3x3 dichromat matrix on linear sRGB (full severity)"""
    wl, S, X2L = _cones(); R2L = X2L @ SRGB2XYZ; L2R = np.linalg.inv(R2L)
    W = R2L @ np.ones(3)                                  # D65 white in LMS (neutral axis)
    if kind == "tritan": a1, a2, miss, sep = _anchor(485 + shift_nm), _anchor(660 + shift_nm), 2, np.array([1., 0, 0])
    else: a1, a2, miss, sep = _anchor(475 + shift_nm), _anchor(575 + shift_nm), (0 if kind == "protan" else 1), np.array([0., 0, 1])
    nsep = np.cross(W, sep)
    def plane(a):
        n = np.cross(W, a); P = np.eye(3); o = [i for i in range(3) if i != miss]
        P[miss, :] = 0; P[miss, o[0]] = -n[o[0]] / n[miss]; P[miss, o[1]] = -n[o[1]] / n[miss]; return P
    P1, P2 = plane(a1), plane(a2); s_a2 = np.sign(nsep @ a2) or 1.0
    return R2L, L2R, P1, P2, nsep, s_a2

def m2_apply(rgb_lin, kind, sev, shift_nm=0.0):
    """rgb_lin (...,3) linear sRGB -> simulated linear sRGB"""
    if sev <= 0: return np.asarray(rgb_lin, float)
    R2L, L2R, P1, P2, nsep, s2 = _m2_full(kind, float(shift_nm))
    lms = np.asarray(rgb_lin, float) @ R2L.T
    use2 = (lms @ nsep) * s2 >= 0
    proj = np.where(use2[..., None], lms @ P2.T, lms @ P1.T)
    out = ((1 - sev) * lms + sev * proj) @ L2R.T
    return np.clip(out, 0, 1)

def m1_apply(rgb_lin, kind, sev):
    return np.clip(np.asarray(rgb_lin, float) @ m1_matrix(kind, sev).T, 0, 1)

class Obs:
    """an evaluation observer: model 'M1' or 'M2'; shift_nm only affects M2 (population)"""
    def __init__(s, model, kind, sev, shift_nm=0.0): s.model, s.kind, s.sev, s.shift = model, kind, float(sev), float(shift_nm)
    def __call__(s, rgb_lin): return m1_apply(rgb_lin, s.kind, s.sev) if s.model == "M1" else m2_apply(rgb_lin, s.kind, s.sev, s.shift)
    def __repr__(s): return f"{s.model}:{s.kind}{s.sev:g}"

def population(n=200, seed=20261203):
    """synthetic observers: type uniform, severity U(0.2,1), cone-shift U(-1,1) -> anchor wavelength shift of +-5 nm in the M2 projection
    (a documented stand-in for anomalous-cone peak shift) and severity jitter via the observer's own severity. Nearest grid observer
    (severity in {0.3,0.5,0.7,1.0}) is what the corrector is run at."""
    rng = np.random.default_rng(seed); out = []
    grid = np.array([0.3, 0.5, 0.7, 1.0])
    for i in range(n):
        kind = ["protan", "deutan", "tritan"][rng.integers(3)]; sev = float(rng.uniform(0.2, 1.0)); sh = float(rng.uniform(-1, 1)) * 5.0
        out.append(dict(id=i, kind=kind, severity=round(sev, 4), shift_nm=round(sh, 3), grid=float(grid[np.abs(grid - sev).argmin()])))
    return out
