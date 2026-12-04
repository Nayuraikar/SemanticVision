"""Hard constraints for Track B (pre-reg section 3): Tier 1 unchanged; Tier 2 Oklab L change <= 0.25, hue change <= 90 deg; naturalness (veg hue band 85-175 or within 5 deg;
'light' classes hue change < 10 deg); sRGB gamut; no NaN. repair() projects a candidate Oklab colour onto the allowed set (chroma bisection for gamut).
colour-science only for colour conversion."""
import numpy as np, colour
from colours import oklab, oklab_to_lin, hue_apart
DL, HUE, VEG_HUE, LIGHT_HUE, VEG_KEEP, GREY_C, HUELESS = 0.25, 90.0, (85.0, 175.0), 10.0, 5.0, 0.08, 0.02
MARGIN_DEG = 1.0   # repair works inside the caps by 1 degree: gamut clipping of very dark colours moves Oklab hue by up to ~0.01 degree (harness bug found in round 1, see PROGRESS)
def lch(ok): c = np.hypot(ok[..., 1], ok[..., 2]); return ok[..., 0], c, (np.degrees(np.arctan2(ok[..., 2], ok[..., 1])) + 360) % 360
def ok_from(L, c, h): r = np.radians(h); return np.stack([L, c * np.cos(r), c * np.sin(r)], -1)
def in_gamut(lin, eps=1e-6): return ((lin >= -eps) & (lin <= 1 + eps)).all(-1)
def _clamp_hue(h, h0, w):
    d = ((h - h0 + 180) % 360) - 180; return (h0 + np.clip(d, -w, w)) % 360
def repair_one(ok, ok0, nat, hue_cap=HUE, dl=DL):
    """project candidate Oklab colour ok (3,) for an object with original ok0 (3,) and naturalness class nat; returns linear sRGB (3,)"""
    L0, c0, h0 = [float(v) for v in lch(ok0)]; L, c, h = [float(v) for v in lch(np.asarray(ok, float))]
    L = float(np.clip(L, max(0.02, L0 - dl), min(0.98, L0 + dl)))
    if not np.isfinite(c + h): c, h = c0, h0
    if c0 < HUELESS:
        c = min(c, GREY_C)
        if c >= HUELESS and nat == 'veg': h = float(np.clip(h, VEG_HUE[0] + 0.5, VEG_HUE[1] - 0.5))
        if c >= HUELESS and nat == 'light': c = HUELESS - 1e-3
    else:
        if nat == "light": h = float(_clamp_hue(h, h0, LIGHT_HUE - MARGIN_DEG))
        else:
            h = float(_clamp_hue(h, h0, hue_cap - MARGIN_DEG))
            if nat == "veg" and c >= HUELESS and not (VEG_HUE[0] <= h <= VEG_HUE[1]):
                hb = float(np.clip(h, VEG_HUE[0] + 0.5, VEG_HUE[1] - 0.5)); h = h0 if (hue_apart(h, h0) < VEG_KEEP or hue_apart(hb, h0) > hue_cap - MARGIN_DEG) else hb
    lo, hi = 0.0, c
    lin = oklab_to_lin(ok_from(L, c, h))
    if not in_gamut(lin):
        for _ in range(24):
            mid = (lo + hi) / 2
            if in_gamut(oklab_to_lin(ok_from(L, mid, h))): lo = mid
            else: hi = mid
        c = lo; lin = oklab_to_lin(ok_from(L, c, h))
    return np.clip(lin, 0, 1)
def violations(medA, medD, nat, tier1, vis, tol_t1=1e-6):
    """returns dict of counts over visible objects: tier1 changed (exact, object-level), naturalness violations, hue/L cap violations, NaN"""
    from colours import de00
    out = dict(tier1=0, nat=0, cap=0, nan=int(np.isnan(medD[vis]).any()), n_t2=0)
    oA, oD = oklab(medA[vis]), oklab(np.nan_to_num(medD[vis])); LA, cA, hA = lch(oA); LD, cD, hD = lch(oD)
    for q, k in enumerate(vis):
        if tier1[k]: out["tier1"] += int(np.abs(medD[k] - medA[k]).max() > tol_t1); continue
        out["n_t2"] += 1; dh = float(hue_apart(hA[q], hD[q])); moved = np.abs(medD[k] - medA[k]).max() > 1e-4
        if not moved: continue
        if abs(LD[q] - LA[q]) > DL + 1e-3 or (cA[q] >= HUELESS and cD[q] >= HUELESS and dh > HUE + 1e-3): out["cap"] += 1
        if nat[k] == "light" and cA[q] >= HUELESS and cD[q] >= HUELESS and dh >= LIGHT_HUE + 1e-3: out["nat"] += 1
        if nat[k] == "veg" and cD[q] >= HUELESS and not (VEG_HUE[0] <= hD[q] <= VEG_HUE[1]) and not (cA[q] >= HUELESS and dh < VEG_KEEP + 1e-3): out["nat"] += 1
        if not (np.all(medD[k] >= -1e-6) and np.all(medD[k] <= 1 + 1e-6)): out["cap"] += 1
    return out
