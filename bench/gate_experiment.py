"""Controlled experiment on one gate rule: previous gate (bench/gate_prev.py, a verbatim copy) vs core.gate, both fed the
SAME frozen ungated candidate for each request captured from the real viewer (tr-0-001, traffic day, 6 paused steps).
PRODUCT evidence only: the gate and the score share the observer.

  python -m bench.gate_experiment candidates       # once; wall-clock solver, so the candidates are frozen to disk
  python -m bench.gate_experiment model            # model dE00 per informative lamp pair -> model_pairs.csv
  python -m bench.gate_experiment serve ARM PORT   # replay backend for the browser; ARM = prev | new"""
from __future__ import annotations
import csv
import json
import sys
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

from bench import gate_prev
from core import gate as gate_new
from core.server import create_app
from core.solver.problem import Scene, lamp_pairs
from protocol.models import Overrides, Snapshot

DIR = Path("bench/results/gate_experiment")
ARMS = {"prev": gate_prev.gate_lamps, "new": gate_new.gate_lamps}
OBSERVER = "tr-0-001"


def requests():
    return [(r["step"], Snapshot.model_validate({**r["snapshot"], "session_id": None}), r)
            for r in json.loads((DIR / "requests.json").read_text())]


def frozen():
    return {int(k): Overrides.model_validate(v) for k, v in json.loads((DIR / "candidates.json").read_text()).items()}


def candidates():
    path = DIR / "candidates.json"
    if path.exists():
        raise SystemExit(f"{path} exists: candidates are frozen")
    client = TestClient(create_app(lamp_gate=False, profiles_db=":memory:"))
    out = {}
    for step, snap, _ in requests():        # one server, captured order
        r = client.post("/correct", content=snap.model_dump_json(by_alias=True), headers={"content-type": "application/json"})
        r.raise_for_status()
        out[step] = r.json()
    path.write_text(json.dumps(out))


def shown(snap, ov):
    po = {p.id: p for p in ov.palette_overrides}
    return snap.model_copy(update={"objects": [o.model_copy(update={
        "albedo_rgb": po[o.id].albedo, "emissive_rgb": po[o.id].emissive or o.emissive_rgb}) if o.id in po else o
        for o in snap.objects]})


def model():
    obs = create_app(profiles_db=":memory:").state.corrector.table[OBSERVER]
    cands, rows = frozen(), []
    for step, snap, _ in requests():
        sc = Scene.from_snapshot(snap)
        g0 = sc.graph(obs)
        after, reps = {}, {}
        for arm, fn in ARMS.items():
            ov, reps[arm] = fn(snap, cands[step], obs)
            after[arm] = sc.graph(obs, Scene.from_snapshot(shown(snap, ov)).colors).D
        inf = np.triu(lamp_pairs(snap.objects)[0])
        for i, j in np.argwhere(inf):
            rows.append(dict(step=step, a=sc.ids[i], b=sc.ids[j], adjacent=int(g0.weight[i, j] > 1e-9),
                             tau=round(float(g0.tau[i, j]), 3), before=round(float(g0.D[i, j]), 3),
                             prev=round(float(after["prev"][i, j]), 3), new=round(float(after["new"][i, j]), 3)))
        print(f"step {step}: " + "  ".join(f"{a}: kept={len(r.kept)} reverted={len(r.reverted)} confusing={r.confusing} "
                                          f"fixed={r.fixed}" for a, r in reps.items()))
    with (DIR / "model_pairs.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    for arm in ARMS:
        need = [r for r in rows if r["adjacent"] and r["before"] < r["tau"]]
        dist = [r for r in rows if r["before"] >= r["tau"]]
        print(f"{arm}: informative={len(rows)} needed={len(need)} fixed={sum(r[arm] >= r['tau'] for r in need)} "
              f"needed_closer={sum(r[arm] < r['before'] - 1e-3 for r in need)} "
              f"distinguishable_pushed_below_tau={sum(r[arm] < r['tau'] for r in dist)} "
              f"distinguishable_closer>0.5={sum(r[arm] < r['before'] - .5 for r in dist)} "
              f"confusing_any_closer={sum(r[arm] < r[ 'before'] - 1e-3 for r in rows if r['before'] < r['tau'])} "
              f"needed_median={np.median([r[arm] for r in need]):.2f}")
    print(f"new vs prev on needed pairs: higher(>0.5)={sum(r['new'] > r['prev'] + .5 for r in need)} "
          f"lower(>0.5)={sum(r['new'] < r['prev'] - .5 for r in need)} of {len(need)}")


def serve(arm: str, port: int):
    """The browser's snapshot is matched to the captured request by lamp states and boxes; the frozen candidate is then
    gated with `arm` for the incoming snapshot. Match distance is logged so a wrong match cannot pass silently."""
    import uvicorn
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    base = create_app(profiles_db=":memory:")
    table, cands, reqs, log = base.state.corrector.table, frozen(), requests(), DIR / f"serve_{arm}.log"
    app = FastAPI()
    app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

    def distance(a, b):
        other = {o.id: o for o in b.objects}
        if set(other) != {o.id for o in a.objects}:
            return 1e9
        return sum((o.state != other[o.id].state) * 10
                   + 10 * np.abs(np.subtract(o.emissive_rgb, other[o.id].emissive_rgb)).sum()   # blinking indicators
                   + np.abs(np.subtract(
            (o.bbox.x, o.bbox.y, o.bbox.w, o.bbox.h), (lambda b: (b.x, b.y, b.w, b.h))(other[o.id].bbox))).sum()
            for o in a.objects)

    @app.get("/health")
    def health():
        return {"ok": True}

    @app.get("/observers")
    def observers():
        return TestClient(base).get("/observers").json()

    @app.get("/profiles")
    def profiles():
        return []

    @app.post("/correct", response_model=Overrides)
    def correct(snap: Snapshot):
        d, step = min((distance(snap, s), step) for step, s, _ in reqs)
        with log.open("a") as f:
            f.write(f"frame={snap.frame} matched_step={step} distance={d:.6f}\n")
        ov, _ = ARMS[arm](snap, cands[step], table[snap.observer_id])
        return ov

    uvicorn.run(app, port=port, log_level="warning")


if __name__ == "__main__":
    cmd, *args = sys.argv[1:] or ["model"]
    {"candidates": candidates, "model": model}[cmd]() if cmd != "serve" else serve(args[0], int(args[1]))
