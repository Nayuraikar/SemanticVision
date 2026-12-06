"""Holm-corrected (over all paired rows of an experiment, Wilcoxon p) tables from this session's bench *_paired.csv. Writes data/paired_holm_<exp>.csv; prints headline rows."""
import pandas as pd, numpy as np, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; D = R / "docs/final_eval/data"
def holm(p):
    p = np.asarray(p, float); o = np.argsort(p); m = len(p); run = 0; h = np.empty(m)
    for r, i in enumerate(o): run = max(run, (m - r) * p[i]); h[i] = min(1, run)
    return h
KEY = {"solver_compare": ["min_de00", "success_rate"], "allocator_quality": ["wsuccess", "min_de00"], "stability_ablation": ["flicker", "crit_success_final", "latency_ms"],
       "profile_error": ["min_de00", "success_rate"], "calibration_recovery": ["pred_err", "logk_err", "width"], "importance_eval": ["spearman", "top20"],
       "traffic_replay": None, "transfer": None, "metric_disagreement": None, "observer_gap": None, "allocator_scaling": None, "allocator_bandit": None, "allocator_predictor": None, "traffic_census": None}
for e in KEY:
    f = D / f"bench/{e}/{e}_paired.csv"
    if not f.exists(): continue
    p = pd.read_csv(f); p = p[p.wilcoxon_p.notna()].copy(); p["holm_p"] = holm(p.wilcoxon_p.values); p["sig_holm_0.05"] = p.holm_p < 0.05
    p.to_csv(D / f"paired_holm_{e}.csv", index=False)
    print(f"\n=== {e}: {len(p)} paired comparisons, {int(p['sig_holm_0.05'].sum())} significant after Holm")
    if KEY[e]:
        q = p[p.metric.isin(KEY[e])]; print(q[["arm", "baseline", "metric", "n", "mean_diff", "wilcoxon_p", "holm_p"]].round(4).to_string(index=False, max_rows=60))
