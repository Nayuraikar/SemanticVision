"""Final browser validation (read-only on app state). Needs vite 5173 + core 8000.
  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/final_validation.py priority|cvd [--scenes a b] [--obs protan:1 ...]
Output: artifacts/final-validation/{priority,cvd}/ (cvd mode also checks the four panels A to D are drawn) (runtime json + screenshots). One run each: evidence, not a benchmark."""
from __future__ import annotations
import argparse, json, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import live_check as lc
from playwright.sync_api import sync_playwright

OUT = ROOT / "artifacts" / "final-validation"
RANK_JS = """() => ({activity: window.__live.activity, t: window.__sim.time, standIn: window.__live.standIn,
  ranked: window.__engine.ranked.map((p, i) => ({rank: i + 1, id: p.id, role: p.desc.role, a: p.factors.a, t: p.factors.t,
    s: p.factors.s, v: p.factors.v, f: p.factors.f, P: p.priority, why: p.safetyWhy}))})"""
UI_JS = """() => ({heading: document.querySelector('[data-testid=priority] h3')?.textContent,
  rows: [...document.querySelectorAll('[data-testid=priority] li')].slice(0, 12).map(li => ({id: li.dataset.id,
    shown: li.querySelector('b')?.textContent})), tags: document.querySelector('[data-testid=solver-tags]')?.textContent})"""
SCENES = lc.SCENES


def hook(page, errs):
    page.on("console", lambda m: errs["console"].append(f"{m.type}: {m.text}"[:300]) if m.type in ("error", "warning") else None)
    page.on("requestfailed", lambda r: errs["net"].append(f"{r.url} {r.failure}"))
    page.on("response", lambda r: errs["http"].append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("pageerror", lambda e: errs["page"].append(str(e)[:300]))


def observer_as(page, kind: str, sev: float):
    page.goto(f"{lc.WEB}/draco/", wait_until="domcontentloaded")
    page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    page.goto(f"{lc.WEB}/#/observer"); page.reload()
    page.get_by_label("type", exact=True).wait_for(timeout=60_000)  # the gate may already hold a stored observer: set ours explicitly
    page.get_by_label("type", exact=True).select_option(kind)
    page.get_by_label("severity", exact=True).fill(str(sev))
    page.get_by_role("button", name="Save and continue").click()
    page.get_by_test_id("card-road").wait_for(timeout=60_000)
    try: shown = page.get_by_text("Observer profile:").first.inner_text(timeout=10_000)
    except Exception as e: shown = f"unreadable: {e!r}"[:80]
    shown = f"requested {kind} {sev}; top bar: {shown}"
    print("observer in app:", shown, flush=True)


def run(mode, scenes, observers):
    d = OUT / mode
    d.mkdir(parents=True, exist_ok=True)
    errs = {"console": [], "net": [], "http": [], "page": []}
    data = {}
    prof = str(ROOT / ".e2e-cache" / "live")  # same profile as live_check (model cache)
    Path(prof).mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(prof, args=lc.GPU_ARGS, headless=True, viewport={"width": 1500, "height": 950})
        page = ctx.new_page(); hook(page, errs)
        for kind, sev in observers:
            try: observer_as(page, kind, sev)
            except Exception as e: data[f'observer|{kind}|{sev}'] = {'error': repr(e)[:300]}; continue
            for sc in scenes:
                key = f"{sc}|{kind}|{sev}"
                rec = data[key] = {}
                try:
                    lc.open_scene(page, sc); lc.to_step(page, "experience")
                    lc.wait_reply(page, lc.live(page)["activity"])
                except Exception as e:
                    rec["error"] = repr(e)[:300]; print(key, "FAIL", rec["error"], flush=True); continue
                rec["standIn"] = page.evaluate("() => window.__live.standIn")
                names = page.get_by_test_id("activities").get_by_role("button").all_inner_texts()
                rec["activities"] = names
                if mode == "priority":
                    rec["runs"] = {}
                    for i, n in enumerate(names, 1):
                        page.get_by_test_id("activities").get_by_role("button", name=n, exact=True).click()
                        page.wait_for_function("n => document.querySelector('[data-testid=priority] h3')?.textContent.includes(n)", arg=n, timeout=30000)
                        page.wait_for_timeout(1500)
                        snap = page.evaluate(RANK_JS); snap["ui"] = page.evaluate(UI_JS)
                        snap["solver_tags"] = page.evaluate("() => window.__live.tags")
                        rec["runs"][n] = snap
                        page.screenshot(path=str(d / f"{sc}_{i:02d}_{n.lower().replace(' ', '_')}.png"))
                        print(key, n, [(r["id"], round(r["P"], 3)) for r in snap["ranked"][:2]], flush=True)
                else:
                    s = page.evaluate("() => { const l = window.__live; return {path: l.path, mode: l.mode, cues: l.cues.length, cuesOmitted: l.cuesOmitted, cueDrops: l.cueDrops, pairs: l.pairs, coverage: l.coverage, rollbacks: l.rollbacks, reply: l.reply && {activity: l.reply.activity, keys: Object.keys(l.reply)}} }")
                    pr = (s["pairs"] or {}).get("key", []) if isinstance(s["pairs"], dict) else []
                    s["key_pairs"] = len(pr)
                    s["outcomes"] = {o: sum(p["outcome"] == o for p in pr) for o in {p["outcome"] for p in pr}}
                    s["min_after"] = min((p["after"] for p in pr), default=None)
                    s["worst_before"] = min((p["before"] for p in pr), default=None)
                    s["stored_observer"] = page.evaluate("() => Object.entries(localStorage).filter(([k]) => /observer|profile/i.test(k)).map(([k, v]) => [k, v.slice(0, 200)])")
                    rec.update(s)
                    # four panels: A original, B simulated, C corrected as seen, D corrected without simulation
                    rec["panes"] = page.evaluate("() => window.__live.panes.map(p => p.name)")
                    rec["four_panels"] = len(rec["panes"]) == 4
                    if not rec["four_panels"]:
                        rec["error"] = f"expected four panels, got {rec['panes']}"
                    page.screenshot(path=str(d / f"{sc}_{kind}_{sev}.png"))
                    print(key, rec["outcomes"], "cues", rec["cues"], flush=True)
        ctx.close()
    data["_errors"] = {k: v[:80] for k, v in errs.items()}
    (d / f"runtime_{'_'.join(f'{k}{s}' for k, s in observers)[:60]}.json").write_text(json.dumps(data, indent=1, default=str))
    print("done", {k: len(v) for k, v in errs.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["priority", "cvd"])
    ap.add_argument("--scenes", nargs="+", default=SCENES)
    ap.add_argument("--obs", nargs="+", default=["protan:1"])
    a = ap.parse_args()
    run(a.mode, a.scenes, [(o.split(":")[0], float(o.split(":")[1])) for o in a.obs])
