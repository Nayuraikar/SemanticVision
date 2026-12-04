"""Why is the corrected Explore view dark? Diagnosis only, core/ unchanged. One saved Explore snapshot is sent to /correct
in-process (cold app); per object: luminance Y of albedo / emissive, original vs returned, and where the lit change comes
from: own colour -> palette-entry mean (display_colors paints every member of a moved entry with it) -> solver's
corrected entry colour -> to_overrides round trip (core lighting model on the returned values).

  .venv/bin/python scripts/darkness_diagnosis.py <snapshot.json> --name N --observer he-0-001 [--guard-off] [--csv F]"""
from __future__ import annotations
import argparse
import csv
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import core.allocator.allocator as A
from core.lighting import LightField, object_lit
from core.solver.problem import Scene
from protocol.models import Snapshot
from scripts import flat_diagnosis as F

YL = np.array([0.2126, 0.7152, 0.0722])
DARK = 0.7           # ratio below this = darkened by more than 30 %
FLOOR = 1e-3         # original luminance below this has no meaningful ratio


def ratios(after, before):
    keep = before > FLOOR
    return np.where(keep, after / np.maximum(before, FLOOR), np.nan)


def summary(r) -> dict:
    r = r[np.isfinite(r)]
    if not len(r):
        return {"n": 0}
    return {"n": len(r), "mean": round(float(r.mean()), 3), "min": round(float(r.min()), 3),
            "darker_30pct": int((r < DARK).sum())}


def diagnose(snap: Snapshot):
    """-> (per-object rows, summary)."""
    caught = {}
    real = Scene.to_overrides

    def to_overrides(self, colors):
        caught.update(scene=self, colors=np.array(colors, float))
        return real(self, colors)
    Scene.to_overrides = to_overrides
    try:
        ov, cap = F.replay(snap)
    finally:
        Scene.to_overrides = real
    scene, want = caught["scene"], caught["colors"]
    shown = F.shown(snap, ov)
    field = LightField.from_lighting(snap.lighting)
    own = scene.colors @ YL
    mean = scene.palette()[0][scene.groups] @ YL
    solver = want @ YL
    back = Scene.from_snapshot(shown).colors @ YL
    # the same round trip straight from the solver's colours, before stabiliser and gate
    alb, em = scene.to_overrides(want)
    direct = Scene.from_snapshot(snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": tuple(alb[i]), "emissive_rgb": o.emissive_rgb if em is None else tuple(em[i])})
        for i, o in enumerate(snap.objects)]})).colors
    gain = np.array([(object_lit(field, o)[3] * field.exposure) @ YL for o in snap.objects])
    col = lambda s, k: np.array([getattr(o, k) for o in s.objects], float) @ YL
    a0, a1 = col(snap, "albedo_rgb"), col(shown, "albedo_rgb")
    e0, e1 = col(snap, "emissive_rgb"), col(shown, "emissive_rgb")
    moved = np.abs(want - scene.colors).max(1) > 1e-9
    size = np.bincount(scene.groups)[scene.groups]
    area = np.array([o.screen_area for o in snap.objects])
    rows = [dict(id=o.id, cls=o.cls, group=int(scene.groups[i]), group_size=int(size[i]), moved=int(moved[i]),
                 screen_area=round(float(area[i]), 5), albedo_y=round(a0[i], 4), albedo_y_returned=round(a1[i], 4),
                 emissive_y=round(e0[i], 4), emissive_y_returned=round(e1[i], 4), gain=round(gain[i], 4),
                 shadow_vis=o.shadow_vis, lit_y=round(own[i], 4), entry_mean_y=round(mean[i], 4),
                 solver_y=round(solver[i], 4), lit_y_returned=round(back[i], 4)) for i, o in enumerate(snap.objects)]
    lit_r = ratios(back, own)
    dark = np.nan_to_num(lit_r, nan=1.0) < DARK
    big = np.bincount(scene.groups).argmax()
    m = scene.groups == big
    return rows, {
        "objects": len(rows), "changed_objects": int(moved.sum()), "keys": len(set(scene.keys)),
        "groups": int(scene.n_groups), "largest_group": int(m.sum()),
        "largest_group_lit_y_min_max": [round(float(own[m].min()), 3), round(float(own[m].max()), 3)],
        "largest_group_entry_mean_y": round(float(mean[m][0]), 3),
        "exposure": field.exposure, "gain_min_median_max": [round(float(f(gain)), 3) for f in (np.min, np.median, np.max)],
        "gain_below_1": int((gain < 1).sum()), "emissive_lit_objects": int((e0 > FLOOR).sum()),
        "albedo_ratio": summary(ratios(a1, a0)), "emissive_ratio": summary(ratios(e1, e0)), "lit_ratio": summary(lit_r),
        "darkened_screen_area": round(float(area[dark].sum()), 3), "screen_area_total": round(float(area.sum()), 3),
        "step_entry_mean_over_own_moved": summary(ratios(mean, own)[moved]),
        "step_solver_over_entry_mean_moved": summary(ratios(solver, mean)[moved]),
        "darkened_with_entry_mean_already_dark": int((dark & (np.nan_to_num(ratios(mean, own), nan=1.0) < DARK)).sum()),
        "to_overrides_roundtrip_max_abs_rgb_error": round(float(np.abs(direct - want).max()), 4),
        "reverted_groups": len(cap["info"]["reverted_groups"]),
    }


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("snapshot", type=Path)
    ap.add_argument("--name", required=True)
    ap.add_argument("--observer", required=True)
    ap.add_argument("--budget", type=float, default=2000.0)
    ap.add_argument("--guard-off", action="store_true")
    ap.add_argument("--csv", type=Path)
    args = ap.parse_args(argv)
    if args.guard_off:
        A.guard_confusion = lambda pb, P: (P, [])
    snap = Snapshot.model_validate_json(args.snapshot.read_text()).model_copy(
        update={"observer_id": args.observer, "budget_ms": args.budget, "session_id": None})
    rows, s = diagnose(snap)
    print(f"--- {args.name} {args.observer} guard={'off' if args.guard_off else 'on'}")
    for k, v in s.items():
        print(f"{k}: {v}")
    if args.csv:
        args.csv.parent.mkdir(parents=True, exist_ok=True)
        with args.csv.open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0]))
            w.writeheader()
            w.writerows(rows)


if __name__ == "__main__":
    main()
