"""Correction scope, "Safety lamps and critical pairs" (default) against "Whole scene", on held-out observers.

  .venv/bin/python scripts/e2e_check.py <named scene02-03 GLBs> --modes ai --snapshots DIR
  .venv/bin/python scripts/scope_eval.py DIR [--out CSV] [--report]

Input: the first Explore request of the real browser flow (steered, as sent, plus the unsteered snapshot). Each is
solved once per kind for a TYPED profile (severity SOLVE_SEVERITY; solver and lamp gate see only this profile), through
/correct in-process (cold app, one warm-up): SETTLE requests in one session, keeping the first reply and the last.
The product's viewer filters then cut each reply both ways, so the two scopes differ only by scope. Scored only under heldout_observers(8, 0) of the same kind (never optimised for).
Pairs: adjacent cross-entry pairs (scripts/guard_eval.py). safety_* = pairs with at least one end tagged signal|hazard
before steering. lit_y_ratio = area-weighted lit luminance, shown / original; darker30 as member_offset_verify."""
from __future__ import annotations
import argparse
import csv
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import core.server as S
from core.observers import KINDS, heldout_observers
from core.solver.problem import Scene
from extras.profile_app import create
from protocol.models import Overrides, Snapshot
from scripts import flat_diagnosis as F, guard_eval as G, member_offset_verify as M

OUT = ROOT / "extras" / "results" / "scope_eval.csv"
SCENES = ("scene02", "scene03")
SOLVE_SEVERITY, BUDGET = 0.8, 2000
SCOPES = ("critical", "whole")
SETTLE = 8
REPLIES = ("first", "settled")
FIELDS = ["scene", "reply", "scope", "observer", "kind", "solved_for", "safety_fixed", "safety_new", "pairs_fixed",
          "pairs_new", "changed", "lit_y_ratio", "darker30", "objects"]


def solve(sent: dict, kind: str) -> dict:
    """-> {"first": reply to the first request, "settled": reply to the SETTLE-th, same session and objects}."""
    from fastapi.testclient import TestClient
    with tempfile.TemporaryDirectory() as tmp:
        client = TestClient(create(gt_dir=tmp, profiles_db=Path(tmp) / "p.db"))
        made = client.post("/profiles/manual", json={"kind": kind, "severity": SOLVE_SEVERITY})
        made.raise_for_status()
        body = {**sent, "observer_id": made.json()["observer_id"], "budget_ms": BUDGET, "session_id": None}
        replies = []
        for n in range(SETTLE):                     # Explore keeps asking while a change is rate limited
            res = client.post("/correct", json={**body, "frame": body["frame"] + n, "t": body["t"] + n,
                                                "session_id": f"scope-{kind}"})
            res.raise_for_status()
            replies.append(res.json())
        return {"first": replies[0], "settled": replies[-1]}


def filtered(jobs: dict) -> dict:
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.json", Path(tmp) / "out.json"
        src.write_text(json.dumps(jobs))
        run = subprocess.run(["node", "node_modules/vitest/vitest.mjs", "run", "src/explore/scopeApply.test.ts"],
                             cwd=ROOT / "viewer", env={**os.environ, "SV_SCOPE_IN": str(src), "SV_SCOPE_OUT": str(dst)},
                             capture_output=True, text=True, timeout=180)
        if run.returncode or not dst.exists():
            raise SystemExit(f"scope filter failed:\n{run.stdout[-2000:]}")
        return json.loads(dst.read_text())


def score(snap: Snapshot, ov: Overrides, obs, safety: set) -> dict:
    """guard_eval's pair counts, once over all pairs and once over pairs with a safety-tagged end."""
    base = Scene.from_snapshot(snap)
    g0, g1 = base.graph(obs), base.graph(obs, Scene.from_snapshot(F.shown(snap, ov)).colors)
    adj = np.triu(g0.weight > 1e-9, 1) & (base.groups[:, None] != base.groups[None, :])
    mark = np.array([o.id in safety for o in snap.objects], bool)
    out = {}
    for prefix, pick in (("safety", adj & (mark[:, None] | mark[None, :])), ("pairs", adj)):
        out[f"{prefix}_fixed"] = int((pick & (g0.D < g0.tau) & (g1.D >= g1.tau)).sum())
        out[f"{prefix}_new"] = int((pick & (g0.D >= g0.tau) & (g1.D < g1.tau)).sum())
    return out


def run(snapshots: Path, out: Path) -> None:
    jobs = {}
    for scene in SCENES:
        [path] = snapshots.glob(f"{scene}_*_ai.json")
        saved = json.loads(path.read_text())
        solve(saved["sent"], KINDS[0])                                  # warm-up, discarded
        for kind in KINDS:
            t0 = time.perf_counter()
            for which, reply in solve(saved["sent"], kind).items():
                jobs[f"{scene}|{kind}|{which}"] = {**saved, "reply": reply}
            print(f"solved {scene} {kind} in {time.perf_counter() - t0:.1f} s", flush=True)
    cut = filtered(jobs)
    rows = []
    for key, job in jobs.items():
        scene, kind, which = key.split("|")
        snap = Snapshot.model_validate(job["sent"])
        safety = {o["id"] for o in job["unsteered"]["objects"] if {"signal", "hazard"} & set(o.get("task_tags", []))}
        for obs in (o for o in heldout_observers(S.OBS_N, S.OBS_SEED) if o.kind == kind):
            for scope in SCOPES:
                ov = Overrides.model_validate(cut[key][scope])
                b = M.brightness(snap, ov)
                rows.append(dict(scene=scene, reply=which, scope=scope, observer=obs.id, kind=kind,
                                 solved_for=f"typed {kind} {SOLVE_SEVERITY}", **score(snap, ov, obs, safety),
                                 changed=G.score(snap, ov, obs)["changed"], lit_y_ratio=b["lit_y_ratio"],
                                 darker30=b["darker30"], objects=b["objects"]))
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)


def summarise(rows: list[dict]) -> dict:
    """One (scene, scope) over observers: pairs summed, ratio min, changed median."""
    total = lambda k: sum(int(r[k]) for r in rows)
    return {"observers": len(rows), **{k: total(k) for k in ("safety_fixed", "safety_new", "pairs_fixed", "pairs_new")},
            "changed_median": float(np.median([int(r["changed"]) for r in rows])),
            "lit_y_ratio_min": min(float(r["lit_y_ratio"]) for r in rows),
            "darker30_max": max(int(r["darker30"]) for r in rows)}


def report(path: Path) -> None:
    rows = list(csv.DictReader(path.open()))
    for scene in SCENES:
        for which in REPLIES:
            for scope in SCOPES:
                got = [r for r in rows if (r["scene"], r["reply"], r["scope"]) == (scene, which, scope)]
                if got:
                    print(f"{scene} {which:7s} {scope:8s} " + " ".join(f"{k}={v}" for k, v in summarise(got).items()))


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("snapshots", type=Path, nargs="?")
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--report", action="store_true")
    args = ap.parse_args(argv)
    if not args.report:
        run(args.snapshots, args.out)
    report(args.out)


if __name__ == "__main__":
    main()
