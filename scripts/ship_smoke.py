"""Smoke test of the guided flow in headless Chromium (WebGL through SwiftShader): observer setup (typed strong protan)
-> upload -> analysis -> what the AI found -> pick an activity -> correct -> comparison. Pass/fail and timings only,
not a score. Starts vite on port 5173 and one new correction server per scene. No labels file is read or uploaded.

  .venv/bin/python scripts/ship_smoke.py [--scenes 02 08 11] [--glbs DIR of *_junk.glb] [--reuse-server]

Writes extras/results/ship/: screenshots, <scene>.json, timings.csv (one run each; CPU rendering, not product timings)."""
from __future__ import annotations
import argparse
import csv
import json
import sys
import time
from contextlib import nullcontext
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts import e2e_check as E

OUT = ROOT / "extras" / "results" / "ship"
GLBS = Path("~/Downloads/SemanticVision_glbs/heldout").expanduser()
PREFERENCE = ("Read indicators", "Operate things", "Move through the space", "Avoid moving things", "Drive or ride")
TIMINGS = ["setup_s", "upload_analysis_s", "found_s", "activities_s", "correct_wait_s", "reply_s", "total_s"]
LISTEN = ("addEventListener('sv:guided', e => { window.__guided = e.detail; });"
          "addEventListener('sv:guided-corrected', e => { window.__corrected = e.detail; });")


def need(condition: bool, what: str) -> None:
    if not condition:
        raise AssertionError(what)


