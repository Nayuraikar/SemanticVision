"""Safety-lamp pair check on traffic day: the viewer's /correct path (one shared corrector, new stabiliser per request,
500 ms), held-out observers score, the solver sees train observers only. Streams: collision fixture + a recorded normal
signal cycle (record it from viewer/: npx vite-node ../adapters/threejs/record.ts -- --scenario normal --env day
--seed 1 --steps 1440 --every 60). Wall-clock budgets: not bit-reproducible. `python -m bench.critical_verify [tag]`:
tag starting 'stress' scores held-out-family full dichromats, tag containing 'cold' uses a new corrector per request,
tag 'census' only counts the uncorrected confusions.

Safety lamp = class light|indicator tagged signal|hazard. A pair of lamps carries information only if at least one is
lit and their authored emissions differ: 'lit_unlit', 'lit_lit'. 'unlit' (neither lit) and 'same' (equal emission) are
reported separately and are not success criteria."""
from __future__ import annotations
import csv
import sys
import time
from collections import defaultdict
from pathlib import Path

import numpy as np

from core.observers import Observer
from core.perception import color as C, cvd
from core.perception.graph import bbox_adjacency
from core.server import Corrector
from core.solver.problem import Scene
from core.stabiliser import StabConfig, Stabiliser
from protocol.io import read_ndjson
from protocol.models import Snapshot

STREAMS = ("tests/fixtures/traffic_day.ndjson", "bench/logs/traffic/normal_day_s1.ndjson")
KINDS = ("protan", "deutan", "tritan")
BUDGET = 500.0
STEP = 0.5          # dE00 change that counts as improved / worsened
OUT = Path("bench/results")


def lamp(o):
    return o.cls in ("light", "indicator") and bool({"signal", "hazard"} & set(o.task_tags))


def adjacent(s):
    """Geometric adjacency as Scene.from_snapshot first computes it: independent of what the pipeline chooses to target,
    so runs before and after an allocation change score the same pairs."""
    bb = np.array([(o.bbox.x, o.bbox.y, o.bbox.w, o.bbox.h) for o in s.objects], float)
    return bbox_adjacency(np.c_[bb[:, 0], bb[:, 1], bb[:, 0] + bb[:, 2], bb[:, 1] + bb[:, 3]], 0.3)


def pair_type(a, b):
    la, lb = max(a.emissive_rgb) > 0.05, max(b.emissive_rgb) > 0.05
    if not (la or lb):
        return "unlit"
    if np.abs(np.subtract(a.emissive_rgb, b.emissive_rgb)).max() <= 0.05:
        return "same"
    return "lit_lit" if la and lb else "lit_unlit"


def family(a, b):
    ids = (a.id, b.id)
    if any(i.endswith("_brake") for i in ids):
        return "brake"
    if all(i.startswith("sig_") for i in ids):
        return "signal"
    return "other_lamp"


def census():
    """UNCORRECTED scene only (no solver): informative lamp pairs under full dichromats, the worst case. 'adjacent' =
    pairs the confusion graph scores; 'any' = every informative pair in the frame, adjacent or not."""
    snaps = [s for p in STREAMS for s in read_ndjson(p, Snapshot)]
    obs = [Observer(f"{m}-{k}", "heldout", m, k, 1.0) for m in ("machado", "vienot", "brettel") for k in KINDS
           if not (m == "vienot" and k == "tritan")]
    states = set()
    for o in obs:
        n = {"adjacent": 0, "any": 0}
        total = {"adjacent": 0, "any": 0}
        worst = (np.inf, None)
        for s in snaps:
            sc = Scene.from_snapshot(s)
            g = sc.graph(o)
            idx = [i for i, x in enumerate(s.objects) if lamp(x)]
            for p, i in enumerate(idx):
                for j in idx[p + 1:]:
                    t = pair_type(s.objects[i], s.objects[j])
                    if t not in ("lit_lit", "lit_unlit"):
                        continue
                    for key in ("any",) + (("adjacent",) if g.weight[i, j] > 1e-9 else ()):
                        total[key] += 1
                        n[key] += bool(g.D[i, j] < g.tau[i, j])
                    r = g.D[i, j] / g.tau[i, j]
                    if r < worst[0]:
                        worst = (r, (s.objects[i].id, s.objects[j].id, t, round(float(g.D[i, j]), 2), round(float(g.tau[i, j]), 2)))
            states |= {x.id.rsplit("_", 1)[-1] for x in s.objects if x.id.startswith("sig_") and max(x.emissive_rgb) > 0.05}
        print(f"{o.id:14s} informative confusable: adjacent {n['adjacent']}/{total['adjacent']} "
              f"any {n['any']}/{total['any']}  closest D/tau={worst[0]:.2f} {worst[1]}")
    print("lit signal colours covered:", sorted(states), "frames:", len(snaps))


