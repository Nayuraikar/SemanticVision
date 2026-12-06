"""Phase B recolouring baselines, from the papers (status of each in ../RELATED_WORK.md).
KUHN08  Kuhn, Oliveira, Fernandes 2008: step 2 (mass-spring on the quantised palette), palette = object median colours of the view, no quantisation/reconstruction needed.
        As in the paper: CIE Lab, dichromat plane through the L axis at angle theta (p -11.48, d -8.11, t 46.37 deg), Mtheta = rotation of (a,b) by -(fig. angle),
        mass m_i = 1/||q_i - D q_i|| (|a'|), complete graph k_ij = 1, rest length = Lab distance, force F_i = sum k(1 - l/l')(p_j - p_i) (eq. 2), Verlet (eq. 3),
        b* sign switch tau = 15 (eq. 7), 500 iterations, luminance preserved (1-D motion along b*), back-rotation (eq. 5).
        NOT in the paper (fixed once, a priori, never tuned): Verlet time step DT=0.05, velocity damping 0.9, initial velocity 0. Colours leaving sRGB are clipped (rate logged).
MO10    Machado and Oliveira 2010: image-level, Gaussian pairing (sigma^2 = 2 min(w,h), offsets N(0,(2/pi) sigma^2), pairs fixed per sequence), contrast loss
        l = (||ci-cj|| - ||ci'-cj'||)/||ci-cj|| with c' the projection on the dichromat plane, w_i = l * (ci - cj) on the a*b* plane, v_ab = principal eigenvector of M^T M with b* = 1,
        projection on the (L*, v_ab) plane, rotation to the dichromat plane, v_ab sense continuity (flip when it points away from the previous frame's v_ab). Dichromat model only.
DALT_ER error redistribution daltonisation on pixels (protan, deutan only): err = x - sim_V99(x); x + err @ SHIFT, SHIFT as in common implementations (NOT given in Fidaner et al. 2005)."""
import numpy as np, colour, warnings
warnings.filterwarnings("ignore")
from colours import lab, xyz
import sims_v3 as S
THETA_FIG = {"protan": -11.48, "deutan": -8.11, "tritan": 46.37}            # angles of the planes in the paper's Fig. 2
MTHETA = {k: np.radians(v) for k, v in THETA_FIG.items()}   # sign fixed against the simulated gamut (tests/check_plane_sign in logs/B_plane_sign.log): the plane direction in a*b* is (sin phi, cos phi), phi = angle of Fig. 2; the paper's Appendix A handedness convention is opposite to rot() here
D65 = colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]
SRGB2XYZ = colour.models.RGB_COLOURSPACES["sRGB"].matrix_RGB_to_XYZ; XYZ2SRGB = np.linalg.inv(SRGB2XYZ)
def lab_to_lin(L): return colour.XYZ_to_RGB(colour.Lab_to_XYZ(L, D65), "sRGB", apply_cctf_encoding=False, illuminant=D65, chromatic_adaptation_transform=None) if False else colour.Lab_to_XYZ(L, D65) @ XYZ2SRGB.T
def rot(ab, th): c, s = np.cos(th), np.sin(th); return np.stack([ab[..., 0] * c - ab[..., 1] * s, ab[..., 0] * s + ab[..., 1] * c], -1)
DT, DAMP, TAU, ITERS = 0.05, 0.9, 15.0, 500
def kuhn08(medA, vis, kind, return_info=False):
    """medA (n,3) linear sRGB object colours, vis: indices of objects in the palette; returns (n,3) with the palette recoloured"""
    q = lab(medA[vis]); th = MTHETA[kind]; n = len(vis); qr = q.copy(); qr[:, 1:] = rot(q[:, 1:], th)    # rotated: a' (distance to plane), b'
    dist = np.abs(qr[:, 1])                                                                              # ||q - D q||
    m = 1.0 / np.maximum(dist, 1e-9); fixed = dist < 1e-6
    b = qr[:, 2].copy()
    flip = (qr[:, 1] > 0) & (dist > TAU); b[flip] = -b[flip]                                            # eq. 7
    Lq = q[:, 0]; rest = np.linalg.norm(q[:, None] - q[None], axis=2)
    cur, prev = b.copy(), b.copy()
    for _ in range(ITERS):
        d = np.sqrt((Lq[:, None] - Lq[None]) ** 2 + (cur[:, None] - cur[None]) ** 2); np.fill_diagonal(d, 1.0)
        f = (1.0 - rest / np.maximum(d, 1e-9)); np.fill_diagonal(f, 0.0)
        F = (f * (cur[None] - cur[:, None])).sum(1)                                                     # b* component of eq. 2 (k = 1)
        F[fixed] = 0.0
        new = F / m * DT ** 2 + cur + (cur - prev) * DAMP                                               # eq. 3 with velocity damping
        prev, cur = cur, new
    t = np.stack([Lq, np.zeros(n), cur], -1); ab = rot(np.stack([np.zeros(n), cur], -1), -th)           # eq. 5: inverse rotation
    t[:, 1:] = ab; lin = lab_to_lin(t); clipped = float(((lin < -1e-6) | (lin > 1 + 1e-6)).any(1).mean()); out = medA.copy(); out[vis] = np.clip(lin, 0, 1)
    return (out, dict(clipped=clipped)) if return_info else out
