"""Enhanced-verify capture (read-only on app code). Sim paused, ?dev=1. Needs :5173 and :8000 (scripts/start.sh).
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python artifacts/final-validation/enh_verify/capture.py LIGHT [scene:kind ...]
LIGHT = ship (Realistic ON, Original geometry OFF) | meas (Realistic OFF, Original geometry ON)"""
import sys, json, time, pathlib, io
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts"))
from f_pw import WEB, GPU, live, set_observer_ui, open_scene
from f_phase2 import to_experience
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
V = pathlib.Path(__file__).resolve().parent; (V / "raw").mkdir(exist_ok=True); (V / "shots").mkdir(exist_ok=True)
PROFILE = pathlib.Path("/private/tmp/claude-501/s/272532553311/scratchpad")
SCENES = ["road", "city", "test", "hospital", "industrial", "railway"]
LIGHTS = {"ship": dict(realistic=True, originalGeometry=False), "meas": dict(realistic=False, originalGeometry=True)}

JS_OBJECTS = """() => {
  const L = window.__live, rend = new Map(window.__engine.measuredColours.map(r => [r.id, r]));
  const cam = window.__sim.camera, out = [], P = window.__panels, root = window.__sim.scene.root;
  const rd = (m) => { const mat = m.material, t = mat.userData.svTexMean, e = mat.userData.svEmiMean;
    return { alb: [mat.color.r, mat.color.g, mat.color.b].map((v, k) => v * (t ? t[k] : 1)),
             emi: [mat.emissive.r, mat.emissive.g, mat.emissive.b].map((v, k) => v * mat.emissiveIntensity * (e ? (e[k] > 1e-3 ? e[k] : 0) : 1)) }; };
  P.show(root, "orig"); const A = new Map(); for (const [id, m] of window.__sim.scene.meshes) A.set(id, rd(m));
  P.show(root, "corr"); const D = new Map(); for (const [id, m] of window.__sim.scene.meshes) D.set(id, rd(m));
  P.show(root, "orig");
  for (const [id, m] of window.__sim.scene.meshes) {
    const lab = L.labels[id]; if (!lab) continue;
    let ndc = null;
    try {
      m.updateWorldMatrix(true, false); const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox, V3 = m.position.constructor; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, front = 0;
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
        const p = new V3(x, y, z).applyMatrix4(m.matrixWorld).project(cam);
        if (p.z < 1) front++; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }
      if (front > 0) ndc = [x0, y0, x1, y1];
    } catch (err) {}
    const r = rend.get(id), a = A.get(id), d = D.get(id);
    out.push({ id, cls: lab.class, noun: lab.noun, role: lab.role, state: lab.state, tags: lab.task_tags || [], hasOv: P.pal.has(id),
      A: a.alb, AE: a.emi, D: d.alb, DE: d.emi, ndc, rendered: r ? { before: r.before, after: r.after, pixels: r.pixels } : null });
  }
  return out;
}"""

def open_city(page):
    page.goto(f"{WEB}/#/scenes"); page.reload(); page.get_by_test_id("card-example").filter(has_text="city_street").click()
    page.get_by_test_id("example-report").wait_for(timeout=180000); page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def open_test(page):
    ex = ROOT / "examples" / "test"
    page.goto(f"{WEB}/#/upload-scene"); page.reload(); page.get_by_label("GLB file").wait_for(state="attached", timeout=60000)
    page.get_by_label("labels.json").set_input_files(str(ex / "labels.json")); page.get_by_label("GLB file").set_input_files(str(ex / "scene.glb"))
    page.get_by_test_id("drop-glb-status").wait_for(timeout=120000)
    page.wait_for_function("() => ['done','failed'].includes(document.querySelector('[data-testid=analysis]')?.dataset.state)", timeout=300000)
    page.get_by_role("button", name="Open the scene").click()
    page.wait_for_function("() => location.hash === '#/explore' && window.__live && window.__live.frames > 20", timeout=300000, polling=500)
def open_any(page, scene):
    if scene == "city": open_city(page)
    elif scene == "test": open_test(page)
    else: open_scene(page, scene)

