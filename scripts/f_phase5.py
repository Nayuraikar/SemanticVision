"""Phase 5: examples slot + upload path end to end (Playwright). Needs :5173 and :8000.
Run after scripts/make_test_example.py. PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_phase5.py"""
import sys, json, time, shutil, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
P5 = OUT / "phase5"; P5.mkdir(exist_ok=True); R = {"examples": {}, "upload": {}, "others": {}, "bad": {}}
EX = ROOT / "examples" / "test"; BADDIR = ROOT / "examples" / "bad_labels_check"

def reach_four(page, sev=0.7):
    to_experience(page); settle(page, sev)

def example_flow(page, slug_title="Your scene"):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").first.wait_for(timeout=60000)
    cards = page.get_by_test_id("card-example").all_inner_texts(); R["examples"]["cards"] = cards
    page.screenshot(path=str(P5 / "examples_library.png"))
    page.get_by_test_id("card-example").first.click()
    page.get_by_test_id("example-report").wait_for(timeout=120000)
    R["examples"]["report"] = page.get_by_test_id("example-report").inner_text()
    page.screenshot(path=str(P5 / "examples_report.png"))
    return R["examples"]["report"]

def run():
    with sync_playwright() as pw:
        ctx, page = launch(pw, "p5"); errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        set_observer_ui(page, "deutan", 0.7)
        # ---- examples slot (authored labels)
        t0 = time.time(); rep = example_flow(page)
        R["examples"]["ok_text"] = all(x in rep for x in ["3 meshes labelled", "mesh name (2)", "uncertain (1)"])
        page.get_by_role("button", name="Open the scene").click()
        page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=1000)
        R["examples"]["open_seconds"] = round(time.time() - t0, 1)
        lab = page.evaluate("() => Object.fromEntries(Object.entries(window.__sim.labels).map(([k,v]) => [k, v.source]))"); R["examples"]["label_sources"] = lab
        reach_four(page); st = live(page)
        R["examples"].update(panes=len(st["panes"]), observer=st["observer"], changed=(st["pairs"] or {}).get("changed"), counts=(st["pairs"] or {}).get("counts"), cues=len(st["cues"]))
        page.screenshot(path=str(P5 / "examples_four_panels_deutan0.7.png"))
        # ---- malformed labels.json in the examples slot
        BADDIR.mkdir(exist_ok=True); shutil.copy(EX / "scene.glb", BADDIR / "scene.glb")
        for name, text in [("not json", "{oops"), ("array", "[1]"), ("missing role", json.dumps({"lamp_red": {"class": "traffic light"}})), ("bad role", json.dumps({"lamp_red": {"class": "x", "role": "wizard"}}))]:
            (BADDIR / "labels.json").write_text(text)
            page.goto(f"{WEB}/#/scenes"); page.reload(); page.wait_for_function("() => document.querySelectorAll('[data-testid=card-example]').length >= 2", timeout=60000)
            page.get_by_test_id("card-example").nth(0).click(); page.wait_for_timeout(2500)
            msg = page.locator(".sv-error").all_inner_texts()
            R["bad"][f"examples/labels.json {name}"] = msg[:2]
            if name == "not json": page.screenshot(path=str(P5 / "examples_bad_labels.png"))
        # ---- upload path with the sample
        page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached", timeout=60000)
        page.screenshot(path=str(P5 / "upload_empty.png"))
        page.get_by_label("labels.json").set_input_files(str(EX / "labels.json"))
        t0 = time.time(); page.get_by_label("GLB file").set_input_files(str(EX / "scene.glb"))
        page.get_by_test_id("drop-glb-status").wait_for(timeout=120000); R["upload"]["glb_loaded_s"] = round(time.time() - t0, 1)
        page.wait_for_function("() => ['done','failed'].includes(document.querySelector('[data-testid=analysis]')?.dataset.state)", timeout=300000)
        R["upload"]["analysis_s"] = round(time.time() - t0, 1); R["upload"]["analysis"] = page.get_by_test_id("analysis").inner_text()
        R["upload"]["glb_zone"] = page.get_by_test_id("drop-glb").inner_text(); R["upload"]["labels_zone"] = page.get_by_test_id("drop-labels").inner_text()
        R["upload"]["table_classes"] = page.evaluate("() => [...document.querySelectorAll('input[aria-label^=\"class of\"]')].map(i => [i.getAttribute('aria-label'), i.value])")
        page.screenshot(path=str(P5 / "upload_loaded.png"))
        page.get_by_role("button", name="Open the scene").click()
        page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=1000)
        reach_four(page); st = live(page)
        R["upload"].update(panes=len(st["panes"]), observer=st["observer"], changed=(st["pairs"] or {}).get("changed"), counts=(st["pairs"] or {}).get("counts"), cues=len(st["cues"]),
                           sources={k: v["source"] for k, v in st["labels"].items()})
        page.screenshot(path=str(P5 / "upload_four_panels_deutan0.7.png"))
        # ---- malformed labels.json / bad files through the upload card
        tmp = P5 / "tmp"; tmp.mkdir(exist_ok=True)
        (tmp / "bad.json").write_text("{oops"); (tmp / "fake.glb").write_bytes(b"this is not a glb"); (tmp / "notes.txt").write_text("hi"); (tmp / "empty.glb").write_bytes(b"")
        (tmp / "badshape.json").write_text("[1,2]")
        page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached")
        page.get_by_label("GLB file").set_input_files(str(EX / "scene.glb")); page.get_by_test_id("drop-glb-status").wait_for(timeout=120000)
        for f in ("bad.json", "badshape.json"):
            page.get_by_label("labels.json").set_input_files(str(tmp / f)); page.wait_for_timeout(800)
            R["bad"][f"upload labels.json {f}"] = page.get_by_test_id("drop-labels").inner_text()
        page.screenshot(path=str(P5 / "upload_bad_labels.png"))
        for f in ("fake.glb", "empty.glb", "notes.txt"):
            page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached")
            page.get_by_label("GLB file").set_input_files(str(tmp / f)); page.wait_for_timeout(1500)
            R["bad"][f"upload glb {f}"] = page.get_by_test_id("drop-glb").inner_text()
            if f == "fake.glb": page.screenshot(path=str(P5 / "upload_bad_glb.png"))
        # ---- the shipped GLBs through the upload card
        for g in sorted((ROOT / "viewer/public/scenes").glob("*.glb")):
            page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached")
            t0 = time.time(); page.get_by_label("GLB file").set_input_files(str(g))
            row = dict(mb=round(g.stat().st_size / 1048576, 1))
            try:
                page.wait_for_function("() => /mesh|object/i.test(document.querySelector('[data-testid=drop-glb-status]')?.innerText || '') || document.querySelector('[data-testid=drop-glb]')?.dataset.state === 'failed'", timeout=180000)
                row["load_s"] = round(time.time() - t0, 1); row["state"] = page.get_by_test_id("drop-glb").get_attribute("data-state"); row["status"] = page.get_by_test_id("drop-glb-status").inner_text()[:160]
                page.wait_for_function("() => ['done','failed'].includes(document.querySelector('[data-testid=analysis]')?.dataset.state)", timeout=240000)
                row["analysis_s"] = round(time.time() - t0, 1); row["analysis"] = page.get_by_test_id("analysis").inner_text()[:200]
            except Exception as e:
                row["error"] = str(e)[:200]
            R["others"][g.name] = row; print(g.name, row, flush=True)
        R["page_errors"] = errs[:10]; ctx.close()
    json.dump(R, open(P5 / "results.json", "w"), indent=1, default=str)

if __name__ == "__main__": run()
