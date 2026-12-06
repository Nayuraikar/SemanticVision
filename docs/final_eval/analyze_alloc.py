"""Equal-budget paired tests for K4 (this session's allocator_quality raw): each MCKP solver vs greedy/uniform/round_robin at the same budget fraction, Wilcoxon + Holm over all 18 tests."""
import pandas as pd, numpy as np, pathlib
from scipy import stats
R = pathlib.Path(__file__).resolve().parents[2]; D = R / "docs/final_eval/data"
raw = pd.read_csv(D / "bench/allocator_quality/allocator_quality_raw.csv")
rows = []
for f in ("f0.15", "f0.3", "f0.6"):
    for metric in ("wsuccess", "min_de00"):
        q = raw[raw.metric == metric].pivot(index="seed", columns="arm", values="value")
        for a in ("dp", "lagrangian"):
            for b in ("greedy", "uniform", "round_robin"):
                x, y = q[f"{a}|{f}"], q[f"{b}|{f}"]; d = x - y
                try: w = stats.wilcoxon(x, y).pvalue
                except ValueError: w = 1.0
                rows.append(dict(budget=f, metric=metric, solver=a, vs=b, n=len(d), mean_solver=x.mean(), mean_vs=y.mean(), diff=d.mean(), wilcoxon_p=w))
o = pd.DataFrame(rows); p = o.wilcoxon_p.values; od = np.argsort(p); m = len(p); run = 0; h = np.empty(m)
for r, i in enumerate(od): run = max(run, (m - r) * p[i]); h[i] = min(1, run)
o["holm_p"] = h; o.to_csv(D / "k4_equal_budget_holm.csv", index=False); print(o.round(4).to_string(index=False))
