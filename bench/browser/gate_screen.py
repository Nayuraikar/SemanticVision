"""Screen comparison for bench.gate_experiment, SAME-FACE sampling: B (uncorrected), C with the previous gate, C with the
new gate, for the same lamps and frozen frames. The numbers are the Lamp close-up card's own readings: two lamps are
compared only on a face direction visible on both; otherwise the pair is 'unavailable'.
Captures: node bench/browser/gate_trace.mjs tr-0-001 <8012|8013> bench/logs/audit/same_face/<prev|new> <steps> all
`python -m bench.browser.gate_screen` -> bench/results/gate_experiment/same_face/.
The earlier files one level up (screen_*.csv, B_vs_C.png) are HISTORICAL MIXED-FACE measurements and are not written."""
from __future__ import annotations
import csv
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from bench.gate_experiment import ARMS, DIR, OBSERVER, frozen, shown
from core.server import create_app
from core.solver.problem import Scene, lamp_pairs
from protocol.models import Overrides, Snapshot

CAP = Path("bench/logs/audit/same_face")
OUT = DIR / "same_face"
STEP = 0.5            # dE00 change that counts as easier / harder


def lab8(rgb):
    from core.perception import color as C
    return C.linear_to_lab(C.srgb_to_linear(np.asarray(rgb, float) / 255))


def de8(a, b):
    from core.perception import color as C
    return float(C.ciede2000(lab8(a), lab8(b)))


def close(a, b, tol=1e-4):
    return np.allclose(a, b, atol=tol)


