"""Read-only browser verification of the live priority engine. Run from repo root:
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python artifacts/priority-playwright/verify.py"""
import json, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import live_check as lc
from playwright.sync_api import sync_playwright

OUT = ROOT / "artifacts" / "priority-playwright"
SCENES = ["road", "industrial", "railway", "supermarket"]
RANK_JS = """() => ({activity: window.__live.activity, t: window.__sim.time,
  ranked: window.__engine.ranked.map(p => ({id: p.id, role: p.desc.role, a: p.factors.a, t: p.factors.t, s: p.factors.s,
    v: p.factors.v, f: p.factors.f, product: p.product, P: p.priority, why: p.safetyWhy, health: p.health,
    moving: p.moving, ttc: p.ttc, changeAge: p.changeAge, risk: p.risk}))})"""
UI_JS = """() => ({heading: document.querySelector('[data-testid=priority] h3')?.textContent,
  rows: [...document.querySelectorAll('[data-testid=priority] li')].map(li => ({id: li.dataset.id,
    shown: li.querySelector('b')?.textContent, title: li.querySelector('button')?.title,
    label: li.querySelector('button')?.innerText.replace(/\\s+/g,' ')})),
  tags: document.querySelector('[data-testid=solver-tags]')?.textContent})"""
data, console_msgs, net_err = {}, [], []

def label(name): return name.lower().replace(" ", "_")

with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(str(OUT / ".profile"), args=lc.GPU_ARGS, headless=True,
                                                viewport={"width": 1500, "height": 950})
    page = ctx.new_page()
    page.on("console", lambda m: console_msgs.append(f"{m.type}: {m.text}"[:300]) if m.type in ("error", "warning") else None)
    page.on("requestfailed", lambda r: net_err.append(f"{r.url} {r.failure}"))
    page.on("pageerror", lambda e: net_err.append(f"pageerror {e}"))
    lc.observer(page)
    for sc in SCENES:
        rec = {"activities": [], "runs": {}}
        data[sc] = rec
        try:
            lc.open_scene(page, sc)
            lc.to_step(page, "experience")
        except Exception as e:
            rec["load_error"] = repr(e); print(sc, "LOAD FAIL", e); continue
        if sc == "road": page.screenshot(path=str(OUT / "initial_viewer.png"))
        btns = page.get_by_test_id("activities").get_by_role("button")
        names = [btns.nth(i).inner_text() for i in range(btns.count())]
        rec["activities"] = names; rec["standIn"] = page.evaluate("() => window.__live.standIn")
        rec["hidden"] = page.evaluate("() => [...document.querySelectorAll('[data-testid=hidden-activities] li')].map(l=>l.textContent)")
        for i, n in enumerate(names, 1):
            page.get_by_test_id("activities").get_by_role("button", name=n, exact=True).click()
            page.wait_for_function("n => document.querySelector('[data-testid=priority] h3')?.textContent.includes(n)", arg=n, timeout=30000)
            page.wait_for_timeout(1500)
            key = page.evaluate("() => window.__live.activity")
            snap = page.evaluate(RANK_JS); snap["ui"] = page.evaluate(UI_JS); snap["key"] = key
            snap["objective"] = page.get_by_test_id("objective").inner_text()
            rec["runs"][n] = snap
            page.screenshot(path=str(OUT / f"{sc}_activity_{i:02d}.png"))
            print(sc, n, key, [ (r["id"], round(r["P"], 3)) for r in snap["ranked"][:3]])
        # breakdown tooltip: hover top box in the first pane
        boxes = page.evaluate("() => ({b: window.__live.boxes, p: window.__live.panes})")
        if sc == "road" and boxes["b"]:
            b = boxes["b"][0]; p = boxes["p"][0]
            page.mouse.move(p["x"] + b["rect"]["x"] + b["rect"]["w"] / 2 if "w" in b["rect"] else p["x"] + b["rect"]["x"] + 5,
                            p["y"] + b["rect"]["y"] + (b["rect"]["h"] / 2 if "h" in b["rect"] else 5))
            page.wait_for_timeout(800)
            rec["tooltip"] = page.evaluate("() => document.querySelector('[data-testid=box-factors]')?.textContent ?? null")
            page.screenshot(path=str(OUT / "priority_breakdown.png"))
        if sc == "supermarket":
            pass
    # scene switching: road -> industrial, check for stale state
    switch = []
    for sc in ["railway", "road"]:
        lc.open_scene(page, sc); lc.to_step(page, "experience"); page.wait_for_timeout(2000)
        s = page.evaluate(RANK_JS); u = page.evaluate(UI_JS)
        switch.append({"scene": sc, "activity": s["activity"], "ids": [r["id"] for r in s["ranked"][:6]], "heading": u["heading"]})
        page.screenshot(path=str(OUT / ("scene_switching.png" if sc == "road" else "scene_switching_railway.png")))
    data["_switch"] = switch
    data["_console"] = console_msgs[:60]; data["_net"] = net_err[:60]
    ctx.close()
(OUT / "runtime.json").write_text(json.dumps(data, indent=1))
print("done")
