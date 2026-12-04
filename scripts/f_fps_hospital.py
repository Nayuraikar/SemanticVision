"""Followup 1: why hospital is slow. Draw calls, triangles, lights, shadow maps, pixel ratio; fps for variants. Needs servers."""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from f_pw import *
from f_phase2 import to_experience, settle
from playwright.sync_api import sync_playwright
scenes = sys.argv[1:] or ["hospital", "road"]
INFO = """() => { const r = window.__panels.renderer, sc = window.__sim.scene.root; const L = {dir:0, point:0, spot:0, other:0}; let meshes = 0, shadowCasters = 0;
  sc.traverse(o => { if (o.isDirectionalLight) L.dir++; else if (o.isPointLight) L.point++; else if (o.isSpotLight) L.spot++; else if (o.isLight) L.other++; if (o.isMesh) { meshes++; if (o.castShadow) shadowCasters++; } });
  const c = r.domElement; return { lights: L, meshes, shadowCasters, calls: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs.length,
    pixelRatio: r.getPixelRatio(), canvas: [c.width, c.height], css: [c.clientWidth, c.clientHeight], shadowEnabled: r.shadowMap.enabled, devicePixelRatio: devicePixelRatio, panes: window.__live.panes.length }; }"""
def fps(page, sec=6):
    f0 = live(page)["frames"]; page.wait_for_timeout(sec * 1000); return round((live(page)["frames"] - f0) / sec, 1)
res = {}
with sync_playwright() as pw:
    ctx, page = launch(pw, "fpsh"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    set_observer_ui(page, "deutan", 0.7)
    for sc in scenes:
        for real in ("false", "true"):
            page.evaluate("m => localStorage.setItem('sv.prefs', JSON.stringify({ realistic: m === 'true' }))", real)
            open_scene(page, sc); to_experience(page); settle(page, .7)
            k = f"{sc}|realistic={real}"; res[k] = dict(fps=fps(page), **page.evaluate(INFO)); print(k, res[k], flush=True)
            if real == "true":
                # variants, live: shadow-map size, shadows off (sky/env only), single pane
                v = page.evaluate("() => { const sc = window.__sim.scene.root, a = []; sc.traverse(o => { if (o.isDirectionalLight) a.push(o); }); return a.length; }")
                for name, js in [("shadow512", "() => { window.__sim.scene.root.traverse(o => { if (o.isDirectionalLight) { o.shadow.mapSize.set(512,512); o.shadow.map?.dispose(); o.shadow.map = null; } }); }"),
                                 ("shadowsOff", "() => { window.__panels.renderer.shadowMap.enabled = false; window.__sim.scene.root.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }")]:
                    page.evaluate(js); page.wait_for_timeout(1500); res[f"{k}|{name}"] = dict(fps=fps(page)); print(sc, name, res[f"{k}|{name}"], flush=True)
        # pixel ratio / view cost: freeze the sim and time render only
        page.evaluate("() => { window.__svFreeze = true; }"); page.wait_for_timeout(500)
        res[f"{sc}|frozen"] = dict(fps=fps(page, 4)); print(sc, "frozen", res[f"{sc}|frozen"], flush=True)
        page.evaluate("() => { window.__svFreeze = false; }")
    ctx.close()
json.dump(res, open(OUT / "followup_fps.json", "w"), indent=1)
