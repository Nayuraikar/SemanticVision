"""The guided activity flow in headless Chromium (WebGL through SwiftShader), per scene: observer setup (typed strong
protan) -> upload -> analysis -> activity -> correct -> 3 panels -> whole scene -> local LLM on -> re-upload (cache).
One new correction server per scene. Starts vite on port 5173. No labels file is read or uploaded.

  .venv/bin/python scripts/guided_check.py [--scenes 02 04 07] [--glbs DIR]

Writes extras/results/guided/: screenshots, <scene>.json (input of viewer/src/activities/score.ts) and <scene>_run.json
(timings and counts of this one browser run; not product timings, and the solver is wall-clock budgeted)."""
from __future__ import annotations
import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts import e2e_check as E

OUT = ROOT / "extras" / "results" / "guided"
SCENES = ("02", "04", "07")
ACTIVITY_PREFERENCE = ("Read indicators", "Operate things", "Move through the space", "Avoid moving things", "Drive or ride")
LISTEN = ("addEventListener('sv:guided', e => { window.__guided = e.detail; });"
          "addEventListener('sv:guided-corrected', e => { window.__corrected = e.detail; });")


def tags_only(before: dict, after: dict) -> bool:
    """the request differs from the same objects without an activity in nothing but added task_tags"""
    return all(set(a.get("task_tags", [])) >= set(b.get("task_tags", []))
               and {k: v for k, v in a.items() if k != "task_tags"} == {k: v for k, v in b.items() if k != "task_tags"}
               for b, a in zip(before["objects"], after["objects"]))


