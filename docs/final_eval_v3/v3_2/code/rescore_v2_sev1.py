"""R7: severity-format fix in a NEW scoring script (eval_v2 untouched). eval_v2/cells.py looks for capture dirs named kind+f"{sev:g}" ('deutan1') but captures are 'deutan1.0', so Standard (C2) and Enhanced (C3)
were never scored at severity 1.0. Here run_v3's patch (tries both names) is reused, C2/C3 are scored for TEST-split severity-1.0 cells with the unmodified v2 scoring (run_eval.eval_cell, heavy off, t1mode de1), rows go to
v3_2/data/v2_sev1_rows.json (eval_v2/results/rows is read-only), and the v2 verdicts T1, T3, T4, T7 (those that use C2/C3) are recomputed with the unmodified eval_v2/verdicts.py before/after."""
import sys, json, pathlib, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parents[1] / "code"))
import run_v3 as V3   # patches cells.avail/load/objects.cell_dir
import cells, run_eval as RE, splits, verdicts as VD
from collect import collect
ROOT = HERE.parents[3]; OUT = HERE.parent / "data" / "v2_sev1_rows.json"
if OUT.exists(): new = json.load(open(OUT))
else:
    new = []
    for sc in splits.TEST:
        for kind in splits.GRID_KINDS:
            for cam in cells.cams_of(sc):
                new += [r for r in RE.eval_cell(sc, cam, kind, 1.0, ["C2", "C3"], False) if r.get("cond") in ("C2", "C3")]
    OUT.write_text(json.dumps(new, default=lambda o: None if (isinstance(o, float) and np.isnan(o)) else float(o) if isinstance(o, (np.floating, np.integer)) else str(o)))
nd = pd.DataFrame(new); print("new rows:", len(nd), "errors:", int(nd["error"].notna().sum()) if "error" in nd else 0, nd.groupby("cond").size().to_dict())
old = collect("test_final"); B = "B1"; fid = {"de00_mean": float(old[old.cond == B].get("fid_de00_mean", pd.Series([np.nan])).mean())}
nd = nd[nd["error"].isna()] if "error" in nd else nd; both = pd.concat([old, nd], ignore_index=True)
out = []
for nm, fn in (("T1", lambda d: VD.v_t1(d, B)[:2]), ("T3", lambda d: VD.v_t3(d, B, fid)), ("T4", lambda d: VD.v_t4(d, B)), ("T7", lambda d: VD.v_t7(d, B))):
    a, b = fn(old), fn(both); out.append(dict(hypothesis=nm, verdict_v2=a[0], verdict_fixed=b[0], changed=a[0] != b[0], evidence_v2=a[1], evidence_fixed=b[1]))
r = pd.DataFrame(out); r.to_csv(HERE.parent / "data" / "v2_verdicts_before_after.csv", index=False)
for _, x in r.iterrows(): print(x.hypothesis, x.verdict_v2, "->", x.verdict_fixed, "CHANGED" if x.changed else "same", "\n  before:", x.evidence_v2[:300], "\n  after: ", x.evidence_fixed[:300])
