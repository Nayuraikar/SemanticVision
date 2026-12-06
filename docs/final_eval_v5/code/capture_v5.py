"""V5 capture of ONE cell: capture_v5.py scene kind sev variant [--force]. 3 geometric cameras from the scene manifest (V4 rule). Writes docs/final_eval_v5/data/captures. Resumable (cached unless --force)."""
import sys, time, pathlib, glob, json, argparse, math
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval"))
import capture as cap, pwlib
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]   # D3
PAGE_TIMEOUT_MS = 180000
def launch_1254(pw, name="eval"):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), executable_path=EXE, args=pwlib.GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30"); page = ctx.new_page(); page.set_default_timeout(PAGE_TIMEOUT_MS); return ctx, page
CUR = {}
def set_camera_v5(page, c, elev_rad=None):
    cam = list(CUR["cams"].values())[c]; page.evaluate("""(q) => { const s = window.__sim; s.setMode('orbit'); s.orbit.target.set(q.t[0], q.t[1], q.t[2]);
        s.orbit.azimuth = q.az; s.orbit.elevation = q.el; s.orbit.radius = q.r; }""", dict(t=cam["target"], az=cam["azimuth_deg"] * math.pi / 180, el=cam["elevation_deg"] * math.pi / 180, r=cam["radius"])); page.wait_for_timeout(800)
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("scene"); ap.add_argument("kind"); ap.add_argument("sev", type=float); ap.add_argument("variant"); ap.add_argument("--force", action="store_true")
    ap.add_argument("--data", default=str(ROOT / "docs/final_eval_v5/data/captures")); ap.add_argument("--src", default=str(ROOT / "docs/final_eval_v5/scenes/out")); a = ap.parse_args()
    cap.launch = launch_1254; cap.set_camera = set_camera_v5; cap.DATA = pathlib.Path(a.data); cap.EXAMPLE[a.scene] = f"v5rich_{a.scene}"
    CUR["cams"] = json.load(open(pathlib.Path(a.src) / a.scene / "manifest.json"))["cameras"]; t = time.time()
    print(a.scene, a.kind, a.sev, a.variant, cap.run(a.scene, a.kind, a.sev, a.variant, cams=[0, 1, 2], force=a.force), f"{time.time()-t:.0f}s", flush=True)
