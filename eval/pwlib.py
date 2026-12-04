"""Playwright helpers for the evaluation harness. Reuses scripts/f_pw.py (read-only) for observer setup / scene opening."""
import sys, time, json, base64, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from f_pw import WEB, API, GPU, set_observer_ui, open_scene, live  # noqa: E402
from f_phase2 import to_experience  # noqa: E402

def launch(pw, name="eval"):
    ctx = pw.chromium.launch_persistent_context(str(ROOT / ".e2e-cache" / name), args=GPU, headless=True, viewport={"width": 3400, "height": 760})
    ctx.add_init_script("localStorage.setItem('sv.dev','1'); window.__svPause = true; window.__svDt = 1/30")
    return ctx, ctx.new_page()

def set_prefs(page, variant, shipped=False):
    prefs = {"v": 4, "realistic": bool(shipped), "originalGeometry": not shipped, "correctionVariant": variant, "correctionPath": "v2"}
    page.evaluate("p => { localStorage.setItem('sv.dev','1'); localStorage.setItem('sv.prefs', JSON.stringify(p)); }", prefs)

def open_example(page, slug):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").first.wait_for(timeout=60000)
    page.get_by_test_id("card-example").filter(has_text=slug).first.click()
    page.get_by_test_id("example-report").wait_for(timeout=180000)
    page.evaluate("() => { delete window.__live; }")
    page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)

def settle(page, sev, timeout=300):
    """wait until a reply exists and 'Correcting...' has cleared; returns seconds waited"""
    t0 = time.time()
    if sev == 0:
        page.get_by_test_id("no-correction-chip").wait_for(timeout=60000); page.wait_for_timeout(1500); return time.time() - t0
    while time.time() - t0 < timeout:
        st = live(page)
        if st["reply"] and page.get_by_test_id("correcting-chip").count() == 0: break
        page.wait_for_timeout(500)
    page.wait_for_timeout(2500)
    return time.time() - t0

def set_camera(page, az_deg, elev_rad=0.349):
    """orbit mode, fixed: azimuth az_deg, elevation 20 deg, radius = the scene's default orbit radius"""
    page.evaluate("""([a,e]) => { const s = window.__sim; s.setMode('orbit'); if (!s.__r0) s.__r0 = s.orbit.radius;
        s.orbit.azimuth = a*Math.PI/180; s.orbit.elevation = e; s.orbit.radius = s.__r0; }""", [az_deg, elev_rad])
    page.wait_for_timeout(800)

READ_JS = """() => {
  const sim = window.__sim, ids = [...sim.scene.meshes.keys()], meshes = ids.map(i => sim.scene.meshes.get(i));
  const L = window.__panels.readLevels(sim.scene.root, sim.camera, meshes);
  if (!L) return null;
  const b64 = (f) => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  return { w: L.width, h: L.height, names: ids, ids: b64(L.ids), before: b64(L.before), after: b64(L.after) };
}"""

def read_levels(page):
    r = page.evaluate(READ_JS)
    if r is None: return None
    w, h = r["w"], r["h"]
    f = lambda k, dt, shape: np.frombuffer(base64.b64decode(r[k]), dt).reshape(shape)
    return dict(w=w, h=h, names=r["names"], ids=f("ids", np.uint16, (h, w)), before=f("before", np.float32, (h, w, 4))[::-1, :, :3].copy(), after=f("after", np.float32, (h, w, 4))[::-1, :, :3].copy(), ids_flip=True)
