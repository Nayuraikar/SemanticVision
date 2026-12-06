"""Figures 1-11 (+ablation/sensitivity extras) from data/*.csv. Okabe-Ito colours, direct labels, one axis per panel. Source data of each figure saved to FIGURES/data/."""
import sys, pathlib, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
HERE = pathlib.Path(__file__).resolve().parent; D = HERE.parent / "data"; F = HERE.parent / "FIGURES"; (F / "data").mkdir(parents=True, exist_ok=True); sys.path.insert(0, str(HERE))
import build_results as B, stats_lib as SL
plt.rcParams.update({"font.size": 8, "axes.spines.top": False, "axes.spines.right": False, "axes.linewidth": .6, "figure.dpi": 150, "savefig.bbox": "tight", "axes.grid": True, "grid.alpha": .25, "grid.linewidth": .4})
COL = dict(identity="#888888", random="#000000", kuhn08="#E69F00", mo10="#56B4E9", error_shift="#F0E442", standard="#009E73", enhanced="#0072B2", b1="#D55E00", b6="#CC79A7")
LAB = dict(identity="Identity", random="Random", kuhn08="Kuhn08", mo10="M&O10", error_shift="Error-shift", standard="Standard", enhanced="Enhanced", b1="B1", b6="B6")
ORDER = B.ORDER; RES = pd.read_csv(D / "RESULTS_MASTER_P_R.csv"); P = RES[(RES.family == "P")]
def save(fig, name, data=None):
    fig.savefig(F / f"{name}.png", dpi=200); fig.savefig(F / f"{name}.pdf"); plt.close(fig)
    if data is not None: data.to_csv(F / "data" / f"{name}.csv", index=False)
def get(strat, metric, sev="all", fam="P"):
    x = RES[(RES.family == fam) & (RES.stratum == strat) & (RES.metric == metric) & (RES.severity.astype(str) == str(sev))].set_index("method"); return x.reindex(ORDER)
def bars(ax, x, title, ylabel, ylim=None):
    x = x[x['mean'].notna()]
    xs = np.arange(len(x)); ax.bar(xs, x["mean"], color=[COL[m] for m in x.index], width=.7, edgecolor="white", linewidth=.8)
    ax.errorbar(xs, x["mean"], yerr=[x["mean"] - x.ci_lo, x.ci_hi - x["mean"]], fmt="none", ecolor="#222", elinewidth=.8, capsize=2)
    ax.set_xticks(xs); ax.set_xticklabels([LAB[m] for m in x.index], rotation=40, ha="right"); ax.set_title(title, fontsize=8, loc="left"); ax.set_ylabel(ylabel)
    if ylim: ax.set_ylim(*ylim)
def box(ax, xy, w, h, txt, fc="#EEF3F8", ec="#33506B", fs=7):
    ax.add_patch(FancyBboxPatch(xy, w, h, boxstyle="round,pad=0.01,rounding_size=0.015", fc=fc, ec=ec, lw=.8)); ax.text(xy[0] + w / 2, xy[1] + h / 2, txt, ha="center", va="center", fontsize=fs, wrap=True)
