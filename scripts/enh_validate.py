"""Enhanced vs Standard capture (Playwright, sim paused). Needs :5173 and :8000.
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/enh_validate.py [case ...]"""
import sys, json, time, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
from PIL import Image
E = OUT / "enh"; (E / "data").mkdir(parents=True, exist_ok=True); (E / "shots").mkdir(exist_ok=True)
CASES = {  # name: (scene, observer, mode)
    "road_whole": ("road", ("deutan", .7), "whole"), "road_medium": ("road", ("deutan", .7), "medium"),
    "city_deutan": ("city", ("deutan", .7), "whole"), "city_protan": ("city", ("protan", .7), "whole"),
    "test_deutan": ("test", ("deutan", .5), "whole"),
    "hospital": ("hospital", ("deutan", .7), "whole"), "industrial": ("industrial", ("deutan", .7), "whole"), "railway": ("railway", ("deutan", .7), "whole"),
}
LIGHT = {"on": dict(realistic=True, originalGeometry=False), "off": dict(realistic=False, originalGeometry=True)}
def open_city(page):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").filter(has_text="city_street").click()
    page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def open_test(page):
    ex = ROOT / "examples" / "test"
    page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached", timeout=60000)
    page.get_by_label("labels.json").set_input_files(str(ex / "labels.json")); page.get_by_label("GLB file").set_input_files(str(ex / "scene.glb"))
    page.get_by_test_id("drop-glb-status").wait_for(timeout=120000)
    page.wait_for_function("() => ['done','failed'].includes(document.querySelector('[data-testid=analysis]')?.dataset.state)", timeout=300000)
    page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def settle(page, n0):
    t0 = time.time()
    while time.time() - t0 < 300:
        st = live(page)
        if st["reply"] and st["reply"]["n"] > n0 and st["pairs"] and page.get_by_test_id("correcting-chip").count() == 0 and st["rendered"]: break
        page.wait_for_timeout(700)
    page.wait_for_timeout(7000)
def pick(page, variant):
    page.evaluate("""v => { for (const l of document.querySelectorAll('[data-testid=correct-variant] label')) if (l.textContent.trim().toLowerCase() === v) l.querySelector('input').click(); }""", variant)
def run(names):
    with sync_playwright() as pw:
        ctx, page = launch(pw, "enh"); errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        ctx.add_init_script("window.__svPause = true; window.__svDt = 1/30")
        page.goto(WEB)
        for name in names:
            scene, (kind, sev), mode = CASES[name]
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            set_observer_ui(page, kind, sev)
            for light, lp in LIGHT.items():
                out = E / "data" / f"{name}_{light}.json"
                if out.exists(): continue
                page.evaluate("p => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, correct: p.mode, correctionVariant: 'enhanced', ...p.lp }))", dict(mode=mode, lp=lp)); page.reload()
                res = {"case": name, "scene": scene, "observer": [kind, sev], "mode": mode, "light": light}
                try:
                    t0 = time.time()
                    if scene == "city": open_city(page)
                    elif scene == "test": open_test(page)
                    else: open_scene(page, scene)
                    to_experience(page)
                    for variant in ("standard", "enhanced"):
                        n0 = (live(page)["reply"] or {"n": 0})["n"] if variant == "standard" and False else (live(page)["reply"] or {"n": 0})["n"]
                        if variant == "standard": pick(page, "standard")
                        else: pick(page, "enhanced")
                        settle(page, n0)
                        st = live(page)
                        A, B, C, Dd = pane_crops(page)
                        for tag, arr in zip("ABCD", (A, B, C, Dd)):
                            Image.fromarray(arr.astype("uint8")).save(E / "shots" / f"{name}_{light}_{variant}_{tag}.png")
                        res[variant] = dict(rendered=st["rendered"], pairs=st["pairs"], reply=st["reply"], labels=st["labels"], coverage=st["coverage"])
                        print(name, light, variant, (st["pairs"] or {}).get("counts"), round(time.time() - t0), flush=True)
                except Exception as e:
                    res["error"] = str(e)[:400]; print("ERR", name, light, str(e)[:300], flush=True); page.screenshot(path=str(E / "shots" / f"err_{name}_{light}.png"))
                res["page_errors"] = errs[:5]
                json.dump(res, open(out, "w"), default=str)
        ctx.close()
if __name__ == "__main__": run(sys.argv[1:] or list(CASES))
