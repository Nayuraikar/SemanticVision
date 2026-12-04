import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    ctx, page = launch(pw, "p6"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7)
    for mode in ("true", "false"):
        page.evaluate("m => localStorage.setItem('sv.prefs', JSON.stringify({ realistic: m === 'true' }))", mode)
        for sc in ("road", "industrial", "railway", "hospital"):
            open_scene(page, sc); to_experience(page); settle(page, .7)
            page.screenshot(path=str(OUT / "phase6" / f"{sc}_realistic_{mode}.png"))
    ctx.close()
