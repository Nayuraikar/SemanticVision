"""Colour-pipeline trace, core model vs Three.js, on the frozen gate-experiment frames (new gate, tr-0-001, day).
DIAGNOSTIC: it does not replace the close-up measurement; it explains it.
  capture: node bench/browser/gate_trace.mjs tr-0-001 8013 bench/logs/audit/gate_exp_faces <steps> all
  `python -m bench.browser.render_trace` -> render_faces.csv, render_pairs.csv (bench/results/gate_experiment)
1. three(): Three r170 MeshStandardMaterial under the day lights, written out here, against the pixels Three drew.
2. the core lit model (snapshot normal, SH-L2, shadow_vis) against the drawn colour of the SAME face.
3. each informative pair: how the close-up sampled it (which faces) and the same-face comparison."""
from __future__ import annotations
import csv
import json
import sys
from pathlib import Path

import numpy as np

from bench.browser.gate_screen import de8
from bench.gate_experiment import DIR, OBSERVER, shown
from core.lighting.field import LightField
from core.lighting.lit import lit_components
from core.perception import color as C, cvd
from core.server import create_app
from core.solver.problem import Scene, lamp_pairs
from protocol.models import Overrides, Snapshot

CAPTURE = Path("bench/logs/audit/gate_exp_faces") / f"{OBSERVER}.json"
# adapters/threejs/environments.ts PRESETS.day, as read back from the running scene by the capture
HEMI_SKY, HEMI_GROUND, HEMI_I = np.array([0.75, 0.85, 1.0]), np.array([0.35, 0.3, 0.25]), 1.3
SUN_RGB, SUN_I, SUN_POS = np.array([1.0, 0.96, 0.88]), 3.0, np.array([30.0, 50.0, 40.0])
ROUGH, F0 = 0.7, 0.04
DAY_LIGHTS = [["HemisphereLight", HEMI_I, HEMI_SKY.tolist()], ["DirectionalLight", SUN_I, SUN_RGB.tolist()]]


def three(albedo, emissive, n, v):
    """Linear RGB three r170 writes for MeshStandardMaterial (metalness 0, no env map, no shadow map, no tone map)."""
    n, v = np.asarray(n, float), np.asarray(v, float)
    l = SUN_POS / np.linalg.norm(SUN_POS)
    nl = max(float(n @ l), 0.0)
    hemi = (HEMI_GROUND + (HEMI_SKY - HEMI_GROUND) * (0.5 * n[1] + 0.5)) * HEMI_I
    direct = SUN_RGB * SUN_I * nl
    diffuse = np.asarray(albedo, float) / np.pi * (hemi + direct)
    h = (l + v) / np.linalg.norm(l + v)
    nv, nh, vh = max(float(n @ v), 0.0), max(float(n @ h), 0.0), max(float(v @ h), 0.0)
    a2 = ROUGH ** 4
    fresnel = 2.0 ** ((-5.55473 * vh - 6.98316) * vh)
    F = F0 * (1 - fresnel) + fresnel
    vis = 0.5 / max(nl * np.sqrt(a2 + (1 - a2) * nv * nv) + nv * np.sqrt(a2 + (1 - a2) * nl * nl), 1e-6)
    D = a2 / (np.pi * (nh * nh * (a2 - 1) + 1) ** 2)
    return diffuse + direct * F * vis * D + np.asarray(emissive, float), direct * F * vis * D


u8 = lambda lin: np.round(C.linear_to_srgb(np.clip(lin, 0, 1)) * 255).astype(int)
txt = lambda c: " ".join(str(int(x)) for x in c)
txt_f = lambda c: " ".join(f"{float(x):.6f}" for x in c)
key = lambda n: tuple(np.round(n, 2) + 0.0)


