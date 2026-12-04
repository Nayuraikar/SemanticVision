"""Demo browser checks on the four demo scenes. Needs vite 5173 + core 8000.
  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/demo_check.py labels|priority|correction|shots [--scenes a b]
Output: artifacts/final-validation/demo/ (json + screenshots). One run each: evidence, not a benchmark."""
from __future__ import annotations
import argparse, json, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import live_check as lc
import final_validation as fv
from playwright.sync_api import sync_playwright

OUT = ROOT / "artifacts" / "final-validation" / "demo"
TABLE_JS = """() => [...document.querySelectorAll('[data-testid=labels] tbody tr')].map(r => [...r.children].map(c => c.textContent))"""


def labels(page, sc):
    lc.open_scene(page, sc); lc.to_step(page, "identified")
    rows = page.evaluate(TABLE_JS)
    head = page.evaluate("() => [...document.querySelectorAll('[data-testid=labels] thead th')].map(c => c.textContent)")
    rec = {"head": head, "n_shown": len(rows), "by_source": dict(Counter(r[3] for r in rows)),
           "by_certainty": dict(Counter(r[4] for r in rows)), "sample": rows[:12],
           "lamp_classes": sorted({r[1] for r in rows if "lamp" in r[1] or "indicator" in r[1] or "light" in r[1]})}
    page.screenshot(path=str(OUT / f"labels_{sc}.png"))
    return rec


HEALTH_JS = """() => { const o = window.__sim.perception.objects, c = {}, ids = {};
  for (const [id, v] of o) { const h = v.health; if (h) { c[h] = (c[h] || 0) + 1; if (h === 'warning' || h === 'critical') (ids[h] = ids[h] || []).push(id); } }
  const f = window.__engine.ranked.filter(p => p.factors.f >= 0.6).map(p => [p.id, +p.factors.f.toFixed(2), p.safetyWhy]);
  return {health: c, faults: ids, floorBound: f.slice(0, 12), nFloor: f.length}; }"""


def health(page, sc):
    lc.open_scene(page, sc); lc.to_step(page, "experience"); lc.wait_reply(page, lc.live(page)["activity"])
    a = page.evaluate(HEALTH_JS); page.wait_for_timeout(8000); b = page.evaluate(HEALTH_JS)
    page.screenshot(path=str(OUT / f"health_{sc}.png"))
    return {"t0": a, "t8s": b}


def lampids(page, sc):
    lc.open_scene(page, sc); lc.to_step(page, "experience")
    return page.evaluate("() => [...window.__sim.perception.objects].filter(([id, v]) => v.lamp !== undefined && v.lamp !== null && /lamp/.test(id)).map(([id, v]) => id + ':' + v.lamp).slice(0, 400)")


def priority(page, sc):
    lc.open_scene(page, sc); lc.to_step(page, "experience"); lc.wait_reply(page, lc.live(page)["activity"])
    names = page.get_by_test_id("activities").get_by_role("button").all_inner_texts()
    runs = {}
    for n in names:
        page.get_by_test_id("activities").get_by_role("button", name=n, exact=True).click()
        page.wait_for_function("n => document.querySelector('[data-testid=priority] h3')?.textContent.includes(n)", arg=n, timeout=30000)
        page.wait_for_timeout(2000)
        runs[n] = page.evaluate("""() => [...document.querySelectorAll('[data-testid=priority] li')].slice(0, 5).map(li =>
          [li.dataset.id, [...li.querySelectorAll('[data-testid=factors] small')].map(x => x.textContent), li.querySelector('b').textContent])""")
        page.get_by_test_id("priority").screenshot(path=str(OUT / f"priority_panel_{sc}_{n.replace(' ', '_').replace('/', '-')}.png"))
    h = page.evaluate(HEALTH_JS)
    return {"header": page.evaluate("() => [...document.querySelectorAll('.lv-fac-head b')].map(b => b.textContent)"), "faults": h["faults"], "health": h["health"], "runs": runs,
            "top1": {n: r[0][0] for n, r in runs.items() if r}, "top3": {n: [x[0] for x in r[:3]] for n, r in runs.items()}}


MODES = {"labels": labels, "health": health, "lampids": lampids, "priority": priority}


def preset_observer(page):
    """the running server (core.server) cannot save typed values: pick the protan 0.97 preset instead (not severity 1.0)"""
    page.goto(f"{lc.WEB}/draco/", wait_until="domcontentloaded")
    page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    page.goto(f"{lc.WEB}/#/observer"); page.reload()
    page.get_by_text("preset tr-0-001").first.click()
    page.get_by_test_id("card-road").wait_for(timeout=60_000)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("mode"); ap.add_argument("--scenes", nargs="*", default=lc.SCENES)
    a = ap.parse_args(); OUT.mkdir(parents=True, exist_ok=True)
    errs = {"console": [], "net": [], "http": [], "page": []}; data = {}
    prof = ROOT / ".e2e-cache" / "live"; prof.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(str(prof), args=lc.GPU_ARGS, headless=True, viewport={"width": 1500, "height": 950})
        page = ctx.new_page(); fv.hook(page, errs)
        preset_observer(page)
        for sc in a.scenes:
            try: data[sc] = MODES[a.mode](page, sc)
            except Exception as e: data[sc] = {"error": repr(e)[:400]}
            print(sc, json.dumps(data[sc])[:600], flush=True)
        ctx.close()
    data["_errors"] = {k: v[:10] for k, v in errs.items()}
    (OUT / f"{a.mode}.json").write_text(json.dumps(data, indent=1))


main()
