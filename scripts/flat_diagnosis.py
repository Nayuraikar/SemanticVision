"""Why is the generality result flat? Diagnosis only. One (scene, observer) per call: the headless harness dumps the
first Explore snapshot, which is replayed through the unchanged /correct app in-process, recording what the allocator and
lamp gate did. A second replay at a large budget is the allocator-budget counterfactual.

  .venv/bin/python scripts/flat_diagnosis.py <scene.glb> --observer tr-0-007

confusable = adjacent (weighted), different palette groups, D < tau under the SCORING observer on the sent colours.
lamp_critical = confusable informative safety-lamp pairs (the gate's "needed" pairs).
after = colours as shown (solver -> stabiliser -> gate). changed = lit colour dE00 > 1, no vision simulation."""
from __future__ import annotations
import argparse
import csv
import json
import os
import sys
import tempfile
from collections import Counter
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import core.server as S
from core.perception import color as C, distance as Dst
from core.solver.problem import LAMP_CLASSES, LIT, SAFETY_TAGS, Scene, lamp_pairs
from protocol.models import Overrides, Snapshot
from scripts import generality_check as G

OUT = ROOT / "extras" / "results" / "flat_diagnosis.csv"
BUDGETS = (500, 5000)


def shown(snap: Snapshot, ov: Overrides) -> Snapshot:
    po = {p.id: p for p in ov.palette_overrides}
    return snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": po[o.id].albedo,
                             "emissive_rgb": o.emissive_rgb if po[o.id].emissive is None else po[o.id].emissive})
        if o.id in po else o for o in snap.objects]})


def replay(snap: Snapshot):
    """Fresh app (cold caches, as the harness's fresh server) -> (final Overrides, captured internals)."""
    from fastapi.testclient import TestClient
    cap: dict = {}
    real_gate = S.gate_lamps

    def gate(s, ov, obs, base=None):
        out, rep = real_gate(s, ov, obs, base)
        cap.update(pre_gate=ov, gate=rep)
        return out, rep
    S.gate_lamps = gate
    try:
        with tempfile.TemporaryDirectory() as tmp:
            app = S.create_app(gt_dir=tmp, profiles_db=Path(tmp) / "p.db")
            alloc = app.state.corrector.allocator
            real_solve = alloc.solve

            def solve(scene, observers, cfg, **kw):
                sol, info = real_solve(scene, observers, cfg, **kw)
                cap.update(scene=scene, info=info, solver_obs=[o.id for o in observers])
                return sol, info
            alloc.solve = solve
            res = TestClient(app).post("/correct", json=snap.model_dump(mode="json", by_alias=True))
            res.raise_for_status()
            cap["table"] = app.state.corrector.table
    finally:
        S.gate_lamps = real_gate
    return Overrides.model_validate(res.json()), cap


