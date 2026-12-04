"""Shared Playwright helpers for final validation (phases 2-7)."""
import io, time, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artifacts" / "final-validation"
WEB = "http://localhost:5173"; API = "http://localhost:8000"
GPU = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
SCENES = ["road", "industrial", "railway", "hospital"]

def launch(pw, name="f", headless=True):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), args=GPU, headless=headless, viewport={"width": 1600, "height": 950})
    return ctx, ctx.new_page()

def live(page): return page.evaluate("() => window.__live")

def set_observer_ui(page, kind, sev, k=1.0, channels=None):
    """typed-values form -> returns observer id"""
    page.goto(f"{WEB}/#/observer"); page.reload(); page.get_by_text("Set up your observer").wait_for(timeout=60000)
    page.get_by_label("type", exact=True).select_option(kind)
    page.evaluate("""([s,k]) => { for (const [lab,v] of [['severity',s],['sensitivity',k]]) {
        const el = document.querySelector(`input[aria-label=${lab}]`); if (!el) continue;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el, String(v));
        el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); } }""", [sev, k])
    if channels:
        page.evaluate("() => { document.querySelector('details').open = true; }")
        for kk, v in channels.items(): page.get_by_label(f"{kk} intensity").fill(str(v))
    old = page.evaluate("() => localStorage.getItem('sv.observer')")
    page.get_by_role("button", name="Save and continue").click()
    page.wait_for_function("o => { const v = localStorage.getItem('sv.observer'); return v && v !== o; }", arg=old, timeout=30000)
    page.wait_for_timeout(300)
    return page.evaluate("() => localStorage.getItem('sv.observer')")

def open_scene(page, scene, timeout=600000):
    page.goto(f"{WEB}/#/scenes"); page.get_by_test_id(f"card-{scene}").wait_for(timeout=60000)
    page.evaluate("() => { delete window.__live; }")
    page.get_by_test_id(f"card-{scene}").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=timeout, polling=1000)

def pane_crops(page):
    st = live(page); box = page.locator(".lv-canvas").bounding_box()
    page.add_style_tag(content=".lv-overlay,.lv-status,.lv-guide,.lv-prompt,.lv-used{visibility:hidden}")
    page.wait_for_timeout(250)
    img = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    page.evaluate("() => document.querySelector('style:last-of-type').remove()")
    out = []
    for p in st["panes"]:
        x, y = box["x"] + p["x"], box["y"] + p["y"]
        out.append(np.asarray(img.crop((int(x)+3, int(y)+3, int(x+p["w"])-3, int(y+p["h"])-3)), float))
    h, w = min(c.shape[0] for c in out), min(c.shape[1] for c in out)
    return [c[:h, :w] for c in out]
