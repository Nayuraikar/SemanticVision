"""Cells (scene x camera x observer x variant): load captured images, id masks, per-object colours, tier, naturalness class, pairs."""
import json, re, pathlib, numpy as np
from PIL import Image
from scipy import ndimage
from colours import *
ROOT = pathlib.Path(__file__).resolve().parents[1]; DATA = ROOT / "eval" / "data"
MIN_OBJ_PX = 30  # an object is "visible" for metrics when >= 30 eroded pixels (the app uses 4; stricter here, fixed now)
# eval-side port of the app's tier rule (viewer/src/live/paletteCorrectorEnhanced.ts isTier1): role-based, plus emergency class words
EMERGENCY = re.compile(r"fire|extinguisher|alarm|emergency|siren|ambulance|police|defibrillator|first.?aid|sign|signal|traffic.?light|brake", re.I)
VEG = re.compile(r"plant|tree|grass|bush|hedge|foliage|leaf|leaves|shrub|lawn|flower|vegetation|palm", re.I)
LIGHT = re.compile(r"sky|road|asphalt|street|ground|floor|pavement|sidewalk|walkway|wall|building|roof|ceiling|house|facade|terrain|soil|concrete|platform", re.I)

def tier1(lab): return lab.get("role") in ("status_indicator", "wayfinding") or bool(EMERGENCY.search(lab.get("class", "") + " " + lab.get("noun", "")))
def nat_class(lab):
    c = lab.get("class", "") + " " + lab.get("noun", "")
    return "veg" if VEG.search(c) else "light" if (LIGHT.search(c) or lab.get("role") == "surface_path") else "free"

def cell_dir(scene, kind, sev, variant, cam): return DATA / scene / f"{kind}{sev:g}" / variant / f"cam{cam}"

def medians(img_lin, ids, n):
    """eroded (3x3 whole-neighbourhood) per-object median linear colour. returns (n,3) NaN where < MIN_OBJ_PX, and pixel counts"""
    same = np.ones(ids.shape, bool); P = np.pad(ids, 1, mode="edge")
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): same &= P[1 + dy:P.shape[0] - 1 + dy, 1 + dx:P.shape[1] - 1 + dx] == ids
    e = np.where(same, ids, 0); out = np.full((n, 3), np.nan); cnt = np.zeros(n, int)
    flat = e.ravel(); order = np.argsort(flat, kind="stable"); sf = flat[order]; bounds = np.searchsorted(sf, np.arange(1, n + 2))
    px = img_lin.reshape(-1, 3)
    for k in range(1, n + 1):
        sl = order[bounds[k - 1]:bounds[k]]; cnt[k - 1] = len(sl)
        if len(sl) >= MIN_OBJ_PX: out[k - 1] = np.median(px[sl], axis=0)
    return out, cnt, e

class Cell:
    def __init__(s, scene, kind, sev, variant, cam, base_variant="enhanced"):
        s.scene, s.kind, s.sev, s.variant, s.cam = scene, kind, float(sev), variant, cam
        d = cell_dir(scene, kind, sev, variant, cam); s.dir = d
        s.meta = json.loads((d / "meta.json").read_text()); s.names = json.loads((d / "names.json").read_text())
        s.ids = np.load(d / "ids.npy"); s.A = lin(np.array(Image.open(d / "A.png").convert("RGB")))
        s.D = lin(np.array(Image.open(d / "D.png").convert("RGB")))
        n = len(s.names); s.medA, s.cnt, s.eroded = medians(s.A, s.ids, n); s.medD, _, _ = medians(s.D, s.ids, n)
        s.vis = np.where(~np.isnan(s.medA[:, 0]))[0]   # indices (0-based into names) of visible objects
        s.labels = [s.meta["labels"].get(nm, {}) for nm in s.names]
        s.tier1 = np.array([tier1(l) for l in s.labels]); s.nat = np.array([nat_class(l) for l in s.labels])
        s.cls = [l.get("class", l.get("noun", "?")) for l in s.labels]
        s.state = [l.get("state") for l in s.labels]
    def recoloured(s, new_med):
        """image from per-object target median colours (n,3): A pixels scaled per channel by new/old median (keeps shading); NaN = unchanged"""
        out = s.A.copy(); idx = s.ids.astype(int) - 1; ok = (idx >= 0)
        ratio = np.ones((len(s.names), 3))
        for k in s.vis:
            if not np.isnan(new_med[k, 0]): ratio[k] = new_med[k] / np.maximum(s.medA[k], 1e-4)
        out[ok] = np.clip(out[ok] * ratio[idx[ok]], 0, 1)
        return out

def available(scene, kind, sev, variant):
    d = DATA / scene / f"{kind}{sev:g}" / variant
    return sorted(int(p.name[3:]) for p in d.glob("cam*") if (p / "meta.json").exists()) if d.exists() else []

def pairs_near(cell, frac=0.25):
    """candidate object pairs: both visible and (touching in the id buffer OR centroids within frac x image diagonal)"""
    H, W = cell.ids.shape; diag = np.hypot(H, W); vis = cell.vis
    cy = {}; 
    ys, xs = np.indices(cell.ids.shape)
    cent = {}
    flat = cell.eroded.ravel()
    for k in vis:
        m = cell.eroded == k + 1; cent[k] = (ys[m].mean(), xs[m].mean())
    # touching: id differs between 4-neighbours
    t = set()
    a, b = cell.ids[:, :-1], cell.ids[:, 1:]; msk = (a != b) & (a > 0) & (b > 0)
    t |= set(zip(np.minimum(a[msk], b[msk]).tolist(), np.maximum(a[msk], b[msk]).tolist()))
    a, b = cell.ids[:-1, :], cell.ids[1:, :]; msk = (a != b) & (a > 0) & (b > 0)
    t |= set(zip(np.minimum(a[msk], b[msk]).tolist(), np.maximum(a[msk], b[msk]).tolist()))
    vs = set(vis.tolist()); out = []
    for i in vis:
        for j in vis:
            if j <= i: continue
            touch = (i + 1, j + 1) in t
            if touch or np.hypot(cent[i][0] - cent[j][0], cent[i][1] - cent[j][1]) <= frac * diag: out.append((int(i), int(j), touch))
    return out
