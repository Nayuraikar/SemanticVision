"""SUPERSEDED, CONCLUSION WRONG: the close-up sample points of sig_N_red (side face, -X) and sig_N_green (front, +Z) lie on
DIFFERENT faces, so this compares the model's front-face red with a drawn side-face red. Use bench.browser.render_trace.

Original purpose: why does sig_N green|red get closer on screen at step 150 while the model says farther? Compares the core model's lit
colour with the colour the renderer draws (view A, before the vision simulation) for the same two lamps.
Needs the gate_trace captures (see bench.browser.gate_screen). `python -m bench.browser.gate_greenred`"""
from __future__ import annotations
import json
from pathlib import Path

import numpy as np
from PIL import Image

from bench.browser.gate_screen import de8
from bench.gate_experiment import OBSERVER, shown
from core.perception import color as C, cvd, distance as Dst
from core.server import create_app
from core.solver.problem import Scene
from protocol.models import Overrides, Snapshot

CAP = Path("bench/logs/audit/gate_exp")      # the historical mixed-face captures
LAMPS = ("sig_N_red", "sig_N_green")
u8 = lambda lin: np.round(C.linear_to_srgb(np.clip(lin, 0, 1)) * 255).astype(int)


def main():
    obs = create_app(profiles_db=":memory:").state.corrector.table[OBSERVER]
    run = next(r for r in json.loads((CAP / "new" / f"{OBSERVER}.json").read_text())["runs"] if r["step"] == 150)
    snap = Snapshot.model_validate({**run["exchange"]["snapshot"], "session_id": None})
    ov = Overrides.model_validate(run["exchange"]["overrides"])
    view = next(v for v in run["views"] if v["target"] == "sig_N")
    img = np.array(Image.open(CAP / "new" / f"{view['shot']}.png").convert("RGB")).astype(int)
    read = {l["id"]: l for l in view["reading"]["lamps"]}
    before, after = Scene.from_snapshot(snap), Scene.from_snapshot(shown(snap, ov))
    ids = [before.ids.index(i) for i in LAMPS]
    third = run["view"]["w"] / 3
    drawn_a = {}
    for name, k in zip(LAMPS, ids):
        x, y = read[name]["at"]["B"]
        a = img[int(run["view"]["y"]) + y, int(round(run["view"]["x"] + x - third))]
        drawn_a[name] = a
        sim_a = u8(cvd.simulate(C.srgb_to_linear(a / 255), obs.model, obs.kind, obs.severity))
        print(f"{name}: drawn A {a.tolist()}  vision-sim(drawn A) {sim_a.tolist()}  drawn B {read[name]['B']}  drawn C {read[name]['C']}")
        for tag, sc in (("original ", before), ("corrected", after)):
            lit = sc.colors[k]
            seen = Dst.perceived(sc.colors, **sc.perceive_kw(obs))[k]
            print(f"   model {tag}: lit (pre-sim) {u8(lit).tolist()}  seen {u8(seen).tolist()}  clipped channels {(lit >= 0.999).tolist()}")
    pair = lambda a, b: round(de8(a, b), 2)
    tiles = list(run["tiles"].values())
    tex_ab = next(t["tex"] for t in tiles if t["uSim"] == 0)
    tex_c = next(t["tex"] for t in tiles if t["tex"] != tex_ab)
    pre = {arm: {n: np.array(view["preSim"][n][tex]) for n in LAMPS} for arm, tex in (("original", tex_ab), ("corrected", tex_c))}
    for n in LAMPS:
        for arm in pre:
            seen = u8(cvd.simulate(np.clip(pre[arm][n], 0, 1), obs.model, obs.kind, obs.severity))
            print(f"rendered pre-sim {n} {arm:9s}: linear {np.round(pre[arm][n], 3).tolist()} sRGB {u8(pre[arm][n]).tolist()} -> sim {seen.tolist()}")
    print("  rendered pre-sim colour, no vision sim", pair(*[u8(pre['original'][n]) for n in LAMPS]), "->",
          pair(*[u8(pre['corrected'][n]) for n in LAMPS]))
    mseen = lambda sc, adapt: [u8(Dst.perceived(sc.colors, **(sc.perceive_kw(obs) if adapt else obs.sim_kwargs())))[k] for k in ids]
    print("pair dE00 green|red                before -> after")
    print("  core model (with CAT16)         ", pair(*mseen(before, True)), "->", pair(*mseen(after, True)))
    print("  core model, CAT16 off           ", pair(*mseen(before, False)), "->", pair(*mseen(after, False)))
    print("  core lit colour, no vision sim  ", pair(*[u8(before.colors[k]) for k in ids]), "->", pair(*[u8(after.colors[k]) for k in ids]))
    print("  screen B -> C                   ", pair(*[read[n]["B"] for n in LAMPS]), "->", pair(*[read[n]["C"] for n in LAMPS]))
    sim = lambda a: u8(cvd.simulate(C.srgb_to_linear(np.asarray(a) / 255), obs.model, obs.kind, obs.severity))
    print("  sim(drawn A) check vs screen B  ", pair(*[sim(drawn_a[n]) for n in LAMPS]))


if __name__ == "__main__":
    main()
