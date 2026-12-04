"""Read-only trace: top red / top green lamp, colours + dE00 + corrector outcome. Usage: f_lamp_trace.py SCENE KIND SEV [whole]"""
import sys, json, time, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
sc, kind, sev = sys.argv[1], sys.argv[2], float(sys.argv[3]); whole = len(sys.argv) > 4
with sync_playwright() as pw:
    ctx, page = launch(pw, "trace"); ctx.add_init_script("window.__svPause = true; window.__svDt = 1/30; localStorage.setItem('sv.dev','1')")
    page.goto(WEB + "/?dev=1"); page.evaluate("() => { localStorage.clear(); }")
    if whole: page.evaluate("() => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, correct: 'whole', realistic: false }))")
    set_observer_ui(page, kind, sev); open_scene(page, sc); to_experience(page)
    t0 = time.time()
    while time.time() - t0 < 240:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(8000); st = live(page)
    json.dump(st, open(OUT / f"followup3_trace_{sc}_{kind}_{sev}{'_whole' if whole else ''}.json", "w"), default=str)
    print("keys", list(st)); print("mode", st["mode"], "path", st["path"], "counts", (st["pairs"] or {}).get("counts"), "changed", st["pairs"] and st["pairs"].get("changed"))
    ctx.close()
