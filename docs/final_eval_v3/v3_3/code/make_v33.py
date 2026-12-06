"""V3.3 tables (tables/*.tex) and figures (PDF+PNG, Okabe-Ito colour-blind-safe) from data/analysis. usage: make_v33.py"""
import sys, json, pathlib, numpy as np, pandas as pd, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
HERE = pathlib.Path(__file__).resolve().parent; D33 = HERE.parent; A = D33 / "data" / "analysis"; TB = D33 / "tables"; FG = D33 / "figures"; TB.mkdir(exist_ok=True); FG.mkdir(exist_ok=True)
OI = dict(orange="#E69F00", sky="#56B4E9", green="#009E73", yellow="#F0E442", blue="#0072B2", verm="#D55E00", pink="#CC79A7", black="#000000")
COL = {"random": OI["verm"], "B1": OI["blue"], "B3": OI["sky"], "B6": OI["green"], "Kuhn08": OI["orange"], "M&O10": OI["pink"], "Standard": "#777777", "Enhanced": OI["black"], "identity": "#BBBBBB", "hue_rot": OI["yellow"], "err_shift": "#999933"}
def tex(df, name, cap, fmt=None):
    cols = list(df.columns); fmt = fmt or {}; L = ["\\begin{tabular}{" + "l" * len(cols) + "}", "\\hline", " & ".join(c.replace("_", "\\_") for c in cols) + " \\\\", "\\hline"]
    for _, r in df.iterrows(): L.append(" & ".join((fmt.get(c, "{:.3f}").format(r[c]) if isinstance(r[c], (float, np.floating)) else str(r[c]).replace("_", "\\_").replace("&", "\\&")) for c in cols) + " \\\\")
    (TB / f"{name}.tex").write_text("% " + cap + "\n" + "\n".join(L + ["\\hline", "\\end{tabular}"]) + "\n")
def save(fig, name): fig.savefig(FG / f"{name}.pdf", bbox_inches="tight"); fig.savefig(FG / f"{name}.png", dpi=200, bbox_inches="tight"); plt.close(fig)
m = pd.read_csv(A / "n1_methods.csv"); au = pd.read_csv(A / "n1_auc.csv"); rk = pd.read_csv(A / "n1_ranks.csv"); tau = pd.read_csv(A / "n1_tau.csv")
mm = m[(m.sev == "all") & (m.stratum == "PD")]
for rg in ("HO", "in"):
    t = mm[mm.regime == rg][["method", "R", "R_lo", "R_hi", "mn", "me", "rcc", "comp", "kend", "ssim"]].round(3); tex(t, f"n1_methods_PD_{rg}", f"CONFIRMATORY-V3.3 N1, protan+deutan, regime {rg}")
tex(au[(au.sev == "all") & (au.stratum == "PD") & (au.regime == "HO")][["metric", "control", "auc", "lo", "hi"]], "n1_auc_PD_HO", "CONFIRMATORY-V3.3 N1 control AUC (B1 vs control, matched cells), protan+deutan held-out")
tex(rk[(rk.sev == "all") & (rk.regime.isin(["HO", "in", "HO_BRE", "HO_M2"]))][["stratum", "regime", "metric", "set", "rank_of_random", "n"]], "n1_ranks", "CONFIRMATORY-V3.3 N1: rank of random (1 = best)", {"rank_of_random": "{:d}", "n": "{:d}"} if False else None)
fig, ax = plt.subplots(1, 3, figsize=(13, 4))
for a_, (c, tt) in zip(ax, (("R", "R (share of pairs dE00>=12)"), ("me", "mean pair dE00"), ("comp", "composite pass rate"))):
    t = mm[mm.regime == "HO"].sort_values(c); a_.barh(t.method, t[c], color=[COL.get(x, "#888888") for x in t.method]); a_.set_title(tt + ", held-out", fontsize=9); a_.tick_params(labelsize=8)
