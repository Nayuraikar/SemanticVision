"""Phase 8 figures (PDF + PNG, CVD-safe Okabe-Ito palette + distinct markers/line styles, never red/green alone) and IEEE-style LaTeX tables. Functions take DataFrames built by final.py."""
import pathlib, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
ROOT = pathlib.Path(__file__).resolve().parents[1]; FIG = ROOT / "eval_v2" / "results" / "figures"; TAB = ROOT / "eval_v2" / "results" / "tables"; FIG.mkdir(parents=True, exist_ok=True); TAB.mkdir(parents=True, exist_ok=True)
OI = ["#000000", "#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2", "#D55E00", "#CC79A7"]; MK = ["o", "s", "^", "D", "v", "P", "X", "*", "h", "<", ">", "p"]; LS = ["-", "--", "-.", ":"]
plt.rcParams.update({"font.size": 8, "axes.grid": True, "grid.alpha": 0.3, "figure.dpi": 120})
def save(fig, name): fig.tight_layout(); fig.savefig(FIG / f"{name}.pdf"); fig.savefig(FIG / f"{name}.png", dpi=200); plt.close(fig)
def col(i): return OI[i % len(OI)]
def heatmap(M, name, title=""):
    """M: conditions x metrics (means); column-normalised to [0,1] for colour, values annotated"""
    Z = (M - M.min()) / (M.max() - M.min()).replace(0, 1); fig, ax = plt.subplots(figsize=(1 + 0.8 * M.shape[1], 1 + 0.32 * M.shape[0])); im = ax.imshow(Z.values, cmap="cividis", aspect="auto")
    ax.set_xticks(range(M.shape[1])); ax.set_xticklabels(M.columns, rotation=45, ha="right"); ax.set_yticks(range(M.shape[0])); ax.set_yticklabels(M.index); ax.grid(False)
    for i in range(M.shape[0]):
        for j in range(M.shape[1]): ax.text(j, i, f"{M.values[i, j]:.2f}", ha="center", va="center", fontsize=6, color="white" if Z.values[i, j] < 0.6 else "black")
    ax.set_title(title); save(fig, name)
def lines(df, x, y, group, name, xlabel="", ylabel="", title="", err=None, order=None):
    fig, ax = plt.subplots(figsize=(4.2, 3)); gs = order or list(df[group].unique())
    for i, g in enumerate(gs):
        d = df[df[group] == g].sort_values(x)
        if d.empty: continue
        ax.errorbar(d[x], d[y], yerr=d[err] if err else None, color=col(i), marker=MK[i % len(MK)], ls=LS[i % 4], label=str(g), ms=4, lw=1.2, capsize=2)
    ax.set_xlabel(xlabel); ax.set_ylabel(ylabel); ax.set_title(title); ax.legend(fontsize=6, ncol=2); save(fig, name)
def bars_ci(d, name, xlabel="", title="", ref=0.0):
    """d: DataFrame with columns label, mean, lo, hi (horizontal bars with CI)"""
    d = d.reset_index(drop=True); fig, ax = plt.subplots(figsize=(4.5, 0.25 * len(d) + 1)); y = np.arange(len(d))
    ax.barh(y, d["mean"], color=[col(1) if m >= ref else col(5) for m in d["mean"]], xerr=[d["mean"] - d["lo"], d["hi"] - d["mean"]], capsize=2, ecolor="black"); ax.set_yticks(y); ax.set_yticklabels(d["label"]); ax.axvline(ref, color="black", lw=0.8)
    ax.set_xlabel(xlabel); ax.set_title(title); save(fig, name)
def scatter_pareto(df, x, y, label, name, xlabel="", ylabel="", title="", groups=None):
    """df: one row per condition per panel; groups: dict panel -> sub-DataFrame. Non-dominated points joined by a line"""
    G = groups or {"all": df}; fig, axs = plt.subplots(1, len(G), figsize=(3.4 * len(G), 3), squeeze=False)
    for ax, (k, d) in zip(axs[0], G.items()):
        for i, (_, r) in enumerate(d.iterrows()): ax.scatter(r[x], r[y], color=col(i), marker=MK[i % len(MK)], s=25, label=r[label])
        nd = d[[not ((d[x] >= r[x]) & (d[y] >= r[y]) & ((d[x] > r[x]) | (d[y] > r[y]))).any() for _, r in d.iterrows()]].sort_values(x); ax.plot(nd[x], nd[y], color="gray", lw=0.8, ls="--"); ax.set_title(f"{title} {k}"); ax.set_xlabel(xlabel); ax.set_ylabel(ylabel)
    axs[0][-1].legend(fontsize=5, ncol=2); save(fig, name)
