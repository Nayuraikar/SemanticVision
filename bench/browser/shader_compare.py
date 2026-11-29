"""Before/after the one shader change (clamp the render-target sample BEFORE the vision simulation, as the core does).
Same frozen correction inputs, same-face close-up readings (the card's own numbers), tr-0-001 at six paused frames.
  before: bench/logs/audit/same_face/new        (captured with the old shader)
  after:  bench/logs/audit/shader_clip/after    (gate_trace.mjs, replay server `bench.gate_experiment serve new`)
  other observers: shader_clip/{before_other,after_other}
`python -m bench.browser.shader_compare` -> bench/results/gate_experiment/shader_clip/.

DECISION RULE (written before the 'after' capture was made). A reading is a REGRESSION when C is harder than B by more
than 0.5 dE00. REVERT if the summed green/red drop does not shrink, or if any new regression, or one deepened by more
than 0.5, is larger than the worst green/red drop seen before. Otherwise FIXED if no green/red regression remains and
nothing is new or deepened, else PARTIALLY IMPROVED."""
from __future__ import annotations
import csv
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from bench.gate_experiment import DIR, OBSERVER
from core.perception import color as C, cvd
from core.server import observer_table
from core.solver.problem import lamp_pairs
from protocol.models import Snapshot

BEFORE = Path("bench/logs/audit/same_face/new")
ROOT = Path("bench/logs/audit/shader_clip")
OUT = DIR / "shader_clip"
STEP = 0.5

load = lambda d, o: json.loads((d / f"{o}.json").read_text())
u8 = lambda lin: np.round(C.linear_to_srgb(np.clip(lin, 0, 1)) * 255)
hx = lambda c: "#%02x%02x%02x" % tuple(c)


def textures(run):
    t = list(run["tiles"].values())
    ab = next(x["tex"] for x in t if x["uSim"] == 0)
    return {"B": ab, "C": next(x["tex"] for x in t if x["tex"] != ab)}


def samples(view):
    """Every pixel the card reads: (key, sample) for lamp rows and for each face of each pair."""
    for lamp in view["reading"]["lamps"]:
        yield ("lamp", lamp["id"]), lamp
    for p in view["reading"]["pairs"]:
        for f in p["faces"]:
            for w in "ab":
                yield (p["a"], p["b"], f["face"], w), f[w]


def mechanics(before_dir, after_dir, observer):
    """Same inputs and same pre-simulation colours; A tile identical; only over-bright samples change; and every card
    pixel equals the vision simulation of the render-target colour in the expected clipping order."""
    obs = observer_table()[observer]
    sim = lambda x: u8(cvd.simulate(np.array(x, float), obs.model, obs.kind, obs.severity))
    n = dict(replies_same=[0, 0], inputs_same=[0, 0], tile_A_pixels_same=[0, 0], in_range_samples_same=[0, 0],
             over_bright_samples_changed=[0, 0], before_matches_clip_after_sim=[0, 0], after_matches_clip_before_sim=[0, 0])

    def tally(k, ok, count=1):
        n[k][0] += int(ok)
        n[k][1] += count

    after_runs = {r["step"]: r for r in load(after_dir, observer)["runs"]}
    for r0 in load(before_dir, observer)["runs"]:
        r1 = after_runs[r0["step"]]
        tally("replies_same", r0["exchange"]["overrides"]["palette_overrides"] == r1["exchange"]["overrides"]["palette_overrides"])
        strip = lambda s: [(o["id"], o["albedo_rgb"], o["emissive_rgb"], o["bbox"]) for o in s["objects"]]
        tally("inputs_same", strip(r0["exchange"]["snapshot"]) == strip(r1["exchange"]["snapshot"]))
        views = {v["target"]: v for v in r1["views"]}
        for v0 in r0["views"]:
            v1 = views[v0["target"]]
            a, b = (np.array(Image.open(d / f"{v['shot']}.png").convert("RGB"), int) for d, v in ((before_dir, v0), (after_dir, v1)))
            third, x0, y0 = r0["view"]["w"] / 3, r0["view"]["x"], r0["view"]["y"]
            crop = (slice(int(y0 + 0.2 * r0["view"]["h"]), int(y0 + 0.4 * r0["view"]["h"])),   # below labels, above card
                    slice(int(x0) + 8, int(x0 + third) - 8))
            same = (np.abs(a[crop] - b[crop]).max(-1) <= 1)
            tally("tile_A_pixels_same", same.sum(), same.size)
            new = dict(samples(v1))
            for key, s0 in samples(v0):
                lamp = key[1] if key[0] == "lamp" else key[0 if key[3] == "a" else 1]
                faces = v0["faces"]["lamps"].get(lamp, {}).get("faces", [])
                if key[0] == "lamp":
                    pre = v0["preSim"].get(lamp)
                    pre1 = v1["preSim"].get(lamp)
                else:
                    normal = next(f["normal"] for p in v0["reading"]["pairs"] for f in p["faces"] if f["face"] == key[2]
                                  and (p["a"], p["b"]) == key[:2])
                    pick = lambda fs: next((f["px"] for f in fs if np.dot(f["normal"], normal) > .99), None)
                    pre, pre1 = pick(faces), pick(v1["faces"]["lamps"].get(lamp, {}).get("faces", []))
                s1 = new[key]
                for pane, tex in textures(r0).items():
                    if not (pre and pre1 and s0[pane] and s1[pane]):
                        continue
                    lin, lin1 = np.array(pre[tex]), np.array(pre1[textures(r1)[pane]])
                    tally("inputs_same", np.allclose(lin, lin1, atol=2e-3))
                    over = lin.max() > 1.0 or lin.min() < 0.0
                    moved = np.abs(np.subtract(s0[pane], s1[pane])).max()
                    if over:
                        tally("over_bright_samples_changed", moved > 1)
                    else:
                        tally("in_range_samples_same", moved <= 1)
                    tally("before_matches_clip_after_sim", np.abs(sim(lin) - s0[pane]).max() <= 2)
                    tally("after_matches_clip_before_sim", np.abs(sim(np.clip(lin1, 0, 1)) - s1[pane]).max() <= 2)
    print(f"  {observer} ({obs.model} {obs.kind} {obs.severity:.4f}): " + " ".join(f"{k}={a}/{b}" for k, (a, b) in n.items()))


