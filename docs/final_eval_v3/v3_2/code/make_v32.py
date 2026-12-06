"""tables/*.tex and figures (PDF+PNG, Okabe-Ito colour-blind-safe) for R1, R2, R3, R4, R6 from data/LABEL/*.csv. usage: make_v32.py LABEL"""
import sys, pathlib, numpy as np, pandas as pd, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib32 import *
label = sys.argv[1]; STATUS = {"conf32": "CONFIRMATORY-V3.2", "expl": "EXPLORATORY-V3.2", "pool": "EXPLORATORY-V3.2"}[label]; DD = D32 / "data" / label; TB, FG = D32 / "tables", D32 / "figures"
OI = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00", "#F0E442", "#000000"]; MK = "osD^vP<>*X"
def save(fig, name): fig.tight_layout(); [fig.savefig(FG / f"{name}_{label}.{e}", dpi=200) for e in ("pdf", "png")]; plt.close(fig)
def tex(df, cap, lab, cols, fmt): (TB / f"{lab}_{label}.tex").write_text(ST.latex_table(df, cap, f"tab:{lab}_{label}", cols, fmt, status=f"[{STATUS}]"))
f3 = {c: "{:.3f}" for c in ("R", "R_rand", "Rcc", "Rcc_lo", "Rcc_hi", "composite", "comp_lo", "comp_hi", "kendall", "ssim", "dE_orig", "tier1", "x", "y_Rcc", "P_dominated", "diff", "lo", "hi", "mm_lo", "mm_hi", "cr_lo", "cr_hi", "mm_p_holm", "transfer_ratio", "diag_Rcc", "offdiag_Rcc", "Rcc_lo", "Rcc_hi", "composite_lo", "composite_hi")}
r1 = pd.read_csv(DD / "R1_PD.csv"); v2 = pd.read_csv(DD / "R1_V2_PD.csv"); par = pd.read_csv(DD / "R2_pareto_PD.csv"); con = pd.read_csv(DD / "R4_contrasts_PD.csv"); ab = pd.read_csv(DD / "R6_ablation_PD.csv"); mx = pd.read_csv(DD / "R3_matrix.csv")
r1["Rcc_ci"] = r1.apply(lambda r: f"[{r.Rcc_lo:.2f},{r.Rcc_hi:.2f}]", axis=1); r1["comp_ci"] = r1.apply(lambda r: f"[{r.comp_lo:.2f},{r.comp_hi:.2f}]", axis=1)
tex(r1[["method", "n", "R", "R_rand", "Rcc", "Rcc_ci", "composite", "comp_ci", "kendall", "ssim", "dE_orig", "tier1"]], f"R1: held-out separation (protan+deutan, mean of S\\_BRE and S\\_VIE), chance-corrected R\\_cc, composite pass rate and preservation, scene-cluster 95\\% CI.", "r1_metrics", ["method", "n", "R", "R_rand", "Rcc", "Rcc_ci", "composite", "comp_ci", "kendall", "ssim", "dE_orig", "tier1"], f3)
tex(v2[["check", "est", "lo", "hi", "passed"]], "R1: V2 controls on the new metrics.", "r1_v2", ["check", "est", "lo", "hi", "passed"], f3)
# R1 fig
m = r1[r1.method.isin(list(METHODS) + ["B1_wrong_observer", "RS_tm"])]; fig, ax = plt.subplots(1, 2, figsize=(11, 4)); y = np.arange(len(m))
ax[0].barh(y, m.Rcc, xerr=[m.Rcc - m.Rcc_lo, m.Rcc_hi - m.Rcc], color=OI[0]); ax[0].axvline(0, color="k", lw=.8); ax[0].set_yticks(y, m.method); ax[0].set_xlabel("R_cc (held-out, chance-corrected)"); ax[0].set_title("Separation beyond random recolouring")
ax[1].barh(y, m.composite, xerr=[m.composite - m.comp_lo, m.comp_hi - m.composite], color=OI[1]); ax[1].set_yticks(y, m.method); ax[1].set_xlabel("composite pass rate"); ax[1].set_title("All constraints satisfied (cells)"); fig.suptitle(STATUS); save(fig, "fig_r1_metric")
# R2 fig + table
fig, axs = plt.subplots(1, 3, figsize=(15, 4.6))
for a, (an, lab) in zip(axs, (("kendall", "Kendall (rank preservation)"), ("ssim", "SSIM"), ("negdE", "- dE00 from original"))):
    p = par[par.axis == an].reset_index(drop=True)
    for i, r in p.iterrows(): a.errorbar(r.x, r.y_Rcc, xerr=[[r.x - r.x_lo], [r.x_hi - r.x]], yerr=[[r.y_Rcc - r.y_lo], [r.y_hi - r.y_Rcc]], fmt=MK[i % len(MK)], color=OI[i % len(OI)], ms=8, capsize=2, label=r.method + (" *" if r.on_front else ""))
    f = p[p.on_front].sort_values("x"); a.step(f.x, f.y_Rcc, where="post", color="grey", lw=1, ls="--"); a.set_xlabel(lab); a.set_ylabel("R_cc (held-out)")