def mo10_direction(img, kind, seed, pairs=None):
    """returns v_ab (unit, b>=0 convention before continuity), pairs"""
    H, W = img.shape[:2]; L = lab(img.reshape(-1, 3)).reshape(H, W, 3); th = MTHETA[kind]; rng = np.random.default_rng(seed)
    if pairs is None:
        sig2 = 2.0 * min(H, W); sd = np.sqrt(2 / np.pi * sig2); dy = np.rint(rng.normal(0, sd, (H, W))).astype(int); dx = np.rint(rng.normal(0, sd, (H, W))).astype(int)
        yy, xx = np.indices((H, W)); pairs = (np.clip(yy + dy, 0, H - 1), np.clip(xx + dx, 0, W - 1))
    cj = L[pairs]; ci = L; ci_p = ci.copy(); cj_p = cj.copy()
    ci_p[..., 1:] = _proj(ci[..., 1:], th); cj_p[..., 1:] = _proj(cj[..., 1:], th)                       # perceived (projected on the dichromat plane)
    dn = np.linalg.norm(ci - cj, axis=-1); dp = np.linalg.norm(ci_p - cj_p, axis=-1); loss = (dn - dp) / np.maximum(dn, 1e-6); loss[dn < 1e-6] = 0
    w = loss[..., None] * (ci - cj)[..., 1:]; M = w.reshape(-1, 2); ev, V = np.linalg.eigh(M.T @ M); v = V[:, np.argmax(np.abs(ev))]
    if abs(v[1]) > 1e-9: v = v / v[1]                                                                    # b* = 1, solve for a*
    else: v = np.array([1.0, 0.0])
    return v / np.linalg.norm(v), pairs
def _proj(ab, th):
    r = rot(ab, th); r[..., 0] = 0.0; return rot(r, -th)                                                # orthographic projection onto the dichromat plane (D)
def mo10(img, kind, prev_v=None, seed=0, pairs=None):
    v, pairs = mo10_direction(img, kind, seed, pairs)
    if prev_v is not None and float(np.dot(v, prev_v)) < 0: v = -v                                       # temporal sense continuity
    H, W = img.shape[:2]; L = lab(img.reshape(-1, 3)); th = MTHETA[kind]
    s = L[:, 1] * v[0] + L[:, 2] * v[1]; u = rot(np.array([[0.0, 1.0]]), -th)[0]                         # direction of the dichromat plane in a*b*
    out = np.stack([L[:, 0], s * u[0], s * u[1]], -1)
    return np.clip(lab_to_lin(out), 0, 1).reshape(H, W, 3), v, pairs
SHIFT = np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]])
def dalt_er(img, kind, sev):
    if kind == "tritan": return None
    x = img; s = S.s_vie(x, kind, sev); return np.clip(x + (x - s) @ SHIFT.T, 0, 1)
