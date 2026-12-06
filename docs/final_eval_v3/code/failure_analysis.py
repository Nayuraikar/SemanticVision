"""EXPLORATORY failure analysis on conf rows: cells where B1 < Enhanced (C3) or B1 R_all < 0.5; per scene/kind/severity; tier-1 counts; n_pairs sparsity (g20)."""
import json, glob, pathlib, pandas as pd, numpy as np
D = pathlib.Path(__file__).resolve().parents[1]; pd.set_option("display.width", 220)
r = []
for f in glob.glob(str(D / "data/rows/conf__*.json")): r += json.load(open(f))
d = pd.DataFrame(r); d = d[d["error"].isna()] if "error" in d else d; K = ["scene", "cam", "kind", "sev"]
b = d[d.cond == "B1"].set_index(K); e = d[d.cond == "C3"].set_index(K); c0 = d[d.cond == "C0"].set_index(K)
j = b[["R_all", "R_S_BRE", "n_pairs", "tier1_changed", "F", "kendall_sub"]].join(e[["R_all", "kendall_sub"]], rsuffix="_enh").join(c0[["R_all"]], rsuffix="_c0")
print("cells:", len(j), "| cells with n_pairs=0:", int((j.n_pairs == 0).sum()), "| n_pairs by scene:\n", j.groupby("scene").n_pairs.agg(["count", lambda x: (x > 0).sum(), "mean"]).rename(columns={"<lambda_0>": "cells_with_pairs"}).round(1).to_string())
v = j[j.n_pairs > 0]
print("\nB1 R_all < Enhanced R_all:", int((v.R_all < v.R_all_enh).sum()), "of", len(v)); print("B1 R_all < 0.5:", int((v.R_all < 0.5).sum()), "of", len(v)); print("B1 R_S_BRE < 0.5:", int((v.R_S_BRE < 0.5).sum()))
w = v[(v.R_all < 0.5) | (v.R_all < v.R_all_enh)].reset_index(); print("\nfailure cells:\n", w[["scene", "cam", "kind", "sev", "n_pairs", "R_all", "R_S_BRE", "R_all_enh", "R_all_c0"]].round(3).to_string())
print("\nby kind x sev (mean R_all B1, Enh):\n", v.groupby(["kind", "sev"])[["R_all", "R_all_enh", "R_S_BRE"]].mean().round(3).to_string())
print("\nkendall_sub B1 < Enhanced:", int((v.kendall_sub < v.kendall_sub_enh).sum()), "of", int(v.kendall_sub.notna().sum()))
