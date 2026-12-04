"""Held-out evaluation of the allocator changes (docs/SCOPE.md, no-new-confusion guard). Scoring observers are
heldout_observers(8, 0) only. Each call runs one (scene, budget) over the observers on the saved first Explore snapshot,
through the /correct app in-process (cold app per row, one warm-up request per process), and stops itself before 90 s;
rows already in the CSV are skipped, so an unfinished call is just repeated.

  .venv/bin/python scripts/guard_eval.py dump <scene.glb> --snapshots DIR
  .venv/bin/python scripts/guard_eval.py run --tag T --scene scene02 --budget 2000 --snapshots DIR [--guard-off]
  .venv/bin/python scripts/guard_eval.py report --tags T [T ...]

Pairs are adjacent cross-group pairs under the scoring observer, on the shown colours (solver, stabiliser, lamp gate).
fixed = D < tau before and >= tau after; new = D >= tau before and < tau after; changed = objects whose lit colour moved
by dE00 > 1; response = wall time of the /correct request."""
from __future__ import annotations
import argparse
import csv
import sys
import tempfile
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import core.allocator.allocator as A
import core.server as S
from core.observers import heldout_observers
from core.perception import color as C
from core.solver.problem import Scene
from protocol.models import Overrides, Snapshot
from scripts import flat_diagnosis as F

OUT = ROOT / "extras" / "results" / "guard_eval.csv"
SCENES = ("scene02", "scene03")
BUDGETS = (500, 2000)
STOP_S = 75.0
FIELDS = ["tag", "scene", "budget_ms", "observer", "pairs_fixed", "pairs_new", "changed", "response_ms", "reverted_groups"]
MIN_RETAINED, MAX_NEW = 0.5, 0.05


def post(snap: Snapshot):
    """-> (Overrides, response ms, reverted group count, observer)."""
    from fastapi.testclient import TestClient
    with tempfile.TemporaryDirectory() as tmp:
        app = S.create_app(gt_dir=tmp, profiles_db=Path(tmp) / "p.db")
        alloc = app.state.corrector.allocator
        real, seen = alloc.solve, {}

        def solve(*a, **kw):
            sol, info = real(*a, **kw)
            seen.update(info)
            return sol, info
        alloc.solve = solve
        client = TestClient(app)
        body = snap.model_dump(mode="json", by_alias=True)
        t0 = time.perf_counter()
        res = client.post("/correct", json=body)
        ms = (time.perf_counter() - t0) * 1e3
        res.raise_for_status()
        return (Overrides.model_validate(res.json()), ms, len(seen.get("reverted_groups", [])),
                app.state.corrector.table[snap.observer_id])


def score(snap: Snapshot, ov: Overrides, obs) -> dict:
    base = Scene.from_snapshot(snap)
    after = Scene.from_snapshot(F.shown(snap, ov)).colors
    g0, g1 = base.graph(obs), base.graph(obs, after)
    adj = np.triu(g0.weight > 1e-9, 1) & (base.groups[:, None] != base.groups[None, :])
    was = g0.D < g0.tau
    moved = C.ciede2000(C.linear_to_lab(base.colors), C.linear_to_lab(after)) > 1.0
    return {"pairs_fixed": int((adj & was & (g1.D >= g1.tau)).sum()),
            "pairs_new": int((adj & ~was & (g1.D < g1.tau)).sum()), "changed": int(moved.sum())}


def read(path: Path) -> dict:
    if not path.exists():
        return {}
    return {(r["tag"], r["scene"], str(r["budget_ms"]), r["observer"]): r for r in csv.DictReader(path.open())}