fig.suptitle("N1 CONFIRMATORY-V3.3: protan+deutan, held-out simulators (S_BRE, S_VIE)", fontsize=9); save(fig, "fig_n1_methods")
p = pd.read_csv(A / "n2_points.csv"); hvd = pd.read_csv(A / "n2_hv.csv"); mt = pd.read_csv(A / "n2_matched.csv"); fr = pd.read_csv(A / "n2_front.csv")
tex(hvd.round(3), "n2_hypervolume", "CONFIRMATORY-V3.3 N2 hypervolume sweep vs published"); tex(mt.round(3), "n2_matched", "CONFIRMATORY-V3.3 N2 matched-preservation differences")
for g, rg in (("PD", "HO"), ("TRI", "HO_BRE"), ("TRI", "HO_M2")):
    q = p[(p.stratum == g) & (p.regime == rg)]
    if q.empty: continue
    fig, ax = plt.subplots(1, 3, figsize=(14, 4)); lab = {"kend": "Kendall", "ssim": "SSIM", "ndE": "-dE00 from original"}
    for a_, axn in zip(ax, ("kend", "ssim", "ndE")):
        z = q[q.axis == axn]; s = z[z.method.str.startswith("lam")]; s = s.set_index("method").loc[[f"lam{k}" for k in ["0", "0.25", "0.5", "1", "2", "4", "8", "16"]]]
        a_.plot(s.x, s.rcc, "-o", color=OI["blue"], label="B1 lam sweep", ms=4)
        for _, r in z[~z.method.str.startswith("lam")].iterrows(): a_.scatter(r.x, r.rcc, color=COL.get(r.method, "#888"), marker="s", s=28); a_.annotate(r.method, (r.x, r.rcc), fontsize=6)
        a_.annotate("lam=default", (s.loc["lam1"].x, s.loc["lam1"].rcc), fontsize=6, color=OI["blue"]); a_.set_xlabel(lab[axn]); a_.set_ylabel("R_cc"); a_.axhline(0, color="#bbb", lw=.5)
    fig.suptitle(f"N2 CONFIRMATORY-V3.3 ({g}, {rg})", fontsize=9); save(fig, f"fig_n2_{g}_{rg}")
mx = pd.read_csv(A / "n3_matrix.csv"); rt = pd.read_csv(A / "n3_ratios.csv"); pts = pd.read_csv(A / "n3_points.csv")
tex(rt.round(3), "n3_ratios", "CONFIRMATORY-V3.3 N3 off-diagonal transfer ratio"); tex(mx.round(3), "n3_matrix", "CONFIRMATORY-V3.3 N3 transfer matrix (R_cc)")
fig, ax = plt.subplots(1, 3, figsize=(14, 4.2))
for a_, k in zip(ax, ("protan", "deutan", "tritan")):
    q = mx[(mx.kind == k) & (mx.sev == 1.0)]; sims = [s for s in ["M1", "M2", "M3", "S_BRE", "S_VIE", "S_MAC"] if s in set(q.optimised_under)]; Z = np.full((len(sims), len(sims)), np.nan)
    for _, r in q.iterrows(): Z[sims.index(r.optimised_under), sims.index(r.scored_under)] = r.rcc
    im = a_.imshow(Z, cmap="cividis", vmin=-1, vmax=1); a_.set_xticks(range(len(sims))); a_.set_xticklabels(sims, rotation=45, fontsize=7); a_.set_yticks(range(len(sims))); a_.set_yticklabels(sims, fontsize=7); a_.set_title(f"{k} sev 1.0: R_cc (row=optimised, col=scored)", fontsize=8)
    for i in range(len(sims)):
        for j in range(len(sims)): a_.text(j, i, "" if np.isnan(Z[i, j]) else f"{Z[i, j]:.2f}", ha="center", va="center", fontsize=6, color="w")
save(fig, "fig_n3_matrix")
fig, a_ = plt.subplots(figsize=(5.5, 4.2)); mk = {"protan": "o", "deutan": "^", "tritan": "s"}; kc = {"protan": OI["sky"], "deutan": OI["green"], "tritan": OI["verm"]}
for k, g in pts.groupby("kind"): a_.scatter(g.dis_p, g.drop_p, marker=mk[k], color=kc[k], label=k, s=18, alpha=.8)
a_.set_xlabel("inter-simulator dE00 (A vs B)"); a_.set_ylabel("R_cc drop (B->B minus A->B)"); a_.legend(fontsize=8); a_.set_title("N3 CONFIRMATORY-V3.3", fontsize=9); save(fig, "fig_n3_disagreement")
print("made tables/figures")
