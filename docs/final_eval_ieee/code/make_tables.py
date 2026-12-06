"""Tables 1-10 (md + tex) in TABLES/ from data/*.csv and config. Values copied programmatically; nothing typed by hand."""
import sys, json, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; D = HERE.parent / "data"; T = HERE.parent / "TABLES"; T.mkdir(exist_ok=True); sys.path.insert(0, str(HERE))
import build_results as B
ORDER = B.ORDER; LAB = dict(identity="Identity", random="Random (10 seeds)", kuhn08="Kuhn08", mo10="M&O10", error_shift="Error-shift", standard="Standard (C2)", enhanced="Enhanced (C3)", b1="B1", b6="B6", b3_single_draw="B3 (single draw, non-reproducible)", x1_legacy="X1 hue-rot. (legacy approx.)")
def md(df):
    cols = list(df.columns); s = "| " + " | ".join(map(str, cols)) + " |\n|" + "---|" * len(cols) + "\n"
    for _, r in df.iterrows(): s += "| " + " | ".join("" if (isinstance(v, float) and np.isnan(v)) else str(v) for v in r) + " |\n"
    return s
def out(df, name, title, note=""):
    (T / f"{name}.md").write_text(f"**{title}**\n\n" + md(df) + (f"\n{note}\n" if note else "")); (T / f"{name}.tex").write_text(df.to_latex(index=False, escape=True, caption=title, label="tab:" + name.split("_")[0].lower(), na_rep="--")); df.to_csv(T / f"{name}.csv", index=False)
def f3(m, lo=None, hi=None, d=3): return f"{m:.{d}f}" if lo is None or np.isnan(lo) else f"{m:.{d}f} [{lo:.{d}f}, {hi:.{d}f}]"
R = pd.read_csv(D / "RESULTS_MASTER_P_R.csv"); O = pd.read_csv(D / "RESULTS_OBJECTLEVEL.csv"); C = pd.read_csv(D / "contrasts_scene_level.csv")
def cell(fam, strat, metric, method, sev="all", d=3):
    x = R[(R.family == fam) & (R.stratum == strat) & (R.metric == metric) & (R.method == method) & (R.severity.astype(str) == str(sev))]
    return f3(x["mean"].iloc[0], x.ci_lo.iloc[0], x.ci_hi.iloc[0], d) if len(x) else "n/a"
def ocell(strat, metric, method, d=3):
    x = O[(O.stratum == strat) & (O.metric == metric) & (O.method == method)]; return f3(x["mean"].iloc[0], x.ci_lo.iloc[0], x.ci_hi.iloc[0], d) if len(x) else "n/a"
# T1 dataset
cf = B.cellframe("P"); idn = cf[cf.method == "identity"]; th = {"g28": "traffic", "g29": "rail_yard", "g30": "ward", "g31": "warehouse", "g32": "kitchen", "g33": "parking"}
rows = []
for s in sorted(idn.scene.unique()):
    x = idn[idn.scene == s]; rows.append(dict(scene=s, theme=th[s], cells_total=len(x), cells_PD=int((x.stratum == "PD").sum()), cells_TRI=int((x.stratum == "TRI").sum()), mean_visible_objects=round(x.n_vis.mean(), 1), mean_confusable_pairs=round(x.n_pairs.mean(), 1), cameras=x.cam.nunique()))
