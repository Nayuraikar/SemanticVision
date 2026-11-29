"""CVD correction check on the recorded day traffic fixture: held-out observers score, the solver sees train observers
of the same kind. Follows the viewer's /correct path: ONE server corrector (shared allocator and caches) across all
observers, and a new stabiliser per request (the viewer sends no session_id). dE00 "after" is recomputed from the
returned albedo/emission. Compares per-solve budgets. Budgets are wall-clock, so numbers are not bit-reproducible.
`python -m bench.cvd_verify`."""
from __future__ import annotations
import csv
import time
from pathlib import Path

import numpy as np

from core.server import Corrector
from core.solver.problem import Scene
from core.stabiliser import StabConfig, Stabiliser
from protocol.io import read_ndjson
from protocol.models import Snapshot

FIXTURE = "tests/fixtures/traffic_day.ndjson"
BUDGETS = (40.0, 500.0)
OUT = Path("bench/results/cvd_verify.csv")


def score(snap, obs, ov):
    """Pairs of different palette entries with positive edge weight, under the scoring observer."""
    po = {p.id: p for p in ov.palette_overrides}
    after = snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id].albedo, "emissive_rgb": po[o.id].emissive}) for o in snap.objects]})
    sc = Scene.from_snapshot(snap)
    g0 = sc.graph(obs)
    g1 = sc.graph(obs, Scene.from_snapshot(after).colors)
    use = np.triu(g0.weight > 1e-9, 1) & (sc.groups[:, None] != sc.groups[None, :])
    conf = use & (g0.D < g0.tau)
    idx = {i: n for n, i in enumerate(sc.ids)}
    err = max((abs(g1.D[idx[p.ids[0]], idx[p.ids[1]]] - p.de00_after) for p in ov.confusion_pairs), default=0.0)
    moved = sum(np.abs(np.subtract(po[o.id].albedo, o.albedo_rgb)).max() > 1e-3
                or np.abs(np.subtract(po[o.id].emissive, o.emissive_rgb)).max() > 1e-3 for o in snap.objects)
    return dict(pairs=int(conf.sum()), before=g0.D[conf], after=g1.D[conf],
                fixed=int((g1.D[conf] >= g1.tau[conf]).sum()), worse=int((g1.D[conf] < g0.D[conf] - 0.5).sum()),
                newly=int((use & ~conf & (g1.D < g1.tau)).sum()), moved=int(moved), report_err=float(err))


def main():
    snaps = list(read_ndjson(FIXTURE, Snapshot))
    held = [o for o in Corrector().table.values() if o.split == "heldout"]
    for o in held:                      # the first Brettel call loads CIE tables (seconds): keep it out of the budgets
        Scene.from_snapshot(snaps[0]).graph(o)
    rows = []
    for budget in BUDGETS:
        server = Corrector()

        def request(s):
            return Stabiliser(StabConfig.all_on()).step(s, server.run, server.analyse).overrides
        for kind in ("protan", "deutan", "tritan"):
            res = []
            for o in (x for x in held if x.kind == kind):
                for s in snaps:
                    s = s.model_copy(update={"observer_id": o.id, "budget_ms": budget, "session_id": None})
                    t = time.perf_counter()
                    ov = request(s)
                    ms = (time.perf_counter() - t) * 1e3
                    res.append(dict(score(s, o, ov), ms=ms))
            if not res:
                continue
            b, a = (np.concatenate([r[k] for r in res]) for k in ("before", "after"))
            tot = {k: sum(r[k] for r in res) for k in ("pairs", "fixed", "worse", "newly", "moved")}
            rows.append(dict(budget_ms=budget, kind=kind, observers=sum(1 for x in held if x.kind == kind),
                             frames=len(snaps), confusable=tot["pairs"],
                             mean_before=round(float(b.mean()), 2) if len(b) else "",
                             mean_after=round(float(a.mean()), 2) if len(a) else "",
                             median_before=round(float(np.median(b)), 2) if len(b) else "",
                             median_after=round(float(np.median(a)), 2) if len(a) else "",
                             fixed=tot["fixed"], worse=tot["worse"], newly_confusable=tot["newly"],
                             objects_changed_per_solve=round(tot["moved"] / len(res), 1),
                             max_report_err=round(max(r["report_err"] for r in res), 3),
                             request_ms_median=round(float(np.median([r["ms"] for r in res]))),
                             request_ms_max=round(max(r["ms"] for r in res))))
            print(rows[-1], flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
