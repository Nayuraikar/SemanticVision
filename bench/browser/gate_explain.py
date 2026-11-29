"""Explain the gate on a captured browser request: for signal-head pairs, the MODEL's dE00 and tau at overview size
(what the gate decides on), as sent; and, on a freshly solved candidate for the same snapshot, which lamps the gate kept
or rejected and what each pair would be ungated. `python -m bench.browser.gate_explain <capture_dir> [prefix]`."""
from __future__ import annotations
import json
import sys
from pathlib import Path

import numpy as np

from core.gate import gate_lamps
from core.server import Corrector
from core.solver.problem import Scene
from core.stabiliser import StabConfig, Stabiliser
from protocol.models import Overrides, Snapshot


def graphs(snap, ov, obs):
    po = {p.id: p for p in ov.palette_overrides}
    lamps = {o.id for o in snap.objects if o.cls in ("light", "indicator")}
    shown = snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id].albedo, "emissive_rgb": po[o.id].emissive}) if o.id in lamps else o
        for o in snap.objects]})
    sc = Scene.from_snapshot(snap)
    return sc, sc.graph(obs), sc.graph(obs, Scene.from_snapshot(shown).colors)


def main(folder, prefix="sig_N"):
    cap = json.loads((Path(folder) / "capture.json").read_text())
    snap, sent = Snapshot.model_validate(cap["split"]["snapshot"]), Overrides.model_validate(cap["split"]["overrides"])
    server = Corrector()
    obs = server.table[cap["observer"]]
    print("browser reply flags:", [f for f in sent.diagnostics.fallback_flags if f.startswith("lamp_gate")])
    fresh = snap.model_copy(update={"session_id": None, "budget_ms": 500.0})
    for _ in range(3):                     # warm the server cache as repeated viewer requests do
        server.cache.clear()
        cand = Stabiliser(StabConfig.all_on()).step(fresh, server.run, server.analyse).overrides
    gated, rep = gate_lamps(fresh, cand, obs)
    print(f"fresh candidate: gate keeps {len(rep.kept)}, rejects {len(rep.reverted)}")
    print("  kept:", [i for i in rep.kept if i.startswith(prefix)], " rejected:", [i for i in rep.reverted if i.startswith(prefix)])
    # was each rejected lamp group unsafe, or only surplus to reaching tau? add it back and look for violations
    base = Scene.from_snapshot(fresh)
    at = {i: k for k, i in enumerate(base.ids)}
    raw = {p.id: p for p in cand.palette_overrides}
    for group in sorted({int(base.groups[at[i]]) for i in rep.reverted}):
        members = [i for i in rep.reverted if base.groups[at[i]] == group]
        plus = gated.model_copy(update={"palette_overrides": [raw[p.id] if p.id in members else p
                                                             for p in gated.palette_overrides]})
        _, g_a, g_b = graphs(fresh, plus, obs)
        _, _, g_now = graphs(fresh, gated, obs)
        inf = np.triu(base.informative)
        broke = inf & (((g_a.D >= g_a.tau) & (g_b.D < g_a.tau)) | ((g_a.D < g_a.tau) & (g_b.D < g_a.D - 1e-6)))
        helped = inf & (g_a.weight > 0) & (g_a.D < g_a.tau) & (g_b.D > g_now.D + 0.5)
        print(f"  rejected group {members[0]} (+{len(members) - 1}): adding it back breaks {int(broke.sum())} pairs, "
              f"adds >0.5 separation to {int(helped.sum())} needed pairs")
    sc, g0, as_sent = graphs(snap, sent, obs)
    _, _, g_raw = graphs(fresh, cand, obs)
    _, _, g_gate = graphs(fresh, gated, obs)
    idx = {i: k for k, i in enumerate(sc.ids)}
    ids = sorted(i for i in sc.ids if i.startswith(prefix))
    for n, a in enumerate(ids):
        for b in ids[n + 1:]:
            i, j = idx[a], idx[b]
            kind = "informative" if sc.informative[i, j] else "not a target"
            state = "confusing" if g0.D[i, j] < g0.tau[i, j] else "distinguishable"
            print(f"  {a} / {b} [{kind}, {state}] tau={g0.tau[i, j]:.1f} original={g0.D[i, j]:.1f} "
                  f"browser(gated)={as_sent.D[i, j]:.1f} | fresh ungated={g_raw.D[i, j]:.1f} gated={g_gate.D[i, j]:.1f}")


if __name__ == "__main__":
    main(*sys.argv[1:])