def arrow(ax, a, b): ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=8, lw=.8, color="#33506B"))
# ---- Fig 1 architecture
fig, ax = plt.subplots(figsize=(7.2, 3.6)); ax.axis("off"); ax.set_xlim(0, 1); ax.set_ylim(0, 1)
box(ax, (.02, .62), .2, .3, "Scene source\n(Three.js / GLB scene,\nobject ids, materials,\nlighting)"); box(ax, (.28, .62), .2, .3, "Semantic extraction\nper-object id, class,\nTier-1 (safety) flag,\nnaturalness class"); box(ax, (.54, .62), .2, .3, "Observer model\nkind (protan/deutan/tritan)\n+ severity -> simulator\n(Machado M1)")
box(ax, (.78, .62), .2, .3, "Confusable-pair graph\nadjacent/near visible pairs,\ntypical dE2000 >= 10,\nsimulated dE2000 < 12")
box(ax, (.02, .2), .2, .3, "Colour assignment\nStandard / Enhanced (app)\nB1 greedy maximin\nB6 = B1 + L-BFGS-B", fc="#FBEFE6", ec="#8A4B1E"); box(ax, (.28, .2), .2, .3, "Hard constraints\nTier-1 unchanged, Oklab L cap,\nhue cap, naturalness,\ngamut", fc="#FBEFE6", ec="#8A4B1E")
box(ax, (.54, .2), .2, .3, "Validation\nrestore + report violating\nobjects (never relax)", fc="#FBEFE6", ec="#8A4B1E"); box(ax, (.78, .2), .2, .3, "Override output\nper-object albedo/emissive\n-> renderer applies,\nshading preserved", fc="#E9F5EF", ec="#1C6B4A")
for a, b in [((.22, .77), (.28, .77)), ((.48, .77), (.54, .77)), ((.74, .77), (.78, .77))]: arrow(ax, a, b)
arrow(ax, (.88, .62), (.12, .5)); arrow(ax, (.22, .35), (.28, .35)); arrow(ax, (.48, .35), (.54, .35)); arrow(ax, (.74, .35), (.78, .35))
ax.text(.5, .04, "Evaluation (offline, rendered captures): simulated held-out observers S_BRE / S_VIE; R, Kendall, SSIM, Tier-1, FCR, CVC", ha="center", fontsize=7, style="italic"); save(fig, "fig01_architecture")
# ---- Fig 2 pipeline
fig, ax = plt.subplots(figsize=(7.2, 2.3)); ax.axis("off"); ax.set_xlim(0, 1); ax.set_ylim(0, 1)
steps = ["Generated scene\n(GLB, seeded)", "Capture before/after\n+ id buffer (6 cams)", "D27 id-flip\nloader", "Object medians\nmedA", "Method -> medD\n(per object)", "Recolour image\n(keep shading)", "Simulators\nM1 M2 M3 S_*", "Metrics\n(pair, object, image)", "Scene-level\nstatistics"]
for i, s in enumerate(steps):
    x0 = .01 + i * .109; box(ax, (x0, .3), .1, .4, s, fs=5.5)
    if i: arrow(ax, (x0 - .009, .5), (x0, .5))
save(fig, "fig02_pipeline")
# ---- Fig 3 CVD simulation + correction methodology
fig, ax = plt.subplots(figsize=(7.2, 3.0)); ax.axis("off"); ax.set_xlim(0, 1); ax.set_ylim(0, 1)
box(ax, (.02, .55), .22, .38, "Original colour c (linear sRGB)\n-> Oklab (L, C, h)", fs=7); box(ax, (.3, .55), .26, .38, "Candidate grid (B1)\nL +/- DL=0.25 (nL=6)\nh +/- 90 deg (nH=6)\nchroma x {1, 1.27}\n-> repair to constraints", fs=7)
box(ax, (.62, .55), .36, .38, "Score under assumed observer M1:\nworst = min_j min(dE00(sim(cand), sim(c_j)), cap=21)\nchoose argmax[ worst - lam * ||Oklab(cand) - Oklab(c0)|| ], lam = 26.1\n2 passes, degree order", fs=6.5)
box(ax, (.02, .08), .46, .32, "Held-out scoring (never used for optimisation)\nS_BRE (Brettel/Stockman-Sharpe), S_VIE (Vienot)\nR = share of pairs with simulated dE2000 >= 12", fc="#E9F5EF", ec="#1C6B4A", fs=7)
box(ax, (.54, .08), .44, .32, "B6 refinement: L-BFGS-B from the B1 solution\n(fidelity + relationship terms, box 0.33)\nStandard/Enhanced: app corrector (captured)", fc="#FBEFE6", ec="#8A4B1E", fs=7)
arrow(ax, (.24, .74), (.3, .74)); arrow(ax, (.56, .74), (.62, .74)); arrow(ax, (.8, .55), (.78, .4)); arrow(ax, (.3, .55), (.3, .4)); save(fig, "fig03_cvd_correction_method")
# ---- Fig 4 main comparison
fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.8)); a = get("PD", "R_HO"); t = get("TRI", "R_S_BRE")
bars(axs[0], a, "Protan+deutan, held-out simulators (S_BRE, S_VIE)", "Separation R (share of pairs dE2000 >= 12)", (0, 1.05)); bars(axs[1], t, "Tritan, held-out simulator S_BRE", "Separation R", (0, 1.05)); fig.suptitle("Scene-level mean, 95% bootstrap CI over 6 scenes (v3.3, g28-g33); error-bar = CI", fontsize=7, y=1.02)
save(fig, "fig04_main_comparison", pd.concat([a.assign(panel="PD R_HO"), t.assign(panel="TRI R_S_BRE")]).reset_index())
# ---- Fig 5 per-type
cf = B.cellframe("P"); cf = cf[cf.method.isin(ORDER)]; rows = []
for kind, met in (("protan", "R_HO"), ("deutan", "R_HO"), ("tritan", "R_S_BRE")):
    st = cf[cf.kind == kind].groupby(["method", "scene"])[met].mean()
    for m in ORDER:
        if m not in st.index.get_level_values(0): continue
        v = st.loc[m].values; lo, hi = SL.boot_ci(v); rows.append(dict(kind=kind, method=m, mean=v.mean(), ci_lo=lo, ci_hi=hi, n_scenes=len(v)))
