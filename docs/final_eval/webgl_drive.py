"""Stage 2.7: drive viewer/src/live/webglEval.ts (the Phase 3E in-page harness) with headless Chromium on Metal ANGLE.
usage: webgl_drive.py FILE  scene:card:split:kind:sev[,...]   (variants standard,enhanced,b1 for each). Needs: vite dev :5173, profile_app :8000, webgl_collect_final.mjs :5199."""
import sys, json, time, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[2]
FILE = sys.argv[1]; SPECS = [s.split("|") for s in sys.argv[2].split(",")]
GPU = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=GPU, headless=True); page = b.new_page(viewport={"width": 1600, "height": 950})
    page.on("pageerror", lambda e: print("PAGEERROR", str(e)[:300], flush=True))
    page.goto("http://localhost:5173/?dev=1"); page.wait_for_timeout(3000)
    page.evaluate("async () => { window.__h = await import('/src/live/webglEval.ts'); }")
    gl = page.evaluate("() => { const c=document.createElement('canvas').getContext('webgl2'); const x=c.getExtension('WEBGL_debug_renderer_info'); return {r: x? c.getParameter(x.UNMASKED_RENDERER_WEBGL):'?', f: !!c.getExtension('EXT_color_buffer_float')}; }")
    print("GL", gl, flush=True)
    profs = {}
    specs = []
    for scene, card, split, kind, sev in SPECS:
        key = (kind, float(sev))
        if key not in profs: profs[key] = page.evaluate("([k,s]) => window.__h.makeProfile(k, s)", [kind, float(sev)])
        for v in ("standard", "enhanced", "b1"):
            specs.append(dict(card=card, scene=scene, split=split, profile=profs[key], kind=kind, severity=float(sev), variant=v, png=f"{scene}_{kind}{sev}_{v}"))
    page.goto("http://localhost:5173/?dev=1"); page.reload(); page.wait_for_timeout(3000)   # the observer screen lists profiles once at app start
    page.evaluate("async () => { window.__h = await import('/src/live/webglEval.ts'); }")
    page.evaluate("([s,f]) => { window.__mp = window.__h.runMatrix(s, f); }", [specs, FILE])
    t0 = time.time()
    while True:
        st = page.evaluate("() => window.__jobs && window.__jobs.matrix")
        print(int(time.time() - t0), json.dumps(st)[:400], flush=True)
        if st and st.get("state") == "done": break
        time.sleep(30)
    b.close()
