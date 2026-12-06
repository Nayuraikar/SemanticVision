"""v3 capture queue (Standard and Enhanced for fresh scenes g28-g33, 6 observers). Writes docs/final_eval_v3/data/captures. Resumable (eval/capture.run returns 'cached').
usage: capture_v3.py scene[,scene...]"""
import sys, time, pathlib, traceback
ROOT = pathlib.Path(__file__).resolve().parents[4]; sys.path.insert(0, str(ROOT / "eval"))
import capture as cap
import glob, pwlib
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]   # installed build is 1254, pwlib's Playwright wants 1255 (D3 in DEVIATIONS.md)
def launch_1254(pw, name="eval"):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), executable_path=EXE, args=pwlib.GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    return ctx, ctx.new_page()
cap.launch = launch_1254
cap.DATA = ROOT / "docs" / "final_eval_v3" / "v3_3" / "data" / "captures"
for i in range(28, 34): cap.EXAMPLE[f"g{i}"] = f"v3fresh_g{i}"
OBS = [(k, s) for k in ("deutan", "protan", "tritan") for s in (0.4, 0.7, 1.0)]
for sc in sys.argv[1].split(","):
    for k, s in OBS:
        for var in ("enhanced", "standard"):
            t = time.time(); r = None
            for attempt in range(2):
                try: r = cap.run(sc, k, s, var); break
                except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
            print(f"{sc} {k}{s} {var} {r} {time.time()-t:.0f}s", flush=True)
