"""Diagnosis only: why the learned tier falls back and why the allocator skips groups with budget left. core/allocator is
wrapped in memory (not edited) around the flat_diagnosis replay of a dumped Explore snapshot. One row per call.

  .venv/bin/python scripts/allocator_diagnosis.py <snapshot.json> --scene scene02 [--budgets 500 2000 5000]"""
from __future__ import annotations
import argparse
import contextlib
import json
import sys
import time
from collections import Counter
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from core.allocator.allocator import Allocator
from core.allocator.onnx_tier import OnnxTier
from core.allocator.tiers import _Exact
from core.solver.solver import screen_check
from protocol.models import Snapshot
from scripts import flat_diagnosis as F

OUT = ROOT / "extras" / "results" / "allocator_diagnosis.csv"


def skip_reasons(tiers, active, ben, cost, B) -> dict:
    """final plan -> why each tier-0 group was skipped. ben/cost (E,T); tiers 2-4 are the ones that solve cold."""
    out = Counter()
    for g in np.flatnonzero(np.asarray(tiers) == 0):
        useful = np.flatnonzero(ben[g] > 0)
        if not active[g]:
            out["inactive"] += 1                     # no confusable pair under the solver observers
        elif not len(useful):
            out["zero_predicted_gain"] += 1
        elif cost[g, useful].min() > B:
            out["est_cost_over_budget_alone"] += 1
        else:
            out["lost_knapsack"] += 1
    return dict(out)


def screen_detail(pb, P, Q, groups) -> dict:
    """The screen condition's failing group pairs on Q that touch `groups`, split by whether the input P fails them too."""
    fails = lambda X: set(screen_check(pb.scene, pb.to_rgb(X)[pb.scene.groups], pb.obs)[0])
    g = set(int(x) for x in groups)
    bad = {p for p in fails(Q) if set(p) & g}
    old = bad & fails(P)
    return {"failing": len(bad), "already_failing": len(old), "new": len(bad - old),
            "partner_not_in_call": sum(not set(p) <= g for p in bad)}


@contextlib.contextmanager
def instrument(log: dict):
    check, onnx_run, exact_run, floor = OnnxTier.check, OnnxTier.run, _Exact.run, Allocator.apply_floor

    def check_(self, pb, P, Q, groups):
        ok, why, hit = check(self, pb, P, Q, groups)
        # copies only: the failure detail is computed after the solve, so it takes no time inside the deadline
        log["pending"].append((why, pb, P.copy(), Q.copy(), np.array(groups, int)))
        return ok, why, hit

    def onnx_(self, pb, P, groups, deadline=None, cache=None, keys=None):
        log["in_learned"] = True
        t0 = time.perf_counter()
        try:
            return onnx_run(self, pb, P, groups, deadline, cache, keys)
        finally:
            log["in_learned"] = False
            log["learned_ms"] += (time.perf_counter() - t0) * 1e3
            log["learned_final"] = dict(self.last)

    def exact_(self, pb, P, groups, deadline=None, cache=None, keys=None):
        name = ("fallback_" if log["in_learned"] else "") + self.name
        t0 = time.perf_counter()
        late = deadline is not None and t0 > deadline
        try:
            return exact_run(self, pb, P, groups, deadline, cache, keys)
        finally:
            log["exact"].append({"tier": name, "groups": len(groups), "ms": round((time.perf_counter() - t0) * 1e3, 1),
                                 "started_late": bool(late),
                                 "overran": deadline is not None and time.perf_counter() > deadline})

    def floor_(self, pl):
        mckp_tiers, mckp_cost = pl.tiers.copy(), pl.est_cost
        out = floor(self, pl)
        log["plan"] = {"mckp": mckp_tiers, "mckp_cost": mckp_cost, "pl": out}
        return out
    OnnxTier.check, OnnxTier.run, _Exact.run, Allocator.apply_floor = check_, onnx_, exact_, floor_
    try:
        yield
    finally:
        OnnxTier.check, OnnxTier.run, _Exact.run, Allocator.apply_floor = check, onnx_run, exact_run, floor


def check_record(why, pb, P, Q, groups) -> dict:
    rec = {"reason": why, "groups": len(groups)}
    if why in ("objective", "screen", "ok"):
        f = pb.objective(np.stack([P, Q]))
        rec["objective_delta"] = round(float(f[1] - f[0]), 4)
        rec.update(screen_detail(pb, P, Q, groups))
    return rec


def diagnose(snap: Snapshot) -> dict:
    log = {"pending": [], "exact": [], "in_learned": False, "learned_ms": 0.0, "learned_final": {}, "plan": None}
    with instrument(log):
        _, cap = F.replay(snap)
    log["checks"] = [check_record(*c) for c in log.pop("pending")]
    info, p = cap["info"], log["plan"]
    pl = p["pl"]
    tiers, active, B = pl.tiers, pl._active, pl.budget_ms
    i = np.arange(len(tiers))
    est3 = pl.cost[active, 3]
    first = log["checks"][0] if log["checks"] else {}
    return {
        "budget_ms": int(snap.budget_ms), "groups": len(tiers), "active_groups": int(active.sum()),
        "critical_lamp_groups": len(pl._critical),
        "mckp_selected": int((p["mckp"] > 0).sum()), "mckp_est_ms": round(p["mckp_cost"], 1),
        "added_by_floor": int(((p["mckp"] == 0) & (tiers > 0)).sum()),
        "floor_returned_early": bool(float(pl.cost[i, np.where((p["mckp"] == 0) & np.isin(i, pl._critical), 2, p["mckp"])].sum()) >= B),
        "planned_est_ms": round(float(pl.est_cost), 1), "plan_budget_ms": round(float(B), 1),
        "skipped_groups": int((tiers == 0).sum()), "skip_reasons": json.dumps(skip_reasons(tiers, active, pl.benefit, pl.cost, B), sort_keys=True),
        "median_est_coarse_ms_per_group": round(float(np.median(est3)), 1) if len(est3) else "",
        "correction_ms": round(info["stage_ms"]["correction"]),
        "learned_ms": round(log["learned_ms"]),
        "learned_first_check": first.get("reason", "not_called"),
        "learned_final_reason": log["learned_final"].get("reason", "not_called"),
        "learned_fallback": log["learned_final"].get("fallback", ""),
        "learned_checks": json.dumps(log["checks"]), "exact_runs": json.dumps(log["exact"]),
    }


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("snapshot", type=Path)
    ap.add_argument("--scene", required=True)
    ap.add_argument("--budgets", type=int, nargs="+", default=[500, 2000, 5000])
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)
    snap = Snapshot.model_validate_json(args.snapshot.read_text())
    for budget in args.budgets:
        row = {"scene": args.scene, "observer": snap.observer_id,
               **diagnose(snap.model_copy(update={"budget_ms": float(budget), "session_id": None}))}
        F.write([row], args.out)
        print(" ".join(f"{k}={v}" for k, v in row.items() if k not in ("learned_checks", "exact_runs")))


if __name__ == "__main__":
    main()
