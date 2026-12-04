"""Per-mode measurement of the "Correct:" setting (per-object hold), on held-out observers.

  .venv/bin/python scripts/hold_eval.py [--glbs DIR] [--out CSV] [--report]

Request bodies: viewer/src/activities/tierBodies.test.ts (the guided screen's functions, start viewpoint, labels from
names, no CLIP), scenes 02/04/07, two fixed activities, three modes. Solver and lamp gate see only a TYPED profile per
kind (severity SOLVE_SEVERITY). One /correct per body: cold app in-process, one warm-up per scene, new session. Shown =
reply after the viewer's darkness floor. Scored only under heldout_observers(8, 0) of the same kind.
fixed/new: adjacent cross-entry pairs (scripts/guard_eval.py); changed: lit dE00 > 1, no vision simulation;
within_new: the same for adjacent pairs INSIDE one entry with one end held (not part of fixed/new);
held_altered: held objects whose reply is not exactly the authored colours, or that got a cue. response_ms: one
wall-clock run per body (the solver is wall-clock budgeted)."""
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
from core.profiles import profile_observer
from core.solver.problem import Scene
from extras.profile_app import ManualProfile, create, manual_summary
from protocol.models import Overrides, Snapshot
from scripts import flat_diagnosis as F, guard_eval as G, member_offset_verify as M

OUT = ROOT / "extras" / "results" / "hold_eval.csv"
GLBS = Path.home() / "Downloads" / "SemanticVision_glbs" / "named"
SCENES = ("scene02", "scene04", "scene07")
ACTIVITIES = ("read_indicators", "avoid_moving_things")
MODES = ("top", "medium", "whole")
SOLVE_SEVERITY, MAX_NEW = 0.8, 0.05
FIELDS = ["scene", "activity", "mode", "observer", "kind", "objects", "held", "mixed_entries", "changed", "pairs_fixed",
          "pairs_new", "within_new", "lit_y_ratio", "held_altered", "response_ms"]


def node(env: dict) -> None:
    run = subprocess.run(["node", "node_modules/vitest/vitest.mjs", "run", "src/activities/tierBodies.test.ts"],
                         cwd=ROOT / "viewer", env={**os.environ, **env}, capture_output=True, text=True, timeout=200)
    if run.returncode:
        raise SystemExit(f"viewer harness failed:\n{run.stdout[-3000:]}")


def solve(sent: dict, kind: str) -> tuple[dict, float]:
    from fastapi.testclient import TestClient
    with tempfile.TemporaryDirectory() as tmp:
        client = TestClient(create(gt_dir=tmp, profiles_db=Path(tmp) / "p.db"))
        made = client.post("/profiles/manual", json={"kind": kind, "severity": SOLVE_SEVERITY})
        made.raise_for_status()
        body = {**sent, "observer_id": made.json()["observer_id"], "session_id": None}
        t0 = time.perf_counter()
        res = client.post("/correct", json=body)
        ms = (time.perf_counter() - t0) * 1e3
        res.raise_for_status()
        return res.json(), ms


def held_altered(snap: Snapshot, reply: Overrides) -> int:
    held = {o.id: o for o in snap.objects if o.hold}
    bad = {c.id for c in reply.cues if c.id in held}
    bad |= {p.id for p in reply.palette_overrides if p.id in held
            and (p.albedo, p.emissive) != (held[p.id].albedo_rgb, held[p.id].emissive_rgb)}
    return len(bad)


def within_new(snap: Snapshot, shown: Overrides, obs) -> tuple[int, int]:
    """-> (newly confusable adjacent pairs inside one entry with exactly one held end, entries mixing held and free)."""
    base = Scene.from_snapshot(snap)
    g0, g1 = base.graph(obs), base.graph(obs, Scene.from_snapshot(F.shown(snap, shown)).colors)
    h, g = base.hold, base.groups
    pick = np.triu(g0.weight > 1e-9, 1) & (g[:, None] == g[None, :]) & (h[:, None] != h[None, :])
    mixed = sum(0 < h[g == e].sum() < (g == e).sum() for e in range(base.n_groups))
    return int((pick & (g0.D >= g0.tau) & (g1.D < g1.tau)).sum()), int(mixed)