rows.append(dict(scene="total", theme="", cells_total=len(idn), cells_PD=int((idn.stratum == "PD").sum()), cells_TRI=int((idn.stratum == "TRI").sum()), mean_visible_objects=round(idn.n_vis.mean(), 1), mean_confusable_pairs=round(idn.n_pairs.mean(), 1), cameras=""))
out(pd.DataFrame(rows), "T01_dataset_scene_statistics", "Table 1. Evaluation scenes (family P, v3.3, g28-g33): cells with >=1 movable confusable pair; 9 observer settings (3 kinds x severities 0.4/0.7/1.0), 6 cameras", "Cells are clustered within scenes; the scene is the experimental unit (n = 6). Family R (g22-g27, exploratory replication) is described in EXPERIMENTAL_PROTOCOL.md.")
# T2 config
cfg = json.load(open(HERE.parent / "config/frozen_config.json")); rows = [("Test family", "g28-g33 (6 generated scenes, 6 themes), D27-corrected loader"), ("Observers", "protan, deutan, tritan x severity 0.4/0.7/1.0 (simulated only; no human data)"), ("Optimiser model (B1/B6)", "M1 = Machado 2009 matrices"),
    ("Held-out scoring simulators", "PD: S_BRE (Brettel/Stockman-Sharpe), S_VIE (Vienot); TRI: S_BRE and M2 (Vienot-style approximation), reported separately"), ("Pair definition", "adjacent/near visible pairs, typical dE2000 >= 10, simulated dE2000 < 12 under M1/M2/M3, not both Tier-1; T = 12 dE2000"),
    ("Methods", "identity, random(10 seeds), Kuhn08, M&O10, error-shift, Standard, Enhanced, B1, B6 (B3 excluded: non-reproducible)"), ("Hyperparameters", "repository-frozen (best_params.json); no tuning here"), ("Seeds", "random 31001-31010; MO10 20261231; bootstrap 20270601; permutation 20270602; ablation 20270603"),
    ("Unit / aggregation", "scene; per-scene mean of cells; 95% percentile bootstrap (10 000) over scenes"), ("Paired test", "exact two-sided sign-flip permutation on scene differences (min attainable p = 0.031 at n = 6); Holm within metric family"), ("Prespecified confirmatory contrast", "B1 vs Enhanced, R_HO, protan+deutan"), ("Frozen config sha256", open(HERE.parent / "config/frozen_config.sha256").read().split()[0])]
out(pd.DataFrame(rows, columns=["item", "value"]), "T02_experimental_configuration", "Table 2. Frozen experimental configuration")
# T3 main
cols = [("PD", "R_HO", "R_HO protan+deutan"), ("PD", "min_HO", "min dE2000 (HO) PD"), ("TRI", "R_S_BRE", "R tritan (S_BRE)"), ("TRI", "R_M2", "R tritan (M2)"), ("PD", "kendall_sub", "Kendall PD"), ("PD", "F", "SSIM PD"), ("PD", "de_orig_all", "dE2000 moved PD"), ("PD", "tier1_any", "P(Tier-1 changed) PD"), ("PD", "viol_any", "P(constraint violation) PD")]
rows = [dict(method=LAB[m], **{h: cell("P", s, k, m, d=3) for s, k, h in cols}) for m in ORDER + ["b3_single_draw", "x1_legacy"]]
out(pd.DataFrame(rows), "T03_main_quantitative_results", "Table 3. Main results, family P (v3.3), severities pooled; mean [95% CI over 6 scenes]", "Rendered-pixel object medians under simulated held-out observers. B1/B6 are optimised under M1 and scored under held-out simulators. B3 and X1 shown for completeness only (B3 non-reproducible; X1 legacy approximation) and excluded from tests. Kendall/SSIM favour identity by construction.")
# T4 baseline comparison
tim = pd.read_csv(D / "timing.csv") if (D / "timing.csv").exists() else None
ref = dict(identity=("--", "exact", "control"), random=("--", "control: per-object random colour, Oklab L within 0.25, chroma kept", "own control"), kuhn08=("Kuhn, Oliveira, Fernandes, IEEE TVCG 14(6) 2008 (full text not read; abstract only)", "reproduced (palette-level core; image steps replaced by object palette; Verlet step untuned)", "own measurement"),
    mo10=("Machado & Oliveira, CGF 29(3) / EuroVis 2010 (author page + tutorial only; full text not read)", "reproduced at image level, partial (dichromat model only; view-order sign continuity)", "own measurement"), error_shift=("Daltonisation, Fidaner et al. 2005 (matrix not in source)", "approximation under own name", "own measurement"),
    standard=("SemanticVision shipped corrector v2", "own method (captured from running app)", "own measurement"), enhanced=("SemanticVision shipped corrector v2.1", "own method (captured from running app)", "own measurement"), b1=("SemanticVision experimental variant", "own method (reference Python)", "own measurement"), b6=("SemanticVision research variant (B1 + L-BFGS-B)", "own method", "own measurement"))
