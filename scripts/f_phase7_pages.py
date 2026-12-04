import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    ctx, page = launch(pw, "p7"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7)
    for name in ("pagp", "sim/road"):
        page.goto(f"{WEB}/#/{name}"); page.wait_for_timeout(6000)
        page.screenshot(path=str(OUT / f"page_{name.replace("/", "_")}.png")); txt = page.inner_text("body")
        print(name, "PROVISIONAL" in txt.upper(), txt[:300].replace("\n", " | "))
    ctx.close()
