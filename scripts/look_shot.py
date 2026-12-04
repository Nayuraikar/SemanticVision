"""One screenshot of the Original panel (deutan 0.7, realistic on). Usage: look_shot.py <scene> [suffix]
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/look_shot.py road"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
sc = sys.argv[1]; suf = sys.argv[2] if len(sys.argv) > 2 else "new"; dbg = len(sys.argv) > 3
D = OUT / "look"; D.mkdir(exist_ok=True)
with sync_playwright() as pw:
    ctx, page = launch(pw, "lookshot"); ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.set_viewport_size({"width": 2200, "height": 1100}); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }")
    set_observer_ui(page, "deutan", 0.7)
    page.evaluate("() => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, realistic: true, originalGeometry: false }))"); page.reload()
    open_scene(page, sc); to_experience(page)
    page.wait_for_function("() => window.__live.reply", timeout=240000, polling=500); page.wait_for_timeout(5000)
    st = live(page); box = page.locator(".lv-canvas").bounding_box(); p = st["panes"][0]
    page.add_style_tag(content=".lv-overlay,.lv-status,.lv-guide,.lv-prompt,.lv-used{visibility:hidden}"); page.wait_for_timeout(400)
    if len(sys.argv) > 4:
        dx, dy = int(sys.argv[3]), int(sys.argv[4]); cx, cy = box["x"] + p["x"] + p["w"] / 2, box["y"] + p["y"] + p["h"] / 2
        page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + dx, cy + dy, steps=12); page.mouse.up(); page.wait_for_timeout(1500)
    out = D / f"{sc}_{suf}.png"
    page.screenshot(path=str(out), clip=dict(x=box["x"]+p["x"], y=box["y"]+p["y"], width=p["w"], height=p["h"]))
    print(out); ctx.close()
