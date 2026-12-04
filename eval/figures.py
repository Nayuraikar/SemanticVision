"""Phase 7: figures (PDF+PNG, Okabe-Ito CVD-safe palette, marker/linestyle redundancy) and IEEE-style LaTeX tables."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from stats import *
FIG = RES / "figures"; TAB = RES / "tables"; FIG.mkdir(exist_ok=True, parents=True); TAB.mkdir(exist_ok=True, parents=True)
OI = {"C0_none": "#000000", "C1_cues_only": "#E69F00", "C2_standard_v2": "#56B4E9", "C3_enhanced": "#009E73", "C4_daltonise": "#CC79A7", "C5_unconstrained": "#D55E00", "C6_random_mean": "#0072B2"}
MK = {"C0_none": "o", "C1_cues_only": "s", "C2_standard_v2": "^", "C3_enhanced": "D", "C4_daltonise": "v", "C5_unconstrained": "P", "C6_random_mean": "X"}
SHORT = {"C0_none": "C0 none", "C1_cues_only": "C1 cues", "C2_standard_v2": "C2 Std v2", "C3_enhanced": "C3 Enhanced", "C4_daltonise": "C4 daltonise", "C5_unconstrained": "C5 uncons.", "C6_random_mean": "C6 random"}
CONDS = list(OI)
plt.rcParams.update({"font.size": 8, "axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 150})
def save(fig, name): fig.tight_layout(); fig.savefig(FIG / f"{name}.pdf"); fig.savefig(FIG / f"{name}.png", dpi=200); plt.close(fig)
def tex(df, name, caption, label, fmt="%.3f"):
    s = df.to_latex(index=False, float_format=lambda x: fmt % x, escape=True, column_format="l" + "r" * (df.shape[1] - 1), na_rep="--")
    s = s.replace("\\toprule", "\\toprule").replace("\\begin{tabular}", f"\\caption{{{caption}}}\\label{{{label}}}\n\\begin{{tabular}}", 1)
    (TAB / f"{name}.tex").write_text("\\begin{table}[t]\\centering\\footnotesize\n" + s + "\\end{table}\n")

def main():
    df = load(); d = with_c6_mean(df); d = d[(d.sev > 0) & ~d.cond.str.startswith("A")]; M2 = d[d.model == "M2"]
    comp = pd.read_csv(RES / "comparisons_all.csv") if (RES / "comparisons_all.csv").exists() else pd.DataFrame()
    # 1 heatmap
    cols = [c for c in ["robust", "sep_m", "nb_gain", "spearman", "stress", "ssim", "ms_ssim", "scielab", "de00_mean", "grad_corr", "tier1_changed", "nat_rate", "critical_acc", "lamp_de_mean", "J"] if c in M2]
    T = M2.groupby("cond")[cols].mean().reindex(CONDS); Z = T.copy()
    for c in cols:
        s = T[c].std(); Z[c] = ((T[c] - T[c].mean()) / s if s > 0 else 0) * (-1 if c in LOWER_BETTER else 1)
    fig, ax = plt.subplots(figsize=(8, 3.2)); im = ax.imshow(Z.values, cmap="cividis", aspect="auto", vmin=-2.5, vmax=2.5)
    ax.set_xticks(range(len(cols))); ax.set_xticklabels([c + (" ↓" if c in LOWER_BETTER else " ↑") for c in cols], rotation=45, ha="right"); ax.set_yticks(range(len(CONDS))); ax.set_yticklabels([SHORT[c] for c in CONDS])
    for i in range(len(CONDS)):
        for j, c in enumerate(cols): ax.text(j, i, "" if pd.isna(T.iloc[i, j]) else f"{T.iloc[i, j]:.2f}", ha="center", va="center", fontsize=6, color="white" if abs(Z.iloc[i, j]) > 1.2 else "black")
    fig.colorbar(im, label="z-score (oriented: higher = better)"); save(fig, "fig1_metric_heatmap"); T.to_csv(RES / "headline_means_M2.csv")
    tex(T.reset_index().rename(columns={"cond": "condition"}).round(3), "tab_condition_means", "Mean metrics per condition (all cells, severity 0.5--0.7, M2 observer)", "tab:means")
    # 2 pareto
    fig, axs = plt.subplots(1, 3, figsize=(8, 2.8), sharey=True)
    for ax, k in zip(axs, ["protan", "deutan", "tritan"]):
        g = M2[M2.kind == k].groupby("cond")[["ssim", "sep_m"]].mean().reindex(CONDS).dropna()
        for c, r in g.iterrows(): ax.scatter(r.ssim, r.sep_m, c=OI[c], marker=MK[c], s=40, label=SHORT[c], edgecolor="k", linewidth=0.4)
        pts = g.sort_values("ssim", ascending=False); best = -1; front = []
        for c, r in pts.iterrows():
            if r.sep_m > best: front.append((r.ssim, r.sep_m)); best = r.sep_m
        if front: ax.plot(*zip(*front), "k--", lw=0.8)
        ax.set_title(k); ax.set_xlabel("fidelity: SSIM(A,D) →")
    axs[0].set_ylabel("separated pairs (M2, dE00≥12) →"); axs[0].legend(fontsize=5, loc="lower left"); save(fig, "fig2_pareto")
    # 3 ablations
    abl = pd.read_csv(RES / "ablations.csv") if (RES / "ablations.csv").exists() else pd.DataFrame()
    if not abl.empty:
        a = abl[abl.metric == "J"]; fig, ax = plt.subplots(figsize=(5, 2.8)); y = np.arange(len(a))
        ax.barh(y, a["diff"], xerr=[a["diff"] - a.ci_lo, a.ci_hi - a["diff"]], color="#0072B2", edgecolor="k", hatch="//", capsize=2); ax.set_yticks(y); ax.set_yticklabels(a.b.str.replace("_", " ")); ax.axvline(0, c="k", lw=0.6)
        ax.set_xlabel("J(full port) − J(rule off), 95% scene-clustered CI"); save(fig, "fig3_ablations"); tex(abl[["metric", "b", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "holm_p"]].rename(columns={"b": "ablation"}), "tab_ablations", "Ablations: full eval-side port vs one rule off (M2; reimplemented, approximate)", "tab:abl", "%.4g")
    # 4 dev vs test
    if not comp.empty:
        g = comp[(comp.metric == "robust") & (comp.a == "C3_enhanced") & (comp.model == "M2") & comp.subset.isin(["dev", "test"])]
        if not g.empty:
            fig, ax = plt.subplots(figsize=(5, 2.8)); bs = ["C0_none", "C1_cues_only", "C2_standard_v2", "C4_daltonise"]; w = 0.35
            for si, (s, hat) in enumerate([("dev", "//"), ("test", "..")]):
                v = [g[(g.subset == s) & (g.b == b)] for b in bs]; xs = np.arange(len(bs)) + si * w
                ys = [r["diff"].iloc[0] if len(r) else np.nan for r in v]; lo = [r["diff"].iloc[0] - r.ci_lo.iloc[0] if len(r) else 0 for r in v]; hi = [r.ci_hi.iloc[0] - r["diff"].iloc[0] if len(r) else 0 for r in v]
                ax.bar(xs, ys, w, yerr=[lo, hi], hatch=hat, color=["#E69F00", "#009E73"][si], edgecolor="k", label=s, capsize=2)
            ax.set_xticks(np.arange(len(bs)) + w / 2); ax.set_xticklabels([SHORT[b] for b in bs]); ax.axhline(0, c="k", lw=0.6); ax.set_ylabel("C3 − baseline, robust rate"); ax.legend(); save(fig, "fig4_dev_vs_test")
    # 5 M1 vs M2
    fig, ax = plt.subplots(figsize=(4.2, 3.2)); g = d.pivot_table(index=["cell", "cond"], columns="model", values="sep_m").reset_index()
    for c in CONDS:
        x = g[g.cond == c]; ax.scatter(x.M1, x.M2, c=OI[c], marker=MK[c], s=12, alpha=0.6, label=SHORT[c])
    ax.plot([0, 1], [0, 1], "k:", lw=0.7); ax.set_xlabel("separated rate under M1 (corrector's simulator)"); ax.set_ylabel("under M2 (independent)"); ax.legend(fontsize=5); save(fig, "fig5_m1_vs_m2")
    # 6 population
    pr = RES / "population_rows.csv"
    if pr.exists() and len(pd.read_csv(pr)):
        p = pd.read_csv(pr).groupby(["obs", "cond"], as_index=False).sep.mean(); fig, ax = plt.subplots(figsize=(5, 2.8))
        for c in ["C0_none", "C2_standard_v2", "C3_enhanced"]:
            ax.hist(p[p.cond == c].sep, bins=20, range=(0, 1), histtype="step", lw=1.5, color=OI[c], ls={"C0_none": ":", "C2_standard_v2": "--", "C3_enhanced": "-"}[c], label=SHORT[c])
        ax.set_xlabel("separated rate per synthetic observer (true observer, held-out)"); ax.set_ylabel("observers"); ax.legend(); save(fig, "fig6_population")
    # 7 tasks
    tcols = [c for c in ["T1_red_green_acc", "T2_alarm_normal_acc", "T3_target_acc", "critical_acc"] if c in M2]
    if tcols:
        g = M2.groupby("cond")[tcols].mean().reindex(CONDS); fig, ax = plt.subplots(figsize=(6.5, 2.8)); w = 0.8 / len(tcols)
        for k, c in enumerate(tcols): ax.bar(np.arange(len(CONDS)) + k * w, g[c], w, label=c.replace("_acc", ""), hatch=["//", "..", "xx", ""][k], edgecolor="k", color=["#56B4E9", "#E69F00", "#009E73", "#CC79A7"][k])
        ax.set_xticks(np.arange(len(CONDS)) + 0.4 - w / 2); ax.set_xticklabels([SHORT[c] for c in CONDS], rotation=30, ha="right"); ax.set_ylabel("model-observer accuracy"); ax.axhline(0.5, c="k", lw=0.5, ls=":"); ax.legend(fontsize=6); save(fig, "fig7_task_accuracy")
    # 8 threshold sweep
    ts = pd.read_csv(RES / "threshold_sweep.csv") if (RES / "threshold_sweep.csv").exists() else pd.DataFrame()
    if not ts.empty:
        t = ts[ts.metric == "sep_m"]; fig, ax = plt.subplots(figsize=(4.5, 2.8))
        for c in CONDS:
            if c in t: ax.plot(t["T"], t[c], color=OI[c], marker=MK[c], ms=3, label=SHORT[c])
        ax.set_xlabel("separation threshold T (dE00)"); ax.set_ylabel("separated pairs (M2)"); ax.legend(fontsize=5); save(fig, "fig8_threshold_sweep")
    # 9 per-scene unresolved
    g = M2[M2.cond.isin(["C2_standard_v2", "C3_enhanced"])].groupby(["scene", "cond"])[["robust", "cue_assisted", "unresolved"]].mean().reset_index()
    if not g.empty:
        scs = sorted(g.scene.unique()); fig, ax = plt.subplots(figsize=(6, 2.8)); w = 0.38
        for si, c in enumerate(["C2_standard_v2", "C3_enhanced"]):
            x = np.arange(len(scs)) + si * w; q = g[g.cond == c].set_index("scene").reindex(scs); bot = np.zeros(len(scs))
            for col, hat, colr in (("robust", "", "#009E73"), ("cue_assisted", "//", "#E69F00"), ("unresolved", "xx", "#D55E00")):
                ax.bar(x, q[col].fillna(0), w, bottom=bot, hatch=hat, color=colr, edgecolor="k", linewidth=0.4, label=col if si == 0 else None); bot += q[col].fillna(0).values
        ax.set_xticks(np.arange(len(scs)) + w / 2); ax.set_xticklabels([s + "\n(left C2, right C3)" for s in scs], fontsize=6); ax.set_ylabel("share of confusable pairs"); ax.legend(fontsize=6); save(fig, "fig9_per_scene_unresolved")
    # tables
    if not comp.empty:
        c = comp[(comp.subset == "test") & (comp.model == "M2") & (comp.a == "C3_enhanced")][["metric", "b", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "wilcoxon_p", "holm_p", "rank_biserial"]].rename(columns={"b": "vs"})
        tex(c, "tab_comparisons_test", "C3 Enhanced vs each baseline, held-out scenes, M2 (Wilcoxon, Holm within family, scene-clustered bootstrap CI)", "tab:cmp", "%.3g")
    v = pd.read_csv(RES / "verdicts.csv") if (RES / "verdicts.csv").exists() else pd.DataFrame()
    if not v.empty: v2 = v.copy(); v2["evidence"] = v2.evidence.str.slice(0, 220); tex(v2, "tab_verdicts", "Hypothesis verdicts (decision rules fixed in the pre-registration)", "tab:verd")
if __name__ == "__main__": main()
