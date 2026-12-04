"""Part 1 checks for examples/city_street: examples slot, upload path, deutan/protan 0.7 + severity 0, fps (realistic off, sim paused). Needs servers.
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_city.py"""
import sys, json, time, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
import numpy as np
D = OUT / "city_street"; D.mkdir(exist_ok=True); R = {}
EX = ROOT / "examples" / "city_street"
def settle(page, sev):
    if sev == 0: page.get_by_test_id("no-correction-chip").wait_for(timeout=60000); page.wait_for_timeout(2000); return
    t0 = time.time()
    while time.time() - t0 < 240:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(6000)
def panels(page, tag):
    A, B, C, Dd = pane_crops(page)
    m = lambda x, y: round(float(np.abs(x - y).mean()), 2)
    page.screenshot(path=str(D / f"{tag}.png"))
    return dict(B_vs_A=m(B, A), C_vs_A=m(C, A), D_vs_A=m(Dd, A))
def fps(page, s=8):
    f0 = live(page)["frames"]; page.wait_for_timeout(s * 1000); return round((live(page)["frames"] - f0) / s, 1)
def four(page, kind, sev, tag):
    set_observer_ui(page, kind, sev)
    return None
with sync_playwright() as pw:
    ctx, page = launch(pw, "city"); errs = []; page.on("pageerror", lambda e: errs.append(str(e))); page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); localStorage.setItem('sv.prefs', JSON.stringify({ realistic: false, v: 4 })); }")
    set_observer_ui(page, "deutan", 0.7)
    # 1. examples slot
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").first.wait_for(timeout=60000)
    R["cards"] = page.get_by_test_id("card-example").all_inner_texts(); page.screenshot(path=str(D / "examples_library.png"))
    card = page.get_by_test_id("card-example").filter(has_text="city_street"); t0 = time.time(); card.click()
    page.get_by_test_id("example-report").wait_for(timeout=180000); R["report_s"] = round(time.time() - t0, 1); R["report"] = page.get_by_test_id("example-report").inner_text()
    page.screenshot(path=str(D / "examples_report.png"))
    page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
    R["examples_open_s"] = round(time.time() - t0, 1)
    st = live(page); R["spawn_camera"] = st["camera"]; R["meshes"] = len(st["labels"]); R["label_sources"] = {s: sum(1 for v in st["labels"].values() if v["source"] == s) for s in {v["source"] for v in st["labels"].values()}}
    R["standIn"] = st["standIn"]
    to_experience(page); settle(page, 0.7); st = live(page)
    R["examples_four"] = dict(panes=len(st["panes"]), counts=(st["pairs"] or {}).get("counts"), changed=(st["pairs"] or {}).get("changed"), cues=len(st["cues"]))
    R["fps_realistic_off_paused"] = fps(page)
    R["examples_deutan0.7"] = panels(page, "examples_deutan0.7_four_panels")
    # walk mode: choose an activity with walking? check control after switching
    R["walk"] = page.evaluate("() => ({ control: window.__live.control, hasFloor: window.__live.hasFloor })")
    page.evaluate("() => { window.__sim.setMode('walk'); }"); page.wait_for_timeout(600)
    p0 = live(page)["player"]; page.keyboard.down("w"); page.wait_for_timeout(1500); page.keyboard.up("w"); p1 = live(page)["player"]
    R["walk"].update(mode=live(page)["control"], moved=round(((p1["x"] - p0["x"]) ** 2 + (p1["z"] - p0["z"]) ** 2) ** .5, 2), start=p0)
    page.screenshot(path=str(D / "examples_walk.png"))
    json.dump(R, open(D / "results.json", "w"), indent=1, default=str)
    # protan / severity 0 (examples slot scene stays loaded: switch observer, reopen)
    for kind, sev in (("protan", 0.7), ("deutan", 0.0)):
        set_observer_ui(page, kind, sev)
        page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").filter(has_text="city_street").click()
        page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
        page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
        to_experience(page); settle(page, sev); st = live(page)
        R[f"examples_{kind}{sev}"] = dict(panes=len(st["panes"]), chip=page.get_by_test_id("no-correction-chip").count(), **panels(page, f"examples_{kind}{sev}_four_panels"),
                                          counts=(st["pairs"] or {}).get("counts"), changed=(st["pairs"] or {}).get("changed"))
    # 2. upload path
    set_observer_ui(page, "deutan", 0.7)
    page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached", timeout=60000)
    page.get_by_label("labels.json").set_input_files(str(EX / "labels.json")); t0 = time.time(); page.get_by_label("GLB file").set_input_files(str(EX / "scene.glb"))
    page.get_by_test_id("drop-glb-status").wait_for(timeout=120000); R["upload_glb_s"] = round(time.time() - t0, 1)
    page.wait_for_function("() => ['done','failed'].includes(document.querySelector('[data-testid=analysis]')?.dataset.state)", timeout=300000)
    R["upload_analysis_s"] = round(time.time() - t0, 1); R["upload_labels_zone"] = page.get_by_test_id("drop-labels").inner_text()
    page.screenshot(path=str(D / "upload_loaded.png"))
    page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
    to_experience(page); settle(page, 0.7); st = live(page)
    R["upload_four"] = dict(panes=len(st["panes"]), counts=(st["pairs"] or {}).get("counts"), changed=(st["pairs"] or {}).get("changed"), sources={s: sum(1 for v in st["labels"].values() if v["source"] == s) for s in {v["source"] for v in st["labels"].values()}}, **panels(page, "upload_deutan0.7_four_panels"))
    R["page_errors"] = errs[:10]
    json.dump(R, open(D / "results.json", "w"), indent=1, default=str); print(json.dumps(R, indent=1, default=str)); ctx.close()
