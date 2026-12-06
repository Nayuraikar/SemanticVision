"""EXPLORATORY-V3.1 analyses on v3x (supplementary arms) and sweep (V3): optimiser/distance/sim-model contributions vs B1, V2 controls, V3 robustness. usage: analysis_v3x.py"""
import sys, json, glob, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import stats_v3 as ST
D = HERE.parent; pd.set_option("display.width", 250)
def load(tag):
    r = []
    for f in sorted(glob.glob(str(D / "data" / "rows" / f"{tag}__*.json"))): r += json.load(open(f))
    d = pd.DataFrame(r); return d[d["error"].isna()] if "error" in d else d
def pair(d, a, b, m, pf=None):
    key = ["scene", "cam", "kind", "sev"]; x = d[d.cond == a].set_index(key); y = d[d.cond == b].set_index(key); k = x.index.intersection(y.index)
    k = [i for i in k if x.loc[i, "n_pairs"] > 0]; return k, x.loc[k, m].values.astype(float), y.loc[k, m].values.astype(float)
def test(d, a, b, m, alt="two-sided"):
    k, x, y = pair(d, a, b, m); ok = ~(np.isnan(x) | np.isnan(y)); k = [i for i, o in zip(k, ok) if o]
    r = ST.paired_test(x[ok], y[ok], k, [t[0] for t in k], alt); r.update(cond_a=a, cond_b=b, metric=m); return r
v = load("v3x"); c = load("conf"); d = pd.concat([v, c[c.cond.isin(["C0", "C6s31001", "C6s31002", "C6s31003", "C3", "C2", "KUHN08", "DALT_ER"])]])
# 1. contribution table vs B1 (arm minus B1), ranked by |cliff|
arms = ["RS", "B3", "B6", "B1_dist_cam16", "B1_dist_de76", "B1_sim_S_BRE", "B1_sim_S_VIE", "B1_wrong_observer", "HUEROT", "MO10", "MO10_nocont"]
out = []
for m in ("R_all", "R_S_BRE", "J_all", "de_orig_moved"):
    t = pd.DataFrame([test(d, a, "B1", m) for a in arms]); t["p_holm"] = ST.holm(t.p.fillna(1).values); out.append(t)
t = pd.concat(out); t["label"] = "EXPLORATORY-V3.1"; t.to_csv(D / "data" / "v3x_vs_B1.csv", index=False)
print(t[["metric", "cond_a", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p_holm", "cliff"]].round(4).to_string())
rk = t[t.metric == "R_all"].assign(abs_cliff=lambda x: x.cliff.abs()).sort_values("abs_cliff", ascending=False)
print("\nRANKED (R_all):"); print(rk[["cond_a", "diff", "ci_lo", "ci_hi", "cliff"]].round(3).to_string())
print("does not help (CI contains 0 or arm >= B1):", [r.cond_a for r in rk.itertuples() if r.ci_lo <= 0 <= r.ci_hi or r.diff >= 0])
# 2. V2 metric validity
print("\nV2 controls:"); rows = []
d["rnd"] = 0
for m in ("R_all", "R_S_BRE", "J_all", "kendall_sub", "F"):
    for a, b, alt, nm in (("B1", "C0", "greater", "pos>identity"), ("B1", "B1_wrong_observer", "greater", "right>wrong obs"), ("B1", "C6s31001", "greater", "pos>random"), ("C0", "C6s31001", "greater", "identity>random")):
        r = test(d, a, b, m, alt); r.update(check=nm); rows.append(r)
v2 = pd.DataFrame(rows); v2["p_holm"] = ST.holm(v2.p.fillna(1).values); v2["label"] = "EXPLORATORY-V3.1"; v2.to_csv(D / "data" / "V2_controls.csv", index=False)
print(v2[["metric", "check", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p_holm", "dz"]].round(4).to_string())
# 3. V3 sweep
s = load("sweep")
if len(s):
    s["solve"] = s.cond.str.extract(r"B1_solve([\d.]+)")[0].astype(float)
    m = s[s.cond.str.startswith("B1_solve") & (s.solve == s.s_true)]; i = s[s.cond == "C0"]
    print("\nV3 matched B1 vs identity by kind x severity (R_S_BRE, R_all):")
    g = []
    for (k, st), x in m.groupby(["kind", "s_true"]):
        y = i[(i.kind == k) & (i.s_true == st)]; mm = x.merge(y, on=["scene", "cam"], suffixes=("", "_i")); mm = mm[mm.n_pairs > 0]
        g.append(dict(kind=k, sev=st, n=len(mm), R_B1=mm.R_all.mean(), R_C0=mm.R_all_i.mean(), RS_B1=mm.R_S_BRE.mean() if "R_S_BRE" in mm else np.nan, RS_C0=mm.R_S_BRE_i.mean() if "R_S_BRE_i" in mm else np.nan))
    g = pd.DataFrame(g); g["pass"] = g.RS_B1 > g.RS_C0; print(g.round(3).to_string()); g.to_csv(D / "data" / "V3_matched.csv", index=False)
    print("\nV3 mismatch matrix (mean R_all, rows solve, cols true; per kind):")
    mx = s[s.cond.str.startswith("B1_solve") & s.n_pairs.gt(0)].groupby(["kind", "solve", "s_true"]).R_all.mean().unstack().round(3); print(mx.to_string()); mx.to_csv(D / "data" / "V3_mismatch.csv")
    dg = s[s.cond.str.startswith("B1_solve") & s.n_pairs.gt(0)].assign(match=lambda x: x.solve == x.s_true).groupby(["kind", "match"]).R_all.mean().unstack(); dg["drop"] = dg[True] - dg[False]; print("\nmatched vs mismatched:\n", dg.round(3).to_string()); dg.to_csv(D / "data" / "V3_drop.csv")
    print("\nbaselines by severity (R_all):"); print(s[s.cond.isin(["C0", "KUHN08", "MO10", "DALT_ER"]) & s.n_pairs.gt(0)].groupby(["cond", "s_true"]).R_all.mean().unstack().round(3).to_string())
