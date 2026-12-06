"""Phase E / A2 driver (real WebGL, headless Chromium on ANGLE Metal, unmodified in-page harness viewer/src/live/webglEval.ts and webglStress.ts).
usage: webgl_drive_v3.py matrix FILE "scene|card|kind|sev,..."      -> every spec x variants standard,enhanced,b1 (rows in data/webgl/rows/FILE.jsonl)
       webgl_drive_v3.py tamper FILE "scene|card|kind|sev,..."      -> B1 + stressTamper modes authored and swap (rows in data/webgl/rows/stress_FILE.jsonl)
Needs: vite :5173, profile_app :8000, webgl_collect_v3.mjs :5199. The Playwright build installed is 1254 (D3)."""
import sys, json, time, glob, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[3]
EXE = sorted(glob.glob(str(pathlib.Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1254/*/chrome-headless-shell")))[0]
mode, FILE = sys.argv[1], sys.argv[2]; SPECS = [s.split("|") for s in sys.argv[3].split(",")]
GPU = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=EXE, args=GPU, headless=True)
    def fresh():
        page = b.new_page(viewport={"width": 1600, "height": 950}); page.on("pageerror", lambda e: log("PAGEERROR", str(e)[:200]))
        page.goto("http://localhost:5173/?dev=1"); page.wait_for_timeout(2500)
        page.evaluate("async () => { window.__h = await import('/src/live/webglEval.ts'); window.__s = await import('/src/live/webglStress.ts'); }"); return page
    page = fresh(); gl = page.evaluate("() => { const c=document.createElement('canvas').getContext('webgl2'); const x=c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(x.UNMASKED_RENDERER_WEBGL); }"); log("GL", gl)
    profs = {}
    for _, _, kind, sev in SPECS:
        if (kind, sev) not in profs: profs[(kind, sev)] = page.evaluate("([k,s]) => window.__h.makeProfile(k, s)", [kind, float(sev)])
    page.close()
    for scene, card, kind, sev in SPECS:       # one fresh page per scene x observer: avoids state build-up over a long run
        page = fresh(); prof = profs[(kind, sev)]; t0 = time.time(); meta = dict(scene=scene, kind=kind, severity=float(sev), observer=prof)
        try:
            if mode == "matrix":
                specs = [dict(card=card, scene=scene, split="v3", profile=prof, kind=kind, severity=float(sev), variant=v, png=f"{FILE}_{scene}_{kind}{sev}_{v}") for v in ("standard", "enhanced", "b1")]
                page.evaluate("([s,f]) => { window.__mp = window.__h.runMatrix(s, f); }", [specs, FILE])
                while True:
                    st = page.evaluate("() => window.__jobs && window.__jobs.matrix")
                    if st and st.get("state") == "done": log(scene, kind, sev, "matrix", json.dumps(st.get("log"))[-300:]); break
                    time.sleep(3)
                    if time.time() - t0 > 900: log(scene, kind, sev, "TIMEOUT"); break
            else:
                for m in ("authored", "swap"):
                    page.evaluate("async ([p, c]) => { await window.__h.setObserverProfile(p); await window.__h.openScene(c, 'b1'); }", [prof, card])
                    r = page.evaluate("async ([meta, mode]) => { const r = await window.__s.stressTamper(meta, { mode, count: 3, persist: true, watchMs: 20000 }); return { rej: r.rejections, still: r.victims_still_drawn, n: r.count, phase: r.phase, guard: r.guard }; }", [dict(meta, file=FILE), m])
                    log(scene, kind, sev, "tamper", m, json.dumps(r))
        except Exception as e: log(scene, kind, sev, mode, "ERROR", repr(e)[:300])
        page.close(); log("done", scene, kind, sev, f"{time.time()-t0:.0f}s")
    b.close()
