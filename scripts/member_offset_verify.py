"""Verification of member-preserving display colours (docs/SCOPE.md). Per scene: the headless harness dumps the first
Explore snapshot (GLB only, no labels file), replayed through /correct in-process (cold app per row, one warm-up per
scene) for each held-out observer. No viewer code runs on the reply, so the viewer darkness filter is off. Rows already
in the CSV are skipped and a call stops itself, so repeat it until it prints "complete".

  .venv/bin/python scripts/member_offset_verify.py <glb_root> --snapshots DIR [--report]

lit_y_ratio = area-weighted lit luminance, returned / original. darker30 = objects below 0.7 of their own lit Y.
filter_would_drop = darker30 outside lights/indicators (the rule of viewer/src/explore/darkFloor.ts, applied here to the
core lit colour). pairs fixed/new and response_ms as in scripts/guard_eval.py."""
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

import core.server as S
from core.observers import heldout_observers
from core.solver.problem import LAMP_CLASSES, Scene
from protocol.models import Overrides, Snapshot
from scripts import darkness_diagnosis as D, flat_diagnosis as F, guard_eval as G

OUT = ROOT / "extras" / "results" / "member_offset_verify.csv"
SCENES = [(names, n) for names in ("named", "junk") for n in (2, 3)]
ROLE = {("junk", 2): "development"}
BUDGET, STOP_S, MIN_RATIO = 2000, 420.0, 0.8
FIELDS = ["names", "scene", "role", "observer", "lit_y_ratio", "darker30", "filter_would_drop", "pairs_fixed",
          "pairs_new", "changed", "objects", "response_ms"]


def brightness(snap: Snapshot, ov: Overrides) -> dict:
    yl = D.YL
    y0 = Scene.from_snapshot(snap).colors @ yl
    y1 = Scene.from_snapshot(F.shown(snap, ov)).colors @ yl
    area = np.array([o.screen_area for o in snap.objects], float)
    dark = np.nan_to_num(D.ratios(y1, y0), nan=1.0) < D.DARK
    lamp = np.array([o.cls in LAMP_CLASSES for o in snap.objects], bool)
    return {"lit_y_ratio": round(float((area * y1).sum() / (area * y0).sum()), 3), "darker30": int(dark.sum()),
            "filter_would_drop": int((dark & ~lamp).sum()), "objects": len(snap.objects)}


def run(args) -> None:
    start = time.perf_counter()
    args.snapshots.mkdir(parents=True, exist_ok=True)
    rows = {}
    if args.out.exists():
        rows = {(r["names"], r["scene"], r["observer"]): r for r in csv.DictReader(args.out.open())}
    observers = [o.id for o in heldout_observers(S.OBS_N, S.OBS_SEED)]
    for names, n in SCENES:
        scene = f"scene{n:02d}"
        todo = [o for o in observers if (names, scene, o) not in rows]
        if not todo:
            continue
        path = args.snapshots / f"{scene}_{names}.json"
        if not path.exists():
            folder = args.glb_root.expanduser() / ("named" if names == "named" else "heldout")
            [glb] = folder.glob(f"{scene}_*_{names}.glb")
            snap, _ = F.snapshot_of(glb.resolve(), observers[0], Path(tempfile.mkdtemp(prefix="sv_member_")))
            path.write_text(snap.model_dump_json(by_alias=True))
        base = Snapshot.model_validate_json(path.read_text())
        make = lambda o: base.model_copy(update={"observer_id": o, "budget_ms": float(BUDGET), "session_id": None})
        G.post(make(todo[0]))                                            # warm-up, discarded
        for oid in todo:
            if time.perf_counter() - start > STOP_S:
                print("stopped; run again")
                return
            snap = make(oid)
            ov, ms, _, obs = G.post(snap)
            s = G.score(snap, ov, obs)
            row = dict(names=names, scene=scene, role=ROLE.get((names, n), ""), observer=oid, **brightness(snap, ov),
                       **s, response_ms=round(ms))
            rows[(names, scene, oid)] = row
            args.out.parent.mkdir(parents=True, exist_ok=True)
            with args.out.open("w", newline="") as f:
                w = csv.DictWriter(f, fieldnames=FIELDS)
                w.writeheader()
                w.writerows(rows[k] for k in sorted(rows))
            print(" ".join(f"{k}={row[k]}" for k in FIELDS), flush=True)
    print("complete")


def summarise(rows: list[dict]) -> dict:
    """One scene over observers: ratio min and median, object counts median and max, pairs summed, response median."""
    col = lambda k: np.array([float(r[k]) for r in rows])
    return {"observers": len(rows), "lit_y_ratio_min": float(col("lit_y_ratio").min()),
            "lit_y_ratio_median": round(float(np.median(col("lit_y_ratio"))), 3),
            "darker30_median": float(np.median(col("darker30"))), "darker30_max": int(col("darker30").max()),
            "filter_would_drop_max": int(col("filter_would_drop").max()), "objects": int(col("objects")[0]),
            "pairs_fixed": int(col("pairs_fixed").sum()), "pairs_new": int(col("pairs_new").sum()),
            "changed_median": float(np.median(col("changed"))),
            "response_ms_median": int(np.median(col("response_ms"))), "response_ms_max": int(col("response_ms").max()),
            "below_bar": int((col("lit_y_ratio") < MIN_RATIO).sum())}


def report(path: Path) -> None:
    rows = list(csv.DictReader(path.open()))
    for names, n in SCENES:
        got = [r for r in rows if r["names"] == names and r["scene"] == f"scene{n:02d}"]
        if got:
            print(f"{names} scene{n:02d} " + " ".join(f"{k}={v}" for k, v in summarise(got).items()))


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("glb_root", type=Path)
    ap.add_argument("--snapshots", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--report", action="store_true")
    args = ap.parse_args(argv)
    report(args.out) if args.report else run(args)


if __name__ == "__main__":
    main()
