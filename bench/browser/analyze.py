"""Measure a capture.mjs run from RENDERED pixels. `python -m bench.browser.analyze <capture_dir> [--objects]`.
Checks: view B equals the CPU CVD model applied once to view A; B vs C pixel change; wipe sides differ. Per object it
finds, inside the exported bbox, the screen pixels matching the predicted colour in B and reads the same pixels in C
(an object with no matching pixel is occluded or too small and is reported as not measured)."""
from __future__ import annotations
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from core.perception import color as C, cvd
from core.server import observer_table
from core.solver.problem import Scene
from protocol.models import Overrides, Snapshot

GAP = 6
MATCH = 5.0          # dE00 between a screen pixel and the predicted B colour to count as that object
OBJECTS = ("sig_S_red", "sig_S_amber", "sig_N_red", "sig_E_green", "sig_E_red", "sig_W_amber", "veh0_brake", "veh1_brake",
           "veh2_brake", "veh3_brake", "veh2_ind", "veh0_ind", "hazard_beacon", "works_lamp",
           "bld_nw", "ground", "lawn_se", "hedge_se_e", "tree_se_canopy", "road_ew", "mark_w", "cw_w", "veh0", "veh1", "veh2",
           "sky")
PAIRS = (("sig_S_red", "sig_S_amber"), ("sig_S_red", "sig_W_amber"), ("sig_S_red", "sig_E_green"),
         ("sig_E_green", "sig_E_red"), ("veh0_brake", "veh0_ind"), ("veh1_brake", "veh2_ind"),
         ("veh1_brake", "veh3_brake"), ("hazard_beacon", "sig_S_red"))


def lab(rgb8):
    return C.linear_to_lab(C.srgb_to_linear(np.asarray(rgb8, float) / 255))


def enc(lin):
    return np.round(255 * C.linear_to_srgb(np.clip(lin, 0, 1))).astype(int)


def load(path):
    return np.asarray(Image.open(path).convert("RGB"), float)


def tiles(img, view):
    """The three split tiles, cut to a common integer width."""
    tw = (view["w"] - 2 * GAP) / 3
    y0, h = int(view["y"]), int(view["h"])
    return [img[y0:y0 + h, int(round(view["x"] + i * (tw + GAP))):][:, :int(tw) - 1] for i in range(3)], tw