def main():
    obs = create_app(profiles_db=":memory:").state.corrector.table[OBSERVER]
    # as viewer/src/shaders.ts since the clipping-parity fix: clip, then simulate. Captures made before that fix were
    # drawn with the other order, so their sample-point check will not match for lamps brighter than 1.
    sim = lambda lin: u8(cvd.simulate(np.clip(np.array(lin, float), 0, 1), obs.model, obs.kind, obs.severity))
    arm = sys.argv[1] if len(sys.argv) > 1 else "new"
    cap = json.loads((CAPTURE if arm == "new" else Path(str(CAPTURE.parent) + "_prev") / CAPTURE.name).read_text())
    suffix = "" if arm == "new" else "_prev_gate"
    face_rows, pair_rows, three_err, sim_err, outliers = [], [], [], [], []
    for run in cap["runs"]:
        step = run["step"]
        snap = Snapshot.model_validate({**run["exchange"]["snapshot"], "session_id": None})
        ov = Overrides.model_validate(run["exchange"]["overrides"])
        after = shown(snap, ov)
        field = LightField.from_lighting(snap.lighting)
        tiles = list(run["tiles"].values())
        tex_ab = next(t["tex"] for t in tiles if t["uSim"] == 0)
        tex = {"original": tex_ab, "corrected": next(t["tex"] for t in tiles if t["tex"] != tex_ab)}
        objs = {"original": {o.id: o for o in snap.objects}, "corrected": {o.id: o for o in after.objects}}
        sc0, sc1 = Scene.from_snapshot(snap), Scene.from_snapshot(after)
        g0, g1, inf = sc0.graph(obs), sc0.graph(obs, sc1.colors), lamp_pairs(snap.objects)[0]
        for view in run["views"]:
            cfg = view["faces"]["renderer"]
            assert (cfg["toneMapping"], cfg["shadowMap"], cfg["fog"]) == (0, False, False)
            assert [x[:2] for x in cfg["lights"]] == [x[:2] for x in DAY_LIGHTS]
            lamps = view["faces"]["lamps"]
            read = {l["id"]: l for l in view["reading"]["lamps"]}
            for name, e in lamps.items():
                if name not in objs["original"]:
                    continue
                for f in e["faces"]:
                    for state, uuid in tex.items():
                        o = objs[state][name]
                        drawn = np.array(f["px"][uuid])
                        want, spec = three(o.albedo_rgb, o.emissive_rgb, f["normal"], f["view"])
                        three_err.append(int(np.abs(u8(want) - u8(drawn)).max()))
                        sampled = e["sample"] is not None and key(e["sample"]) == key(f["normal"])
                        o0 = objs["original"][name]
                        model_n = o0.normal is not None and key(o0.normal) == key(f["normal"])
                        if sampled:          # at the close-up's own sample point
                            pane = "B" if state == "original" else "C"
                            if read[name][pane] and name in view["preSim"]:
                                sim_err.append(int(np.abs(sim(np.array(view["preSim"][name][uuid])) - read[name][pane]).max()))
                        if int(np.abs(u8(want) - u8(drawn)).max()) > 1:
                            outliers.append((step, view["target"], name, state, f["normal"], u8(want).tolist(), u8(drawn).tolist()))
                        if model_n:
                            k = sc0.ids.index(name)
                            model = (sc0 if state == "original" else sc1).colors[k]
                            # decomposition: same model without the shadow factor; then also with Three's exact sun cosine
                            r, em_ = lit_components(o.albedo_rgb, o.emissive_rgb, field.irradiance(f["normal"]), field.exposure)
                            noshadow = np.clip(r + em_, 0, 1)
                            exact = np.clip(want - spec, 0, 1)
                            face_rows.append(dict(
                                dE00_without_shadow_term=round(de8(u8(noshadow), u8(drawn)), 2),
                                dE00_exact_sun_no_specular=round(de8(u8(exact), u8(drawn)), 2),
                                model_linear=txt_f(model), rendered_linear=txt_f(drawn), albedo=txt_f(o.albedo_rgb),
                                emissive=txt_f(o.emissive_rgb), face_normal=txt_f(f["normal"]), view_dir=txt_f(f["view"]),
                                step=step, view=view["target"], id=name, state=state, normal=txt(np.round(f["normal"])),
                                closeup_sampled_this_face=int(sampled), model_rgb=txt(u8(model)), rendered_rgb=txt(u8(drawn)),
                                three_formula_rgb=txt(u8(want)), rgb_error=int(np.abs(u8(model) - u8(drawn)).max()),
                                dE00_model_vs_rendered=round(de8(u8(model), u8(drawn)), 2),
                                specular_linear=round(float(spec.max()), 4), shadow_vis=o0.shadow_vis))
            ids = [i for i in lamps if i in sc0.ids]
            for x, a in enumerate(ids):
                for b in ids[x + 1:]:
                    i, j = sc0.ids.index(a), sc0.ids.index(b)
                    ra, rb = read.get(a), read.get(b)
                    if not inf[i, j] or not (ra and rb and ra["B"] and rb["B"] and ra["C"] and rb["C"]):
                        continue
                    fa, fb = ({key(f["normal"]): f for f in lamps[n]["faces"]} for n in (a, b))
                    base = dict(step=step, view=view["target"], a=a, b=b, tau=round(float(g0.tau[i, j]), 2),
                                model_before=round(float(g0.D[i, j]), 2), model_after=round(float(g1.D[i, j]), 2))
                    sa, sb = lamps[a]["sample"], lamps[b]["sample"]
                    pair_rows.append(dict(base, method="closeup_pixel", faces=f"{txt(np.round(sa))} | {txt(np.round(sb))}",
                                          same_face=int(key(sa) == key(sb)), screen_B=round(de8(ra["B"], rb["B"]), 2),
                                          screen_C=round(de8(ra["C"], rb["C"]), 2)))
                    for n in sorted(set(fa) & set(fb)):
                        d = {s: de8(sim(fa[n]["px"][u]), sim(fb[n]["px"][u])) for s, u in tex.items()}
                        o = objs["original"][a]
                        pair_rows.append(dict(base, method="same_face" + ("_model_normal" if o.normal and key(o.normal) == n else ""),
                                              faces=txt(np.round(n)), same_face=1,
                                              screen_B=round(d["original"], 2), screen_C=round(d["corrected"], 2)))
    for name, rows in (("render_faces", face_rows), ("render_pairs", pair_rows)):
        with (DIR / "same_face" / f"{name}{suffix}.csv").open("w", newline="") as f:   # never over the first run
            w = csv.DictWriter(f, fieldnames=list(rows[0]))
            w.writeheader()
            w.writerows(rows)

    q = lambda x: f"n={len(x)} median={np.median(x):.1f} p95={np.percentile(x, 95):.1f} max={max(x):.1f}"
    print("1. Three formula vs drawn pixel, all visible faces, max channel error (8-bit):", q(three_err))
    print(f"   readings off by > 1 level: {len(outliers)} of {len(three_err)}")
    for x in outliers[:6]:
        print("     ", x)
    print("   vision sim of drawn pre-sim colour vs drawn B/C pixel (8-bit):", q(sim_err))
    for label, rows in (("unshadowed", [r for r in face_rows if r["shadow_vis"] is None or r["shadow_vis"] >= .95]),
                        ("shadowed  ", [r for r in face_rows if r["shadow_vis"] is not None and r["shadow_vis"] < .95])):
        med = lambda k: np.median([r[k] for r in rows])
        print(f"   decomposition {label} median/max dE00: model {med('dE00_model_vs_rendered'):.2f}/{max(r['dE00_model_vs_rendered'] for r in rows):.2f}"
              f" | shadow term removed {med('dE00_without_shadow_term'):.2f}/{max(r['dE00_without_shadow_term'] for r in rows):.2f}"
              f" | + exact sun (specular left out) {med('dE00_exact_sun_no_specular'):.2f}/{max(r['dE00_exact_sun_no_specular'] for r in rows):.2f}")
    print("2. core model vs drawn colour on the model's own face (8-bit max channel):", q([r["rgb_error"] for r in face_rows]))
    for label, rows in (("shadow_vis >= .95", [r for r in face_rows if r["shadow_vis"] is None or r["shadow_vis"] >= .95]),
                        ("shadow_vis < .95 ", [r for r in face_rows if r["shadow_vis"] is not None and r["shadow_vis"] < .95])):
        if rows:
            print(f"     {label}: 8-bit {q([r['rgb_error'] for r in rows])} | dE00 {q([r['dE00_model_vs_rendered'] for r in rows])}")
    close = [r for r in pair_rows if r["method"] == "closeup_pixel"]
    print(f"3. close-up pair readings={len(close)}, of which compare DIFFERENT faces={sum(not r['same_face'] for r in close)}")
    for method in ("closeup_pixel", "same_face_model_normal", "same_face"):
        rows = [r for r in pair_rows if r["method"] == method]
        d = [r["screen_C"] - r["screen_B"] for r in rows]
        agree = [np.sign(r["model_after"] - r["model_before"]) == np.sign(r["screen_C"] - r["screen_B"])
                 for r in rows if abs(r["model_after"] - r["model_before"]) > .5 and abs(r["screen_C"] - r["screen_B"]) > .5]
        print(f"   {method:24s} easier={sum(x > .5 for x in d)} same={sum(abs(x) <= .5 for x in d)} "
              f"harder={sum(x < -.5 for x in d)} direction agrees with model {sum(agree)}/{len(agree)}")
    seen = set()
    print("\nKNOWN FAILURES")
    for r in pair_rows:
        pair = (r["a"], r["b"])
        known = (r["step"], pair) in {(150, ("sig_N_green", "sig_N_red")), (150, ("sig_N_red", "sig_N_green")),
                                      (720, ("veh3_brake", "veh3_ind_r")), (720, ("veh3_ind_r", "veh3_brake"))} or (
            r["step"] == 720 and {a.split("_")[-1] for a in pair} == {"red", "green"} and r["a"][:5] in ("sig_E", "sig_W"))
        if known:
            if pair not in seen:
                print(f" step {r['step']} {r['a']} | {r['b']}  tau={r['tau']}  MODEL {r['model_before']} -> {r['model_after']}")
                seen.add(pair)
            print(f"    {r['method']:24s} faces [{r['faces']}]  SCREEN {r['screen_B']} -> {r['screen_C']}")


if __name__ == "__main__":
    main()
