"""EXTRA checks: severity 0 (A=B=C=D) and strength 0 / 100, Enhanced, Road and test, both lighting modes."""
import sys, json, time, pathlib, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from capture import *
def poll_stable(page, reads=3, gap=1500, limit=60):
    last = None; same = 0; t0 = time.time()
    while time.time() - t0 < limit:
        cur = json.dumps(page.evaluate(JS_OBJECTS)); 
        same = same + 1 if cur == last else 0; last = cur
        if same >= reads: return True
        page.wait_for_timeout(gap)
    return False
def maxdiff(objs, key1, key2):
    m = 0.0; who = None
    for o in objs:
        for a, b in ((o["A"], o["D"]), (o["AE"], o["DE"])):
            d = float(np.abs(np.array(a) - np.array(b)).max())
            if d > m: m, who = d, o["id"]
    return m, who
def pix(p, q): return int(np.abs(np.asarray(Image.open(V / p), int) - np.asarray(Image.open(V / q), int)).max())
def slider(page, pct):
    page.evaluate("""v => { const el = document.querySelector('input[aria-label="correction strength"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el, String(v)); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }""", pct)
def run(light):
    out = {}
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(str(PROFILE / f"enhv_x_{light}"), args=GPU, headless=True, viewport={"width": 1600, "height": 950})
        page = ctx.new_page(); ctx.add_init_script("window.__svPause = true; window.__svDt = 1/30"); page.goto(f"{WEB}/?dev=1")
        for scene in ("road", "test"):
            # severity 0
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }"); set_observer_ui(page, "deutan", 0); prefs(page, light); page.reload()
            open_any(page, scene); to_experience(page); pick(page, "enhanced")
            try: page.get_by_test_id("no-correction-chip").wait_for(timeout=60000)
            except Exception as e: out[f"{scene}_sev0_chip"] = "missing"
            page.wait_for_timeout(4000); poll_stable(page)
            s = snapshot(page, f"extra_{scene}_{light}_sev0"); md, who = maxdiff(s["objects"], "A", "D")
            sh = s["shots"]; r = dict(palette_max_abs_A_vs_D=md, worst=who, pairs=s["counts"], reply=s["reply"], cues=len(s["cues"]),
                  pane_max_abs=dict(AB=pix(sh["A"], sh["B"]), AC=pix(sh["A"], sh["C"]), AD=pix(sh["A"], sh["D"])), panes=[(p["x"], p["y"], p["w"], p["h"]) for p in s["panes"]])
            out[f"{scene}_sev0"] = r; print(scene, light, "sev0", r, flush=True)
            # strength
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }"); set_observer_ui(page, "deutan", 0.7); prefs(page, light); page.reload()
            open_any(page, scene); to_experience(page); n0 = (live(page)["reply"] or {"n": 0})["n"]; pick(page, "enhanced"); settle(page, n0)
            poll_stable(page); full1 = snapshot(page, f"extra_{scene}_{light}_str100a")
            slider(page, 0); page.wait_for_timeout(2000); st0 = poll_stable(page, reads=4); z = snapshot(page, f"extra_{scene}_{light}_str0")
            slider(page, 100); page.wait_for_timeout(2000); st1 = poll_stable(page, reads=4); full2 = snapshot(page, f"extra_{scene}_{light}_str100b")
            md0, w0 = maxdiff(z["objects"], "A", "D")
            d12 = max((float(np.abs(np.array(a["D"]) - np.array(b["D"])).max()) for a, b in zip(full1["objects"], full2["objects"])), default=0)
            dfull, wfull = maxdiff(full1["objects"], "A", "D")
            out[f"{scene}_strength"] = dict(strength_reported=[full1["strength"], z["strength"], full2["strength"]], stable=[st0, st1],
                  str0_palette_max_abs_A_vs_D=md0, str0_worst=w0, str0_pane_AD=pix(z["shots"]["A"], z["shots"]["D"]),
                  str100_palette_max_abs_A_vs_D=dfull, str100_worst=wfull, str100_before_vs_after_roundtrip_max_abs=d12,
                  str100_pane_AD=pix(full2["shots"]["A"], full2["shots"]["D"]))
            print(scene, light, "strength", out[f"{scene}_strength"], flush=True)
        ctx.close()
    json.dump(out, open(V / "raw" / f"extra_{light}.json", "w"), indent=1)


def control(light, cases=(("road", "deutan"), ("road", "protan"), ("city", "protan"))):
    """history control: standard -> enhanced -> standard -> enhanced -> standard; palette D per object (no screenshots)"""
    out = {}
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(str(PROFILE / f"enhv_c_{light}"), args=GPU, headless=True, viewport={"width": 1600, "height": 950})
        page = ctx.new_page(); ctx.add_init_script("window.__svPause = true; window.__svDt = 1/30"); page.goto(f"{WEB}/?dev=1")
        for scene, kind in cases:
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }"); set_observer_ui(page, kind, 0.7); prefs(page, light); page.reload()
            open_any(page, scene); to_experience(page); seq = []
            for v in ("standard", "enhanced", "standard", "enhanced", "standard"):
                n0 = (live(page)["reply"] or {"n": 0})["n"]; pick(page, v); settle(page, n0)
                s = snapshot(page, "ctl", save_shots=False); seq.append(dict(variant=v, settled=SETTLED["ok"], objects=s["objects"], counts=s["counts"]))
            out[f"{scene}_{kind}"] = seq; print("control", scene, kind, light, flush=True)
        ctx.close()
    json.dump(out, open(V / "raw" / f"extra_control_{light}.json", "w"))
if __name__ == "__main__":
    (control if len(sys.argv) > 2 and sys.argv[2] == "control" else run)(sys.argv[1])
