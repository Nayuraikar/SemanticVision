"""PREREG_V3_3_EXT 2.2: builds examples/v3ext_virtualcity/ (scene.glb symlink, manifest.json, labels.json) by rule; no manual choice.
labels.json: every mesh id the app's own loader makes -> {"class": "uncertain", "role": "neutral"}. usage: gen_ext_labels.py"""
import sys, json, pathlib, os, glob, hashlib
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval"))
import pwlib
from playwright.sync_api import sync_playwright
SRC = ROOT / "docs/final_eval_v3/external_scenes/VirtualCity/glTF-Binary/VirtualCity.glb"
D = ROOT / "examples" / "v3ext_virtualcity"; SLUG = D.name
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]
MANIFEST = {"file": "scene.glb", "units": "metres", "title": "Virtual City (external, EXPLORATORY-EXTERNAL)", "description": "Khronos glTF-Sample-Assets VirtualCity, labelled uncertain by rule"}
D.mkdir(exist_ok=True)
if not (D / "scene.glb").is_symlink(): os.symlink(SRC, D / "scene.glb")
(D / "manifest.json").write_text(json.dumps(MANIFEST, indent=1))
(D / "labels.json").write_text("{}")   # bootstrap: empty = no authored entries
with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / "ext_labels"), executable_path=EXE, args=pwlib.GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page = ctx.new_page(); page.goto(pwlib.WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    pwlib.set_prefs(page, "enhanced"); pwlib.set_observer_ui(page, "deutan", 1.0); pwlib.set_prefs(page, "enhanced")   # the library needs an observer first (as eval/capture.run)
    pwlib.open_example(page, SLUG)
    ids = page.evaluate("() => [...window.__sim.scene.meshes.keys()]"); ctx.close()
labels = {i: {"class": "uncertain", "role": "neutral"} for i in ids}
(D / "labels.json").write_text(json.dumps(labels, indent=1))
print(len(ids), "meshes", len(set(ids)), "unique; labels.json sha256", hashlib.sha256((D / "labels.json").read_bytes()).hexdigest(), "manifest sha256", hashlib.sha256((D / "manifest.json").read_bytes()).hexdigest())
