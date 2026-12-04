"""Offline replay of an Explore "Dump": core Corrector (read-only) with the dumped observer at several budgets,
with and without the tags Explore adds. No stabiliser and no lamp gate: those run only in the /correct API.

  python -m extras.explore_replay <dump.json> [--budgets 500]

Variants: with = snapshot as sent; without_steer = minus the tags steering added (dump added_tags);
without_signal = also minus every "signal" tag (including the ones the upload labeller gave lamps).
The dumped_reply row is the live API reply as received."""
from __future__ import annotations
import argparse
import csv
import json
from pathlib import Path

import numpy as np

from core.observers import Observer
from core.perception import color as C
from core.profiles import PROFILE_PREFIX, profile_observer
from core.server import Corrector
from core.solver.problem import Scene
from protocol.models import Overrides, Snapshot

BUDGETS = (40, 500, 5000)
CHANGE_DE = 1.0       # same cuts as the Explore diagnostics chip
CONFUSABLE_DE = 10.0
OUT_DIR = Path(__file__).resolve().parent / "results"


def observer_for(dumped: dict, corrector: Corrector) -> Observer | None:
    """-> the explicit observer the API would pass (None = pool lookup by id). Raises if it cannot be the same."""
    oid = dumped["id"]
    if oid.startswith(PROFILE_PREFIX):
        if "profile_summary" not in dumped:
            raise SystemExit(f"dump has no profile_summary for {oid}: dump again with the server running")
        obs = profile_observer(oid[len(PROFILE_PREFIX):], dumped["profile_summary"])
        explicit = obs
    else:
        obs, explicit = corrector.table.get(oid), None
        if obs is None:
            raise SystemExit(f"observer {oid} is not in the core pool")
    for key in ("model", "kind", "severity"):
        if key in dumped and (dumped[key] != obs.to_dict()[key] if key != "severity"
                              else abs(dumped[key] - obs.severity) > 1e-6):
            raise SystemExit(f"observer {oid}: dumped {key} {dumped[key]} != core {obs.to_dict()[key]}")
    return explicit


def variants(snap: Snapshot, added: dict) -> dict[str, Snapshot]:
    def drop(drop_signal):
        return snap.model_copy(update={"objects": [o.model_copy(update={"task_tags": [
            t for t in o.task_tags if t not in added.get(o.id, []) and not (drop_signal and t == "signal")]})
            for o in snap.objects]})
    return {"with": snap, "without_steer": drop(False), "without_signal": drop(True)}


def measure(snap: Snapshot, ov: Overrides) -> dict:
    """Changes are on the lit colour without vision simulation; pair distances are the reply's, under the observer."""
    po = {p.id: p for p in ov.palette_overrides}
    after = snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id].albedo,
                             "emissive_rgb": o.emissive_rgb if po[o.id].emissive is None else po[o.id].emissive})
        if o.id in po else o for o in snap.objects]})
    lab = lambda s: C.linear_to_lab(Scene.from_snapshot(s).colors)
    de = C.ciede2000(lab(snap), lab(after)) if snap.objects else np.zeros(0)
    bad = [p for p in ov.confusion_pairs if p.de00_before < CONFUSABLE_DE]
    d = ov.diagnostics
    return {
        "changed": int((de > CHANGE_DE).sum()), "max_change_de00": round(float(de.max(initial=0.0)), 3),
        "confusable_pairs": len(bad), "confusable_after": sum(p.de00_after < CONFUSABLE_DE for p in ov.confusion_pairs),
        "reported_pairs": len(ov.confusion_pairs),
        "min_confusable_before": round(min(p.de00_before for p in bad), 3) if bad else "",
        "min_confusable_after": round(min(p.de00_after for p in bad), 3) if bad else "",
        "solver_tier": d.solver_tier, "tier_counts": json.dumps(d.tier_counts, sort_keys=True),
    }


def replay(dump: dict, budgets=BUDGETS) -> list[dict]:
    snap = Snapshot.model_validate(dump["snapshot"])
    sent = measure(snap, Overrides.model_validate(dump["reply"]))
    rows = [{"variant": "dumped_reply", "budget_ms": snap.budget_ms, **sent}]
    for name, s in variants(snap, dump.get("added_tags", {})).items():
        for budget in budgets:
            corrector = Corrector()     # fresh: no cache or tracker state carried between runs
            obs = observer_for(dump["observer"], corrector)
            s2 = s.model_copy(update={"budget_ms": float(budget)})
            rows.append({"variant": name, "budget_ms": budget, **measure(s2, corrector(s2, obs))})
    return rows


def main(argv=None) -> Path:
    ap = argparse.ArgumentParser(prog="python -m extras.explore_replay")
    ap.add_argument("dump", type=Path)
    ap.add_argument("--out", type=Path, default=OUT_DIR)
    ap.add_argument("--budgets", type=int, nargs="+", default=list(BUDGETS))
    args = ap.parse_args(argv)
    rows = replay(json.loads(args.dump.read_text()), tuple(args.budgets))
    args.out.mkdir(parents=True, exist_ok=True)
    path = args.out / f"{args.dump.stem}_replay.csv"
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print(" ".join(f"{k}={v}" for k, v in r.items()))
    print(path)
    return path


if __name__ == "__main__":
    main()
