"""V5 capture validation with the V5 harness mask validator (maskval), id flip applied (D27 format: ids.npy bottom-up). Camera = the manifest camera of that capture (viewer orbit model), not the legacy 6-camera orbit.
validate_cell(...) writes data/validation/<scene>__<kind><sev>__<variant>.json; gate(...) raises unless every camera passed (maskval.require_valid)."""
import sys, json, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "docs/final_eval_v5/harness"))
import maskval as mv, maskval_v5b as mvb   # D34: lit-scene variant (check b dropped); mv still supplies camera_for/require_valid
D5 = ROOT / "docs/final_eval_v5"
def manifest_cam(src, scene, ci):
    return list(json.load(open(pathlib.Path(src) / scene / "manifest.json"))["cameras"].values())[ci]
def cam_dict(c, size):
    t = np.array(c["target"], float); az = np.radians(c["azimuth_deg"]); el = np.radians(c["elevation_deg"]); r = float(c["radius"])
    pos = t + r * np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)]); asp = size[0] / size[1]
    fov = 45.0 if asp >= 1.45 else min(90.0, float(np.degrees(2 * np.arctan(np.tan(np.radians(22.5)) * 1.45 / asp))))   # fitFov, SAFE_ASPECT 1.45 (as maskval.camera_for)
    return dict(pos=pos.tolist(), target=t.tolist(), fov=fov, size=list(size))
def vfile(scene, kind, sev, variant, root=D5): return pathlib.Path(root) / "data" / "validation" / f"{scene}__{kind}{sev:g}__{variant}.json"
def validate_cell(scene, kind, sev, variant, capdir=None, src=None, root=D5):
    capdir = pathlib.Path(capdir or root / "data/captures"); src = pathlib.Path(src or root / "scenes/out"); glb = src / scene / "scene.glb"; reps = []
    for ci in range(3):
        d = capdir / scene / f"{kind}{float(sev)}" / variant / f"cam{ci}"
        if not (d / "ids.npy").exists(): reps.append(dict(capture=str(d), **{"pass": False}, reasons=["missing_capture"])); continue
        size = list(np.load(d / "ids.npy").shape[::-1]); cd = cam_dict(manifest_cam(src, scene, ci), size); orig = mv.camera_for
        mv.camera_for = lambda sc, az, sz, cam=None, _c=cd: _c
        try: reps.append(mvb.validate_capture(d, glb, flip_ids=True))
        finally: mv.camera_for = orig
    f = vfile(scene, kind, sev, variant, root); f.parent.mkdir(parents=True, exist_ok=True)
    json.dump(dict(scene=scene, kind=kind, sev=sev, variant=variant, passed=all(r["pass"] for r in reps), reports=reps), open(f, "w"), indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o)); return reps
def gate(scene, kind, sev, variant, capdir=None, root=D5):
    """require_valid for each cam of a stored validation; raises if missing or failed."""
    capdir = pathlib.Path(capdir or root / "data/captures"); f = vfile(scene, kind, sev, variant, root)
    if not f.exists(): raise RuntimeError(f"no validation record {f}")
    reps = json.load(open(f))["reports"]
    for ci in range(3): mv.require_valid(reps, capdir / scene / f"{kind}{float(sev)}" / variant / f"cam{ci}")
    return True
