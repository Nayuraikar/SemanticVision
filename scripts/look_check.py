"""Object ids and colours/emissive of every registered mesh: look on vs off (original geometry). Usage: look_check.py <scene>...
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/look_check.py road industrial hospital railway"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
SNAP = """() => { const out = {}; for (const [id, m] of window.__sim.scene.meshes) { const mat = m.material; out[id] = [mat.color.getHexString(), mat.emissive.getHexString(), +mat.emissiveIntensity.toFixed(4), m.name]; } return out; }"""
with sync_playwright() as pw:
    ctx, page = launch(pw, "lookcheck"); ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }")
    set_observer_ui(page, "deutan", 0.7)
    for sc in sys.argv[1:]:
        S = {}
        for mode in (True, False):
            page.evaluate("p => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, realistic: true, originalGeometry: p }))", mode); page.reload()
            open_scene(page, sc); to_experience(page); page.wait_for_timeout(1500); S[mode] = page.evaluate(SNAP)
        a, b = S[True], S[False]
        dyn = lambda k: k.startswith(("veh", "ped"))
        ka = {k for k in a if not dyn(k)}; kb = {k for k in b if not dyn(k)}
        bad = [k for k in ka & kb if a[k] != b[k]]
        print(sc, "objects", len(a), len(b), "static ids equal", ka == kb, "missing", sorted(ka ^ kb)[:5], "colour/emissive/name diffs", len(bad), bad[:5], flush=True)
    ctx.close()
