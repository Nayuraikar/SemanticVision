# QUICK_PLAN (EXPLORATORY-RESCORED, simulated observers; no captures/scenes/servers; frozen files and thresholds untouched)
Data: docs/final_eval_v4/data/rescored/{v33/rows,v32/rows,v33_analysis/*.csv}. Scene-cluster = bootstrap over scenes (g28-g33 for v33), 10000 resamples, seed 20270300.
Held-out = observers other than the one optimised for (M2/M3 for M1-optimised methods; HO_* strata in v33_analysis).

1. Negative controls. Pass: a per-method rate on objects/pairs needing no correction exists in rows (fields tier1_changed/tier1_n/nat_rate/tier1_share are inspected; only used if they are defined as untouched-needed-no-change). Otherwise NOT AVAILABLE. No pass threshold on rates; descriptive.
2. Matched budget. Source: v33_analysis/n2_matched.csv (published sweeps vs B1 at matched dE-from-original [ndE] and Kendall [kend]) and n2_points.csv. Pass (per comparison): testable=True and CI of diff (sep, R_cc) excludes 0 in favour of B1. B3/B6/random: only if they appear in n2_points with an x-range overlapping the comparator curve; else UNTESTABLE. No extrapolation.
3. B6 ablation. Arms present in v33 rows: B1 (init), B6, B1_lam{0..16} (displacement-weight sweep), B1_AM2/AM3/AS_* . Metric: held-out R (R_M2, R_M3 mean) per cell, scene-cluster 95% CI of paired difference vs B1. Pass: CI excludes 0.
4. Cross-simulator/severity. Source: v33_analysis/n3_matrix.csv, n3_ratios.csv, rows by sev (0.4,0.7,1.0). Protan+deutan and tritan separate. Pass: off-diagonal/diagonal ratio CI lower bound >= 0.5 (descriptive, label only; not a frozen threshold).
Claims labelled supported / not supported / untested per above criteria only.
