"""Stability: mean frame-to-frame object colour change (dE00 of per-object median colours, ~10 Hz readback) over 5 s of UNPAUSED animation.
C0 = the original picture A of the same run (natural animation only), C2/C3 = corrected picture D. usage: stability.py [scene ...]"""
import sys, json, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pwlib import *
from capture import LIB, EXAMPLE, srgb8
from objects import medians
from colours import de00
from playwright.sync_api import sync_playwright
OUT = ROOT / "eval" / "results" / "stability.json"
def run(scene, variant, kind="deutan", sev=0.7, secs=5.0):
    with sync_playwright() as pw:
        ctx, page = launch(pw, "stab"); ctx.add_init_script("window.__svPause = false")
        page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        set_prefs(page, variant); set_observer_ui(page, kind, sev); set_prefs(page, variant)
        if scene in LIB: open_scene(page, scene)
        else: open_example(page, EXAMPLE[scene])
        to_experience(page); set_camera(page, 0)
        from capture import settle_cam
        settle_cam(page, sev); samples = []; t0 = time.time()
        while time.time() - t0 < secs:
            L = read_levels(page)
            if L: samples.append((time.time() - t0, live(page)["time"], L)); 
        res = {}
        n = len(samples[0][2]["names"]); ids = samples[0][2]["ids"]
        for key in ("before", "after"):
            meds = [medians(np.clip(s[2][key], 0, 1), s[2]["ids"], n)[0] for s in samples]
            d = [de00(np.nan_to_num(a), np.nan_to_num(b))[~(np.isnan(a[:, 0]) | np.isnan(b[:, 0]))] for a, b in zip(meds[:-1], meds[1:])]
            allv = np.concatenate(d) if d else np.array([0.0]); res[key] = dict(mean=float(allv.mean()), p95=float(np.percentile(allv, 95)), frames=len(samples), sim_time=samples[-1][1] - samples[0][1], hz=len(samples) / secs)
        ctx.close()
    return res
if __name__ == "__main__":
    out = json.loads(OUT.read_text()) if OUT.exists() else {}
    for sc in sys.argv[1:] or ["road", "test", "industrial"]:
        for var in ("standard", "enhanced"):
            k = f"{sc}|{var}"
            if k in out: continue
            out[k] = run(sc, var); OUT.write_text(json.dumps(out, indent=1)); print(k, out[k], flush=True)