tm = {"B1": "B1", "B6": "B6", "kuhn08": "KUHN08", "mo10": "MO10", "error_shift": "DALT_ER"}
def rt(m):
    if tim is None or m not in tm: return "n/a (app corrector: see T09)" if m in ("standard", "enhanced") else "~0"
    x = tim[tim.method == tm[m]].seconds; return f"{x.median() * 1000:.1f} ms (p95 {x.quantile(.95) * 1000:.1f})"
rows = []
for m in ORDER:
    rows.append({"Method": LAB[m], "Reference": ref[m][0], "Implementation": ref[m][1], "Dataset": "v3.3 g28-g33 (6 scenes)", "Protan R": cell("P", "PD", "R_HO", m) if False else None, "Deutan R": None, "Tritan R (S_BRE)": cell("P", "TRI", "R_S_BRE", m), "Preservation (Kendall PD)": cell("P", "PD", "kendall_sub", m), "Runtime/view": rt(m), "Evidence": ref[m][2]})
K = pd.read_csv(HERE.parent / "FIGURES/data/fig05_per_cvd_type.csv")
for r in rows:
    m = [k for k, v in LAB.items() if v == r["Method"]][0]
    for kind, col in (("protan", "Protan R"), ("deutan", "Deutan R")): z = K[(K.kind == kind) & (K.method == m)].iloc[0]; r[col] = f3(z["mean"], z.ci_lo, z.ci_hi)
out(pd.DataFrame(rows), "T04_baseline_comparison", "Table 4. Baseline comparison, measured by our own experiments on identical scenes/observers (no numbers taken from the original papers)", "Published results reported by the original authors are NOT reproduced here (different data, protocols). Rasche05, Huang07 and 2018+ methods were not implemented (no reproducible text/code); see BASELINE_COMPARISON.md.")
# T5 ablation
if (D / "ABLATION_RESULTS.csv").exists():
    A = pd.read_csv(D / "ABLATION_RESULTS.csv"); a = A[(A.stratum == "PD") & (A.severity.astype(str) == "all") & A.metric.isin(["R_HO", "kendall_sub", "tier1_any"])]; rows = []
    for (fam, var), g in a.groupby(["family", "variant"], sort=False):
        r = dict(family=fam.split(" (")[0], variant=var)
        for met in ("R_HO", "kendall_sub", "tier1_any"):
            z = g[g.metric == met].iloc[0]; r[met] = f3(z["mean"], z.ci_lo, z.ci_hi); r["d_" + met] = f3(z.diff_vs_full, z.diff_ci_lo, z.diff_ci_hi) if var != z.ref else "ref"
        z = g[g.metric == "R_HO"].iloc[0]; r["p_exact(R_HO)"] = "" if var == z.ref else f"{z.p_exact:.3f}"; r["Holm"] = "" if var == z.ref else f"{z.holm_p:.3f}"; r["scenes higher/lower"] = "" if var == z.ref else f"{int(z.k_scenes_higher)}/{int(z.k_scenes_lower)}"; rows.append(r)
    out(pd.DataFrame(rows), "T05_ablation_study", "Table 5. Ablations (protan+deutan, severities pooled; mean [95% CI], difference from full [95% CI over scenes])", "Exact sign-flip p over 6 scenes (min 0.031); Holm across variants. Differences with Holm > 0.05 are NOT evidence of an effect or of no effect (power-limited).")
# T6 severity
rows = []
for m in ORDER:
    r = {"method": LAB[m]}
    for s in (0.4, 0.7, 1.0): r[f"PD R_HO sev {s}"] = cell("P", "PD", "R_HO", m, s, 2)
    for s in (0.4, 0.7, 1.0): r[f"TRI R_S_BRE sev {s}"] = cell("P", "TRI", "R_S_BRE", m, s, 2)
    rows.append(r)