axs[0].legend(fontsize=7, title="* = on Pareto front", ncol=1); fig.suptitle(f"{STATUS}: separation vs preservation, 95% scene-cluster CI"); save(fig, "fig_r2_pareto")
pt = par[par.axis == "kendall"][["method", "x", "y_Rcc", "on_front", "n_dominating", "P_dominated", "robustly_dominated", "robustly_nondominated"]]; tex(pt, "R2: Pareto summary on (Kendall, R\\_cc).", "r2_pareto", list(pt.columns), f3)
try:
    mt = pd.read_csv(DD / "R2_matched_PD.csv"); tex(mt[["sweep", "axis", "B1_x", "B1_Rcc", "curve_Rcc_at_B1x", "diff", "lo", "hi", "supported"]].rename(columns={"curve_Rcc_at_B1x": "curve_Rcc"}), "R2: B1 vs the strength sweeps of Kuhn08 and M\\&O10 at matched preservation.", "r2_matched", ["sweep", "axis", "B1_x", "B1_Rcc", "curve_Rcc", "diff", "lo", "hi", "supported"], {**f3, "B1_x": "{:.3f}", "B1_Rcc": "{:.3f}", "curve_Rcc": "{:.3f}"})
except Exception as e: print("matched table", e)
# R3
g = mx[mx.stratum == "PD"].pivot_table(index="optimised_under", columns="scored_under", values="Rcc"); fig, ax = plt.subplots(figsize=(6, 3.6)); im = ax.imshow(g.values, cmap="cividis", vmin=0, vmax=1); ax.set_xticks(range(g.shape[1]), g.columns, rotation=30); ax.set_yticks(range(g.shape[0]), g.index)
for i in range(g.shape[0]):
    for j in range(g.shape[1]): ax.text(j, i, f"{g.values[i, j]:.2f}", ha="center", va="center", color="w" if g.values[i, j] < .6 else "k")
ax.set_xlabel("scored under"); ax.set_ylabel("B1 optimised under"); ax.set_title(f"{STATUS}: R_cc, protan+deutan"); fig.colorbar(im); save(fig, "fig_r3_cross_sim")
for s_, gg in mx.groupby("stratum"): tex(gg.pivot_table(index="optimised_under", columns="scored_under", values="Rcc").reset_index(), f"R3: R\\_cc matrix, stratum {s_} (rows: optimised under, columns: scored under).", f"r3_matrix_{s_}", ["optimised_under"] + [c for c in gg.scored_under.unique()], {c: "{:.3f}" for c in gg.scored_under.unique()})
# R4 forest
c = con[con.metric == "sep"].reset_index(drop=True); fig, ax = plt.subplots(figsize=(7, 3.8)); y = np.arange(len(c))
ax.errorbar(c["diff"], y + .15, xerr=[c["diff"] - c.mm_lo, c.mm_hi - c["diff"]], fmt="o", color=OI[0], capsize=3, label="mixed model (scene random intercept)"); ax.errorbar(c["diff"], y - .15, xerr=[c["diff"] - c.cr_lo, c.cr_hi - c["diff"]], fmt="s", color=OI[1], capsize=3, label="cluster-robust OLS (CR1, t)")
ax.scatter(c.loso_min_lo, y, marker="|", color=OI[5], s=120, label="LOSO min CI lower"); ax.axvline(0, color="k", lw=.8); ax.set_yticks(y, c.contrast); ax.set_xlabel("B1 minus comparator, R_HO"); ax.legend(fontsize=7); ax.set_title(STATUS); save(fig, "fig_r4_contrasts")
cc = con.copy(); cc["mm_ci"] = cc.apply(lambda r: f"[{r.mm_lo:.3f},{r.mm_hi:.3f}]", axis=1); cc["cr_ci"] = cc.apply(lambda r: f"[{r.cr_lo:.3f},{r.cr_hi:.3f}]", axis=1)
tex(cc[["contrast", "metric", "n", "n_scenes", "diff", "mm_ci", "cr_ci", "mm_p_holm", "loso_survives", "supported"]], "R4: B1 minus comparator per metric (sep=R\\_HO, kend, ssim, comp), mixed model and cluster-robust CIs, leave-one-scene-out survival.", "r4_contrasts", ["contrast", "metric", "n", "n_scenes", "diff", "mm_ci", "cr_ci", "mm_p_holm", "loso_survives", "supported"], f3)
# R6
a = ab; fig, axs = plt.subplots(1, 4, figsize=(14, 3.6), sharey=True); y = np.arange(len(a))
for ax, (col, t) in zip(axs, (("Rcc", "R_cc (held-out)"), ("kendall", "Kendall"), ("ssim", "SSIM"), ("composite", "composite pass"))): ax.barh(y, a[col], color=OI[2]); ax.set_title(t, fontsize=9)
axs[0].set_yticks(y, a.arm); fig.suptitle(STATUS); save(fig, "fig_r6_ablation")
a2 = a.copy(); a2["Rcc_B1minus"] = a2.get("B1_minus_Rcc"); tex(a2[["arm", "Rcc", "kendall", "ssim", "tier1", "composite"] + [c for c in ("B1_minus_Rcc", "Rcc_lo", "Rcc_hi", "B1_minus_composite", "composite_lo", "composite_hi") if c in a2]], "R6: component table on the new primary metrics (differences are B1 minus arm).", "r6_ablation", ["arm", "Rcc", "kendall", "ssim", "tier1", "composite"] + [c for c in ("B1_minus_Rcc", "Rcc_lo", "Rcc_hi", "B1_minus_composite", "composite_lo", "composite_hi") if c in a2], {**f3, "B1_minus_Rcc": "{:.3f}", "B1_minus_composite": "{:.3f}"})
print("ok", label)
