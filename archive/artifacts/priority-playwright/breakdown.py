import sys, json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "scripts"))
import live_check as lc
from playwright.sync_api import sync_playwright
OUT = ROOT / "artifacts" / "priority-playwright"
with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(str(OUT / ".profile"), args=lc.GPU_ARGS, headless=True, viewport={"width": 1500, "height": 950})
    page = ctx.new_page(); lc.observer(page); lc.open_scene(page, "road"); lc.to_step(page, "experience"); page.wait_for_timeout(2000)
    st = page.evaluate("() => ({b: window.__live.boxes.slice(0,3), p: window.__live.panes, c: document.querySelector('canvas')?.getBoundingClientRect().toJSON()})")
    print(json.dumps(st)[:800])
    page.locator('[data-testid=pane]').first.locator('.lv-tag').first.hover(force=True); page.wait_for_timeout(1000)
    tip = page.evaluate("() => document.querySelector('[data-testid=box-factors]')?.textContent ?? null")
    print("TIP", tip)
    if tip: (OUT / "tooltip.txt").write_text(tip)
    page.screenshot(path=str(OUT / "priority_breakdown.png"))
    ctx.close()