K = pd.DataFrame(rows); fig, axs = plt.subplots(1, 3, figsize=(7.2, 2.6), sharey=True)
for ax, kind in zip(axs, ("protan", "deutan", "tritan")): bars(ax, K[K.kind == kind].set_index("method"), kind, "Separation R" if kind == "protan" else "", (0, 1.05))
save(fig, "fig05_per_cvd_type", K)
# ---- Fig 6 severity
fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.6), sharey=True); rows = []
for ax, (strat, met) in zip(axs, (("PD", "R_HO"), ("TRI", "R_S_BRE"))):
    for m in ORDER:
        if m == 'error_shift' and strat == 'TRI': continue
        y = [RES[(RES.family == "P") & (RES.stratum == strat) & (RES.metric == met) & (RES.method == m) & np.isclose(pd.to_numeric(RES.severity, errors="coerce"), s)].iloc[0] for s in (0.4, 0.7, 1.0)]
        ax.plot([0.4, 0.7, 1.0], [r["mean"] for r in y], "-o", color=COL[m], ms=3, lw=1.2); ax.text(1.02, y[-1]["mean"], LAB[m], fontsize=6, color="#222", va="center")
        rows += [dict(stratum=strat, method=m, severity=s, mean=r["mean"], ci_lo=r["ci_lo"], ci_hi=r["ci_hi"]) for s, r in zip((0.4, 0.7, 1.0), y)]
    ax.set_xlim(.38, 1.2); ax.set_xlabel("CVD severity"); ax.set_title("Protan+deutan" if strat == "PD" else "Tritan", fontsize=8, loc="left")
axs[0].set_ylabel("Separation R (held-out)"); save(fig, "fig06_severity_sensitivity", pd.DataFrame(rows))
# ---- Fig 8 preservation vs improvement
fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.0)); rows = []
for ax, (xm, xl) in zip(axs, (("kendall_sub", "Relationship preservation (Kendall tau, higher = better)"), ("de_orig_all", "Colour distortion (mean dE2000 vs original, lower = better)"))):
    for m in ORDER:
        r = P[(P.stratum == "PD") & (P.severity.astype(str) == "all") & (P.method == m)].set_index("metric"); x, y = r.loc[xm], r.loc["R_HO"]
        ax.errorbar(x["mean"], y["mean"], xerr=[[x["mean"] - x.ci_lo], [x.ci_hi - x["mean"]]], yerr=[[y["mean"] - y.ci_lo], [y.ci_hi - y["mean"]]], fmt="o", color=COL[m], ms=5, elinewidth=.6, mec="white"); ax.annotate(LAB[m], (x["mean"], y["mean"]), xytext=(4, 3), textcoords="offset points", fontsize=6)
        rows.append(dict(method=m, x_metric=xm, x=x["mean"], x_lo=x.ci_lo, x_hi=x.ci_hi, R_HO=y["mean"], R_lo=y.ci_lo, R_hi=y.ci_hi))
    ax.set_xlabel(xl, fontsize=7); ax.set_ylabel("Separation R_HO (protan+deutan)")
