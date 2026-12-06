"""Mask validator. validate_capture(dir, scene_glb, ...) -> dict with per-check pass/fail; CLI writes per-capture JSON.
Checks: (a) orientation (colour variance inside id regions, as stored vs flipped), (b) colour of every object >= MIN_AREA px vs authored colour,
(c) registry: names.json duplicates / != GLB registry, ids outside registry, raycast-visible objects absent from the mask,
(d) CPU raycast through the in-mask pixel nearest each visible object's centroid returns that object,
(e) dense raycast agreement (extra; catches small shifts that (d) can miss).
Rule: a capture with pass=False must not enter a confirmatory run -> require_valid()."""
import sys, json, pathlib, argparse, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from glbscene import Scene, raycast
CAM = dict(rs=1.0, fov=None, elev=0.349)   # fov=None -> fitFov(45, W/H) with SAFE_ASPECT 1.45 (viewer/src/sim/view/layout.ts); radius 0.65*diag (controls.ts startOrbit); all from source, nothing fitted
P = dict(min_area=200, chroma_tol=0.25, d_tol_frac=0.0, depth_eps=0.02, a_tie=0.97, agree_min=0.85, vis_area=400, vis_missing_frac=0.10, stride=4, a_margin=1.0)
_cache = {}

def _scene(glb):
    glb = str(glb)
    if glb not in _cache: _cache[glb] = Scene(glb)
    return _cache[glb]

def camera_for(sc, az, size, cam=None):
    c = {**CAM, **(cam or {})}
    if c["fov"] is None:
        asp = size[0] / size[1]; c["fov"] = 45.0 if asp >= 1.45 else min(90.0, float(np.degrees(2 * np.arctan(np.tan(np.radians(22.5)) * 1.45 / asp))))
    base = sc.default_camera(az, c["elev"], c["fov"], size); t = np.array(base["target"])
    base["pos"] = (t + (np.array(base["pos"]) - t) * c["rs"]).tolist(); return base

def _chrom(c): c = np.asarray(c, float); return c / max(c.sum(), 1e-6)

def load_capture(d):
    d = pathlib.Path(d); r = {}
    r["A"] = np.array(Image.open(d / "A.png").convert("RGB"))
    r["ids"] = np.load(d / "ids.npy") if (d / "ids.npy").exists() else None
    r["names"] = json.load(open(d / "names.json")) if (d / "names.json").exists() else None
    r["camera"] = json.load(open(d / "camera.json")) if (d / "camera.json").exists() else None
    az = None
    if (d / "meta.json").exists(): az = json.load(open(d / "meta.json")).get("camera")
    r["az"] = az if az is not None else int(d.name.replace("cam", "")) if d.name.startswith("cam") else 0
    return r

def orient_stats(A, ids, sc, names, p=P):
    out = {}
    for fl in (False, True):
        ii = ids[::-1] if fl else ids; sds = []
        for k, nm in enumerate(names):
            m = ii == k + 1
            if m.sum() >= p["min_area"]: sds.append(A[m].astype(float).std(0).mean() / 255)
        out["flipped" if fl else "stored"] = float(np.mean(sds)) if sds else float("nan")
    return out