def main():
    obs = create_app(profiles_db=":memory:").state.corrector.table[OBSERVER]
    cap = {a: json.loads((CAP / a / f"{OBSERVER}.json").read_text()) for a in ARMS}
    cands = frozen()
    lamp_rows, pair_rows = [], []
    checks = {k: [0, 0] for k in ("replies", "materials", "pixels", "faces_raycast_independently", "card_dE", "B_same_across_arms")}

    def tally(name, ok):
        checks[name][0] += bool(ok)
        checks[name][1] += 1

    outside = 0
    for runs in zip(cap["prev"]["runs"], cap["new"]["runs"]):
        step = runs[0]["step"]
        arm_runs = dict(zip(ARMS, runs))
        model, read = {}, {}
        for arm, run in arm_runs.items():
            snap = Snapshot.model_validate({**run["exchange"]["snapshot"], "session_id": None})
            ov = Overrides.model_validate(run["exchange"]["overrides"])
            want, _ = ARMS[arm](snap, cands[step], obs)
            tally("replies", all(close(a.albedo, b.albedo) and close(a.emissive, b.emissive)
                                 for a, b in zip(ov.palette_overrides, want.palette_overrides)))
            tiles = list(run["tiles"].values())
            tex_ab = next(t["tex"] for t in tiles if t["uSim"] == 0)
            tex_c = next(t["tex"] for t in tiles if t["tex"] != tex_ab)
            po = {p.id: p for p in ov.palette_overrides}
            for o in snap.objects:
                if o.cls not in ("light", "indicator") or o.id not in po or o.id not in run["passes"][tex_c]["mats"]:
                    continue
                ab, c, p = run["passes"][tex_ab]["mats"][o.id], run["passes"][tex_c]["mats"][o.id], po[o.id]
                tally("materials", close(ab["color"], o.albedo_rgb) and close(ab["emissive"], o.emissive_rgb)
                      and close(c["color"], p.albedo) and close(c["emissive"], p.emissive))
            sc = Scene.from_snapshot(snap)
            model[arm] = (sc, sc.graph(obs), sc.graph(obs, Scene.from_snapshot(shown(snap, ov)).colors),
                          lamp_pairs(snap.objects)[0])
            read[arm] = {}
            for v in run["views"]:
                img = np.array(Image.open(CAP / arm / f"{v['shot']}.png").convert("RGB")).astype(int)

                def on_screen(sample):
                    for pane in "BC":
                        if sample[pane]:
                            x, y = sample["at"][pane]
                            px = img[int(run["view"]["y"]) + y, int(run["view"]["x"]) + x]
                            tally("pixels", np.abs(px - sample[pane]).max() <= 2)

                for lamp in v["reading"]["lamps"]:
                    on_screen(lamp)
                for q in v["reading"]["pairs"]:
                    if "faces" not in q:
                        raise SystemExit("historical mixed-face capture: not re-summarised")
                    for f in q["faces"]:
                        for who in "ab":
                            on_screen(f[who])
                            seen = v["faces"]["lamps"].get(q[who], {}).get("faces", [])   # the harness's own raycast
                            tally("faces_raycast_independently", any(np.dot(s["normal"], f["normal"]) > 0.99 for s in seen))
                        for pane in "BC":
                            if f[pane] is not None:
                                tally("card_dE", abs(de8(f["a"][pane], f["b"][pane]) - f[pane]) < 0.05)
                read[arm][v["target"]] = v["reading"]
        sc, g0, gp, inf = model["prev"]
        gn = model["new"][2]
        for target, rp in read["prev"].items():
            rn = read["new"][target]
            lamps_new = {x["id"]: x for x in rn["lamps"]}
            for x in rp["lamps"]:
                y = lamps_new[x["id"]]
                if not (x["B"] and x["C"] and y["C"]):
                    continue
                tally("B_same_across_arms", x["B"] == y["B"])
                lamp_rows.append(dict(step=step, view=target, id=x["id"], face=x["face"], model_face=x["modelFace"],
                                      B=_hex(x["B"]), C_prev=_hex(x["C"]), C_new=_hex(y["C"]),
                                      de_B_Cprev=round(de8(x["B"], x["C"]), 2), de_B_Cnew=round(de8(x["B"], y["C"]), 2)))
            pairs_new = {(q["a"], q["b"]): q for q in rn["pairs"]}
            for q in rp["pairs"]:
                if q["a"] not in sc.ids or q["b"] not in sc.ids:      # not in the solver's overview snapshot
                    outside += 1
                    continue
                i, j = sc.ids.index(q["a"]), sc.ids.index(q["b"])
                if not inf[i, j]:
                    continue
                base = dict(step=step, view=target, a=q["a"], b=q["b"], tau=round(float(g0.tau[i, j]), 2),
                            model_before=round(float(g0.D[i, j]), 2), model_prev=round(float(gp.D[i, j]), 2),
                            model_new=round(float(gn.D[i, j]), 2))
                other = {f["face"]: f for f in pairs_new[(q["a"], q["b"])]["faces"]}
                assert set(other) == {f["face"] for f in q["faces"]}, "the two arms saw different faces"
                if not q["faces"]:
                    pair_rows.append(dict(base, face="unavailable", model_face="", model_face_visible=False,
                                          screen_B="", screen_Cprev="", screen_Cnew=""))
                for f in q["faces"]:
                    g = other[f["face"]]
                    tally("B_same_across_arms", f["B"] == g["B"])
                    pair_rows.append(dict(base, face=f["face"], model_face=f["model"],
                                          model_face_visible=any(h["model"] == "both" for h in q["faces"]),
                                          screen_B=round(f["B"], 2), screen_Cprev=round(f["C"], 2),
                                          screen_Cnew=round(g["C"], 2)))
    OUT.mkdir(parents=True, exist_ok=True)
    for name, rows in (("screen_lamps", lamp_rows), ("screen_pairs", pair_rows)):
        with (OUT / f"{name}.csv").open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0]))
            w.writeheader()
            w.writerows(rows)
    _summary(checks, outside, pair_rows)
    _sheet(cap, read_views=((150, "sig_N"), (384, "veh0:rear"), (900, "sig_N")))