def flow(page, glb: Path, stem: str, run: dict) -> None:
    shot = lambda name, loc=None: (loc or page).screenshot(path=str(OUT / f"{stem}_{name}.png"))
    began = time.perf_counter()

    def at(name: str) -> None:
        run["step"] = name
        print(f"  {stem}: {name} at {time.perf_counter() - began:.0f} s", flush=True)

    at("setup")
    page.goto(f"{E.WEB}/draco/", wait_until="domcontentloaded")
    page.evaluate("() => new Promise(done => { localStorage.clear();"
                  " localStorage.setItem('sv.prefs', JSON.stringify({ reduceMotion: true, performance: true }));"
                  " let left = 2; for (const n of ['sv-upload', 'sv-guided-cache']) { const r = indexedDB.deleteDatabase(n);"
                  " r.onsuccess = r.onerror = r.onblocked = () => { if (!--left) done(); }; } })")
    page.goto(f"{E.WEB}/#/upload-scene")
    page.get_by_text("Set up your observer").wait_for(timeout=60_000)
    page.get_by_label("type", exact=True).select_option(E.KIND)
    page.get_by_label("severity", exact=True).fill(str(E.SEVERITY))
    page.get_by_role("button", name="Save and continue").click()
    shot("1_setup")
    page.get_by_role("link", name="upload a scene").click()

    def upload() -> float:
        asked = time.perf_counter()
        page.get_by_label("GLB file").set_input_files(str(glb))
        page.locator('[data-testid="analysis"]:not([data-state="running"])').wait_for(timeout=E.ANALYSIS_MS)
        return round(time.perf_counter() - asked, 1)

    at("upload and analysis")
    run["analysis_s"] = upload()
    status = page.get_by_test_id("analysis")
    run["analysis_state"] = status.get_attribute("data-state")
    run["analysis_text"] = status.inner_text()
    run["analysis_stages"] = page.get_by_test_id("stage-times").inner_text()
    shot("2_upload")

    at("activities")
    page.get_by_role("button", name="Choose an activity").click()
    page.wait_for_function("() => window.__guided", timeout=300_000)
    guided = page.evaluate("() => window.__guided")
    (OUT / f"{stem}.json").write_text(json.dumps({k: guided[k] for k in
                                                  ("hash", "input", "offered", "scores", "applicability_failure")}, indent=1))
    run.update(offered=guided["offered"], applicability_failure=guided["applicability_failure"],
               guided_stages=page.get_by_test_id("stage-times").inner_text(),
               unknown_rate=page.get_by_test_id("unknown-rate").inner_text(),
               legend=page.get_by_test_id("legend").inner_text().replace("\n", " | "))
    shot("3_classes")
    chips = page.get_by_test_id("activities")
    run["chips"] = chips.get_by_role("button").all_inner_texts()
    name = next(n for n in ACTIVITY_PREFERENCE if chips.get_by_role("button", name=n).count())
    chips.get_by_role("button", name=name).click()
    ranking = page.get_by_test_id("ranking")
    ranking.wait_for(timeout=60_000)
    rows = ranking.locator("li")
    run["activity"], run["tagged"] = name, rows.count()
    if run["tagged"]:
        run["in_view"] = page.get_by_test_id("in-view").inner_text()
    run["badges_outside_view"] = page.evaluate(
        "() => { const c = document.querySelector('[data-testid=\"class-view\"]').getBoundingClientRect();"
        " return [...document.querySelectorAll('.sv-rank-badge')].filter(b => { const r = b.getBoundingClientRect();"
        " const x = r.x + r.width / 2, y = r.y + r.height / 2;"
        " return x < c.left - 1 || x > c.right + 1 || y < c.top - 1 || y > c.bottom + 1; }).length; }")
    shot("4_view", page.locator(".sv-guided-view"))
    if run["tagged"]:
        rows.first.get_by_role("button").click()
        run["tooltip"] = rows.first.get_by_role("button").get_attribute("title")
    shot("4_activity")

    at("correct")
    with page.expect_response(lambda r: r.url.endswith("/correct"), timeout=120_000) as got:
        page.get_by_role("button", name="Correct for my vision").click()
    if not got.value.ok:
        raise RuntimeError(f"/correct HTTP {got.value.status}")
    sent = got.value.request.post_data_json
    page.wait_for_function("() => window.__corrected", timeout=60_000)
    corrected = page.evaluate("() => window.__corrected")
    plain = {"objects": [{**o, "task_tags": [] if o["id"] in corrected["added"] else o.get("task_tags", [])}
                         for o in sent["objects"]]}
    run.update(objects_sent=len(sent["objects"]), tags_added=len(corrected["added"]), tags_only=tags_only(plain, sent),
               payload_mentions_llm=any(w in json.dumps(sent) for w in ("scene_type", "weights", "AI-suggested")),
               critical={k: corrected[k] for k in ("changed", "before", "after", "ms")})
    page.get_by_test_id("correction-panels").wait_for()
    page.wait_for_timeout(2500)
    shot("5_panels", page.get_by_test_id("result"))
    page.evaluate("() => { window.__corrected = null }")
    page.get_by_label("Whole scene").last.check()
    page.wait_for_function("() => window.__corrected", timeout=60_000)
    whole = page.evaluate("() => window.__corrected")
    run["whole"] = {k: whole[k] for k in ("changed", "before", "after")}
    page.wait_for_timeout(2500)
    shot("6_panels_whole", page.get_by_test_id("result"))

    at("local LLM")
    page.get_by_role("switch", name="Suggest activities with a local LLM", exact=True).click()
    llm = page.locator('[data-testid="llm"]:not([data-state="asking"])')
    llm.wait_for(timeout=240_000)
    run.update(llm_state=llm.get_attribute("data-state"), llm_text=llm.inner_text(),
               chips_with_llm=[c.replace("\n", " ") for c in chips.get_by_role("button").all_inner_texts()])
    shot("7_llm")

    at("re-upload")
    page.goto(f"{E.WEB}/#/upload-scene")
    run["reupload_s"] = upload()
    run["reupload_cached"] = page.get_by_test_id("analysis").get_attribute("data-cached")
    run["reupload_stages"] = page.get_by_test_id("stage-times").inner_text()
    shot("8_reupload")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--scenes", nargs="+", default=list(SCENES), choices=SCENES)
    ap.add_argument("--glbs", type=Path, default=E.DEFAULT_GLBS)
    args = ap.parse_args(argv)
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    glbs = [E.files(sorted(args.glbs.expanduser().glob(f"scene{n}_*.glb")) or [args.glbs / f"scene{n}.glb"])[0]
            for n in args.scenes]
    failed = 0
    with E.web_server(), sync_playwright() as pw:
        for glb in glbs:
            stem, run, errors = glb.stem, {"file": glb.name, "status": "error"}, []
            context = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache"), args=E.GL_ARGS, headless=True,
                                                            viewport={"width": 1400, "height": 900})
            try:
                with E.core_server() as api:
                    context.route("http://localhost:8000/**", E.redirect_to(api))
                    page = context.new_page()
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.on("console", lambda m: m.type == "error" and print(f"  console: {m.text[:200]}", flush=True))
                    page.add_init_script(LISTEN)
                    try:
                        flow(page, glb, stem, run)
                        run["status"] = "ok"
                    except Exception as e:
                        run["error"] = f"{type(e).__name__}: {str(e).splitlines()[0][:300]}"
                        page.screenshot(path=str(OUT / f"{stem}_failed.png"))
            finally:
                context.close()
            run["page_errors"] = errors
            failed += run["status"] != "ok"
            (OUT / f"{stem}_run.json").write_text(json.dumps(run, indent=1))
            print(json.dumps(run), flush=True)
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