def readings(d):
    out = {}
    for run in load(d, OBSERVER)["runs"]:
        snap = Snapshot.model_validate({**run["exchange"]["snapshot"], "session_id": None})
        ids = [o.id for o in snap.objects]
        inf = lamp_pairs(snap.objects)[0]
        for v in run["views"]:
            for p in v["reading"]["pairs"]:
                if p["a"] in ids and p["b"] in ids and inf[ids.index(p["a"]), ids.index(p["b"])]:
                    for f in p["faces"]:
                        out[run["step"], v["target"], p["a"], p["b"], f["face"]] = (f["model"], f)
    return out


def lamps(d):
    return {(r["step"], v["target"], l["id"]): l for r in load(d, OBSERVER)["runs"] for v in r["views"]
            for l in v["reading"]["lamps"]}


def main():
    print("MECHANICS (passed/total)")
    mechanics(BEFORE, ROOT / "after", OBSERVER)
    for o in ("he-0-007", "he-0-003", "tr-0-003"):
        mechanics(ROOT / "before_other", ROOT / "after_other", o)

    old, new = readings(BEFORE), readings(ROOT / "after")
    assert old.keys() == new.keys(), "the two captures did not read the same pairs and faces"
    model = {(int(r["step"]), r["view"], r["a"], r["b"]): (float(r["model_before"]), float(r["model_new"]), float(r["tau"]))
             for r in csv.DictReader((DIR / "same_face/screen_pairs.csv").open())}
    rows = []
    for k, (m, f0) in old.items():
        f1 = new[k][1]
        mb, ma, tau = model[k[:4]]
        rows.append(dict(step=k[0], view=k[1], a=k[2], b=k[3], face=k[4], model_face=m, tau=tau, model_before=mb,
                         model_after=ma, old_B=round(f0["B"], 2), old_C=round(f0["C"], 2), new_B=round(f1["B"], 2),
                         new_C=round(f1["C"], 2), old_change=round(f0["C"] - f0["B"], 2),
                         new_change=round(f1["C"] - f1["B"], 2)))
    lamp_rows = []
    l0, l1 = lamps(BEFORE), lamps(ROOT / "after")
    for k, a in l0.items():
        b = l1[k]
        if a["B"] and a["C"] and (a["B"] != b["B"] or a["C"] != b["C"]):
            lamp_rows.append(dict(step=k[0], view=k[1], id=k[2], face=a["face"], old_B=hx(a["B"]), new_B=hx(b["B"]),
                                  old_C=hx(a["C"]), new_C=hx(b["C"])))
    OUT.mkdir(parents=True, exist_ok=True)
    for name, table in (("pairs_before_after", rows), ("lamps_changed", lamp_rows)):
        with (OUT / f"{name}.csv").open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(table[0]) if table else ["step"])
            w.writeheader()
            w.writerows(table)

    greenred = [r for r in rows if {r["a"].split("_")[-1], r["b"].split("_")[-1]} == {"green", "red"}]
    drop = lambda x, key: -sum(r[key] for r in x if r[key] < -STEP)
    reg = lambda x, key: [r for r in x if r[key] < -STEP]
    print(f"\nSCREEN, {len(rows)} informative same-face readings")
    for label, x in (("all", rows), ("model face", [r for r in rows if r["model_face"] == "both"]),
                     ("needed (model D < tau)", [r for r in rows if r["model_before"] < r["tau"]]),
                     ("green/red", greenred)):
        for tag in ("old", "new"):
            d = [r[f"{tag}_change"] for r in x]
            print(f"  {label:24s} {tag}: easier={sum(v > STEP for v in d)} same={sum(abs(v) <= STEP for v in d)} "
                  f"harder={sum(v < -STEP for v in d)} summed drop={drop(x, tag + '_change'):.1f} "
                  f"median B={np.median([r[tag + '_B'] for r in x]):.2f} C={np.median([r[tag + '_C'] for r in x]):.2f}")
    worst_before = max((-r["old_change"] for r in reg(greenred, "old_change")), default=0.0)
    new_or_deeper = [r for r in rows if r["new_change"] < -STEP
                     and (r["old_change"] >= -STEP or r["new_change"] < r["old_change"] - STEP)]
    lower_c = [r for r in rows if r["new_C"] < r["old_C"] - STEP]
    print(f"  absolute separation in C: lower after by >0.5 on {len(lower_c)} readings "
          f"({sum(r in greenred for r in lower_c)} green/red), higher on {sum(r['new_C'] > r['old_C'] + STEP for r in rows)}")
    print(f"  readings under tau on screen in C: old={sum(r['old_C'] < r['tau'] for r in rows)} "
          f"new={sum(r['new_C'] < r['tau'] for r in rows)} | green/red old={sum(r['old_C'] < r['tau'] for r in greenred)} "
          f"new={sum(r['new_C'] < r['tau'] for r in greenred)}")
    print(f"  new or deepened regressions: {len(new_or_deeper)}; worst green/red drop before: {worst_before:.2f}")

    show = lambda r: (f"  {r['step']:4d} {r['a']} | {r['b']} {r['face']:9s} model_face={r['model_face']:7s} "
                      f"B {r['old_B']}->{r['new_B']}  C {r['old_C']}->{r['new_C']}  change {r['old_change']:+.2f} -> {r['new_change']:+.2f}")
    print("\nREQUESTED PAIRS")
    want = [(150, "sig_N_green", "sig_N_red"), (150, "sig_N_amber", "sig_N_red"), (720, "sig_E_green", "sig_E_red"),
            (720, "sig_W_green", "sig_W_red"), (384, "veh0_brake", "veh0_ind_r"), (720, "veh3_brake", "veh3_ind_r")]
    for step, a, b in want:
        for r in rows:
            if r["step"] == step and {r["a"], r["b"]} == {a, b}:
                print(show(r))
    print("\nALL REGRESSIONS AFTER THE CHANGE (unique pair + face)")
    done = set()
    for r in sorted(reg(rows, "new_change"), key=lambda r: r["new_change"]):
        if (r["a"], r["b"], r["face"]) not in done:
            done.add((r["a"], r["b"], r["face"]))
            print(show(r) + ("  NEW/DEEPER" if r in new_or_deeper else ""))

    shrinks = drop(greenred, "new_change") < drop(greenred, "old_change")
    too_big = [r for r in new_or_deeper if -r["new_change"] > worst_before]
    if not shrinks or too_big:
        decision = "NOT FIXED -> revert"
    elif not reg(greenred, "new_change") and not new_or_deeper:
        decision = "FIXED"
    else:
        decision = "PARTIALLY IMPROVED -> keep"
    print(f"\nDECISION by the rule in the docstring: {decision} (green/red drop shrinks={shrinks}, "
          f"oversized new regressions={len(too_big)})")
    _sheet()