def _summary(checks, outside, rows):
    print("checks (passed/total):", " ".join(f"{k}={a}/{b}" for k, (a, b) in checks.items()))
    key = lambda r: (r["step"], r["view"], r["a"], r["b"])
    every = {key(r) for r in rows}
    gone = {key(r) for r in rows if r["face"] == "unavailable"}
    modelled = {key(r) for r in rows if r["model_face_visible"]}
    print(f"informative pair readings={len(every)} (outside the solver snapshot, skipped: {outside}): "
          f"unavailable={len(gone)}, model face compared={len(modelled)}, "
          f"model face not visible but another shared face is={len(every - gone - modelled)}")
    faces = [r for r in rows if r["face"] != "unavailable"]
    groups = {"model face only": [r for r in faces if r["model_face"] == "both"], "every shared face": faces}
    for label, sel in groups.items():
        for subset, x in (("all", sel), ("needed (model D < tau)", [r for r in sel if r["model_before"] < r["tau"]])):
            if not x:
                continue
            print(f"{label}, {subset}: n={len(x)}  median dE00 B={np.median([r['screen_B'] for r in x]):.2f} "
                  f"prev={np.median([r['screen_Cprev'] for r in x]):.2f} new={np.median([r['screen_Cnew'] for r in x]):.2f}")
            for arm in ARMS:
                d = [r[f"screen_C{arm}"] - r["screen_B"] for r in x]
                agree = [np.sign(r[f"model_{arm}"] - r["model_before"]) == np.sign(r[f"screen_C{arm}"] - r["screen_B"])
                         for r in x if abs(r[f"model_{arm}"] - r["model_before"]) > STEP
                         and abs(r[f"screen_C{arm}"] - r["screen_B"]) > STEP]
                print(f"    {arm:4s} vs B: easier={sum(v > STEP for v in d)} same={sum(abs(v) <= STEP for v in d)} "
                      f"harder={sum(v < -STEP for v in d)}  direction agrees with model {sum(agree)}/{len(agree)}")
    print("\nHARDER than B in the new arm (unique pair + face; model = before -> new):")
    done = set()
    for r in faces:
        k = (r["a"], r["b"], r["face"])
        if r["screen_Cnew"] < r["screen_B"] - STEP and k not in done:
            done.add(k)
            print(f"  step {r['step']} {r['a']} | {r['b']} face {r['face']} model_face={r['model_face']} "
                  f"screen {r['screen_B']} -> {r['screen_Cnew']} (prev {r['screen_Cprev']}) "
                  f"model {r['model_before']} -> {r['model_new']} tau {r['tau']}")
    print("\nPREVIOUSLY REPORTED PAIRS")
    want = [(150, "sig_N_green", "sig_N_red"), (150, "sig_N_amber", "sig_N_red"), (384, "veh0_brake", "veh0_ind_r"),
            (720, "sig_E_green", "sig_E_red"), (720, "sig_W_green", "sig_W_red"), (720, "veh3_brake", "veh3_ind_r"),
            (900, "sig_N_amber", "sig_N_green")]
    for step, a, b in want:
        for r in rows:
            if r["step"] == step and {r["a"], r["b"]} == {a, b}:
                print(f"  {step} {a} | {b} face {r['face']:12s} model_face={r['model_face'] or '-':7s} "
                      f"screen B={r['screen_B']} prev={r['screen_Cprev']} new={r['screen_Cnew']}  "
                      f"model {r['model_before']} / {r['model_prev']} / {r['model_new']}")


def _hex(c):
    return "#%02x%02x%02x" % tuple(c)


def _sheet(cap, read_views):
    rows = []
    for step, target in read_views:
        tiles = []
        for arm, pane, label in (("new", "B", "B  uncorrected, as seen"), ("prev", "C", "C  previous gate"),
                                 ("new", "C", "C  new gate")):
            run = next(r for r in cap[arm]["runs"] if r["step"] == step)
            v = next(x for x in run["views"] if x["target"] == target)
            img = Image.open(CAP / arm / f"{v['shot']}.png").convert("RGB")
            pts = [l["at"][pane] for l in v["reading"]["lamps"] if pane in l["at"]]
            cx = run["view"]["x"] + (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
            cy = run["view"]["y"] + (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
            tile = img.crop((int(cx - 110), int(cy - 110), int(cx + 110), int(cy + 110))).resize((440, 440), Image.NEAREST)
            tiles.append((f"step {step}  {target}   {label}", tile))
        row = Image.new("RGB", (1340, 466), "#404040")
        for k, (label, tile) in enumerate(tiles):
            ImageDraw.Draw(row).text((k * 450 + 6, 6), label, fill="white")
            row.paste(tile, (k * 450, 24))
        rows.append(row)
    sheet = Image.new("RGB", (1340, 466 * len(rows)), "#404040")
    for k, r in enumerate(rows):
        sheet.paste(r, (0, 466 * k))
    sheet.save(OUT / "B_vs_C.png")


if __name__ == "__main__":
    main()