def diagnose(snap: Snapshot) -> dict:
    ov, cap = replay(snap)
    objs, n = snap.objects, len(snap.objects)
    obs = cap["table"][snap.observer_id]
    scene, info = cap["scene"], cap["info"]
    base = Scene.from_snapshot(snap)
    groups = base.groups
    g0 = base.graph(obs)
    upper = np.triu(g0.weight > 1e-9, 1)
    cross = groups[:, None] != groups[None, :]
    before = upper & cross & (g0.D < g0.tau)

    def after_graph(o):
        return base.graph(obs, Scene.from_snapshot(shown(snap, o)).colors)
    g1, gp = after_graph(ov), after_graph(cap["pre_gate"])
    fixed = lambda g: before & (g.D >= g.tau)
    new = lambda g: upper & cross & (g0.D >= g0.tau) & (g.D < g.tau)

    lamp = np.array([o.cls in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(o.task_tags)) for o in objs], bool)
    lit_lamp = lamp & np.array([max(o.emissive_rgb) > LIT for o in objs], bool)
    held = np.isin(groups, groups[lit_lamp])                 # a group with one lit lamp is held as a whole
    prot = np.isin(groups, groups[base.protected])           # lamp or memory colour
    informative = lamp_pairs(objs)[0]

    plan = info["plan"]
    tiers = plan.tiers[scene.groups]
    active = plan._active[scene.groups]                      # confusable under the SOLVER observers (original colours)
    lab = lambda s: C.linear_to_lab(Scene.from_snapshot(s).colors)
    lab0 = C.linear_to_lab(base.colors)
    changed = lambda o: C.ciede2000(lab0, lab(shown(snap, o))) > 1.0
    ch = changed(ov)

    # same-entry pairs: confusable for the observer, apart for normal vision, but merged so never a target
    normal = C.ciede2000(lab0[:, None], lab0[None])
    merged = upper & ~cross & (g0.D < g0.tau)
    unknown = np.array([o.cls == "object" for o in objs], bool)
    uu = before & unknown[:, None] & unknown[None, :]
    nb = int(before.sum())
    ends = lambda m: (before & (m[:, None] | m[None, :]))
    both = lambda m: (before & m[:, None] & m[None, :])
    # solver-side reach: pairs confusable for the scoring observer that the solver observers never saw as confusable
    sobs = [cap["table"][i] for i in cap["solver_obs"]]
    sconf = np.zeros((n, n), bool)
    for o in sobs:
        g = base.graph(o)
        sconf |= g.D < g.tau
    reply_before = {tuple(p.ids) for p in ov.confusion_pairs}
    mine = {(base.ids[i], base.ids[j]) for i, j in np.argwhere(before)}
    return {
        "budget_ms": int(snap.budget_ms), "solver_observers": len(sobs),
        "objects": n, "objects_in_view": sum(o.screen_area > 0 for o in objs),
        "groups": int(base.n_groups),
        "confusable_pairs": nb, "reply_pair_mismatch": len(mine ^ reply_before),
        "confusable_de10": int((before & (g0.D < 10)).sum()),
        "median_de00_before": round(float(np.median(g0.D[before])), 2) if nb else "",
        "median_tau": round(float(np.median(g0.tau[before])), 2) if nb else "",
        "unseen_by_solver_pairs": int((before & ~sconf).sum()),
        "lamp_critical_pairs": int((before & informative).sum()),
        "lamp_protected_objects": int(lit_lamp.sum()), "held_with_lamp_objects": int(held.sum()),
        "protected_objects_any": int(prot.sum()),
        "pairs_one_end_protected": int(ends(prot).sum()), "pairs_both_protected": int(both(prot).sum()),
        "pairs_one_end_lamp_held": int(ends(held).sum()),
        "alloc_skipped_objects": int((tiers == 0).sum()), "alloc_solved_objects": int((tiers > 0).sum()),
        "alloc_skipped_confusable_objects": int(((tiers == 0) & active).sum()),
        "tier_counts": json.dumps(info["tier_counts"], sort_keys=True),
        "learned_tier": json.dumps({k: info["learned"][k] for k in ("groups", "fallback", "reason")}) if info["learned"] else "",
        "correction_ms": round(info["stage_ms"]["correction"]),
        "pairs_both_ends_skipped": int(both(tiers == 0).sum()),
        "guard_reverted_groups": len(info["reverted_groups"]),
        "pairs_fixed_pre_gate": int(fixed(gp).sum()), "pairs_fixed": int(fixed(g1).sum()),
        "pairs_new_pre_gate": int(new(gp).sum()), "pairs_new": int(new(g1).sum()),
        "pairs_after_de10": int((before & (g1.D < 10)).sum()),
        "median_gain_de00": round(float(np.median((g1.D - g0.D)[before])), 3) if nb else "",
        "max_gain_de00": round(float((g1.D - g0.D)[before].max()), 2) if nb else "",
        "changed_pre_gate": int(changed(cap["pre_gate"]).sum()), "changed": int(ch.sum()),
        "changed_by_class": json.dumps(Counter(o.cls for o, c in zip(objs, ch) if c), sort_keys=True),
        "gate_reverted_objects": len(cap["gate"].reverted) if cap.get("gate") else 0,
        "gate_lost_fixed_pairs": int((fixed(gp) & ~fixed(g1)).sum()),
        "gate_changed_pairs": int((before & (np.abs(g1.D - gp.D) > 1e-6)).sum()),
        "merged_confusable_pairs": int(merged.sum()),
        "merged_normal_distinct_pairs": int((merged & (normal >= 8)).sum()),
        "unknown_unknown_pairs": int(uu.sum()), "unknown_unknown_share": round(float(uu.sum()) / nb, 3) if nb else "",
        "unknown_unknown_fixed": int((uu & (g1.D >= g1.tau)).sum()),
    }


def snapshot_of(glb: Path, observer: str, tmp: Path) -> tuple[Snapshot, dict]:
    dump = tmp / f"{glb.stem}.{observer}.snapshot.json"
    os.environ["SV_GEN_DUMP"] = str(dump)
    rec = G.run_one(glb, observer, tmp)
    if not dump.exists():
        raise SystemExit(f"no snapshot: {rec.get('crash')}")
    return Snapshot.model_validate_json(dump.read_text()), rec


def write(rows: list[dict], path: Path) -> None:
    keyed = {}
    if path.exists():
        keyed = {(r["scene"], r["observer"], str(r["budget_ms"])): r for r in csv.DictReader(path.open())}
    keyed.update({(r["scene"], r["observer"], str(r["budget_ms"])): r for r in rows})
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(keyed[k] for k in sorted(keyed))


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("glb", type=Path)
    ap.add_argument("--observer", required=True)
    ap.add_argument("--budgets", type=int, nargs="+", default=list(BUDGETS))
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)
    tmp = Path(tempfile.mkdtemp(prefix="sv_flat_"))
    snap, rec = snapshot_of(args.glb.expanduser().resolve(), args.observer, tmp)
    for budget in args.budgets:
        row = {"scene": args.glb.stem[:7], "observer": args.observer,
               **diagnose(snap.model_copy(update={"budget_ms": float(budget), "session_id": None})),
               "live_changed_500ms": rec.get("changed1", ""), "live_reported_pairs": rec.get("pairs_reported1", "")}
        write([row], args.out)
        print(json.dumps(row))


if __name__ == "__main__":
    main()