save(fig, "fig08_preservation_vs_improvement", pd.DataFrame(rows))
# ---- Fig 9 false correction + selectivity
O = pd.read_csv(D / "RESULTS_OBJECTLEVEL.csv"); fig, axs = plt.subplots(1, 3, figsize=(7.2, 2.7)); rows = []
for ax, (met, ttl) in zip(axs, (("FCR2", "False-correction rate (> 2 dE2000)"), ("FCR5", "False-correction rate (> 5 dE2000)"), ("selectivity", "Selectivity (share of movement on confusable objects)"))):
    x = O[(O.stratum == "PD") & (O.metric == met)].set_index("method").reindex([m for m in ORDER if m != "identity"]); bars(ax, x, ttl, "", None); rows.append(x.reset_index().assign(metric=met))
save(fig, "fig09_false_correction", pd.concat(rows))
# ---- Fig 10 robustness across scenes
ps = pd.read_csv(D / "sens_per_scene_PD.csv"); h = ps.pivot(index="method", columns="scene", values="R_HO").reindex(ORDER); fig, ax = plt.subplots(figsize=(5.2, 3.0)); im = ax.imshow(h.values, vmin=0, vmax=1, cmap="Blues", aspect="auto")
ax.set_xticks(range(h.shape[1])); ax.set_xticklabels([f"{c}\n{ps[ps.scene == c].theme.iloc[0]}" for c in h.columns], fontsize=6); ax.set_yticks(range(len(h))); ax.set_yticklabels([LAB[m] for m in h.index]); ax.grid(False)
for i in range(h.shape[0]):
    for j in range(h.shape[1]): ax.text(j, i, f"{h.values[i, j]:.2f}", ha="center", va="center", fontsize=6, color="white" if h.values[i, j] > .6 else "black")
fig.colorbar(im, label="R_HO"); ax.set_title("Per-scene separation, protan+deutan (6 independent scenes)", fontsize=8, loc="left"); save(fig, "fig10_robustness_scenes", h.reset_index())
# ---- Fig 11 runtime
if (D / "timing.csv").exists():
    T = pd.read_csv(D / "timing.csv"); fig, axs = plt.subplots(1, 2, figsize=(7.2, 2.7)); g = T.groupby("method").seconds; mm = g.median().sort_values(); axs[0].barh(range(len(mm)), mm.values * 1000, color="#0072B2"); axs[0].set_yticks(range(len(mm))); axs[0].set_yticklabels(mm.index); axs[0].set_xscale("log"); axs[0].set_xlabel("median time per view (ms, log)")
    for m in ("B1", "B6"):
        x = T[T.method == m]; axs[1].scatter(x.n_pairs, x.seconds * 1000, s=8, color=COL[m.lower()], label=m)
    axs[1].set_xlabel("confusable pairs in view"); axs[1].set_ylabel("ms"); axs[1].legend(frameon=False); save(fig, "fig11_runtime", T)
# ---- Fig 7 ablations (+ relative)
if (D / "ABLATION_RESULTS.csv").exists():
    A = pd.read_csv(D / "ABLATION_RESULTS.csv")
    for fam, tag in (("B1 real-implementation ablation", "b1"), ("Enhanced port ablation (eval-side re-implementation)", "port")):
        x = A[(A.family == fam) & (A.stratum == "PD") & (A.severity.astype(str) == "all") & (A.metric == "R_HO")].dropna(subset=['mean'])
        if not len(x): continue
        x = x.sort_values("diff_vs_full"); fig, axs = plt.subplots(1, 2, figsize=(7.2, 0.28 * len(x) + 1.2), sharey=True); y = np.arange(len(x))
        axs[0].barh(y, x["mean"], color=["#D55E00" if v == x.ref.iloc[0] else "#56B4E9" for v in x.variant]); axs[0].errorbar(x["mean"], y, xerr=[x["mean"] - x.ci_lo, x.ci_hi - x["mean"]], fmt="none", ecolor="#222", elinewidth=.7, capsize=1.5)
        axs[0].set_yticks(y); axs[0].set_yticklabels(x.variant, fontsize=6); axs[0].set_xlabel("R_HO (protan+deutan), 95% CI over scenes")
        axs[1].barh(y, x.rel_change_pct, color="#009E73"); axs[1].axvline(0, color="#222", lw=.6); axs[1].set_xlabel("relative change vs full (%)"); fig.suptitle(fam, fontsize=8, x=.02, ha="left")
        save(fig, f"fig07_ablation_{tag}", x)
        # contribution: three metrics, difference vs full
        y2 = A[(A.family == fam) & (A.stratum == "PD") & (A.severity.astype(str) == "all") & A.metric.isin(["R_HO", "kendall_sub", "F", "tier1_any"])]; pv = y2.pivot(index="variant", columns="metric", values="diff_vs_full")
        fig, ax = plt.subplots(figsize=(5.2, 0.26 * len(pv) + 1)); im = ax.imshow(pv.values, cmap="RdBu_r", vmin=-np.nanmax(np.abs(pv.values)), vmax=np.nanmax(np.abs(pv.values)), aspect="auto"); ax.grid(False)
        ax.set_xticks(range(pv.shape[1])); ax.set_xticklabels(pv.columns, fontsize=7); ax.set_yticks(range(len(pv))); ax.set_yticklabels(pv.index, fontsize=6)
        for i in range(pv.shape[0]):
            for j in range(pv.shape[1]): ax.text(j, i, f"{pv.values[i, j]:+.3f}", ha="center", va="center", fontsize=5.5)
        ax.set_title("Component contribution: variant minus full (zero = no effect)", fontsize=7, loc="left"); save(fig, f"fig07b_contribution_{tag}", pv.reset_index())