def flow(page, glb: Path, stem: str, run: dict) -> None:
    shot = lambda name: page.screenshot(path=str(OUT / f"{stem}_{name}.png"))
    began = last = time.perf_counter()

    def lap(key: str) -> None:
        nonlocal last
        now = time.perf_counter()
        run[key], last = round(now - last, 1), now
        print(f"  {stem}: {key} {run[key]}", flush=True)

    run["step"] = "setup"
    page.goto(f"{E.WEB}/draco/", wait_until="domcontentloaded")
    page.evaluate("() => new Promise(done => { localStorage.clear();"
                  " localStorage.setItem('sv.prefs', JSON.stringify({ reduceMotion: true, performance: true }));"
                  " let left = 2; for (const n of ['sv-upload', 'sv-guided-cache']) { const r = indexedDB.deleteDatabase(n);"
                  " r.onsuccess = r.onerror = r.onblocked = () => { if (!--left) done(); }; } })")
    page.goto(f"{E.WEB}/#/upload-scene")
    page.get_by_text("Set up your observer").wait_for(timeout=60_000)
    page.get_by_label("type", exact=True).select_option(E.KIND)
    page.get_by_label("severity", exact=True).fill(str(E.SEVERITY))
    shot("1_observer")
    page.get_by_role("button", name="Save and continue").click()
    page.get_by_label("GLB file").wait_for(timeout=30_000)      # the flow leads on to upload by itself
    lap("setup_s")

    run["step"] = "upload and analysis"
    page.get_by_label("GLB file").set_input_files(str(glb))
    page.locator('[data-testid="analysis"][data-state="running"]').wait_for(timeout=60_000)
    shot("2_loading")
    status = page.locator('[data-testid="analysis"]:not([data-state="running"])')
    status.wait_for(timeout=E.ANALYSIS_MS)
    lap("upload_analysis_s")
    run.update(analysis_state=status.get_attribute("data-state"), analysis_text=status.inner_text(),
               cached=status.get_attribute("data-cached"),
               analysis_stages=" ".join(page.get_by_test_id("stage-times").inner_text().split()))
    shot("3_upload")
    need(run["analysis_state"] == "done", f"analysis ended '{run['analysis_state']}': {run['analysis_text'][:200]}")

    run["step"] = "what the AI found"
    page.get_by_role("button", name="Next: what the AI found").click()
    legend = page.get_by_test_id("legend")
    legend.wait_for(timeout=300_000)
    suggestions = page.get_by_test_id("suggestions")
    run.update(legend=legend.inner_text().replace("\n", " "), unknown_rate=page.get_by_test_id("unknown-rate").inner_text(),
               suggested_clusters=suggestions.locator("li").count() if suggestions.count() else 0,
               warnings=page.get_by_test_id("model-warnings").locator("li").all_inner_texts()
               if page.get_by_test_id("model-warnings").count() else [])
    need("unrecognised" not in run["legend"], "the legend still says 'unrecognised'")
    page.wait_for_timeout(1000)
    shot("4_found")
    if run["suggested_clusters"]:
        suggestions.scroll_into_view_if_needed()
        need("AI-suggested" in suggestions.inner_text(), "suggestions without a badge")
        shot("4b_suggestions")
    lap("found_s")

    run["step"] = "pick an activity"
    page.get_by_role("button", name="Next: pick an activity").click()
    page.wait_for_function("() => window.__guided", timeout=300_000)
    chips = page.get_by_test_id("activities")
    name = next(n for n in PREFERENCE if chips.get_by_role("button", name=n).count())
    chips.get_by_role("button", name=name).click()
    page.get_by_test_id("ranking").wait_for(timeout=60_000)
    run.update(activity=name, tagged=page.get_by_test_id("ranking").locator("li").count(),
               applicability_failure=page.evaluate("() => window.__guided.applicability_failure"))
    shot("5_activity")
    lap("activities_s")

    run["step"] = "correct"
    page.get_by_role("button", name="Next: correct").click()
    page.wait_for_function("() => window.__corrected", timeout=120_000)
    done = page.evaluate("() => window.__corrected")
    page.get_by_test_id("correction-panels").wait_for()
    lap("correct_wait_s")
    run.update(mode=done["mode"], reply_s=round(done["ms"] / 1000, 1), changed=done["changed"],
               objects_sent=len(done["sent"]["objects"]))
    need(run["mode"] == "medium", f"default correction mode is '{run['mode']}'")
    need(not page.get_by_role("alert").count(),
         "alert on the correct step: " + " | ".join(page.get_by_role("alert").all_inner_texts())[:200])
    canvas = page.get_by_role("img", name="Three views: Original, As I see it, Corrected, as I see it")
    page.wait_for_timeout(2500)
    canvas.scroll_into_view_if_needed()
    shot("6_compare_divider")
    page.get_by_role("slider", name="comparison divider").press("ArrowLeft")
    page.get_by_role("radio", name="Four panels").click()
    page.wait_for_timeout(2500)
    shot("7_compare_three")
    hold = page.get_by_role("button", name="Hold to compare (before)")
    box = hold.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(1500)
    shot("8_compare_held")
    page.mouse.up()
    if run["changed"]:
        card = page.get_by_test_id("why-card")
        card.scroll_into_view_if_needed()
        run["why"] = " ".join(card.inner_text().split())
        need(run["activity"] in run["why"] and "tier" in run["why"] and "before" in run["why"], "incomplete why card")
        shot("9_why")
    else:
        need(page.get_by_test_id("nothing-changed").count() == 1, "no change and no note saying so")
    page.get_by_role("button", name="Settings").click()
    page.get_by_label("Dots on changed objects").check()
    page.wait_for_timeout(1000)
    shot("10_settings")
    run["total_s"] = round(time.perf_counter() - began, 1)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--scenes", nargs="+", default=["02", "08", "11"], choices=("02", "08", "11"))
    ap.add_argument("--glbs", type=Path, default=GLBS)
    ap.add_argument("--reuse-server", action="store_true", help="use a vite server of this repo already on 5173")
    args = ap.parse_args(argv)
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    glbs = [E.files(sorted(args.glbs.expanduser().glob(f"scene{n}_*_junk.glb")) or [args.glbs / f"scene{n}_junk.glb"])[0]
            for n in args.scenes]
    runs = []
    with nullcontext() if args.reuse_server else E.web_server(), sync_playwright() as pw:
        for glb in glbs:
            stem, run, errors = glb.stem, {"file": glb.name, "status": "error"}, []
            context = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache"), args=E.GL_ARGS, headless=True,
                                                            viewport={"width": 1400, "height": 1000})
            try:
                with E.core_server() as api:
                    context.route("http://localhost:8000/**", E.redirect_to(api))
                    page = context.new_page()
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.add_init_script(LISTEN)
                    try:
                        flow(page, glb, stem, run)
                        need(not errors, f"page errors: {errors[:3]}")
                        run["status"] = "ok"
                    except Exception as e:
                        run["error"] = f"{type(e).__name__}: {str(e).splitlines()[0][:300]}"
                        page.screenshot(path=str(OUT / f"{stem}_failed.png"))
            finally:
                context.close()
            run["page_errors"] = errors
            (OUT / f"{stem}.json").write_text(json.dumps(run, indent=1))
            runs.append(run)
            print(json.dumps(run), flush=True)
    with (OUT / "timings.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["file", "status", *TIMINGS], extrasaction="ignore")
        w.writeheader()
        w.writerows(runs)
    return int(any(r["status"] != "ok" for r in runs))


if __name__ == "__main__":
    sys.exit(main())