def validate_arrays(A, ids, names, sc, az, cam=None, p=P):
    """Core: arrays in, result dict out. ids as stored in the capture (the orientation check tells whether they match A)."""
    res = dict(checks={}, reasons=[])
    def fail(k, why, **kw): res["checks"][k] = dict(passed=False, why=why, **kw); res["reasons"].append(f"{k}:{why}")
    def ok(k, **kw): res["checks"][k] = dict(passed=True, **kw)
    if ids is None or not np.any(ids): fail("c", "mask_missing_or_empty"); res["pass"] = False; return res
    if ids.shape != A.shape[:2]: fail("c", "shape_mismatch", ids=list(ids.shape), A=list(A.shape[:2])); res["pass"] = False; return res
    H, W = ids.shape
    # (a)
    o = orient_stats(A, ids, sc, names, p)
    if not np.isfinite(o["stored"]) or not np.isfinite(o["flipped"]): fail("a", "no_evidence", **o)
    elif o["stored"] < o["flipped"] * p["a_margin"] and o["stored"] <= o["flipped"] * p["a_tie"]: ok("a", **o)
    else: o["tie_break"] = "raycast"; pend_a = o
    pend_a = locals().get("pend_a")
    # (b)
    bad, n = [], 0
    for k, nm in enumerate(names):
        m = ids == k + 1
        if m.sum() < p["min_area"] or nm not in sc.objs or sc.objs[nm]["state_dep"]: continue
        n += 1; e = float(np.abs(_chrom(A[m].astype(float).mean(0)) - _chrom(sc.objs[nm]["colour"])).sum())
        if e > p["chroma_tol"]: bad.append((nm, round(e, 3)))
    if n == 0: fail("b", "no_evidence")
    elif bad: fail("b", "colour_mismatch", n=n, bad=bad[:8], tol=p["chroma_tol"])
    else: ok("b", n=n, tol=p["chroma_tol"])
    # (c)
    cm = []
    if names is None: cm.append("names_missing")
    else:
        if len(set(names)) != len(names): cm.append("duplicate_names")
        if sorted(names) != sorted(sc.names): cm.append("registry_mismatch")
        mx = int(ids.max())
        if mx > len(names): cm.append(f"id_outside_registry({mx}>{len(names)})")
    cam_ = camera_for(sc, az, (W, H), cam); s = p["stride"]
    ys, xs = np.mgrid[0:H:s, 0:W:s]; exp = raycast(sc, cam_, xs.ravel(), ys.ravel()) + 1; sub = ids[::s, ::s].ravel()
    miss = []
    for k, nm in enumerate(sc.names):
        ea = int((exp == k + 1).sum()) * s * s
        if ea >= p["vis_area"] and int((sub == k + 1).sum()) * s * s < p["vis_missing_frac"] * ea: miss.append((nm, ea))
    if miss: cm.append("visible_objects_absent_from_mask:" + ",".join(m[0] for m in miss[:6]))
    if cm: fail("c", ";".join(cm))
    else: ok("c")
    if pend_a is not None:   # variance inconclusive or flipped better: decide by raycast agreement of stored vs flipped ids
        agf = float((exp == ids[::-1][::s, ::s].ravel()).mean()); agr = float((exp == sub).mean()); pend_a.update(agree_stored=round(agr, 4), agree_flipped=round(agf, 4))
        if agr > agf: ok("a", **pend_a)
        else: fail("a", "flipped_fits_better_or_inconclusive", **pend_a)
    # (d)
    wrong, nd = [], 0
    for k, nm in enumerate(names or []):
        m = ids == k + 1
        if m.sum() < p["min_area"]: continue
        yy, xx = np.nonzero(m); cy, cx = yy.mean(), xx.mean(); dt = ndimage.distance_transform_edt(m)[yy, xx]
        good = dt >= min(3.0, dt.max()); j = np.flatnonzero(good)[int(np.argmin(((yy - cy) ** 2 + (xx - cx) ** 2)[good]))]   # in-mask pixel nearest the centroid, >=3 px from the mask edge when possible
        hit, t = raycast(sc, cam_, xx[j:j + 1], yy[j:j + 1], with_t=True); hit = hit[0]; nd += 1
        te = raycast(sc, cam_, xx[j:j + 1], yy[j:j + 1], with_t=True, only=sc.names.index(nm))[1][0] if nm in sc.names else np.inf
        if (hit < 0 or sc.names[hit] != nm) and not (np.isfinite(te) and abs(te - t[0]) < p["depth_eps"] * max(1.0, te)): wrong.append((nm, sc.names[hit] if hit >= 0 else None))
    if nd == 0: fail("d", "no_evidence")
    elif len(wrong) > p["d_tol_frac"] * nd: fail("d", "raycast_mismatch", n=nd, wrong=wrong[:8])
    else: ok("d", n=nd)
    # (e)
    agree = float((exp == sub).mean())
    (ok if agree >= p["agree_min"] else (lambda k, **kw: fail(k, "low_dense_agreement", **kw)))("e", agree=round(agree, 4), min=p["agree_min"])
    res["pass"] = all(c["passed"] for c in res["checks"].values()); return res

def validate_capture(d, glb, flip_ids=False, cam=None, p=P):
    c = load_capture(d); sc = _scene(glb)
    ids = c["ids"][::-1] if (flip_ids and c["ids"] is not None) else c["ids"]
    r = validate_arrays(c["A"], ids, c["names"], sc, c["az"], cam or c["camera"], p); r["capture"] = str(d); r["flip_applied"] = bool(flip_ids); return r

def require_valid(report, capture):
    """Gate for confirmatory runs: raises unless `capture` is in `report` (list of results) and passed."""
    m = {r["capture"]: r for r in report}
    if str(capture) not in m: raise RuntimeError(f"capture not validated: {capture}")
    if not m[str(capture)]["pass"]: raise RuntimeError(f"capture failed mask validation {m[str(capture)]['reasons']}: {capture}")
    return True

def _glb_for(d, template):
    parts = pathlib.Path(d).parts; scene = next(x for x in parts if x.startswith("g") and x[1:].isdigit()); return template.format(scene=scene)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("captures_root"); ap.add_argument("--glb-template", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--flip-ids", action="store_true"); a = ap.parse_args()
    dirs = sorted(x.parent for x in pathlib.Path(a.captures_root).rglob("ids.npy")); out = []
    for d in dirs: out.append(validate_capture(d, _glb_for(d, a.glb_template), a.flip_ids))
    json.dump(out, open(a.out, "w"), indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))
    print(f"{sum(r['pass'] for r in out)}/{len(out)} pass (flip_ids={a.flip_ids})")
