"""Phase 1f: REAL re-renders under 5 colour temperatures x 3 intensities (replaces Track A's diagonal-gain approximation) for >= 3 scenes. The app's own scene lights (hemisphere/directional/point)
are re-coloured (CCT tint) and scaled by script in the page (viewer code untouched); A and D (Enhanced correction as the app renders it) are read from the GPU as in capture.py. Stored as variant 'illum<cct>_<int>'
under eval_v2/data/<scene>/deutan0.5/. Analysis: illum_analyse() scores nominal-light method output (a) RELIT (per-object ratio applied to the relit object colours: no recomputation) and (b) RE-RUN on the relit A.
usage: illum.py capture scene [cams]  |  illum.py analyse"""
import sys, json, time, pathlib, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "eval")); sys.path.insert(0, str(ROOT / "eval_v2"))
import colour
CCTS = [2700, 4000, 5000, 6500, 8000]; INTS = [0.4, 0.7, 1.0]; SCENES = ["g01", "g09", "g12"]; KIND, SEV = "deutan", 0.5
def gains(cct, inten):
    f = lambda xy: colour.XYZ_to_RGB(colour.xy_to_XYZ(xy), "sRGB", apply_cctf_encoding=False)
    g = np.clip(f(colour.CCT_to_xy(cct, method="Kang 2002")) / f(colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["D65"]), 1e-3, None); return (g / g.max()).tolist(), inten
JS = """([g, k]) => { const root = window.__sim.scene.root; let sc = root; while (sc.parent) sc = sc.parent;
  if (!window.__lightBase) { window.__lightBase = []; sc.traverse(o => { if (o.isLight) window.__lightBase.push([o, o.color.clone(), o.intensity, o.groundColor ? o.groundColor.clone() : null]); }); }
  for (const [o, c, i, gr] of window.__lightBase) { o.color.setRGB(c.r * g[0], c.g * g[1], c.b * g[2]); o.intensity = i * k; if (gr && o.groundColor) o.groundColor.setRGB(gr.r * g[0], gr.g * g[1], gr.b * g[2]); }
  return window.__lightBase.length; }"""
def capture(scene, cams=(0, 180)):
    import capture_v2, capture as cap
    from pwlib import launch, set_prefs, set_observer_ui, open_scene, open_example, set_camera, read_levels, live, WEB, to_experience
    from playwright.sync_api import sync_playwright
    from PIL import Image
    with sync_playwright() as pw:
        ctx, page = launch(pw, f"illum_{scene}"); page.goto(WEB); page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        set_prefs(page, "enhanced", False); set_observer_ui(page, KIND, SEV); set_prefs(page, "enhanced", False)
        (open_scene if scene in cap.LIB else open_example)(page, scene if scene in cap.LIB else cap.EXAMPLE[scene]); to_experience(page)
        n = None
        for cct in CCTS:
            for inten in INTS:
                g, k = gains(cct, inten); var = f"illum{cct}_{inten}"
                for c in cams:
                    d = ROOT / "eval_v2" / "data" / scene / f"{KIND}{SEV}" / var / f"cam{c}"
                    if (d / "meta.json").exists(): continue
                    d.mkdir(parents=True, exist_ok=True); set_camera(page, c); n = page.evaluate(JS, [g, k]); cap.settle_cam(page, SEV); page.wait_for_timeout(1500)
                    L = read_levels(page); st = live(page)
                    Image.fromarray(cap.srgb8(L["before"])).save(d / "A.png"); Image.fromarray(cap.srgb8(L["after"])).save(d / "D.png"); np.save(d / "ids.npy", L["ids"]); (d / "names.json").write_text(json.dumps(L["names"]))
                    (d / "meta.json").write_text(json.dumps(dict(scene=scene, kind=KIND, severity=SEV, variant=var, camera=c, cct=cct, intensity=inten, gains=g, n_lights=n, labels=st["labels"], reply=st["reply"], cues=st["cues"], observer=st["observer"]), default=str))
                print(scene, cct, inten, "lights", n, flush=True)
        ctx.close()
def analyse():
    import pandas as pd, run_eval as RE, metrics2 as M, cells
    from observers2 import Obs
    rows = []
    for scene in SCENES:
        for cam in (0, 180):
            try: nom = cells.load(scene, KIND, SEV, "enhanced", cam)
            except Exception: continue
            vN = M.View(nom); obs3 = RE.tri(KIND, SEV); P = vN.conf_pairs(obs3)[0]
            if not len(P): continue
            mv = ~(vN.tier1[P[:, 0]] & vN.tier1[P[:, 1]]); P = P[mv]
            outs = {c: (medD) for v, c, medD, img, cues, t in RE.outputs(scene, cam, KIND, SEV, ["C0", "C2", "C3", "B2", "B6", "X3"]) if True}
            for cct in CCTS:
                for inten in INTS:
                    var = f"illum{cct}_{inten}"
                    try: X = cells.load(scene, KIND, SEV, var, cam)
                    except Exception: continue
                    vX = M.View(X); R0 = {m: float((M.sim_pair_de(o, vX.medA, P) >= M.T_MAIN).mean()) for m, o in zip(M.MODELS, obs3)}
                    for c, medD in outs.items():
                        medD = np.where(np.isnan(medD), vN.medA, medD)
                        relit = vX.medA.copy(); ok = ~np.isnan(vN.medA[:, 0]) & ~np.isnan(vX.medA[:, 0]); ratio = np.where(ok[:, None], medD / np.maximum(vN.medA, 1e-4), 1.0); relit = np.where(ok[:, None], vX.medA * ratio, vX.medA)
                        if c == "C3": relit = np.where(np.isnan(X.medD), vX.medA, X.medD)              # the app's own re-render under this light
                        r = {m: float((M.sim_pair_de(o, relit, P) >= M.T_MAIN).mean()) for m, o in zip(M.MODELS, obs3)}
                        rows.append(dict(scene=scene, cam=cam, cct=cct, inten=inten, cond=c, mode="relit" if c != "C3" else "app_rerender", **{f"R_{m}": r[m] for m in M.MODELS}, **{f"gain_{m}": r[m] - R0[m] for m in M.MODELS}))
    out = pd.DataFrame(rows); out.to_csv(ROOT / "eval_v2" / "results" / "illum_rows.csv", index=False); print(out.groupby("cond")[["gain_M1", "gain_M2", "gain_M3"]].mean().round(3))
if __name__ == "__main__":
    if sys.argv[1] == "capture": capture(sys.argv[2], tuple(int(x) for x in sys.argv[3].split(",")) if len(sys.argv) > 3 else (0, 180))
    else: analyse()