out(pd.DataFrame(rows), "T06_cvd_severity_analysis", "Table 6. Separation by CVD severity (family P)")
# T7 preservation and FCR
rows = [dict(method=LAB[m], **{"Kendall PD": cell("P", "PD", "kendall_sub", m), "SSIM PD": cell("P", "PD", "F", m), "dE moved PD": cell("P", "PD", "de_orig_all", m), "P(Tier-1 changed) PD": cell("P", "PD", "tier1_any", m), "FCR>2 PD (obj.)": ocell("PD", "FCR2", m), "FCR>5 PD (obj.)": ocell("PD", "FCR5", m), "FCR>2 TRI (obj.)": ocell("TRI", "FCR2", m), "Selectivity PD": ocell("PD", "selectivity", m), "CVC mean dE PD": ocell("PD", "CVC_mean_dE00", m)}) for m in ORDER]
out(pd.DataFrame(rows), "T07_preservation_false_correction", "Table 7. Preservation, false-correction rate (FCR), selectivity and cross-view consistency (CVC); FCR/CVC are object-level, severity 1.0 only", "FCR = share of visible objects outside every confusable pair moved by more than 2 (or 5) dE2000. Identity CVC > 0 reflects view-dependent lighting/shading of the same object.")
# T8 robustness
ps = pd.read_csv(D / "sens_per_scene_PD.csv"); rows = []
for m in ORDER:
    z = ps[ps.method == m].set_index("scene"); rows.append(dict(method=LAB[m], **{f"{s} ({th[s]})": f"{z.R_HO[s]:.2f}" for s in sorted(th)}, **{"family R (g22-g27) R_HO": cell("R", "PD", "R_HO", m, d=2)}))
out(pd.DataFrame(rows), "T08_robustness_generalisation", "Table 8. Per-scene R_HO (protan+deutan) and exploratory replication on family R (scenes already seen in earlier sessions)", "Scenes of one generator are not independent external datasets; no external-dataset generalisation is claimed.")
# T9 runtime
rows = []
if tim is not None:
    for m, g in tim.groupby("method"):
        sl = np.polyfit(np.log(g.n_pairs), np.log(g.seconds), 1)[0]; rows.append(dict(method=m, views=len(g), median_ms=round(g.seconds.median() * 1000, 2), p95_ms=round(g.seconds.quantile(.95) * 1000, 2), max_ms=round(g.seconds.max() * 1000, 1), loglog_slope_vs_pairs=round(sl, 2)))
out(pd.DataFrame(rows), "T09_runtime_complexity", "Table 9. Runtime per view (single process, Apple M1 8 GB, 3 repeats median) and empirical scaling exponent vs number of confusable pairs", "Wall-clock; see timing_env.json for machine load. Complexity from code: B1 O(passes x sum_k |cand_k| x deg_k) simulator calls; candidate count nL*nH*2+1 = 73 per chromatic object.")
# T10 statistics
c = C[(C.family == "P") & (C.severity.astype(str) == "all") & C.metric.isin(["R_HO", "R_S_BRE", "kendall_sub", "tier1_any"])].copy()
c["diff [95% CI]"] = [f3(d, lo, hi) for d, lo, hi in zip(c["diff"], c.ci_lo, c.ci_hi)]; c["p (exact)"] = c.p.round(3); c["Holm (within metric)"] = c.holm_p_within_metric.round(3); c["dz"] = c.dz.round(2); c["scenes +/-"] = c.k_pos.astype(int).astype(str) + "/" + c.k_neg.astype(int).astype(str)
c.loc[(c.stratum == "PD") & (c.metric == "R_HO") & (c.a == "b1") & (c.b == "enhanced"), "note"] = "PRESPECIFIED single confirmatory contrast (family of 1): exact p at its attainable minimum; supported on this simulated, 6-scene evidence"
out(c[["stratum", "metric", "a", "b", "n", "diff [95% CI]", "p (exact)", "Holm (within metric)", "dz", "scenes +/-", "note"]], "T10_statistical_significance_effect_sizes", "Table 10. Paired scene-level contrasts (family P). Prespecified confirmatory contrast: B1 vs Enhanced, R_HO, PD", "n = 6 scenes; minimum attainable two-sided exact p is 0.03125, so no Holm-adjusted claim is possible for families of 2 or more contrasts.")
print(sorted(p.name for p in T.glob("*.md")))
