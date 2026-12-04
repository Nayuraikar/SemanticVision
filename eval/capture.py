"""Phase 1/2 capture: per scene x observer x variant, six fixed cameras. Saves A (original) and D (corrected, no simulation) as
lossless sRGB8 PNG, the exact GPU object-id buffer (ids.npy, uint16, 0 = background; names.json maps id-1 -> object id),
and meta.json (labels, key-pair report, cues, timing). B and C are simulated offline (eval/observers.py), not screenshots.
Masks: id-buffer from ThreePanels.readLevels (same camera/size as A and D), not projected bounds.
usage: capture.py scene kind sev variant   (variant: standard|enhanced|shipped-enhanced|shipped-standard)"""
import sys, json, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwlib import *
from PIL import Image
from playwright.sync_api import sync_playwright
DATA = ROOT / "eval" / "data"
CAMS = [0, 60, 120, 180, 240, 300]
LIB = {"road", "industrial", "railway", "hospital", "airport", "supermarket"}
EXAMPLE = {"city_street": "city_street", "test": "test"}

def srgb8(x):
    x = np.clip(x, 0, 1)
    return (np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055) * 255 + 0.5).astype(np.uint8)

def settle_cam(page, sev, timeout=400):
    t0 = time.time(); f0 = live(page)["frames"]
    page.wait_for_function("f => window.__live.frames > f + 5", arg=f0, timeout=60000)
    if sev == 0:
        page.wait_for_timeout(1500); return time.time() - t0
    quiet = 0
    while time.time() - t0 < timeout and quiet < 5:
        busy = page.get_by_test_id("correcting-chip").count() > 0 or not live(page)["reply"]
        quiet = 0 if busy else quiet + 1
        page.wait_for_timeout(400)
    page.wait_for_timeout(1500)
    return time.time() - t0

def run(scene, kind, sev, variant, cams=CAMS, force=False):
    shipped = variant.startswith("shipped-"); var = variant.split("-")[-1]
    out = DATA / scene / f"{kind}{sev}" / variant
    if not force and all((out / f"cam{c}" / "meta.json").exists() for c in cams): return "cached"
    with sync_playwright() as pw:
        ctx, page = launch(pw, f"cap_{scene}")
        errs = []; page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        set_prefs(page, var, shipped); set_observer_ui(page, kind, sev); set_prefs(page, var, shipped)
        t0 = time.time()
        if scene in LIB: open_scene(page, scene)
        else: open_example(page, EXAMPLE[scene])
        to_experience(page); open_s = time.time() - t0
        for c in cams:
            d = out / f"cam{c}"; d.mkdir(parents=True, exist_ok=True)
            set_camera(page, c); wait = settle_cam(page, sev)
            L = read_levels(page); st = live(page)
            Image.fromarray(srgb8(L["before"])).save(d / "A.png"); Image.fromarray(srgb8(L["after"])).save(d / "D.png")
            np.save(d / "ids.npy", L["ids"]); (d / "names.json").write_text(json.dumps(L["names"]))
            pairs = st["pairs"] or {}
            meta = dict(scene=scene, kind=kind, severity=sev, variant=variant, camera=c, size=[L["w"], L["h"]], solve_wait_s=round(wait, 2), open_s=round(open_s, 1),
                        prefs=page.evaluate("() => JSON.parse(localStorage.getItem('sv.prefs'))"), observer=st["observer"], cvd=st["cvd"], activity=st["activity"], step=st["step"],
                        labels=st["labels"], pairs=pairs, cues=st["cues"], tags=st["tags"], coverage=st["coverage"], rollbacks=st["rollbacks"], reply=st["reply"], boxes=st["boxes"],
                        console_errors=errs[-5:], ts=time.strftime("%Y-%m-%dT%H:%M:%S"))
            (d / "meta.json").write_text(json.dumps(meta, default=str))
        ctx.close()
    return "ok"

if __name__ == "__main__":
    scene, kind, sev, variant = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
    cams = [int(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 else CAMS
    print(scene, kind, sev, variant, run(scene, kind, sev, variant, cams), flush=True)
