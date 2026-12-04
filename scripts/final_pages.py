"""Browser smoke of non-scene pages + a study walk-through (pilot, deleted afterwards). Needs vite 5173 + core 8000.
  PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/final_pages.py
Output: artifacts/final-validation/pages/ (png + pages.json with console/network errors)."""
from __future__ import annotations
import json, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import live_check as lc
from final_validation import hook, observer_as
from playwright.sync_api import sync_playwright

OUT = ROOT / "artifacts" / "final-validation" / "pages"
OUT.mkdir(parents=True, exist_ok=True)
rep: dict = {}
errs = {"console": [], "net": [], "http": [], "page": []}


def snap(page, name):
    page.screenshot(path=str(OUT / f"{name}.png"))


def visit(page, route, name, wait_ms=4000):
    before = {k: len(v) for k, v in errs.items()}
    page.goto(f"{lc.WEB}/#/{route}"); page.reload(); page.wait_for_timeout(wait_ms)
    text = page.inner_text("body")
    snap(page, name)
    rep[name] = {"route": route, "chars": len(text), "head": text[:300].replace("\n", " | "),
                 "new_errors": {k: errs[k][before[k]:][:5] for k in errs}}
    return text


def study(page):
    r = rep["study_walk"] = {}
    page.goto(f"{lc.WEB}/#/study"); page.reload()
    page.get_by_role("button", name="Continue").click(); snap(page, "study_1_intro")
    page.get_by_role("checkbox").check(); page.get_by_role("button", name="Continue").click()
    page.get_by_label("Anonymous participant code").fill("SCRIPTPILOT01")
    page.get_by_label("Colour-vision category", exact=False).select_option("protan")  # the correction profile follows the category
    snap(page, "study_2_details")
    page.get_by_text("Researcher settings").click()
    pilot_checked = page.get_by_role("checkbox", name="Pilot run", exact=False).is_checked()
    r["pilot_default_checked"] = pilot_checked
    page.get_by_role("button", name="Start").click()
    page.get_by_role("button", name="Start practice").wait_for(timeout=900_000)  # scenes load first ("Preparing")
    r["reached_practice_intro"] = True


def run_trials(page, n_practice_answers, n_main):
    r = rep["study_walk"]
    r["trials"] = []
    def one(skip):
        page.get_by_test_id("prompt").wait_for(timeout=300_000)
        prompt = page.get_by_test_id("prompt").inner_text()
        opts = page.get_by_test_id("option").count()
        if skip:
            page.get_by_test_id("skip").click(); r["trials"].append({"prompt": prompt, "options": opts, "answer": "skip"})
        else:
            page.get_by_test_id("option").first.click()
            page.get_by_test_id("confidence").nth(2).click(); r["trials"].append({"prompt": prompt, "options": opts, "answer": "option1/conf3"})
        page.wait_for_timeout(800)
    return one


with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / "live"), args=lc.GPU_ARGS, headless=True, viewport={"width": 1500, "height": 950})
    page = ctx.new_page(); hook(page, errs)
    observer_as(page, "protan", 1.0)
    t = visit(page, "pagp", "pagp_page", 6000)
    rep["pagp_page"]["no_data_message"] = "No benchmark data" in t or "no benchmark" in t.lower()
    rep["pagp_page"]["svgs_or_canvases"] = page.evaluate("() => ({svg: document.querySelectorAll('svg').length, canvas: document.querySelectorAll('canvas').length, rows: document.querySelectorAll('table tr').length})")
    rep["pagp_page"]["data_json"] = page.evaluate("() => fetch('/pagp/data.json').then(r => ({status: r.status, type: r.headers.get('content-type')}))")
    t = visit(page, "integration", "integration_page", 8000)
    rep["integration_page"]["offline_label"] = "offline" in t.lower()
    visit(page, "study/results", "study_results_empty")
    rep["study_results_empty"]["empty_testid"] = page.get_by_test_id("empty").count()
    try:
        study(page)
        one_trial = run_trials(page, 0, 0)
        # practice-intro and review screens use the same buttons
        main_started, answered_main = False, 0
        for _ in range(200):
            if page.get_by_role("button", name="Start practice").count(): page.get_by_role("button", name="Start practice").click(); page.wait_for_timeout(500)
            elif page.get_by_role("button", name="Start the study").count():
                snap(page, "study_3_practice_review"); page.get_by_role("button", name="Start the study").click(); main_started = True; page.wait_for_timeout(500)
            elif page.get_by_test_id("prompt").count():
                if main_started:
                    one_trial(skip=(answered_main == 1)); answered_main += 1
                    if answered_main == 1: snap(page, "study_4_main_trial")
                    if answered_main >= 4: break
                else: one_trial(skip=False)
            else: page.wait_for_timeout(1000)
        rep["study_walk"]["main_answered"] = answered_main
        page.get_by_role("button", name="Stop session").click(); snap(page, "study_5_stopped")
        page.get_by_role("button", name="Keep and exit").click(); page.wait_for_timeout(1500)
    except Exception as e:
        rep["study_walk"]["error"] = repr(e)[:500]; snap(page, "study_error")
    t = visit(page, "study/results", "study_results_after")
    rep["study_results_after"]["participants_text"] = [l for l in t.split("\n") if "Participants" in l][:1]
    try:
        with page.expect_download(timeout=10_000) as dl:
            page.get_by_role("button", name="Export CSV", exact=False).first.click()
        rep["study_results_after"]["csv_download"] = dl.value.suggested_filename
        csv_path = OUT / "export_participants.csv"; dl.value.save_as(str(csv_path)); rep["study_results_after"]["csv_head"] = csv_path.read_text()[:300]
    except Exception as e:
        rep["study_results_after"]["csv_download"] = f"not captured: {e!r}"[:200]
    try:
        page.once("dialog", lambda d: d.accept())
        page.get_by_role("button", name="Delete all local data").first.click(); page.wait_for_timeout(1000)
        rep["study_results_after"]["after_delete"] = page.inner_text("body")[:200].replace("\n", " | ")
        snap(page, "study_6_deleted")
    except Exception as e:
        rep["study_results_after"]["delete"] = f"failed: {e!r}"[:200]
    visit(page, "welcome", "welcome_menu", 2000)
    ctx.close()

rep["_errors"] = {k: v[:60] for k, v in errs.items()}
(OUT / "pages.json").write_text(json.dumps(rep, indent=1, default=str))
print(json.dumps({k: (v if k.startswith("_") else {kk: vv for kk, vv in v.items() if kk != "head"}) for k, v in rep.items()}, indent=1, default=str)[:6000])