def box(groups, name, ylabel="", title="", marks=None):
    fig, ax = plt.subplots(figsize=(4.5, 3)); ax.boxplot(list(groups.values()), labels=list(groups.keys()), showmeans=True); ax.set_ylabel(ylabel); ax.set_title(title); plt.setp(ax.get_xticklabels(), rotation=45, ha="right"); save(fig, name)
def panels(images, titles, name):
    """before/after panels: images list of (4 arrays A,B,C,D) per scene; titles per scene"""
    fig, axs = plt.subplots(len(images), 4, figsize=(8, 1.9 * len(images)), squeeze=False)
    for r, ims in enumerate(images):
        for c, im in enumerate(ims): axs[r][c].imshow(im); axs[r][c].axis("off"); axs[r][c].set_title(("A original", "B simulated original", "C simulated corrected", "D corrected")[c] if r == 0 else "", fontsize=6)
        axs[r][0].text(0, -0.04, titles[r], transform=axs[r][0].transAxes, fontsize=6, va="top")
    save(fig, name)
def latex(df, name, caption, label, fmt="{:.3f}"):
    """IEEE-style (booktabs) table"""
    cols = list(df.columns); head = " & ".join(str(c).replace("_", r"\_") for c in cols) + r" \\"
    rows = [" & ".join((fmt.format(v) if isinstance(v, (float, np.floating)) and np.isfinite(v) else ("n/a" if isinstance(v, (float, np.floating)) else str(v).replace("_", r"\_"))) for v in r) + r" \\" for r in df.itertuples(index=False)]
    s = "\\begin{table}[t]\n\\centering\n\\caption{" + caption + "}\n\\label{" + label + "}\n\\begin{tabular}{" + "l" + "r" * (len(cols) - 1) + "}\n\\toprule\n" + head + "\n\\midrule\n" + "\n".join(rows) + "\n\\bottomrule\n\\end{tabular}\n\\end{table}\n"
    (TAB / f"{name}.tex").write_text(s)

def make_all():
    """figures/tables from results/csv (called by report pipeline)"""
    C = ROOT / "eval_v2" / "results" / "csv"; t = pd.read_csv(C / "test_conditions.csv"); t = t[t.cond.isin(["C0", "C2", "C3", "C4", "C5", "C6_random", "B1", "B3", "B6", "X3", "X6"])]
    scatter_pareto(t, "R_M2", "F", "cond", "pareto_R_vs_SSIM", "robust rate (M2)", "SSIM(A,D)", "TEST")
    scatter_pareto(t, "R_M2", "kendall_sub", "cond", "pareto_R_vs_kendall", "robust rate (M2)", "Kendall (confusable subset)", "TEST")
    heatmap(t.set_index("cond")[["R_M1", "R_M2", "R_M3", "R_all", "kendall_sub", "F", "tier1_share", "unresolved_rate"]], "heatmap_test", "TEST condition means")
    a = pd.read_csv(C / "ablation_vs_full_J.csv"); bars_ci(pd.DataFrame(dict(label=a.b, mean=a["diff"], lo=a.ci_lo, hi=a.ci_hi)), "ablation_enhanced_dJ", "full minus ablation, J", "Enhanced ablations (port)")
    latex(t[["cond", "R_M2", "R_M3", "R_all", "kendall_sub", "F", "fid_scielab", "tier1_share"]].round(3), "test_conditions", "TEST condition means (simulation only).", "tab:test")
    v = pd.read_csv(ROOT / "eval_v2" / "results" / "verdicts_v2.csv")[["hypothesis", "verdict"]]; latex(v, "verdicts", "T1--T10 verdicts.", "tab:verdicts")
if __name__ == "__main__": make_all()
