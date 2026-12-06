"""Stage 2/3 analysis of this session's bench runs (docs/final_eval/data/bench/<name>/). Writes data/bench_vs_previous.csv (fresh vs previously committed bench/results, read-only) and data/k3_lighting_holm.csv."""
import pandas as pd, numpy as np, pathlib
from scipy import stats
R = pathlib.Path(__file__).resolve().parents[2]; D = R / "docs/final_eval/data"; OLD = R / "bench/results"
rows = []
for d in sorted((D / "bench").iterdir()):
    n = d.name; f = d / f"{n}_summary.csv"; o = OLD / f"{n}_summary.csv"
    new = pd.read_csv(f); r = dict(experiment=n, n_rows=len(new), seeds=int(new.n.max()))
    if o.exists():
        old = pd.read_csv(o); m = new.merge(old, on=["arm", "metric"], suffixes=("", "_old")); m["ad"] = (m["mean"] - m["mean_old"]).abs()
        wall = m.metric.str.contains("ms|latency|time|solve", case=False)
        r.update(compared=len(m), max_abs_diff_nonwall=float(m[~wall].ad.max()) if (~wall).any() else np.nan, n_diff_gt_1e6_nonwall=int((m[~wall].ad > 1e-6).sum()), max_abs_diff_wall=float(m[wall].ad.max()) if wall.any() else np.nan, n_old_seeds=int(old.n.max()))
    else: r.update(compared=0)
    rows.append(r)
pd.DataFrame(rows).to_csv(D / "bench_vs_previous.csv", index=False); print(pd.DataFrame(rows).to_string())
# K3 lighting: F1 pooled over lights per rung, paired across seeds, Holm
raw = pd.read_csv(D / "bench/k3_ablation/k3_ablation_raw.csv"); f1 = raw[raw.metric == "f1"].copy()
f1[["light", "rung"]] = f1.arm.str.split("|", expand=True); p = f1.groupby(["seed", "rung"]).value.mean().unstack()
out = []
for rung in [c for c in p.columns if c != "albedo"]:
    d = p[rung] - p["albedo"]; t = stats.ttest_rel(p[rung], p["albedo"]); w = stats.wilcoxon(p[rung], p["albedo"])
    out.append(dict(comparison=f"{rung} vs albedo (F1 pooled over 6 lights)", n_seeds=len(d), mean_albedo=p["albedo"].mean(), mean_rung=p[rung].mean(), diff=d.mean(), ci_lo=d.mean() - stats.t.ppf(.975, len(d) - 1) * d.std(ddof=1) / np.sqrt(len(d)), ci_hi=d.mean() + stats.t.ppf(.975, len(d) - 1) * d.std(ddof=1) / np.sqrt(len(d)), t_p=t.pvalue, wilcoxon_p=w.pvalue))
for light in sorted(f1.light.unique()):
    q = f1[f1.light == light].pivot(index="seed", columns="rung", values="value")
    for rung in [c for c in q.columns if c != "albedo"]:
        t = stats.ttest_rel(q[rung], q["albedo"]); w = stats.wilcoxon(q[rung], q["albedo"]); d = q[rung] - q["albedo"]
        out.append(dict(comparison=f"{light}: {rung} vs albedo", n_seeds=len(d), mean_albedo=q["albedo"].mean(), mean_rung=q[rung].mean(), diff=d.mean(), t_p=t.pvalue, wilcoxon_p=w.pvalue))
o = pd.DataFrame(out); o["holm_p_wilcoxon"] = np.nan
pv = o.wilcoxon_p.values; order = np.argsort(pv); m = len(pv); run = 0; h = np.empty(m)
for rank, i in enumerate(order): run = max(run, (m - rank) * pv[i]); h[i] = min(1, run)
o["holm_p_wilcoxon"] = h; o.to_csv(D / "k3_lighting_holm.csv", index=False); print(o.round(4).to_string())
