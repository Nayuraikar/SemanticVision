"""R4: real-WebGL runs of the built-in scenes not run in v3 (D10), with a per-cell timeout and settle check; every cell is recorded (ok / not_settled / timeout / error + reason), none dropped.
usage: webgl_drive_v32.py OUTTAG PASS(deutan|protan|tritan) [scene,...]. Harness: viewer/src/live/webglEval.ts unmodified; needs vite :5173, profile_app :8000, collector webgl_collect_v3.mjs :5199 (rows land in docs/final_eval_v3/data/webgl/rows/OUTTAG.jsonl)."""
import sys, json, time, glob, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[4]; D = R / "docs" / "final_eval_v3" / "v3_2" / "data"; D.mkdir(exist_ok=True)
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]
TAG, KIND = sys.argv[1], sys.argv[2]; SEV = {"deutan": 1.0, "protan": 0.5, "tritan": 1.0}[KIND]
CARDS = {"industrial": "Industrial plant", "railway": "Railway station", "hospital": "Hospital", "airport": "Airport", "supermarket": "Supermarket"}
SC = sys.argv[3].split(",") if len(sys.argv) > 3 else list(CARDS); VARS = ("standard", "enhanced", "b1"); CELL_TIMEOUT = 300; OPEN_TIMEOUT = 300
GPU = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]; STAT = D / f"webgl_status_{TAG}.jsonl"
def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)
def rec(**r): open(STAT, "a").write(json.dumps(r) + "\n")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=EXE, args=GPU, headless=True)
    def fresh():
        page = b.new_page(viewport={"width": 1600, "height": 950}); page.on("pageerror", lambda e: log("PAGEERROR", str(e)[:200]))
        page.goto("http://localhost:5173/?dev=1"); page.wait_for_timeout(2500); page.evaluate("async () => { window.__h = await import('/src/live/webglEval.ts'); window.__s = await import('/src/live/webglStress.ts'); }"); return page
    page = fresh(); PROF = page.evaluate("([k,s]) => window.__h.makeProfile(k, s)", [KIND, SEV]); page.close()      # as webgl_drive_v3: profile made once, reused in fresh pages
    for scene in SC:
        page = fresh(); t0 = time.time()
        try:
            prof = PROF
            specs = [dict(card=CARDS[scene], scene=scene, split="v3_2", profile=prof, kind=KIND, severity=SEV, variant=v, png=f"{TAG}_{scene}_{KIND}_{v}") for v in VARS]
            page.evaluate("([s,f]) => { window.__mp = window.__h.runMatrix(s, f); }", [specs, TAG]); seen, last = 0, time.time(); fail = None
            while True:
                st = page.evaluate("() => window.__jobs && window.__jobs.matrix") or {}; lg = st.get("log") or []
                if len(lg) > seen:
                    for line in lg[seen:]: log(scene, KIND, line[:200]); rec(scene=scene, kind=KIND, sev=SEV, variant=VARS[min(seen, 2)], status="error" if "ERROR" in line else ("ok" if "settled=true" in line else "not_settled"), reason=line[:200], wall_s=round(time.time() - t0)); seen += 1
                    last = time.time()
                if st.get("state") == "done" or seen >= 3: break
                if time.time() - last > (CELL_TIMEOUT if seen else OPEN_TIMEOUT): fail = f"no cell finished within {CELL_TIMEOUT if seen else OPEN_TIMEOUT} s (scene open or settle)"; break
                time.sleep(3)
            for v in VARS[seen:]: rec(scene=scene, kind=KIND, sev=SEV, variant=v, status="timeout" if fail else "error", reason=fail or f"state={st.get('state')} err={str(st.get('error'))[:150]}", wall_s=round(time.time() - t0))
        except Exception as e:
            log(scene, "ERROR", repr(e)[:300])
            for v in VARS: rec(scene=scene, kind=KIND, sev=SEV, variant=v, status="error", reason=repr(e)[:250], wall_s=round(time.time() - t0))
        page.close(); log("done", scene, KIND, f"{time.time()-t0:.0f}s")
    b.close()