def _sheet():
    rows = []
    for step, target in ((150, "sig_N"), (720, "sig_E"), (720, "veh3:rear")):
        tiles = []
        for d, pane, label in ((BEFORE, "B", "B old shader"), (BEFORE, "C", "C old shader"),
                               (ROOT / "after", "B", "B fixed shader"), (ROOT / "after", "C", "C fixed shader")):
            run = next(r for r in load(d, OBSERVER)["runs"] if r["step"] == step)
            v = next(x for x in run["views"] if x["target"] == target)
            img = Image.open(d / f"{v['shot']}.png").convert("RGB")
            pts = [l["at"][pane] for l in v["reading"]["lamps"] if pane in l["at"]]
            cx = run["view"]["x"] + (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
            cy = run["view"]["y"] + (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
            tiles.append((f"{step} {target}  {label}", img.crop((int(cx - 90), int(cy - 110), int(cx + 90), int(cy + 110))).resize((360, 440), Image.NEAREST)))
        row = Image.new("RGB", (1470, 466), "#404040")
        for k, (label, tile) in enumerate(tiles):
            x = k * 370
            ImageDraw.Draw(row).text((x + 6, 6), label, fill="white")
            row.paste(tile, (x, 24))
        rows.append(row)
    sheet = Image.new("RGB", (1470, 466 * len(rows)), "#404040")
    for k, r in enumerate(rows):
        sheet.paste(r, (0, 466 * k))
    sheet.save(OUT / "before_after.png")


if __name__ == "__main__":
    main()
