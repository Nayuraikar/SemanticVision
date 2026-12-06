"""Stage 3: recompute T1-T10 verdicts from the STORED per-cell rows (eval_v2/results/rows, produced 2026-12-03/04, NOT re-scored: TEST guard).
Read-only on eval_v2; writes only docs/final_eval/data/. Mirrors eval_v2/report.py lines 78-90 exactly (same functions)."""
import sys, json, pathlib, numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "eval_v2")); sys.path.insert(0, str(ROOT / "eval"))
from collect import collect
import verdicts as V
RES = ROOT / "eval_v2/results"; OUT = ROOT / "docs/final_eval/data"; OUT.mkdir(parents=True, exist_ok=True)
tag = lambda t: collect(t)
B = json.loads((RES / "shortlist.json").read_text())["shortlist"][0]
td = tag("test_final"); td = td[td.split == "test"] if "split" in td else td
rows = []; add = lambda h, r: rows.append(dict(hypothesis=h, verdict=r[0], evidence=r[1]))
v1 = V.v_t1(td, B); add("T1", v1[:2]); v1[2].to_csv(OUT / "t1_comparisons.csv", index=False)
add("T2", V.v_t2(pd.concat([td, tag("val_sel")], ignore_index=True), B))
fid = {"de00_mean": float(td[(td.cond == B)].get("fid_de00_mean", pd.Series([np.nan])).mean())}
add("T3", V.v_t3(td, B, fid)); add("T4", V.v_t4(td, B)); add("T7", V.v_t7(td, B))
pop = tag("pop_test"); add("T5", V.v_t5(pop, B))
tk = tag("task_test"); add("T6", V.v_t6(tk, B))
add("T8", V.v_t8(pd.read_csv(RES / "abl_val_rows.csv")))
rob = tag("rob"); il = pd.read_csv(RES / "illum_rows.csv") if (RES / "illum_rows.csv").exists() else pd.DataFrame(); add("T9", V.v_t9(rob, il, B))
add("T10", V.v_t10(pd.read_csv(RES / "perf_rows.csv"), B))
vt = pd.DataFrame(rows); vt.insert(0, "best_B", B); vt.to_csv(OUT / "verdicts_t1_t10_recomputed.csv", index=False)
pd.set_option("display.max_colwidth", 400, "display.width", 250); print(vt.to_string())
