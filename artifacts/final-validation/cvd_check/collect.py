"""CVD check collector (read-only on the app). Resume-safe: one JSON per case in raw/.
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python artifacts/final-validation/cvd_check/collect.py [phase]
phase 1 = deutan .5/.7 (+road), 2 = deutan 0/.3/1, 3 = protan+tritan. Needs scripts/start.sh running."""
import sys, json, time, pathlib, io
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts"))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent; RAW = HERE / "raw"; RAW.mkdir(exist_ok=True)
MODES = {"shipped": {}, "measurement": {"realistic": False, "originalGeometry": True}}
SHOT_SEV = {0.0, 0.5, 0.7}

def cases(phase):
    out = []
    def add(scene, kind, sev, scope):
        for mode in MODES: out.append((mode, scene, kind, sev, scope))
    if phase == 1:
        for sev in (0.5, 0.7):
            for sc in ("test", "city_street"): add(sc, "deutan", sev, "whole")
        add("road", "deutan", 0.7, "medium"); add("road", "deutan", 0.7, "whole"); add("road", "deutan", 0.5, "whole")
    if phase == 2:
        for sev in (0.0, 0.3, 1.0):
            for sc in ("test", "city_street"): add(sc, "deutan", sev, "whole")
    if phase == 3:
        for kind in ("protan", "tritan"):
            for sev in (0.0, 0.3, 0.5, 0.7, 1.0):
                for sc in ("test", "city_street"): add(sc, kind, sev, "whole")
    if phase == 4:
        for kind in ('deutan', 'protan', 'tritan'):
            for sc in ('test', 'city_street'): add(sc, kind, 0.0, 'whole')
    return out

def name(c): return "{}_{}_{}_{}_{}".format(c[0], c[1], c[2], c[3], c[4])

def settle(page, sev):
    if sev == 0: page.get_by_test_id("no-correction-chip").wait_for(timeout=60000); page.wait_for_timeout(2500); return
    t0 = time.time()
    while time.time() - t0 < 240:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(5000)

JS = """() => { const L = window.__live; return {
  cvd: L.cvd, rendered: L.rendered, panes: L.panes, boxes: L.boxes,
  labels: Object.fromEntries(Object.entries(L.labels).map(([k,v]) => [k, {class: v.class, role: v.role, state: v.state, noun: v.noun, source: v.source}])),
  pairs: L.pairs ? {counts: L.pairs.counts, changed: L.pairs.changed, worsened: L.pairs.worsened, rows: L.pairs.rows} : null,
  cues: L.cues.length, mode: L.mode, observer: L.observer, standIn: L.standIn, rollbacks: L.rollbacks, retry: L.retry,
  coverage: L.coverage, tags: L.tags, frames: L.frames }; }"""

def open_case(page, scene):
    if scene == "road":
        open_scene(page, "road", timeout=300000)
    else:
        page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").first.wait_for(timeout=60000)
        page.evaluate("() => { delete window.__live; }")
        page.get_by_test_id("card-example").filter(has_text=scene).click()
        page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
        page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)

def run(phase):
    todo = [c for c in cases(phase) if not (RAW / (name(c) + ".json")).exists()]
    print(len(todo), "cases", flush=True)
    with sync_playwright() as pw:
        cur = None; ctx = page = None
        for c in todo:
            mode, scene, kind, sev, scope = c
            try:
                if cur != mode:
                    if ctx: ctx.close()
                    ctx, page = launch(pw, "cvdcheck_" + mode)
                    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
                    cur = mode; page.goto(WEB)
                prefs = {"v": STORED_V, "correct": scope, **MODES[mode]}
                page.goto(WEB); page.evaluate("([p]) => { localStorage.setItem('sv.dev','1'); localStorage.setItem('sv.prefs', JSON.stringify(p)); }", [prefs]); page.reload()
                set_observer_ui(page, kind, sev)
                open_case(page, scene); to_experience(page); settle(page, sev)
                st = page.evaluate(JS); st["case"] = dict(mode=mode, scene=scene, kind=kind, severity=sev, scope=scope)
                st["prefs_seen"] = page.evaluate("() => JSON.parse(localStorage.getItem('sv.prefs')||'{}')")
                if sev in SHOT_SEV:
                    page.screenshot(path=str(HERE / (name(c) + "_full.png")))
                    A, B, C, D = pane_crops(page)
                    for t, a in zip("ABCD", (A, B, C, D)): Image.fromarray(a.astype(np.uint8)).save(HERE / f"{name(c)}_{t}.png")
                    st["pane_crop_medians"] = [[float(np.median(a[..., k])) for k in range(3)] for a in (A, B, C, D)]
                json.dump(st, open(RAW / (name(c) + ".json"), "w"), default=str)
                print("ok", name(c), (st["pairs"] or {}).get("counts"), flush=True)
            except Exception as e:
                print("FAIL", name(c), repr(e)[:300], flush=True)
                try: page.screenshot(path=str(HERE / (name(c) + "_FAIL.png")))
                except Exception: pass
        if ctx: ctx.close()

STORED_V = 4
if __name__ == "__main__": run(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
