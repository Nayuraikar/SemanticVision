"""PRODUCT evaluation of the observer gate (core.gate). NOT independent evidence: the gate accepts candidates under the
very observer that scores them, so these numbers show what the product shows, not generalisation.

Each frame: one candidate from the viewer's /correct pipeline (shared corrector, new stabiliser, 500 ms), then scored
twice from that same candidate, ungated and gated (paired, no timing difference). Safety-lamp pairs under the selected
observer; 'needed' = informative, adjacent and D < tau on the original. Only safety lamps are applied (viewer default).
Needs the recorded normal_day_s1 stream (see bench/critical_verify.py). `python -m bench.gate_verify`."""
from __future__ import annotations
import csv
from pathlib import Path

import numpy as np

from bench.critical_verify import STREAMS
from core.gate import MIN_GAIN, gate_lamps
from core.server import Corrector
from core.solver.problem import LAMP_CLASSES, SAFETY_TAGS, Scene, lamp_pairs
from core.stabiliser import StabConfig, Stabiliser
from protocol.io import read_ndjson
from protocol.models import Snapshot

OBSERVERS = ("tr-0-001", "he-0-007", "tr-0-003")
BUDGET = 500.0
OUT = Path("bench/results/gate_verify.csv")


def main():
    snaps = [s for p in STREAMS for s in read_ndjson(p, Snapshot)]
    server = Corrector()
    rows = []
    for oid in OBSERVERS:
        obs = server.table[oid]
        Scene.from_snapshot(snaps[0]).graph(obs)
        acc = {a: dict(improved=0, unchanged=0, worse=0, newly_confusing=0, newly_confusing_any=0, needed_worse=0,
                       lamp_changes=0, other_changes=0, before=[], after=[], needed_after=[], fixed=0, closer=0)
               for a in ("ungated", "gated")}
        count = dict(informative=0, distinguishable=0, confusing=0)
        avoided, gate_ms = 0, []
        for s0 in snaps:
            s = s0.model_copy(update={"observer_id": oid, "budget_ms": BUDGET, "session_id": None})
            cand = Stabiliser(StabConfig.all_on()).step(s, server.run, server.analyse).overrides
            t = __import__("time").perf_counter()
            gated, _ = gate_lamps(s, cand, obs)
            gate_ms.append((__import__("time").perf_counter() - t) * 1e3)
            sc = Scene.from_snapshot(s)
            g0 = sc.graph(obs)
            inf = np.triu(lamp_pairs(s.objects)[0])
            adj = inf & (g0.weight > 1e-9)
            conf = adj & (g0.D < g0.tau)
            count["informative"] += int(adj.sum())
            count["distinguishable"] += int((adj & ~conf).sum())
            count["confusing"] += int(conf.sum())
            lamp = np.array([o.cls in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(o.task_tags)) for o in s.objects])
            changed = {}
            for arm, ov in (("ungated", cand), ("gated", gated)):
                po = {p.id: p for p in ov.palette_overrides}
                shown = s.model_copy(update={"objects": [            # viewer default: only safety lamps are applied
                    o.model_copy(update={"albedo_rgb": po[o.id].albedo, "emissive_rgb": po[o.id].emissive})
                    if lamp[k] else o for k, o in enumerate(s.objects)]})
                colours = Scene.from_snapshot(shown).colors
                g1 = sc.graph(obs, colours)
                a = acc[arm]
                delta = g1.D - g0.D
                a["improved"] += int((adj & (delta > MIN_GAIN)).sum())
                a["worse"] += int((adj & (delta < -MIN_GAIN)).sum())
                a["unchanged"] += int((adj & (np.abs(delta) <= MIN_GAIN)).sum())
                a["fixed"] += int((conf & (g1.D >= g1.tau)).sum())
                a["needed_worse"] += int((conf & (delta < -1e-6)).sum())
                a["closer"] += int((adj & ~conf & (delta < -MIN_GAIN)).sum())
                a["newly_confusing"] += int((adj & ~conf & (g1.D < g1.tau)).sum())
                a["newly_confusing_any"] += int((inf & (g0.D >= g0.tau) & (g1.D < g1.tau)).sum())
                moved = np.array([any(np.abs(np.subtract(x, y)).max() > 1e-6 for x, y in (
                    (p.albedo_rgb, o.albedo_rgb), (p.emissive_rgb, o.emissive_rgb)))
                    for o, p in zip(s.objects, shown.objects)])
                changed[arm] = moved & lamp
                a["lamp_changes"] += int((moved & lamp).sum())
                a["other_changes"] += int((moved & ~lamp).sum())
                if adj.any():
                    a["before"].append(float(g0.D[adj].min()))
                    a["after"].append(float(g1.D[adj].min()))
                if conf.any():
                    a["needed_after"].append((float(g0.D[conf].min()), float(g1.D[conf].min())))
            avoided += int((changed["ungated"] & ~changed["gated"]).sum())
        for arm, a in acc.items():
            rows.append(dict(
                observer=oid, severity=obs.severity, arm=arm, frames=len(snaps), **count,
                improved=a["improved"], unchanged=a["unchanged"], worse=a["worse"], fixed=a["fixed"],
                needed_made_worse=a["needed_worse"], distinguishable_moved_closer=a["closer"],
                newly_confusing=a["newly_confusing"], newly_confusing_incl_nonadjacent=a["newly_confusing_any"],
                lamp_changes=a["lamp_changes"], corrections_avoided=avoided if arm == "gated" else 0,
                unrelated_changed=a["other_changes"],
                min_de00_before=round(min(a["before"]), 2), min_de00_after=round(min(a["after"]), 2),
                min_needed_before=round(min(x for x, _ in a["needed_after"]), 2) if a["needed_after"] else "",
                min_needed_after=round(min(y for _, y in a["needed_after"]), 2) if a["needed_after"] else "",
                gate_ms_median=round(float(np.median(gate_ms))), gate_ms_max=round(max(gate_ms))))
            print(" ".join(f"{k}={v}" for k, v in rows[-1].items()), flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
