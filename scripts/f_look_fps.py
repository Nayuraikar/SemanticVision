"""Part 2: fps per scene with the world paused (dev hooks), realistic off/on (+ extra prefs). Usage: f_look_fps.py TAG [prefs-json-extra]
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_look_fps.py before"""
import sys, json, time, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
tag = sys.argv[1]; extra = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
D = OUT / "look"; D.mkdir(exist_ok=True); F = D / f"fps_{tag}.json"; R = json.load(open(F)) if F.exists() else {}
def open_city(page):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").filter(has_text="city_street").click()
    page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def settle(page):
    t0 = time.time()
    while time.time() - t0 < 120:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(4000)
with sync_playwright() as pw:
    ctx, page = launch(pw, "lookfps"); ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }")
    set_observer_ui(page, "deutan", 0.7)
    for real in (False, True):
        page.evaluate("p => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, ...p }))", {"realistic": real, **extra}); page.reload()
        for sc in SCENES + ["city_street"]:
            t0 = time.time()
            if sc == "city_street": open_city(page)
            else: open_scene(page, sc)
            opened = round(time.time() - t0, 1); to_experience(page); settle(page)
            f0 = live(page)["frames"]; page.wait_for_timeout(8000); fps = round((live(page)["frames"] - f0) / 8, 1)
            R[f"{sc}|realistic={real}"] = dict(fps=fps, open_s=opened); print(sc, real, R[f"{sc}|realistic={real}"], flush=True)
    ctx.close()
json.dump(R, open(F, "w"), indent=1)
