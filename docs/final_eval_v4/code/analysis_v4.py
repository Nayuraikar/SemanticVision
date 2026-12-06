"""PREREG_V4 analysis. usage: analysis_v4.py [tag=conf4] -> data/analysis/*.csv, tables/*.tex, figures/*.{pdf,png}, data/analysis/verdicts.json. Simulated observers only."""
import sys, json, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib4 import *
import statsmodels.formula.api as smf
from scipy import stats as sps
TAG = sys.argv[1] if len(sys.argv) > 1 else "conf4"; A_ = D4 / "data" / "analysis"; A_.mkdir(parents=True, exist_ok=True); (D4 / "tables").mkdir(exist_ok=True); (D4 / "figures").mkdir(exist_ok=True)
TH, K, S = 0.5, 0.56, 0.96; DSUP, DNI, TIE = 0.05, 0.15, 0.05
raw = load_rows([(TAG, D4 / "data" / "rows")]); raw = raw[raw.cond != "_ORIG"] if False else raw
orig = raw[raw.cond == "_ORIG"]; d = raw[raw.cond != "_ORIG"].copy()
# included scenes: all cells complete = both kinds present (each row file has all 3 cameras); list
inc = sorted(s for s in d.scene.unique() if set(d[d.scene == s].kind) >= {"protan", "deutan"}); d = d[d.scene.isin(inc)]; print("included scenes", inc)
V = {"included_scenes": inc}
dp = d[d.n_pairs > 0]; V["cells_with_pairs"] = int(dp.groupby(KEY).ngroups); V["cells_total"] = int(d.groupby(KEY).ngroups)
lowinfo = d[d.cond == "C0"].groupby(KEY).n_pairs.first().reset_index(); lowinfo["low_info"] = lowinfo.n_pairs < 20; lowinfo.to_csv(A_ / "pairs_per_view.csv", index=False); V["views_low_info(<20 pairs)"] = int(lowinfo.low_info.sum()); V["views"] = len(lowinfo)
t = cell_table(dp, TH, K, S, sims_by_group={"PD": HO["PD"]}); W = method_cells(t, "pass_worst"); WE = method_cells(t, "pass_ens"); sc = lambda df: df.index.get_level_values("scene")
def cr_test(dv, groups, margin):
    if pd.Series(np.asarray(groups)).nunique() < 2:   # one scene: scene-cluster inference not estimable
        e = float(np.mean(dv)); return dict(diff=e, se=np.nan, G=1, n_cells=len(dv), p_one_sided=1.0, ci95_lo=np.nan, ci95_hi=np.nan, ci90_lo=np.nan, ci90_hi=np.nan, mm_lo=np.nan, mm_hi=np.nan, loso_min=np.nan, loso_max=np.nan)
    df = pd.DataFrame(dict(d=np.asarray(dv, float), g=np.asarray(groups))); m = smf.ols("d ~ 1", df).fit(cov_type="cluster", cov_kwds={"groups": pd.factorize(df.g)[0], "use_correction": True}, use_t=True)
    est, se = float(m.params["Intercept"]), float(m.bse["Intercept"]); G = df.g.nunique(); tt = (est - margin) / se if se > 0 else (np.inf if est > margin else -np.inf); p = float(1 - sps.t.cdf(tt, G - 1)) if np.isfinite(tt) else (0.0 if tt > 0 else 1.0)
    q95, q90 = sps.t.ppf(0.975, G - 1), sps.t.ppf(0.95, G - 1)
    r = dict(diff=est, se=se, G=G, n_cells=len(df), p_one_sided=p, ci95_lo=est - q95 * se, ci95_hi=est + q95 * se, ci90_lo=est - q90 * se, ci90_hi=est + q90 * se)
    try:
        mm = smf.mixedlm("d ~ 1", df, groups=df.g).fit(reml=True); c = mm.conf_int().loc["Intercept"]; r.update(mm_lo=float(c[0]), mm_hi=float(c[1]))
    except Exception: r.update(mm_lo=np.nan, mm_hi=np.nan)
    loso = []
    for s in df.g.unique():
        x = df[df.g != s]; loso.append(float(x.d.mean()) if len(x) else np.nan)
    r["loso_min"], r["loso_max"] = float(np.nanmin(loso)), float(np.nanmax(loso)); return r
def holm(ps):
    o = np.argsort(ps); n = len(ps); adj = np.empty(n); run = 0.0
    for r, i in enumerate(o): run = max(run, (n - r) * ps[i]); adj[i] = min(run, 1.0)
    return adj
def label(r, sup_ok):
    if r["G"] < 2: return "NOT ESTIMABLE (1 scene)"
    if sup_ok: return "SUPERIOR"
    if r["ci90_lo"] >= -TIE and r["ci90_hi"] <= TIE: return "TIE"
    return "inconclusive"
