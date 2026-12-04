"""fps in headless Chromium (Metal): frames per second of the live loop per scene, realistic on/off. Needs servers."""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
res = {}
with sync_playwright() as pw:
    ctx, page = launch(pw, "fps"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7)
    for mode in ("true", "false"):
        page.evaluate("m => { const p = JSON.parse(localStorage.getItem('sv.prefs')||'{}'); p.realistic = m === 'true'; localStorage.setItem('sv.prefs', JSON.stringify(p)); }", mode)
        for sc in SCENES:
            open_scene(page, sc); to_experience(page); settle(page, .7)
            f0 = live(page)["frames"]; page.wait_for_timeout(8000); f1 = live(page)["frames"]
            res[f"{sc}|realistic={mode}"] = round((f1 - f0) / 8, 1); print(sc, mode, res[f"{sc}|realistic={mode}"], flush=True)
    ctx.close()
json.dump(res, open(OUT / "phase6_fps.json", "w"), indent=1)