def main(tag="run"):
    if tag == "census":
        return census()
    snaps = [s for p in STREAMS for s in read_ndjson(p, Snapshot)]
    server = Corrector()
    if tag.startswith("stress"):        # full dichromats of held-out model families; the solver's train pool is unchanged
        held = [Observer(f"st-{m}-{k}", "heldout", m, k, 1.0)
                for m, k in (("brettel", "protan"), ("vienot", "protan"), ("brettel", "deutan"), ("vienot", "deutan"),
                             ("brettel", "tritan"))]
        server.table.update({o.id: o for o in held})
    else:
        held = [o for o in server.table.values() if o.split == "heldout"]
    litc, sep = defaultdict(list), defaultdict(list)
    scope = defaultdict(lambda: np.zeros(4, int))
    for o in held:                      # load Brettel tables outside the timed requests
        Scene.from_snapshot(snaps[0]).graph(o)
    pairs, per = [], defaultdict(list)
    colours = {}
    for kind in KINDS:
        for o in (x for x in held if x.kind == kind):
            for f, s0 in enumerate(snaps):
                s = s0.model_copy(update={"observer_id": o.id, "budget_ms": BUDGET, "session_id": None})
                if "cold" in tag:           # first solve after start-up / observer switch: nothing cached
                    server = Corrector()
                    server.table[o.id] = o
                t = time.perf_counter()
                ov = Stabiliser(StabConfig.all_on()).step(s, server.run, server.analyse).overrides
                ms = (time.perf_counter() - t) * 1e3
                po = {p.id: p for p in ov.palette_overrides}
                s1 = s.model_copy(update={"objects": [x.model_copy(update={
                    "albedo_rgb": po[x.id].albedo, "emissive_rgb": po[x.id].emissive}) for x in s.objects]})
                a, b = Scene.from_snapshot(s), Scene.from_snapshot(s1)
                g0, g1 = a.graph(o), a.graph(o, b.colors)
                moved = C.ciede2000(C.linear_to_lab(a.colors), C.linear_to_lab(b.colors)) > 1.0
                use = np.triu(adjacent(s), 1) & (a.groups[:, None] != a.groups[None, :])   # same set before/after
                lamps = np.array([lamp(x) for x in s.objects])
                # the viewer's two scopes, scored from the SAME response: whole scene, or only the safety lamps applied
                g_lamp = a.graph(o, np.where(lamps[:, None], b.colors, a.colors))
                rest = use & ~(lamps[:, None] & lamps[None, :])
                was = rest & (g0.D < g0.tau)
                for name, g in (("whole", g1), ("lamps", g_lamp)):
                    now = rest & (g.D < g.tau)
                    scope[kind, name] += np.array([was.sum(), (was & ~now).sum(), (now & ~was).sum(),
                                                   0 if name == "lamps" else (moved & ~lamps).sum()])
                both = use & lamps[:, None] & lamps[None, :]
                assert np.allclose(g_lamp.D[both], g1.D[both])          # lamp-lamp distances cannot depend on the scope
                c0, c1 = use & (g0.D < g0.tau), use & (g1.D < g1.tau)
                per[kind].append(dict(ms=ms, moved=int(moved.sum()), moved_other=int((moved & ~lamps).sum()),
                                      new_all=int((c1 & ~c0).sum()), fixed_all=int((c0 & ~c1).sum()),
                                      conf_all=int(c0.sum())))
                change = C.ciede2000(C.linear_to_lab(a.colors), C.linear_to_lab(b.colors))
                on = [i for i, x in enumerate(s.objects) if lamps[i] and max(x.emissive_rgb) > 0.05]
                litc[kind] += [float(change[i]) for i in on]      # normal-vision change of lit lamps (fidelity)
                sep[kind] += [(float(g0.D[i, j]), float(g1.D[i, j])) for n, i in enumerate(on) for j in on[n + 1:]
                              if pair_type(s.objects[i], s.objects[j]) == "lit_lit"]   # adjacent or not
                # lamp pairs by the SCORING observer's D < tau, whether or not the correction pipeline targets them
                box = np.triu(np.ones_like(c0), 1) & (a.groups[:, None] != a.groups[None, :]) & adjacent(s)
                c0, c1 = box & (g0.D < g0.tau), box & (g1.D < g1.tau)
                for i, j in np.argwhere((c0 | c1) & lamps[:, None] & lamps[None, :]):
                    x, y = s.objects[i], s.objects[j]
                    pairs.append(dict(kind=kind, observer=o.id, frame=f, a=x.id, b=y.id, family=family(x, y),
                                      type=pair_type(x, y), tau=float(g0.tau[i, j]), before=float(g0.D[i, j]),
                                      after=float(g1.D[i, j]), selected=bool(moved[i] or moved[j])))
                if f == 1:      # collision fixture frame with lit brakes: pixel colours of representative lamps
                    for i, x in enumerate(s.objects):
                        if x.id in ("sig_S_red", "sig_E_green", "veh0_brake", "veh1_brake", "sig_W_amber", "veh3_brake",
                                    "veh0_ind"):
                            sim = [cvd.simulate(np.clip(c, 0, 1), o.model, o.kind, o.severity)
                                   for c in (a.colors[i], b.colors[i])]
                            rgb = [tuple(int(v) for v in np.round(255 * C.linear_to_srgb(np.clip(c, 0, 1))))
                                   for c in (a.colors[i], b.colors[i], *sim)]
                            colours[(kind, o.id, x.id)] = (rgb, x.emissive_rgb, s1.objects[i].emissive_rgb)
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / f"critical_pairs_{tag}.csv").open("w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(pairs[0]))
        w.writeheader()
        w.writerows(pairs)
    summary = []
    for kind in KINDS:
        for fam in ("signal", "brake", "other_lamp"):
            for typ in ("lit_lit", "lit_unlit", "unlit", "same"):
                r = [p for p in pairs if (p["kind"], p["family"], p["type"]) == (kind, fam, typ)]
                if not r:
                    continue
                was = [p for p in r if p["before"] < p["tau"]]
                summary.append(dict(
                    kind=kind, family=fam, type=typ, confusable=len(was), selected=sum(p["selected"] for p in was),
                    improved=sum(p["after"] > p["before"] + STEP for p in was),
                    worsened=sum(p["after"] < p["before"] - STEP for p in was),
                    fixed=sum(p["after"] >= p["tau"] for p in was),
                    newly_confusable=sum(p["before"] >= p["tau"] > p["after"] for p in r),
                    mean_before=round(float(np.mean([p["before"] for p in was])), 2) if was else "",
                    mean_after=round(float(np.mean([p["after"] for p in was])), 2) if was else ""))
    with (OUT / f"critical_summary_{tag}.csv").open("w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(summary[0]))
        w.writeheader()
        w.writerows(summary)
    for row in summary:
        print(" ".join(f"{k}={v}" for k, v in row.items()))
    for kind in KINDS:
        r = per[kind]
        tot = {k: sum(x[k] for x in r) for k in ("new_all", "fixed_all", "conf_all")}
        print(f"{kind}: requests={len(r)} ms_median={np.median([x['ms'] for x in r]):.0f} "
              f"ms_p95={np.percentile([x['ms'] for x in r], 95):.0f} ms_max={max(x['ms'] for x in r):.0f} "
              f"objects_modified={np.mean([x['moved'] for x in r]):.1f} non_lamp={np.mean([x['moved_other'] for x in r]):.1f} "
              f"all_pairs: confusable={tot['conf_all']} fixed={tot['fixed_all']} new={tot['new_all']}")
    rows = [dict(kind=k, scope=n, confusable=int(v[0]), fixed=int(v[1]), newly_confusable=int(v[2]),
                 non_lamp_objects_modified=round(v[3] / len(per[k]), 1)) for (k, n), v in scope.items()]
    with (OUT / f"critical_scope_{tag}.csv").open("w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    for row in rows:
        print("scope (pairs not between two lamps)", " ".join(f"{k}={v}" for k, v in row.items()))
    for kind in KINDS:
        v = np.array(sep[kind])
        print(f"{kind}: lit-lamp change dE00 mean={np.mean(litc[kind]):.1f} max={max(litc[kind]):.1f} "
              f"share>10={np.mean(np.array(litc[kind]) > 10):.2f} | different lit signals: min dE00 "
              f"{v[:, 0].min():.1f}->{v[:, 1].min():.1f}, median {np.median(v[:, 0]):.1f}->{np.median(v[:, 1]):.1f}")
    for (kind, oid, name), (rgb, e0, e1) in colours.items():
        print(f"rgb {kind} {oid} {name}: lit {rgb[0]}->{rgb[1]} seen {rgb[2]}->{rgb[3]} "
              f"emissive {tuple(round(float(v), 2) for v in e0)}->{tuple(round(float(v), 2) for v in e1)}")


if __name__ == "__main__":
    main(*sys.argv[1:2])
