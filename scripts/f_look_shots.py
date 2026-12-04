"""Part 2: label stability, four panels, screenshots, original vs look, per scene. Usage: f_look_shots.py
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_look_shots.py"""
import sys, json, time, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
def open_city(page):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").filter(has_text="city_street").click()
    page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def _settle(page):
    t0 = time.time()
    while time.time() - t0 < 120:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(4000)
import numpy as np
from playwright.sync_api import sync_playwright
D = OUT / "look"; D.mkdir(exist_ok=True); F = D / "shots.json"; R = json.load(open(F)) if F.exists() else {}
SNAP = """() => { const out = {}; let decor = 0, reg = 0;
  for (const [id, m] of window.__sim.scene.meshes) { const mat = m.material; out[id] = [mat.color.getHexString(), mat.emissive.getHexString(), +mat.emissiveIntensity.toFixed(4), m.name, m.visible, m.parent && m.parent.name, JSON.stringify(m.position.toArray().map(v => +v.toFixed(4)))]; reg++; }
  window.__sim.scene.root.traverse(o => { if (o.userData && o.userData.svDecor && o.isMesh) decor++; });
  return { objects: out, registered: reg, decorMeshes: decor, labels: Object.fromEntries(Object.entries(window.__sim.labels).map(([k, v]) => [k, [v.class, v.state, v.role, (v.task_tags || []).join('|')]])) }; }"""
with sync_playwright() as pw:
    ctx, page = launch(pw, "lookshots"); ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }")
    for kind, sev in (("deutan", 0.7), ("protan", 0.7), ("deutan", 0.0)):
        set_observer_ui(page, kind, sev)
        for sc in SCENES + ["city_street"]:
            for mode in ("original", "look"):
                key = f"{sc}|{kind}{sev}|{mode}"
                if key in R: continue
                page.evaluate("p => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, realistic: false, originalGeometry: p }))", mode == "original"); page.reload()
                try:
                    t0 = time.time()
                    if sc == "city_street": open_city(page)
                    else: open_scene(page, sc)
                    to_experience(page)
                    if sev: _settle(page)
                    else: page.get_by_test_id("no-correction-chip").wait_for(timeout=60000); page.wait_for_timeout(2500)
                    
                    snap = page.evaluate(SNAP); st = live(page)
                    A, B, C, Dd = pane_crops(page); m = lambda x, y: round(float(np.abs(x - y).mean()), 2)
                    page.screenshot(path=str(D / f"{sc}_{kind}{sev}_{mode}.png"))
                    R[key] = dict(snap=snap, panes=len(st["panes"]), B_vs_A=m(B, A), C_vs_A=m(C, A), D_vs_A=m(Dd, A), chip=page.get_by_test_id("no-correction-chip").count(), seconds=round(time.time() - t0, 1))
                    print(key, {k: v for k, v in R[key].items() if k != "snap"}, "decor", snap["decorMeshes"], flush=True)
                except Exception as e:
                    R[key] = dict(error=str(e)[:300]); print("ERR", key, str(e)[:200], flush=True); page.screenshot(path=str(D / f"err_{sc}_{mode}.png"))
                json.dump(R, open(F, "w"))
    ctx.close()