SETTLED = {}
def settle(page, n0, sev=0.7, wait_reply=True):
    """chip gone + reply stable for 4 s; after the first reply, at most 45 s more (recorded as unsettled)"""
    t0 = time.time(); last = None; since = time.time(); first = None; SETTLED["ok"] = False
    while time.time() - t0 < 300:
        st = live(page); n = st["reply"]["n"] if st["reply"] else 0
        chip = page.get_by_test_id("correcting-chip").count()
        ok = (not wait_reply) or (n > n0 and st["pairs"] and st["rendered"])
        if ok and first is None: first = time.time()
        if n != last: last, since = n, time.time()
        if ok and chip == 0 and time.time() - since > 4: SETTLED["ok"] = True; break
        if first and chip == 0 and time.time() - first > 45: break
        page.wait_for_timeout(500)
    page.wait_for_timeout(1500)

def pick(page, variant):
    page.evaluate("""v => { for (const l of document.querySelectorAll('[data-testid=correct-variant] label')) if (l.textContent.trim().toLowerCase() === v) l.querySelector('input').click(); }""", variant)

def panes(page):
    st = live(page); box = page.locator(".lv-canvas").bounding_box()
    page.add_style_tag(content=".lv-overlay,.lv-status,.lv-guide,.lv-prompt,.lv-used{visibility:hidden}")
    page.wait_for_timeout(250)
    img = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
    page.evaluate("() => document.querySelector('style:last-of-type').remove()")
    out = []
    for p in st["panes"]:
        x, y = box["x"] + p["x"], box["y"] + p["y"]
        out.append(img.crop((int(x), int(y), int(x + p["w"]), int(y + p["h"]))))
    return out, st["panes"]

def snapshot(page, tag, save_shots=True):
    st = live(page)
    objs = page.evaluate(JS_OBJECTS)
    shots = {}
    if save_shots:
        ims, pn = panes(page)
        for name, im in zip("ABCD", ims):
            p = V / "shots" / f"{tag}_{name}.png"; im.save(p); shots[name] = str(p.relative_to(V))
    return dict(objects=objs, shots=shots, panes=st["panes"], strength=st["strength"], observer=st["observer"], mode=st["mode"],
                cues=[{"id": c["id"], "tag": c["tag"], "text": c["text"]} for c in st["cues"]], cuesOmitted=st["cuesOmitted"],
                reply=st["reply"], counts=(st["pairs"] or {}).get("counts"), rows=(st["pairs"] or {}).get("rows"), step=st["step"],
                camera=st["camera"], rendered_n=len(st["rendered"] or []))

def prefs(page, light, mode="whole", variant="enhanced"):
    page.evaluate("p => localStorage.setItem('sv.prefs', JSON.stringify({ v: 4, correct: p.mode, correctionVariant: p.variant, ...p.lp }))",
                  dict(mode=mode, variant=variant, lp=LIGHTS[light]))

def run(light, cases):
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(str(PROFILE / f"enhv_{light}"), args=GPU, headless=True, viewport={"width": 1600, "height": 950})
        page = ctx.new_page(); errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        ctx.add_init_script("window.__svPause = true; window.__svDt = 1/30")
        page.goto(f"{WEB}/?dev=1")
        for scene, kind in cases:
            out = V / "raw" / f"{scene}_{kind}0.7_{light}.json"
            if out.exists(): continue
            res = dict(scene=scene, observer=[kind, 0.7], light=light, lighting=LIGHTS[light], scope="whole", variants={})
            try:
                page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('sv.dev','1'); }")
                set_observer_ui(page, kind, 0.7)
                prefs(page, light); page.reload()
                t0 = time.time(); open_any(page, scene); to_experience(page)
                for variant in ("standard", "enhanced"):
                    n0 = (live(page)["reply"] or {"n": 0})["n"]
                    pick(page, variant); settle(page, n0)
                    res["variants"][variant] = snapshot(page, f"{scene}_{kind}_{light}_{variant}"); res["variants"][variant]["settled"] = SETTLED["ok"]; res["variants"][variant]["reply_n_end"] = live(page)["reply"]["n"]
                    print(scene, kind, light, variant, res["variants"][variant]["counts"], round(time.time() - t0), flush=True)
            except Exception as e:
                res["error"] = str(e)[:500]; print("ERR", scene, kind, light, str(e)[:300], flush=True)
                page.screenshot(path=str(V / "shots" / f"err_{scene}_{kind}_{light}.png"))
            res["page_errors"] = errs[:5]
            json.dump(res, open(out if "error" not in res else out.with_suffix(".err.json"), "w"))
        ctx.close()

if __name__ == "__main__":
    light = sys.argv[1]
    cs = [tuple(a.split(":")) for a in sys.argv[2:]] or [(s, k) for s in SCENES for k in ("deutan", "protan")]
    run(light, cs)