def main(folder, objects=False):
    d = Path(folder)
    cap = json.loads((d / "capture.json").read_text())
    obs = observer_table()[cap["observer"]]
    sim = lambda lin: cvd.simulate(np.clip(lin, 0, 1), obs.model, obs.kind, obs.severity)
    (A, B, Cc), tw = tiles(load(d / "split_clean.png"), cap["view"])
    out = {"observer": cap["observer"], "backend": cap["backend"], "gpu": cap["gpu"]}
    # B must be the CVD model applied exactly once to A (same camera; tile offsets are fractional, so edges differ)
    sub = (slice(0, None, 3), slice(0, None, 3))
    once = enc(sim(C.srgb_to_linear(A[sub] / 255)))
    e1 = C.ciede2000(lab(once), lab(B[sub]))
    twice = enc(sim(C.srgb_to_linear(once / 255)))
    out["B_vs_sim(A)"] = dict(median=round(float(np.median(e1)), 2), share_over_2=round(float((e1 > 2).mean()), 4))
    out["B_vs_sim(sim(A))_median"] = round(float(np.median(C.ciede2000(lab(twice), lab(B[sub])))), 2)
    bc = C.ciede2000(lab(B[sub]), lab(Cc[sub]))
    out["B_to_C_pixels"] = dict(identical=round(float((np.abs(B - Cc).max(-1) == 0).mean()), 4),
                                over_2=round(float((bc > 2).mean()), 4), over_10=round(float((bc > 10).mean()), 4),
                                mean=round(float(bc.mean()), 2))
    wb, wc = (load(d / f"wipe_all{p}.png") for p in "BC")
    y0 = int(cap["view"]["y"])
    inner = (slice(y0, None, 2), slice(40, -40, 2))     # the divider handle sits at opposite edges in the two shots
    out["wipe_B_vs_C_share_over_2"] = round(float((C.ciede2000(lab(wb[inner]), lab(wc[inner])) > 2).mean()), 4)

    ex = cap["split"]
    snap, ov = Snapshot.model_validate(ex["snapshot"]), Overrides.model_validate(ex["overrides"])
    po = {p.id: p for p in ov.palette_overrides}
    after = snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id].albedo, "emissive_rgb": po[o.id].emissive}) if o.id in po else o
        for o in snap.objects]})
    s0, s1 = Scene.from_snapshot(snap), Scene.from_snapshot(after)
    changed = [o.id for o, a, b in zip(snap.objects, s0.colors, s1.colors) if np.abs(a - b).max() > 2e-3]
    is_lamp = lambda o: o.cls in ("light", "indicator") and bool({"signal", "hazard"} & set(o.task_tags))
    lamps = {o.id for o in snap.objects if is_lamp(o)}
    # the SERVER's reply; the viewer's default scope applies only the safety lamps (screen_* values are what was drawn)
    out["server_reply_materials_changed"] = dict(safety_lamps=sum(i in lamps for i in changed), other=sum(i not in lamps for i in changed),
                                    cues=len(ov.cues), objects=len(snap.objects))
    meas = {}
    for k, o in enumerate(snap.objects):
        if o.id not in OBJECTS:
            continue
        pb, pc = enc(sim(s0.colors[k])), enc(sim(s1.colors[k]))
        bb = o.bbox
        x0, x1 = int(bb.x * tw), min(int(np.ceil((bb.x + bb.w) * tw)) + 1, B.shape[1])
        y0_, y1 = int(bb.y * B.shape[0]), min(int(np.ceil((bb.y + bb.h) * B.shape[0])) + 1, B.shape[0])
        box_b, box_c = B[y0_:y1, x0:x1], Cc[y0_:y1, x0:x1]
        hit = C.ciede2000(lab(box_b), lab(pb)) < MATCH if box_b.size else np.zeros((0, 0), bool)
        n = int(hit.sum())
        mb = np.median(box_b[hit], 0).astype(int) if n >= 3 else None
        mc = np.median(box_c[hit], 0).astype(int) if n >= 3 else None
        meas[o.id] = dict(
            safety=o.id in lamps, state=o.state, pixels=n, changed=o.id in changed,
            original=enc(s0.colors[k]).tolist(), corrected=enc(s1.colors[k]).tolist(),
            predicted_B=pb.tolist(), predicted_C=pc.tolist(),
            screen_B=None if mb is None else mb.tolist(), screen_C=None if mc is None else mc.tolist(),
            screen_dE=None if mb is None else round(float(C.ciede2000(lab(mb), lab(mc))), 1))
    out["pairs"] = {}
    for a, b in PAIRS:
        if a in meas and b in meas and meas[a]["screen_B"] and meas[b]["screen_B"]:
            dist = lambda key: round(float(C.ciede2000(lab(meas[a][key]), lab(meas[b][key]))), 1)
            out["pairs"][f"{a} | {b}"] = dict(screen_B=dist("screen_B"), screen_C=dist("screen_C"))
    out["request_ms_median"] = int(np.median(cap["ms"]))
    (d / "analysis.json").write_text(json.dumps(dict(out, objects=meas)))
    for key, val in out.items():
        if key != "pairs":
            print(f"{key}: {val}")
    for key, val in out["pairs"].items():
        print(f"pair {key}: screen dE00 B {val['screen_B']} -> C {val['screen_C']}")
    if objects:
        for i in OBJECTS:
            if i in meas:
                m = meas[i]
                print(f"{i:15s} safety={m['safety']!s:5s} state={m['state']:9s} changed={m['changed']!s:5s} "
                      f"orig={m['original']} corr={m['corrected']} B={m['screen_B']} C={m['screen_C']} dE={m['screen_dE']} "
                      f"(pred {m['predicted_B']}->{m['predicted_C']}, px={m['pixels']})")


if __name__ == "__main__":
    main(sys.argv[1], "--objects" in sys.argv)
