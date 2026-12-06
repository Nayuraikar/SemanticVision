"""CONFIRMATORY analysis of the Track S run (PREREG_V3.md sections 1, 7). usage: analysis_conf.py TAG [--label CONFIRMATORY]  -> data/conf_*.csv, tables/*.tex, logs printed."""
import sys, json, glob, pathlib, numpy as np, pandas as pd
R = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import stats_v3 as ST
D = R / "docs" / "final_eval_v3"; tag = sys.argv[1]; label = sys.argv[sys.argv.index("--label") + 1] if "--label" in sys.argv else "CONFIRMATORY"
rows = []
for f in sorted(glob.glob(str(D / "data" / "rows" / f"{tag}__*.json"))): rows += json.load(open(f))
df = pd.DataFrame(rows); err = df[df.get("error").notna()] if "error" in df else df.iloc[:0]; df = df[df["cond"].notna() & (df["error"].isna() if "error" in df else True)].copy()
df["key"] = list(zip(df.scene, df.cam, df.kind, df.sev)); print(f"{label}: rows={len(df)} cells={df.key.nunique()} scenes={df.scene.nunique()} errors={len(err)}")
def get(cond, metric, need_pairs=True):
    d = df[df.cond == cond]; d = d[d.n_pairs > 0] if need_pairs else d; return d.set_index("key")[metric]
def cmp(a, b, metric, need_pairs=True):
    x, y = get(a, metric, need_pairs), get(b, metric, need_pairs); k = x.index.intersection(y.index)
    return k, x.loc[k].values, y.loc[k].values
def test(a, b, metric, alt="two-sided", null=0.0, need_pairs=True):
    k, x, y = cmp(a, b, metric, need_pairs); r = ST.paired_test(x, y, k, [t[0] for t in k], alt, null)
    r.update(cond_a=a, cond_b=b, metric=metric, alt=alt, null=null); sc = pd.Series(x - y).groupby([t[0] for t in k]).mean()
    r["scene_means"] = json.dumps({s: round(float(v), 4) for s, v in sc.items()}); return r
H = [("H1", "B1", "C3", "R_all", "greater", 0.0, True), ("H2", "B1", "C2", "R_all", "greater", 0.0, True), ("H3", "B1", "KUHN08", "R_all", "greater", 0.0, True),
     ("H4", "B1", "MO10", "R_all", "greater", 0.0, True), ("H5", "B1", "DALT_ER", "R_all", "greater", 0.0, True), ("H6", "B1", "C3", "F", "greater", -0.02, False),
     ("H7", "B1", "C3", "kendall_sub", "two-sided", 0.0, True), ("H8", "B1", "C3", "tier1_changed", "less", 0.0, False)]
res = []
for h, a, b, m, alt, null, need in H:
    r = test(a, b, m, alt, null, need); r["id"] = h; res.append(r)
t = pd.DataFrame(res); t["p_holm"] = ST.holm(t.p.fillna(1).values)
def supported(r):
    if r.get("n", 0) == 0: return "no data"
    nsc = r["n_scenes"]; need_agree = max(nsc - 1, 1); sm = json.loads(r["scene_means"])
    if r.alt == "greater": ci = r.ci_lo > r.null; agree = sum(v > r.null for v in sm.values())
    elif r.alt == "less": ci = r.ci_hi < r.null; agree = sum(v < r.null for v in sm.values())
    else: ci = (r.ci_lo > 0) or (r.ci_hi < 0); agree = max(sum(v > 0 for v in sm.values()), sum(v < 0 for v in sm.values()))
    return "SUPPORTED" if (r.p_holm < 0.05 and ci and agree >= need_agree) else "not supported"
t["verdict"] = t.apply(supported, axis=1); t.to_csv(D / "data" / f"{tag}_hypotheses.csv", index=False)
print(t[["id", "cond_a", "cond_b", "metric", "n", "n_scenes", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p", "p_holm", "cliff", "dz", "scenes_agree", "n_zero", "verdict"]].round(4).to_string())
# descriptive per condition (cells with pairs for R-type; all cells for F, tier1)
desc = []
for c, g in df.groupby("cond"):
    gp = g[g.n_pairs > 0]; desc.append(dict(cond=c, n_cells=len(g), n_cells_pairs=len(gp), R_all=gp.R_all.mean(), R_all_S_BRE=gp.get("R_S_BRE", pd.Series(dtype=float)).mean(), F=g.F.mean(), kendall=gp.kendall_sub.mean(), J_all=gp.J_all.mean(), tier1_changed=g.tier1_changed.mean(),
                                      viol_nat=g.viol_nat.mean(), viol_cap=g.viol_cap.mean(), solve_s=g.solve_s.mean()))
desc = pd.DataFrame(desc).sort_values("R_all", ascending=False); desc.to_csv(D / "data" / f"{tag}_conditions.csv", index=False); print(desc.round(3).to_string())
cell_ct = df[df.cond == "C0"].groupby(["scene", "kind", "sev"]).agg(cams=("cam", "nunique"), cells_with_pairs=("n_pairs", lambda s: int((s > 0).sum()))).reset_index(); cell_ct.to_csv(D / "data" / f"{tag}_cell_counts.csv", index=False)
(D / "tables").mkdir(exist_ok=True)
tt = t.copy(); tt["test"] = tt.cond_a + " vs " + tt.cond_b; tt["verdict"] = tt.verdict
(D / "tables" / f"{tag}_hypotheses.tex").write_text(ST.latex_table(tt, f"Pre-registered hypotheses (Holm over 8). diff = mean paired difference, CI = 95\\% cluster bootstrap over scenes.", f"tab:{tag}_h", ["id", "test", "metric", "n", "diff", "ci_lo", "ci_hi", "p_holm", "cliff", "dz", "verdict"], dict(diff="{:.3f}", ci_lo="{:.3f}", ci_hi="{:.3f}", p_holm="{:.3g}", cliff="{:.2f}", dz="{:.2f}"), label))
(D / "tables" / f"{tag}_conditions.tex").write_text(ST.latex_table(desc, "Mean per condition (R\\_all over cells with confusable pairs).", f"tab:{tag}_c", ["cond", "n_cells", "R_all", "F", "kendall", "tier1_changed", "viol_nat", "viol_cap"], dict(R_all="{:.3f}", F="{:.3f}", kendall="{:.3f}", tier1_changed="{:.2f}", viol_nat="{:.2f}", viol_cap="{:.2f}"), label))
