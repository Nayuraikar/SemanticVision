"""V4 capture: scenes sNN x observer x {standard, enhanced} x 3 geometric cameras (0 orbit, 1 standing eye, 2 close; manifest.json 'cameras'). Resumable. Writes docs/final_eval_v4/data/captures.
usage: capture_v4.py scene[,scene..] [--sevs 0.4,0.7,1.0] [--data DIR] [--tag s]"""
import sys, time, pathlib, traceback, glob, json, argparse, math
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval"))
import capture as cap, pwlib
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]   # D3
def launch_1254(pw, name="eval"):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), executable_path=EXE, args=pwlib.GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30"); return ctx, ctx.new_page()
cap.launch = launch_1254
ap = argparse.ArgumentParser(); ap.add_argument("scenes"); ap.add_argument("--sevs", default="0.4,0.7,1.0"); ap.add_argument("--data", default=str(ROOT / "docs/final_eval_v4/data/captures")); ap.add_argument("--tag", default="s"); ap.add_argument("--kinds", default="deutan,protan,tritan"); ap.add_argument("--variants", default="enhanced,standard"); ap.add_argument("--src", default=str(ROOT / "docs/final_eval_v4/scenes/out")); a = ap.parse_args()
cap.DATA = pathlib.Path(a.data); CUR = {}
def set_camera_v4(page, c, elev_rad=None):
    cam = list(CUR["cams"].values())[c]; page.evaluate("""(q) => { const s = window.__sim; s.setMode('orbit'); s.orbit.target.set(q.t[0], q.t[1], q.t[2]);
        s.orbit.azimuth = q.az; s.orbit.elevation = q.el; s.orbit.radius = q.r; }""", dict(t=cam["target"], az=cam["azimuth_deg"] * math.pi / 180, el=cam["elevation_deg"] * math.pi / 180, r=cam["radius"])); page.wait_for_timeout(800)
cap.set_camera = set_camera_v4
OBS = [(k, float(s)) for k in a.kinds.split(",") for s in a.sevs.split(",")]
for sc in a.scenes.split(","):
    cap.EXAMPLE[sc] = f"v4rich_{sc}"; CUR["cams"] = json.load(open(pathlib.Path(a.src) / sc / "manifest.json"))["cameras"]
    for k, s in OBS:
        for var in a.variants.split(","):
            t = time.time(); r = None
            for attempt in range(2):
                try: r = cap.run(sc, k, s, var, cams=[0, 1, 2]); break
                except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
            print(f"{sc} {k}{s} {var} {r} {time.time()-t:.0f}s", flush=True)