def run(glbs: Path, out: Path) -> None:
    observers = {k: profile_observer("typed", manual_summary(ManualProfile(kind=k, severity=SOLVE_SEVERITY))).to_dict()
                 for k in KINDS}
    files = {}
    for scene in SCENES:
        [path] = glbs.expanduser().glob(f"{scene}_*_named.glb")
        files[scene] = str(path)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        (tmp / "job.json").write_text(json.dumps({"glbs": files, "observers": observers, "activities": ACTIVITIES}))
        node({"SV_BODIES_IN": str(tmp / "job.json"), "SV_BODIES_OUT": str(tmp / "bodies.json")})
        bodies = json.loads((tmp / "bodies.json").read_text())
        jobs, ms, warm = {}, {}, set()
        for key, sent in bodies.items():
            scene, kind = key.split("|")[:2]
            if scene not in warm:
                solve(sent, kind)                                       # warm-up, discarded
                warm.add(scene)
            reply, ms[key] = solve(sent, kind)
            jobs[key] = {"sent": sent, "reply": reply}
            print(f"{key} {ms[key]:.0f} ms", flush=True)
        (tmp / "replies.json").write_text(json.dumps(jobs))
        node({"SV_FLOOR_IN": str(tmp / "replies.json"), "SV_FLOOR_OUT": str(tmp / "shown.json")})
        floored = json.loads((tmp / "shown.json").read_text())
    rows = []
    for key, job in jobs.items():
        scene, kind, activity, mode = key.split("|")
        snap = Snapshot.model_validate(job["sent"])
        shown = Overrides.model_validate(floored[key])
        altered = held_altered(snap, Overrides.model_validate(job["reply"]))
        ratio = M.brightness(snap, shown)["lit_y_ratio"]
        for obs in (o for o in heldout_observers(S.OBS_N, S.OBS_SEED) if o.kind == kind):
            inner, mixed = within_new(snap, shown, obs)
            rows.append(dict(scene=scene, activity=activity, mode=mode, observer=obs.id, kind=kind,
                             objects=len(snap.objects), held=sum(o.hold for o in snap.objects), mixed_entries=mixed,
                             **G.score(snap, shown, obs), within_new=inner, lit_y_ratio=ratio, held_altered=altered,
                             response_ms=round(ms[key])))
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)


def summarise(rows: list[dict]) -> dict:
    """Pairs summed over rows; changed, lit Y and response are medians (lit Y also its range)."""
    total = lambda k: sum(int(r[k]) for r in rows)
    med = lambda k: float(np.median([float(r[k]) for r in rows]))
    y = [float(r["lit_y_ratio"]) for r in rows]
    fixed, new = total("pairs_fixed"), total("pairs_new")
    return {"rows": len(rows), "changed_median": med("changed"), "fixed": fixed, "new": new,
            "new_over_fixed": round(new / fixed, 3) if fixed else None, "within_new": total("within_new"),
            "lit_y_median": round(med("lit_y_ratio"), 3), "lit_y_min": min(y), "lit_y_max": max(y),
            "response_ms_median": round(med("response_ms")),
            "response_ms_max": max(int(r["response_ms"]) for r in rows),
            "held_altered": total("held_altered")}


def passes(rows: list[dict]) -> bool:
    s = summarise(rows)
    return s["new"] <= MAX_NEW * s["fixed"]                             # fixed = 0 requires new = 0


def report(path: Path) -> None:
    rows = list(csv.DictReader(path.open()))
    for mode in MODES:
        got = [r for r in rows if r["mode"] == mode]
        if not got:
            continue
        print(f"\nmode {mode}: " + " ".join(f"{k}={v}" for k, v in summarise(got).items()))
        for scene in SCENES:
            s = [r for r in got if r["scene"] == scene]
            if s:
                held = sorted({int(r["held"]) for r in s})
                mix = max(int(r["mixed_entries"]) for r in s)
                print(f"  {scene} held={held} mixed_entries_max={mix} "
                      + " ".join(f"{k}={v}" for k, v in summarise(s).items()))
        cells = {(r["observer"], r["activity"]) for r in got}
        bad = []
        for o, a in sorted(cells):
            c = [r for r in got if (r["observer"], r["activity"]) == (o, a)]
            if not passes(c):
                bad.append(f"{o}/{a} {summarise(c)['new']}:{summarise(c)['fixed']}")
        print(f"  5% bar per observer x activity (scenes pooled): {len(cells) - len(bad)}/{len(cells)} pass"
              + (f"; fail (new:fixed) {', '.join(bad)}" if bad else ""))


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--glbs", type=Path, default=GLBS)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--report", action="store_true")
    args = ap.parse_args(argv)
    if not args.report:
        run(args.glbs, args.out)
    report(args.out)


if __name__ == "__main__":
    main()
