"""Phase 3E: flatten the real-WebGL rows (extras/results/webgl_phase3e/rows/*.jsonl, written by scripts/webgl_collect.mjs) into CSVs and tables.
Nothing is tuned here: only means, counts and quantiles of what the in-page harness measured.
  .venv/Scripts/python scripts/webgl_phase3e_summary.py [cells_main]"""
from __future__ import annotations
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "extras" / "results" / "webgl_phase3e"
NAME = sys.argv[1] if len(sys.argv) > 1 else "cells_main"      # one rows file, or several joined by "+" (output name "combined")
FILES = NAME.split("+")
SIZE = sys.argv[2] if len(sys.argv) > 2 else None                # keep only cells read back at this size (the tile size must be the same for every variant of a scene)
rows, seen = [], {}
for fn in FILES:
    for l in (ROOT / "rows" / f"{fn}.jsonl").read_text(encoding="utf-8").splitlines():
        if not l.strip(): continue
        r = json.loads(l)
        if SIZE and r.get("size") != SIZE: continue
        seen[(r["scene"], r["kind"], r["severity"], r["variant"])] = r       # a later run of the same cell replaces an earlier one
rows = list(seen.values())
trip = defaultdict(set)
for r in rows: trip[(r["scene"], r["kind"], r["severity"])].add(r["variant"])
INCOMPLETE = [k for k, v in trip.items() if len(v) < 3]
rows = [r for r in rows if len(trip[(r["scene"], r["kind"], r["severity"])]) == 3]       # only cells where all three variants were measured
print("incomplete triples dropped:", INCOMPLETE)
if len(FILES) > 1: NAME = "combined"
flat = [{k: v for k, v in r.items() if k != "integrity"} for r in rows]
cols = list(flat[0].keys()) if flat else []
with open(ROOT / f"webgl_{NAME}.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(flat)

def num(r, k):
    v = r.get(k)
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and np.isfinite(v) else None

M = ["solver_R_all", "rend_R_M1", "rend_R_M2", "rend_R_M3", "rend_R_all", "rend_kendall", "rend_unresolved", "solver_unresolved", "ssim", "lc_ldr_diff", "lc_ratio", "lc_reversal",
     "t1_rendered_de1", "t1_rendered_strict", "audit_material", "audit_rendered", "unexpected_rendered_changes", "rollbacks", "rejections", "restored", "guard_tier1", "guard_integrity", "guard_invalid",
     "solve_ms", "readback_ms", "frame_ms_median", "overridden", "invalid_material_values", "mat_vs_shown_max", "integrity_max", "integrity_over", "settle_ms", "worsened_rendered"]
out = []
def table(title, sel):
    print(f"\n## {title}")
    print("variant | n | " + " | ".join(M))
    for v in ("standard", "enhanced", "b1"):
        rs = [r for r in rows if r["variant"] == v and sel(r)]
        if not rs: continue
        vals = []
        for k in M:
            xs = [num(r, k) for r in rs if num(r, k) is not None]
            vals.append(f"{np.mean(xs):.3f}" if xs else "-")
        print(f"{v} | {len(rs)} | " + " | ".join(vals))
        out.append(dict(table=title, variant=v, n=len(rs), **{k: (float(np.mean([num(r, k) for r in rs if num(r, k) is not None])) if any(num(r, k) is not None for r in rs) else None) for k in M}))
    g = lambda k: [num(r, k) for r in rows if r["variant"] == "standard" and sel(r) and num(r, k) is not None]
    if g("none_R_all_rendered"): print(f"none (rendered, uncorrected) | {len(g('none_R_all_rendered'))} | R_all {np.mean(g('none_R_all_rendered')):.3f} kendall {np.mean(g('none_kendall')) if g('none_kendall') else float('nan'):.3f} unresolved {np.mean(g('none_unresolved_rendered')):.1f}")

BIG = ("road", "city_street")
table("all complete cells", lambda r: True)
table("road + city_street (>= 70 objects in view)", lambda r: r["scene"] in BIG)
table("small generated scenes (<= 12 objects in view)", lambda r: r["scene"] not in BIG)
for split in sorted({r["split"] for r in rows}): table(f"split {split}", lambda r, s=split: r["split"] == s)
for kind in ("deutan", "protan", "tritan"): table(f"kind {kind}", lambda r, k=kind: r["kind"] == k)
for sc in sorted({r["scene"] for r in rows}): table(f"scene {sc}", lambda r, s=sc: r["scene"] == s)
with open(ROOT / f"webgl_{NAME}_summary.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(out[0].keys())); w.writeheader(); w.writerows(out)

# rendering-integrity: what the prediction error of a real GPU draw looks like for objects that carry an override (any variant), by material, mask size and variant
print("\n## integrity prediction error dE00 (predicted vs measured), objects with an override")
ent = []
for r in rows:
    for oid, px, de, cls, dmag in json.loads(r["integrity"]): ent.append(dict(variant=r["variant"], scene=r["scene"], split=r["split"], kind=r["kind"], sev=r["severity"], id=oid, px=px, de=de, cls=cls, dmag=dmag))
with open(ROOT / f"webgl_{NAME}_integrity.csv", "w", newline="", encoding="utf-8") as f:
    if ent: w = csv.DictWriter(f, fieldnames=list(ent[0].keys())); w.writeheader(); w.writerows(ent)
def q(xs): return "n=0" if not len(xs) else f"n={len(xs)} median {np.median(xs):.2f} p90 {np.percentile(xs, 90):.2f} p99 {np.percentile(xs, 99):.2f} max {np.max(xs):.2f} >6: {int((np.array(xs) > 6).sum())}"
for v in ("standard", "enhanced", "b1"):
    for lo, hi in ((0, 150), (150, 1000), (1000, 10 ** 9)):
        xs = [e["de"] for e in ent if e["variant"] == v and lo <= e["px"] < hi]
        print(f"{v:9s} px[{lo},{hi if hi < 10**9 else 'inf'}): {q(xs)}")
print("by material (>=150 px, all variants):", {c: q([e['de'] for e in ent if e['cls'] == c and e['px'] >= 150]) for c in sorted({e['cls'] for e in ent})})
bad = sorted([e for e in ent if e["de"] > 6 and e["px"] >= 150], key=lambda e: -e["de"])[:12]
print("largest >=150 px:", [(e["variant"], e["scene"], e["id"], e["px"], e["de"]) for e in bad])
print("\nrows:", len(rows), "settled:", sum(1 for r in rows if r.get("settled")))