def run(args) -> None:
    start = time.perf_counter()
    if args.guard_off:
        name = "guard_confusion" if hasattr(A, "guard_confusion") else None
        if name is None:
            raise SystemExit("this code has no guard to disable")
        A.guard_confusion = lambda pb, P: (P, [])
    base = Snapshot.model_validate_json((args.snapshots / f"{args.scene}.json").read_text())
    rows = read(args.out)
    todo = [o.id for o in heldout_observers(S.OBS_N, S.OBS_SEED)
            if (args.tag, args.scene, str(args.budget), o.id) not in rows]
    make = lambda o: base.model_copy(update={"observer_id": o, "budget_ms": float(args.budget), "session_id": None})
    if todo:
        post(make(todo[0]))                                              # warm-up, discarded
    slowest = 0.0
    for n, oid in enumerate(todo):
        if time.perf_counter() - start + slowest > STOP_S:
            print(f"stopped with {len(todo) - n} rows left")
            return
        t0 = time.perf_counter()
        snap = make(oid)
        ov, ms, reverted, obs = post(snap)
        row = dict(tag=args.tag, scene=args.scene, budget_ms=args.budget, observer=oid, **score(snap, ov, obs),
                   response_ms=round(ms), reverted_groups=reverted)
        rows[(args.tag, args.scene, str(args.budget), oid)] = row
        args.out.parent.mkdir(parents=True, exist_ok=True)
        with args.out.open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS)
            w.writeheader()
            w.writerows(rows[k] for k in sorted(rows))
        slowest = max(slowest, time.perf_counter() - t0)
        print(" ".join(f"{k}={v}" for k, v in row.items()), flush=True)
    print("complete")


def summarise(rows: list[dict]) -> dict:
    """Sums over rows; response is the median."""
    s = {k: sum(int(r[k]) for r in rows) for k in ("pairs_fixed", "pairs_new", "changed")}
    s["response_ms"] = int(np.median([int(r["response_ms"]) for r in rows]))
    s["rows"] = len(rows)
    return s


def bar(guarded: list[dict], unguarded: list[dict]) -> dict:
    """Per observer, pooled over scenes -> {observer: (new ok, retained ok, fixed, new, unguarded fixed)}."""
    out = {}
    for o in sorted({r["observer"] for r in guarded}):
        g = summarise([r for r in guarded if r["observer"] == o])
        u = summarise([r for r in unguarded if r["observer"] == o])
        out[o] = (g["pairs_new"] <= MAX_NEW * g["pairs_fixed"], g["pairs_fixed"] >= MIN_RETAINED * u["pairs_fixed"],
                  g["pairs_fixed"], g["pairs_new"], u["pairs_fixed"])
    return out


def report(args) -> None:
    rows = list(read(args.out).values())
    pick = lambda tag, b, sc=None: [r for r in rows if r["tag"] == tag and str(r["budget_ms"]) == str(b)
                                    and (sc is None or r["scene"] == sc)]
    for b in BUDGETS:
        print(f"\nbudget {b} ms")
        for sc in (*SCENES, None):
            for tag in args.tags:
                got = pick(tag, b, sc)
                if got:
                    print(f"  {sc or 'all':8s} {tag:16s} " + " ".join(f"{k}={v}" for k, v in summarise(got).items()))
    if args.unguarded:
        for b in BUDGETS:
            for tag in args.tags:
                got, ref = pick(tag, b), pick(args.unguarded, b)
                if not got or not ref:
                    continue
                res = bar(got, ref)
                print(f"\nbar {tag} vs {args.unguarded} @ {b} ms")
                for o, (a, k, fx, nw, uf) in res.items():
                    print(f"  {o} fixed={fx} new={nw} new/fixed={nw / fx if fx else float('inf'):.3f} "
                          f"retained={fx / uf if uf else float('nan'):.3f} {'PASS' if a and k else 'FAIL'}")


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("dump"); d.add_argument("glb", type=Path)
    r = sub.add_parser("run")
    r.add_argument("--tag", required=True); r.add_argument("--scene", choices=SCENES, required=True)
    r.add_argument("--budget", type=int, required=True); r.add_argument("--guard-off", action="store_true")
    p = sub.add_parser("report"); p.add_argument("--tags", nargs="+", required=True); p.add_argument("--unguarded")
    for s in (d, r):
        s.add_argument("--snapshots", type=Path, required=True)
    for s in (r, p):
        s.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)
    if args.cmd == "dump":
        args.snapshots.mkdir(parents=True, exist_ok=True)
        snap, _ = F.snapshot_of(args.glb.expanduser().resolve(), "he-0-000", Path(tempfile.mkdtemp(prefix="sv_guard_")))
        path = args.snapshots / f"{args.glb.stem[:7]}.json"
        path.write_text(snap.model_dump_json(by_alias=True))
        print(path, len(snap.objects), "objects")
    else:
        run(args) if args.cmd == "run" else report(args)


if __name__ == "__main__":
    main()