rows = []
for a in ("B1", "B6"):
    for b in ("Enhanced", "Kuhn08", "M&O10", "random", "identity"):
        dv = (W[a] - W[b]); ok = dv.notna(); rows.append(dict(family="primary", a=a, b=b, mean_a=float(W[a][ok].mean()), mean_b=float(W[b][ok].mean()), **cr_test(dv[ok], sc(dv)[ok], DSUP)))
P = pd.DataFrame(rows); P["p_holm"] = holm(P.p_one_sided.values); P["reject"] = P.p_holm < 0.05; P["verdict"] = [label(r, r.reject) for _, r in P.iterrows()]
V["primary_claim_supported"] = bool(P.reject.all()); P.to_csv(A_ / "primary.csv", index=False); print(P.round(3).to_string(index=False))
sec = []
for a, b in [("B1", "Standard"), ("B1", "err_shift"), ("B1", "hue_rot"), ("B1", "B1_wrong"), ("B6", "Standard"), ("B6", "err_shift"), ("B6", "hue_rot"), ("B6", "B1_wrong"), ("B3", "Enhanced"), ("B3", "random")]:
    for nm, T in (("worst", W), ("ensemble_mean", WE)):
        dv = T[a] - T[b]; ok = dv.notna(); r = cr_test(dv[ok], sc(dv)[ok], DSUP); sec.append(dict(family=f"secondary_{nm}", a=a, b=b, mean_a=float(T[a][ok].mean()), mean_b=float(T[b][ok].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
for a in ("Enhanced", "Kuhn08", "M&O10", "random", "identity"):    # ensemble variant of the primary family
    for A in ("B1", "B6"):
        dv = WE[A] - WE[a]; ok = dv.notna(); r = cr_test(dv[ok], sc(dv)[ok], DSUP); sec.append(dict(family="primary_family_ensemble", a=A, b=a, mean_a=float(WE[A][ok].mean()), mean_b=float(WE[a][ok].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
dv = W["B1"] - W["B6"]; ok = dv.notna(); r16 = cr_test(dv[ok], sc(dv)[ok], DSUP); r16r = cr_test(-dv[ok], sc(dv)[ok], DSUP); r16["noninferior(CI lo > -0.15)"] = bool(r16["ci95_lo"] > -DNI); r16["B1_superior"] = bool(r16["ci95_lo"] > DSUP); r16["B6_superior"] = bool(r16r["ci95_lo"] > DSUP)
sec.append(dict(family="B1_vs_B6", a="B1", b="B6", mean_a=float(W["B1"][ok].mean()), mean_b=float(W["B6"][ok].mean()), **r16, verdict="B1 superior" if r16["B1_superior"] else "B6 superior" if r16["B6_superior"] else "TIE" if (r16["ci90_lo"] >= -TIE and r16["ci90_hi"] <= TIE) else "inconclusive"))
S2 = pd.DataFrame(sec); S2.to_csv(A_ / "secondary.csv", index=False); print(S2[["family", "a", "b", "mean_a", "mean_b", "diff", "ci95_lo", "ci95_hi", "verdict"]].round(3).to_string(index=False))
# per-scene and method table
W.groupby(sc(W)).mean().to_csv(A_ / "per_scene_worstcase_pass.csv"); mt = pd.DataFrame({"worst_case_pass": W.mean(), "ensemble_pass": WE.mean()})
t["kend"], t["ssim"] = t.kendall_sub, t.F
for nm, col in (("rcc_mean", "rcc_mean"), ("kendall", "kend"), ("ssim", "ssim"), ("tier1_changed", "tier1_changed")): mt[nm] = {k: t[t.cond.isin(v)][col].mean() for k, v in METHODS.items()}
mt.to_csv(A_ / "methods_summary.csv"); print(mt.round(3).to_string())
# tasks
tk = {}
for m, cs in METHODS.items():
    x = d[d.cond.isin(cs)].groupby(KEY)[[c for c in d.columns if c.startswith(("tA_", "tB_"))]].mean(); x["A_psep_worst"] = x[["tA_psep_S_BRE", "tA_psep_S_VIE"]].min(axis=1); x["A_ari_worst"] = x[["tA_ari_S_BRE", "tA_ari_S_VIE"]].min(axis=1); x["B_worst"] = x[["tB_acc_S_BRE", "tB_acc_S_VIE"]].min(axis=1); tk[m] = x
TK = pd.DataFrame({m: dict(A_psep=x.A_psep_worst.mean(), A_ari=x.A_ari_worst.mean(), B_acc=x.B_worst.mean(), n_cells=len(x)) for m, x in tk.items()}).T
oo = orig.groupby(KEY)[["tA_psep", "tA_ari", "tB_acc"]].mean(); TK.loc["original (normal vision)"] = dict(A_psep=oo.tA_psep.mean(), A_ari=oo.tA_ari.mean(), B_acc=oo.tB_acc.mean(), n_cells=len(oo))
def pareto(df): return [i for i in df.index if not ((df.A_psep >= df.loc[i, "A_psep"]) & (df.B_acc >= df.loc[i, "B_acc"]) & ((df.A_psep > df.loc[i, "A_psep"]) | (df.B_acc > df.loc[i, "B_acc"]))).any()]
corr = TK.drop("original (normal vision)"); TK["pareto"] = [(i in pareto(corr)) for i in TK.index]; TK.to_csv(A_ / "tasks_summary.csv"); print(TK.round(3).to_string())
dvB = (tk["random"].B_worst - tk["identity"].B_worst).dropna(); rB = cr_test(dvB, dvB.index.get_level_values("scene"), 0.0); V["taskB_random_minus_uncorrected"] = dict(diff=rB["diff"], ci95=[rB["ci95_lo"], rB["ci95_hi"]], expectation_random_below_uncorrected=bool(rB["ci95_hi"] < 0))
dvA = (tk["B1"].A_psep_worst - tk["identity"].A_psep_worst).dropna(); rA = cr_test(dvA, dvA.index.get_level_values("scene"), 0.0); V["taskA_B1_minus_uncorrected"] = dict(diff=rA["diff"], ci95=[rA["ci95_lo"], rA["ci95_hi"]])
json.dump(V, open(A_ / "verdicts.json", "w"), indent=1, default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o))
# tables
def tex(df, path, cap):
    s = df.round(3).to_latex(escape=True) if False else "\\begin{tabular}{l" + "r" * len(df.columns) + "}\n\\hline\n" + " & ".join(["", *map(str, df.columns)]).replace("_", "\\_") + " \\\\\n\\hline\n" + "\n".join(" & ".join([str(i).replace("_", "\\_").replace("&", "\\&"), *[(f"{v:.3f}" if isinstance(v, (float, np.floating)) else str(v)) for v in r]]) + " \\\\" for i, r in df.iterrows()) + "\n\\hline\n\\end{tabular}\n"; (D4 / "tables" / path).write_text(f"% {cap}\n" + s)
tex(P.set_index(P.a + "-" + P.b)[["mean_a", "mean_b", "diff", "ci95_lo", "ci95_hi", "p_holm", "verdict"]], "primary.tex", "PRIMARY: worst-case composite pass, paired by cell, scene-cluster CI (5 scenes), Holm over 10"); tex(mt, "methods.tex", "method summary (protan+deutan, sev 1.0)"); tex(TK, "tasks.tex", "Task A/B, simulated observer not human")
# figures (Okabe-Ito colour-blind-safe)
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
OI = ["#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2", "#D55E00", "#CC79A7", "#000000"]; mk = ["o", "s", "^", "D", "v", "P", "X", "*", "h", "<", ">", "p"]
fig, ax = plt.subplots(figsize=(6.4, 5))
for i, (m, r) in enumerate(TK.iterrows()): ax.scatter(r.A_psep, r.B_acc, s=90, c=OI[i % 8], marker=mk[i % 12], edgecolor="k", label=m + (" *Pareto" if r.pareto else ""), zorder=3)
fr = corr.loc[pareto(corr)].sort_values("A_psep"); ax.plot(fr.A_psep, fr.B_acc, "k--", lw=1, zorder=2); ax.set_xlabel("Task A: confusable-pair separation (segmenter, worst of 2 simulators)"); ax.set_ylabel("Task B: legend-matching accuracy (worst of 2 simulators)"); ax.set_title("Simulated observer, not human; 5 scenes authored by us", fontsize=9); ax.legend(fontsize=6.5, loc="best"); ax.grid(alpha=.3)
fig.tight_layout(); [fig.savefig(D4 / "figures" / f"fig_taskA_vs_taskB.{e}", dpi=200) for e in ("pdf", "png")]; plt.close(fig)
fig, ax = plt.subplots(figsize=(6.4, 3.6)); x = np.arange(len(P)); ax.errorbar(x, P["diff"], yerr=[P["diff"] - P.ci95_lo, P.ci95_hi - P["diff"]], fmt="o", c=OI[4], capsize=3); ax.axhline(DSUP, c=OI[5], ls="--", label="margin 0.05"); ax.axhline(0, c="k", lw=.5); ax.set_xticks(x); ax.set_xticklabels(P.a + "\nvs " + P.b, fontsize=6.5); ax.set_ylabel("paired diff in worst-case composite pass"); ax.set_title("PRIMARY (95% scene-cluster CI, 5 scenes)", fontsize=9); ax.legend(fontsize=7); fig.tight_layout(); [fig.savefig(D4 / "figures" / f"fig_primary.{e}", dpi=200) for e in ("pdf", "png")]
print("done")
