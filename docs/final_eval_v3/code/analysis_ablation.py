"""F2 family (PREREG_V3 5.1): each B1 ablation arm vs full B1 on R_all (CONFIRMATORY, Holm over arms), plus EXPLORATORY held-out metrics: R under the faithful Brettel simulator (R_S_BRE, never seen by B1)
and J_all, and held-out versions of H1-H5 (R_S_BRE instead of R_all: R_all contains M1, the observer B1 optimises under = a scoring-under-the-optimised-observer threat). usage: analysis_ablation.py TAG"""
import sys, json, glob, pathlib, numpy as np, pandas as pd
R = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import stats_v3 as ST
D = R / "docs" / "final_eval_v3"; tag = sys.argv[1]
rows = []
for f in sorted(glob.glob(str(D / "data" / "rows" / f"{tag}__*.json"))): rows += json.load(open(f))
df = pd.DataFrame(rows); df = df[df.cond.notna() & (df["error"].isna() if "error" in df else True)].copy(); df["key"] = list(zip(df.scene, df.cam, df.kind, df.sev))
def pair(a, b, m):
    x = df[(df.cond == a) & (df.n_pairs > 0)].set_index("key")[m]; y = df[(df.cond == b) & (df.n_pairs > 0)].set_index("key")[m]; k = x.index.intersection(y.index)
    return k, x.loc[k].values, y.loc[k].values
def run(a, b, m, alt="two-sided"):
    k, x, y = pair(a, b, m); r = ST.paired_test(x, y, k, [t[0] for t in k], alt); r.update(cond_a=a, cond_b=b, metric=m); return r
arms = ["B1_no_cboost", "B1_no_displacement_cost", "B1_single_pass", "B1_coarse_grid", "B1_generic_kind", "B1_generic_blind", "B1_preset"]
out = []
for m, lab in (("R_all", "CONFIRMATORY"), ("R_S_BRE", "EXPLORATORY (held-out simulator)"), ("J_all", "EXPLORATORY"), ("kendall_sub", "EXPLORATORY"), ("F", "EXPLORATORY")):
    t = pd.DataFrame([run(a, "B1", m) for a in arms]); t["p_holm"] = ST.holm(t.p.fillna(1).values); t["label"] = lab; t["effect_arm_minus_full"] = t["diff"]; out.append(t)
t = pd.concat(out); t.to_csv(D / "data" / f"{tag}_ablation_B1.csv", index=False)
pd.set_option("display.width", 250); print(t[["label", "metric", "cond_a", "n", "diff", "ci_lo", "ci_hi", "p_holm", "cliff", "dz"]].round(4).to_string())
H = []
for h, b in (("H1", "C3"), ("H2", "C2"), ("H3", "KUHN08"), ("H4", "MO10"), ("H5", "DALT_ER")):
    for m in ("R_S_BRE", "R_M2", "R_M3"):
        r = run("B1", b, m, "greater"); r["id"] = h; H.append(r)
hh = pd.DataFrame(H); hh["p_holm"] = ST.holm(hh.p.fillna(1).values); hh["label"] = "EXPLORATORY held-out"; hh.to_csv(D / "data" / f"{tag}_heldout_H.csv", index=False)
print(hh[["id", "metric", "cond_b", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p_holm", "cliff", "scenes_agree"]].round(4).to_string())
(D / "tables").mkdir(exist_ok=True)
tt = t[t.metric.isin(["R_all", "R_S_BRE"])].copy(); tt["arm"] = tt.cond_a
(D / "tables" / f"{tag}_ablation_B1.tex").write_text(ST.latex_table(tt, "B1 component ablations: arm minus full B1 (negative = the component helps). 95\\% cluster bootstrap over 6 scenes, Holm over 7 arms.", "tab:abl_b1", ["label", "metric", "arm", "n", "diff", "ci_lo", "ci_hi", "p_holm", "cliff"], dict(diff="{:.3f}", ci_lo="{:.3f}", ci_hi="{:.3f}", p_holm="{:.3g}", cliff="{:.2f}"), "ABLATION"))
hh["test"] = "B1 vs " + hh.cond_b
(D / "tables" / f"{tag}_heldout_H.tex").write_text(ST.latex_table(hh, "Held-out scoring: R under simulators B1 did not optimise for (EXPLORATORY).", "tab:heldout", ["id", "test", "metric", "n", "diff", "ci_lo", "ci_hi", "p_holm", "cliff"], dict(diff="{:.3f}", ci_lo="{:.3f}", ci_hi="{:.3f}", p_holm="{:.3g}", cliff="{:.2f}"), "EXPLORATORY"))
