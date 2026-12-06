"""External scene capture (PREREG_V3_3_EXT). Writes docs/final_eval_v3/v3_3_ext/data/captures. Resumable.
usage: capture_ext.py --pilot            one cell: deutan 1.0, enhanced, cam 0; prints load/settle/pause check, visible objects, real confusable pairs
       capture_ext.py                    full: cams 0..300 x protan/deutan/tritan x 0.4/1.0 x standard,enhanced (run only after the pilot passed)"""
import sys, time, json, pathlib, traceback, glob
ROOT = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(ROOT / "eval"))
import capture as cap, pwlib
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]   # D3
def launch_1254(pw, name="eval"):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), executable_path=EXE, args=pwlib.GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    return ctx, ctx.new_page()
cap.launch = launch_1254
EXT = ROOT / "docs" / "final_eval_v3" / "v3_3_ext"; cap.DATA = EXT / "data" / "captures"
cap.EXAMPLE["vcity"] = "v3ext_virtualcity"
SETTLE_LIMIT = 120
POS = "() => { const s = window.__sim; let a = 0, n = 0; for (const m of s.scene.meshes.values()) { m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements; for (let i = 0; i < 16; i++) a += e[i] * (i + 1); n++; } return [a, n, s.worldPaused, window.__svPause === true]; }"
LOG = EXT / "pilot_log.json"; pilot = {}
_settle = cap.settle_cam
def settle_cam(page, sev, timeout=SETTLE_LIMIT):
    p0 = page.evaluate(POS); t = _settle(page, sev, timeout=timeout)
    page.wait_for_timeout(1000); p1 = page.evaluate(POS)
    pilot.update(settle_s=round(t, 1), settled_within_limit=bool(t < SETTLE_LIMIT + 3), world_checksum_before=p0[0], world_checksum_after_1s=p1[0], animation_frozen=bool(p0[0] == p1[0]), worldPaused_flag=p1[2], __svPause=p1[3], n_meshes=p1[1])
    return t
cap.settle_cam = settle_cam
OBS = [(k, s) for k in ("deutan", "protan", "tritan") for s in (0.4, 1.0)]
def run(kind, sev, var, cams):
    t = time.time(); r = None
    for attempt in range(2):
        try: r = cap.run("vcity", kind, sev, var, cams=cams); break
        except Exception as e: r = "ERR " + repr(e)[:200]; traceback.print_exc()
    print(f"vcity {kind}{sev} {var} {r} {time.time()-t:.0f}s", flush=True); return r
if "--pilot" in sys.argv:
    r = run("deutan", 1.0, "enhanced", [0]); m = json.loads((cap.DATA / "vcity" / "deutan1.0" / "enhanced" / "cam0" / "meta.json").read_text())
    pilot.update(result=r, open_s=m["open_s"], solve_wait_s=m["solve_wait_s"], labels=len(m["labels"]), classes=sorted({l["class"] for l in m["labels"].values()}) if isinstance(m["labels"], dict) else None, console_errors=m["console_errors"], rollbacks=m["rollbacks"])
    LOG.write_text(json.dumps(pilot, indent=1, default=str)); print(json.dumps(pilot, indent=1, default=str))
else:
    for k, s in OBS:
        for var in ("enhanced", "standard"): run(k, s, var, cap.CAMS)