# ---- sensitivity extras
Sx = pd.read_csv(D / "sens_b1_variants_v33.csv"); lam = Sx[(Sx.stratum == "PD") & Sx.variant.str.match(r"^B1(_lam.*)?$")].copy(); lam["lam_x"] = lam.variant.map(lambda v: 1.0 if v == "B1" else float(v.replace("B1_lam", "")))
fig, ax = plt.subplots(1, 3, figsize=(7.2, 2.4)); 
for a_, met in zip(ax, ("R_HO", "kendall_sub", "de_orig_all")):
    z = lam[lam.metric == met].sort_values("lam_x"); xs = np.arange(len(z)); a_.plot(xs, z["mean"], "-o", color="#D55E00", ms=3); a_.fill_between(xs, z.ci_lo, z.ci_hi, color="#D55E00", alpha=.15); a_.set_xticks(xs); a_.set_xticklabels([f"{v:g}x" for v in z.lam_x], fontsize=6); a_.set_title(met, fontsize=8, loc="left"); a_.set_xlabel("displacement cost lam (x default)")
save(fig, "figS1_budget_sensitivity_lam", lam)
Th = pd.read_csv(D / "sens_threshold.csv"); fig, ax = plt.subplots(figsize=(4.6, 2.8))
for m in ORDER:
    z = Th[(Th.stratum == "PD") & (Th.method == m)].sort_values("T"); ax.plot(z["T"], z["mean"], "-o", ms=2.5, color=COL[m]); ax.text(z["T"].iloc[-1] + .3, z["mean"].iloc[-1], LAB[m], fontsize=6, va="center")
ax.set_xlabel("scoring threshold T (dE2000), simulator M2"); ax.set_ylabel("R"); ax.set_xlim(5, 24); save(fig, "figS2_threshold_sensitivity", Th[Th.stratum == "PD"])
Si = pd.read_csv(D / "sens_simulator.csv"); h = Si[Si.stratum == "PD"].pivot(index="method", columns="metric", values="mean").reindex(ORDER); fig, ax = plt.subplots(figsize=(4.6, 2.8)); im = ax.imshow(h.values, vmin=0, vmax=1, cmap="Blues", aspect="auto"); ax.grid(False)
ax.set_xticks(range(h.shape[1])); ax.set_xticklabels([c.replace("R_", "") for c in h.columns], fontsize=7); ax.set_yticks(range(len(h))); ax.set_yticklabels([LAB[m] for m in h.index])
for i in range(h.shape[0]):
    for j in range(h.shape[1]): ax.text(j, i, f"{h.values[i, j]:.2f}", ha="center", va="center", fontsize=6, color="white" if h.values[i, j] > .6 else "black")
fig.colorbar(im); ax.set_title("R under each simulator (protan+deutan); M1 = B1/B6 optimiser model", fontsize=7, loc="left"); save(fig, "figS3_simulator_sensitivity", h.reset_index())
print("figures done", sorted(p.name for p in F.glob("*.png")))
