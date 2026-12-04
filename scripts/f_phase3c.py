"""Phase 3c/3d/4 data: corrector v2 per scene x kind x severity in the real app (Playwright). Resumable.
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/f_phase3c.py [--tag NAME] [--scenes ...] [--sevs ...] [--kinds ...]"""
import sys, json, time, argparse, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument("--tag", default="p3c"); ap.add_argument("--scenes", nargs="+", default=SCENES)
ap.add_argument("--sevs", nargs="+", type=float, default=[0, .25, .5, .75, 1.0]); ap.add_argument("--kinds", nargs="+", default=["protan", "deutan", "tritan"])
ap.add_argument("--extra", action="store_true", help="strength slider + panel D checks"); ap.add_argument("--realistic", default=""); ap.add_argument("--prefs", default="", help="extra prefs JSON, e.g. {\"originalGeometry\": true}"); ap.add_argument("--pause", action="store_true", help="world paused (sim.worldPaused) from the first frame: deterministic")
a = ap.parse_args()
D = OUT / "phase3"; D.mkdir(exist_ok=True); F = D / f"{a.tag}.json"
R = json.load(open(F)) if F.exists() else {}

def setslider(page, v):
    page.evaluate("""v => { const el = document.querySelector('input[aria-label="correction strength"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el, String(v));
        el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }""", v)

def settle(page, sev, timeout=300):
    if sev == 0:
        page.get_by_test_id("no-correction-chip").wait_for(timeout=60000); page.wait_for_timeout(2000); return
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = live(page)
        if st["pairs"] and st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(700)
    if a.pause:   # deterministic runs: wait until the result is unchanged for 6 s
        last, same = None, 0
        while same < 6 and time.time() - t0 < timeout:
            p = live(page)["pairs"] or {}; sg = json.dumps([p.get("counts"), p.get("changed"), [(r["a"], r["b"], r["outcome"]) for r in p.get("rows", [])]], sort_keys=True)
            same = same + 1 if sg == last else 0; last = sg; page.wait_for_timeout(1000)
        return
    page.wait_for_timeout(5000)

def grab(page, scene, kind, sev):
    st = live(page); p = st["pairs"]
    rows = lambda rs: [dict(a=r["a"], b=r["b"], names=r["names"], lamp=r.get("lamp"), before=r["before"], after=r["after"], target=r.get("target"), outcome=r["outcome"]) for r in (rs or [])]
    d = dict(scene=scene, kind=kind, sev=sev, panes=len(st["panes"]), reply=bool(st["reply"]),
             counts=(p or {}).get("counts"), n_rows=len((p or {}).get("rows", [])), n_key=len((p or {}).get("key", [])), changed=(p or {}).get("changed"),
             worsened=(p or {}).get("worsened"), shift=(p or {}).get("shift"), rows=rows((p or {}).get("rows")), lamps=rows((p or {}).get("lamps")),
             cues=len(st["cues"]), cuesOmitted=st["cuesOmitted"], ranking=st["ranking"], rendered=st["rendered"],
             labels={k: {x: v.get(x) for x in ("class", "noun", "role", "name", "color", "colour")} for k, v in (st["labels"] or {}).items()} if st["labels"] else {},
             moved=sum(1 for r in st["rendered"] if max(abs(x - y) for x, y in zip(r["before"], r["after"])) > 1e-3), coverage=st["coverage"])
    return d

with sync_playwright() as pw:
    ctx, page = launch(pw, "p3c"); errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
    if a.pause: ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    if a.prefs: page.evaluate("m => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, ...JSON.parse(m) }))", a.prefs)
    elif a.realistic: page.evaluate("m => localStorage.setItem('sv.prefs', JSON.stringify({ realistic: m === 'true' }))", a.realistic)
    for kind in a.kinds:
        for sev in a.sevs:
            if sev == 0 and kind != a.kinds[0]: continue
            set_observer_ui(page, kind, sev, 1.0)
            for scene in a.scenes:
                key = f"{scene}|{kind}|{sev}"
                if key in R and not a.extra: continue
                t0 = time.time()
                try:
                    open_scene(page, scene); to_experience(page); settle(page, sev)
                    d = grab(page, scene, kind, sev); d["seconds"] = round(time.time() - t0, 1)
                    if a.extra:
                        import numpy as np
                        x = {}
                        A, B, C, Dd = pane_crops(page)
                        x["D_vs_A_mean_abs"] = float(np.abs(Dd - A).mean()); x["C_vs_B_mean_abs"] = float(np.abs(C - B).mean()); x["B_vs_A_mean_abs"] = float(np.abs(B - A).mean())
                        for s_ in (0, 100):
                            setslider(page, s_); page.wait_for_timeout(3500)
                            A, B, C, Dd = pane_crops(page)
                            x[f"strength{s_}"] = dict(C_vs_B=float(np.abs(C - B).mean()), D_vs_A=float(np.abs(Dd - A).mean()), strength=live(page)["strength"])
                        setslider(page, 100); d["extra"] = x
                    R[key] = d
                    print(key, d["counts"], "changed", d["changed"], "cues", d["cues"], d["seconds"], "s", flush=True)
                except Exception as e:
                    R[key] = dict(scene=scene, kind=kind, sev=sev, error=str(e)[:300]); print("ERR", key, str(e)[:200], flush=True)
                    page.screenshot(path=str(D / f"err_{a.tag}_{scene}_{kind}_{sev}.png"))
                json.dump(R, open(F, "w"))
    R["_page_errors"] = errs[:10]; json.dump(R, open(F, "w")); ctx.close()
