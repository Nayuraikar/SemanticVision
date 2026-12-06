"""Phase F: tables (booktabs .tex) and figures (PDF + PNG, Okabe-Ito colour-blind-safe) from the data/*.csv produced by the analysis scripts. usage: make_paper.py"""
import sys, pathlib, numpy as np, pandas as pd, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import stats_v3 as ST
D = HERE.parent; T = D / "tables"; F = D / "figures"; T.mkdir(exist_ok=True); F.mkdir(exist_ok=True)
OI = dict(blue="#0072B2", orange="#E69F00", green="#009E73", verm="#D55E00", sky="#56B4E9", pink="#CC79A7", yellow="#F0E442", black="#000000")
plt.rcParams.update({"font.size": 9, "axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 150})
def save(fig, name): fig.tight_layout(); fig.savefig(F / f"{name}.pdf"); fig.savefig(F / f"{name}.png", dpi=200); plt.close(fig)
def fmtci(r): return f"{r['diff']:+.3f} [{r['ci_lo']:+.3f}, {r['ci_hi']:+.3f}]"
def tex(df, name, cap, lab, cols, status, fmt=None): (T / f"{name}.tex").write_text(ST.latex_table(df, cap, lab, cols, fmt or {}, status))
# --- tables
v = pd.read_csv(D / "data/v3x_vs_B1.csv"); v["diff_ci"] = v.apply(fmtci, axis=1); v["arm"] = v.cond_a
tex(v[v.metric.isin(["R_all", "R_S_BRE"])], "v3x_vs_B1", r"Optimiser, distance-metric, simulation-model and baseline arms versus full B1 (arm $-$ B1; negative means B1 is better). 95\% cluster bootstrap over scenes, Holm over 11 arms per metric.", "tab:v3x", ["label", "metric", "arm", "n", "diff_ci", "p_holm", "cliff"], "EXPLORATORY-V3.1", dict(p_holm="{:.3g}", cliff="{:.2f}"))
c = pd.read_csv(D / "data/V2_controls.csv"); c["diff_ci"] = c.apply(fmtci, axis=1); c["dz"] = c.dz
tex(c, "V2_controls", r"V2 metric validity: positive control (B1), negative controls (random recolouring, wrong-observer B1) and identity. $d_z$ = paired Cohen's effect size; Holm over 20 tests.", "tab:v2", ["label", "metric", "check", "n", "diff_ci", "p_holm", "dz"], "EXPLORATORY-V3.1", dict(p_holm="{:.3g}", dz="{:.2f}"))
m = pd.read_csv(D / "data/V3_matched.csv"); tex(m, "V3_matched", r"V3 observer-model robustness: B1 solved at the true severity versus identity under the held-out Brettel simulator (mean over cells, $n$ cells with confusable pairs).", "tab:v3", ["kind", "sev", "n", "R_B1", "R_C0", "RS_B1", "RS_C0", "pass"], "EXPLORATORY-V3.1", dict(R_B1="{:.3f}", R_C0="{:.3f}", RS_B1="{:.3f}", RS_C0="{:.3f}"))
p = pd.read_csv(D / "data/pagp_cpu_v3_analysis.csv"); q = p[p.workload.isin(["night_all", "day_all", "syn_large", "night_b27", "day_b6"])].copy()
q["p50_ci"] = q.apply(lambda r: f"{r.p50_us:.1f} [{r.p50_lo:.1f}, {r.p50_hi:.1f}]", axis=1); q["speedup_ci"] = q.apply(lambda r: f"{r.speedup_vs_seq:.2f} [{r.sp_lo:.2f}, {r.sp_hi:.2f}]", axis=1)
tex(q[q.config.isin(["seq", "seq-novec", "neon", "omp2-static", "omp4-static", "omp8-static", "omp10-guided"])], "pagp_cpu", r"PAGP CPU backends, median latency in $\mu$s with bootstrap 95\% CI, speedup over sequential with CI, p95 and p99; single machine (Apple M1, 4P+4E cores, fanless).", "tab:pagp", ["workload", "config", "threads", "n", "p50_ci", "p95_us", "p99_us", "speedup_ci"], "CONFIRMATORY-V3.1", dict(p95_us="{:.1f}", p99_us="{:.1f}"))
rw = pd.DataFrame([
 ["Kuhn et al. 2008", "own dichromat plane (as read)", "mass-spring", "no", "no", "dichromat only", "n/v", "n/v"],
 ["Machado \\& Oliveira 2010", "dichromat plane", "eigenvector projection", "no", "yes (sense continuity)", "dichromat only", "n/v (real-time in title)", "n/v"],
 ["Rasche et al. 2005", "n/v", "constrained optimisation", "no", "no", "dichromat", "n/v", "n/v"],
 ["Huang et al. 2007", "Brettel", "Lagrange / CIELAB", "no", "no", "prot./deut.", "n/v", "n/v"],
 ["Error-shift daltonise", "LMS plane", "closed form", "no", "no", "prot./deut.", "per-pixel (trivial)", "many (not cited)"],
 ["Swin 2023 (as found)", "n/v", "trained network", "no", "no", "n/v", "GPU", "yes (no licence)"],
 ["InnoColor (as found)", "n/v", "distilled network", "no", "n/v", "n/v", "on-device", "yes (MIT)"],
 ["Hue4U 2025", "Machado", "daltonise matrix", "no", "no", "severity-adaptive", "GPU shader", "not found"],
 ["SemanticVision B1 + PAGP", "Machado (+Brettel, Vienot held-out)", "greedy + maximin palette", "SH-L2, shadows, CAT16", "event-driven + EMA", "kind + severity, calibrated", "NEON, OpenMP, Metal", "yes (this repository)"]],
 columns=["method", "simulation", "optimiser", "lighting", "temporal", "observer-aware", "parallel", "code available"])
tex(rw, "related_work", r"Related-work comparison. n/v = not verified in this study (RELATED\_WORK.md lists what was read and what was not).", "tab:related", list(rw.columns), "NOT-A-RESULT")
# --- figures
cc = pd.read_csv(D / "data/conf_conditions.csv").sort_values("R_all"); fig, ax = plt.subplots(figsize=(6, 4)); y = np.arange(len(cc)); ax.barh(y - .2, cc.R_all, .4, color=OI["blue"], label="R_all (includes M1)"); ax.barh(y + .2, cc.R_all_S_BRE, .4, color=OI["orange"], label="R under Brettel (held-out)")
ax.set_yticks(y); ax.set_yticklabels(cc.cond); ax.set_xlabel("fraction of confusable pairs resolved"); ax.legend(frameon=False, loc="lower right"); save(fig, "fig1_conditions")
vr = v[v.metric == "R_all"].sort_values("diff"); fig, ax = plt.subplots(figsize=(6, 3.8)); y = np.arange(len(vr)); ax.errorbar(vr["diff"], y, xerr=[vr["diff"] - vr.ci_lo, vr.ci_hi - vr["diff"]], fmt="o", color=OI["blue"], capsize=2); ax.axvline(0, color="k", lw=.8)
ax.set_yticks(y); ax.set_yticklabels(vr.cond_a); ax.set_xlabel("R_all: arm minus full B1 (95% CI)"); save(fig, "fig2_arms_vs_B1")
mx = pd.read_csv(D / "data/V3_mismatch.csv"); fig, axs = plt.subplots(1, 3, figsize=(8, 2.8), sharey=True)
for a, (k, g) in zip(axs, mx.groupby("kind")): g = g.set_index("solve").drop(columns="kind"); im = a.imshow(g.values, vmin=0, vmax=1, cmap="cividis", origin="lower"); a.set_xticks(range(5)); a.set_xticklabels(g.columns.astype(float)); a.set_yticks(range(5)); a.set_yticklabels(g.index); a.set_title(k); a.set_xlabel("true severity")
axs[0].set_ylabel("severity solved for"); fig.colorbar(im, ax=axs, label="mean R_all", shrink=.8); save(fig, "fig3_mismatch")
fig, ax = plt.subplots(figsize=(5, 3.4))
for w, col in (("night_all", OI["blue"]), ("syn_large", OI["orange"]), ("day_all", OI["green"])):
    s = p[(p.workload == w) & p.config.str.match(r"omp\d+-static")].sort_values("threads"); ax.errorbar(s.threads, s.speedup_vs_seq, yerr=[s.speedup_vs_seq - s.sp_lo, s.sp_hi - s.speedup_vs_seq], marker="o", color=col, capsize=2, label=w)
ax.plot([1, 4], [1, 4], "k--", lw=.7, label="ideal (to 4 threads)"); ax.set_xlabel("OpenMP threads"); ax.set_ylabel("speedup over sequential"); ax.legend(frameon=False); save(fig, "fig4_pagp_scaling")
b = pd.read_csv(D / "data/bench_contrasts.csv"); k = b[b.experiment == "k3_ablation"]; fig, ax = plt.subplots(figsize=(5.5, 2.8)); y = np.arange(len(k)); ax.errorbar(k["diff"], y, xerr=[k["diff"] - k.ci_lo, k.ci_hi - k["diff"]], fmt="o", color=OI["verm"], capsize=2); ax.axvline(0, color="k", lw=.8); ax.set_yticks(y); ax.set_yticklabels(k.component); ax.set_xlabel("F1 difference (12 seeds, 95% CI)"); save(fig, "fig5_lighting_ablation")
print("tables:", sorted(x.name for x in T.glob("*.tex"))); print("figures:", sorted(x.name for x in F.glob("*")))
