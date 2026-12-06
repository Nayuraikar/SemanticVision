"""CONFIRMATORY analysis of the seeded bench experiments (PREREG_V3.md 5.2, 7): seed is the unit, 12 seeds from 31001. Bootstrap CI over seeds (10000, rng 31337), paired Wilcoxon, Holm per experiment.
usage: analysis_bench.py [--label CONFIRMATORY] -> data/bench_contrasts.csv, tables/bench_*.tex"""
import sys, pathlib, numpy as np, pandas as pd
R = pathlib.Path(__file__).resolve().parents[3]; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import stats_v3 as ST
D = R / "docs" / "final_eval_v3"; label = sys.argv[sys.argv.index("--label") + 1] if "--label" in sys.argv else "CONFIRMATORY"
def raw(n): return pd.read_csv(D / "data" / "bench" / n / f"{n}_raw.csv")
def wide(df, metric): return df[df.metric == metric].pivot(index="seed", columns="arm", values="value")
SPEC = {}
def add(exp, metric, a, b, alt="two-sided", comp=""): SPEC.setdefault(exp, []).append((metric, a, b, alt, comp))
for a, b, c in (("sh2", "albedo", "SH-L2 (vs albedo only)"), ("sh2_shadow", "sh2", "shadows (added to SH-L2)"), ("sh2_cat16", "sh2", "CAT16 (added to SH-L2)"), ("sh2_full", "sh2_cat16", "shadows (marginal, with CAT16)"),
                ("sh2_full", "sh2_shadow", "CAT16 (marginal, with shadows)"), ("sh2_full", "albedo", "whole lighting model")): add("k3_ablation", "f1", a, b, "two-sided", c)
for b in ("global_dalt", "local_dalt", "kuhn2008", "none", "de"):
    for m in ("min_de00", "success_rate"): add("solver_compare", m, "cd", b, "two-sided", f"coordinate descent vs {b}")
for f in ("f0.15", "f0.3", "f0.6"):
    for a, b in (("dp", "greedy"), ("dp", "uniform"), ("dp", "round_robin"), ("lagrangian", "greedy"), ("greedy", "uniform")): add("allocator_quality", "wsuccess", f"{a}|{f}", f"{b}|{f}", "two-sided", f"{a} vs {b} at {f}")
SPEC_AUTO = {"stability_ablation": ("none", ("flicker", "crit_success_final", "latency_ms")), "calibration_recovery": None}
def run():
    out = []
    for exp, items in SPEC.items():
        try: r = raw(exp)
        except FileNotFoundError: print("missing", exp); continue
        if exp == "k3_ablation":
            f = r[r.metric == "f1"].copy(); f[["light", "rung"]] = f.arm.str.split("|", expand=True); W = f.groupby(["seed", "rung"]).value.mean().unstack()
        rows = []
        for metric, a, b, alt, comp in items:
            if exp == "k3_ablation": x, y = W[a], W[b]
            else:
                w = wide(r, metric)
                if a not in w or b not in w: continue
                x, y = w[a], w[b]
            ok = x.notna() & y.notna(); res = ST.bench_ci_pair(x[ok].values, y[ok].values, alt); res.update(experiment=exp, metric=metric, arm_a=a, arm_b=b, component=comp); rows.append(res)
        if rows: t = pd.DataFrame(rows); t["p_holm"] = ST.holm(t.p.values); out.append(t)
    # stability: every arm vs none
    try:
        r = raw("stability_ablation"); rows = []
        for m in ("flicker", "crit_success_final", "latency_ms"):
            w = wide(r, m)
            for arm in [c for c in w.columns if c != "none"]:
                if "none" not in w: break
                res = ST.bench_ci_pair(w[arm].values, w["none"].values); res.update(experiment="stability_ablation", metric=m, arm_a=arm, arm_b="none", component=f"stabiliser {arm} vs none"); rows.append(res)
        if rows: t = pd.DataFrame(rows); t["p_holm"] = ST.holm(t.p.values); out.append(t)
    except FileNotFoundError: print("missing stability_ablation")
    try:
        r = raw("calibration_recovery"); rows = []
        for m in ("pred_err", "width", "kind_acc", "logk_err"):
            w = wide(r, m)
            for e, rd in (("eig@40", "random@40"), ("eig@20", "random@20")):
                if e in w and rd in w: res = ST.bench_ci_pair(w[e].values, w[rd].values); res.update(experiment="calibration_recovery", metric=m, arm_a=e, arm_b=rd, component=f"calibration EIG vs random ({e})"); rows.append(res)
        if rows: t = pd.DataFrame(rows); t["p_holm"] = ST.holm(t.p.values); out.append(t)
    except FileNotFoundError: print("missing calibration_recovery")
    try:
        r = raw("profile_error"); rows = []
        for m in ("min_de00", "success_rate"):
            w = wide(r, m)
            for pol in ("point", "cvar", "worst"):
                for wrong in ("narrow_wrong", "sev_over"):
                    a, b = f"correct|{pol}", f"{wrong}|{pol}"
                    if a in w and b in w: res = ST.bench_ci_pair(w[a].values, w[b].values); res.update(experiment="profile_error", metric=m, arm_a=a, arm_b=b, component=f"correct profile vs {wrong} ({pol})"); rows.append(res)
            for a, b in (("correct|cvar", "correct|point"), ("correct|worst", "correct|point")):
                if a in w and b in w: res = ST.bench_ci_pair(w[a].values, w[b].values); res.update(experiment="profile_error", metric=m, arm_a=a, arm_b=b, component=f"{a} vs {b}"); rows.append(res)
        if rows: t = pd.DataFrame(rows); t["p_holm"] = ST.holm(t.p.values); out.append(t)
    except FileNotFoundError: print("missing profile_error")
    try:
        r = raw("metric_disagreement"); w = wide(r, "disagree_rate"); rows = []
        for arm in w.columns: lo, hi = ST.boot_ci(w[arm].values); rows.append(dict(experiment="metric_disagreement", metric="disagree_rate (CAM16-UCS vs dE2000)", arm_a=arm, arm_b="", component="", n=len(w), mean_a=float(w[arm].mean()), ci_lo=lo, ci_hi=hi))
        out.append(pd.DataFrame(rows))
    except FileNotFoundError: print("missing metric_disagreement")
    return pd.concat(out, ignore_index=True)
t = run(); t["label"] = label; t.to_csv(D / "data" / "bench_contrasts.csv", index=False)
pd.set_option("display.width", 250); print(t[["experiment", "metric", "component", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p", "p_holm", "cliff", "dz"]].round(4).to_string())
(D / "tables").mkdir(exist_ok=True)
for exp, g in t.groupby("experiment"):
    g = g.copy(); g["cmp"] = g.arm_a + " vs " + g.arm_b
    (D / "tables" / f"bench_{exp}.tex").write_text(ST.latex_table(g, f"{exp}: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95\\% bootstrap CI.", f"tab:bench_{exp}", ["metric", "cmp", "n", "diff", "ci_lo", "ci_hi", "p_holm", "cliff"], dict(diff="{:.4f}", ci_lo="{:.4f}", ci_hi="{:.4f}", p_holm="{:.3g}", cliff="{:.2f}"), label))
