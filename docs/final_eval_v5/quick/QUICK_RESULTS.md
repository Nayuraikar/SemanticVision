# QUICK_RESULTS — EXPLORATORY-RESCORED, simulated observers (no new captures). Plan: QUICK_PLAN.md sha256 195c1b18...aba0 (frozen before compute).
Data: docs/final_eval_v4/data/rescored (v33 rows g28-g33 = 6 scenes; v33_analysis CSVs). Code: quick_analysis.py, make_results.py. Scene-cluster bootstrap seed 20270300, 10000 resamples.
**All CIs rest on 6 scenes. Nothing here is confirmatory.**

## 1. Negative controls — NOT AVAILABLE (strict); Tier-1 proxy only
Rows carry no field for "pairs/objects that did not need correction" (false-correction rate). Closest: tier1_changed/tier1_n = protected (Tier-1) objects altered; this is a protection-violation proxy, not a false-correction rate. B1/B3/B6 = 0 by construction (hard constraint), so it is uninformative for them.
CSV: q1_tier1_proxy.csv
| cond | tier1_changed | tier1_n | nat_rate | viol_nat | viol_cap |
|---|---|---|---|---|---|
| B1 | 0.000 | 2.917 | 0.000 | 0.000 | 0.000 |
| B3 | 0.000 | 2.917 | 0.000 | 0.000 | 0.000 |
| B6 | 0.000 | 2.917 | 0.000 | 0.000 | 0.000 |
| C2 | 0.414 | 2.028 | 0.000 | 0.000 | 0.025 |
| C3 | 0.401 | 2.028 | 0.001 | 0.015 | 0.062 |
| DALT_ER | 2.028 | 2.028 | 0.005 | 0.069 | 0.009 |
| KUHN08 | 2.917 | 2.917 | 0.029 | 0.426 | 2.750 |
| MO10 | 2.028 | 2.028 | 0.038 | 0.556 | 1.981 |
| X1 | 2.546 | 2.917 | 0.042 | 0.611 | 2.938 |

## 2. Matched budget (CSV: q2_matched_copy.csv from v33_analysis/n2_matched.csv; q2_B3_B6_random_range.csv)
Metric: separation R_cc, diff = B1-lambda-sweep curve minus published method at matched axis value (existing analysis; I did not recompute).
| stratum | regime | axis | published | testable | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | Kuhn08 | True | 2.769 | 0.691 | 4.252 | True |
| PD | HO | kend | M&O10 | True | -0.500 | -1.552 | 2.096 | False |
| PD | HO | kend | Standard | True | 0.626 | 0.299 | 1.306 | True |
| PD | HO | kend | Enhanced | True | 1.397 | 0.916 | 1.947 | True |
| PD | HO | ndE | Kuhn08 | False | nan | nan | nan | False |
| PD | HO | ndE | M&O10 | False | nan | nan | nan | False |
| PD | HO | ndE | Standard | True | 0.733 | 0.384 | 1.205 | True |
| PD | HO | ndE | Enhanced | True | 1.428 | 1.163 | 1.764 | True |
| TRI | HO_BRE | kend | Kuhn08 | True | 1.932 | 0.280 | 3.087 | True |
| TRI | HO_BRE | kend | M&O10 | True | 1.398 | -1.038 | 2.965 | False |
| TRI | HO_BRE | kend | Standard | True | 0.145 | -0.421 | 0.865 | False |
| TRI | HO_BRE | kend | Enhanced | True | 0.400 | -0.133 | 0.923 | False |
| TRI | HO_BRE | ndE | Kuhn08 | False | nan | nan | nan | False |
| TRI | HO_BRE | ndE | M&O10 | False | nan | nan | nan | False |
| TRI | HO_BRE | ndE | Standard | True | 1.018 | 0.413 | 2.007 | True |
| TRI | HO_BRE | ndE | Enhanced | True | 1.495 | 1.054 | 2.198 | True |
| TRI | HO_M2 | kend | Kuhn08 | True | 0.143 | -0.965 | 0.871 | False |
| TRI | HO_M2 | kend | M&O10 | True | -0.527 | -2.262 | 0.473 | False |
| TRI | HO_M2 | kend | Standard | True | 0.002 | -0.513 | 0.566 | False |
| TRI | HO_M2 | kend | Enhanced | True | -0.022 | -0.515 | 0.471 | False |
| TRI | HO_M2 | ndE | Kuhn08 | False | nan | nan | nan | False |
| TRI | HO_M2 | ndE | M&O10 | False | nan | nan | nan | False |
| TRI | HO_M2 | ndE | Standard | True | 0.593 | 0.057 | 1.313 | True |
| TRI | HO_M2 | ndE | Enhanced | True | 0.822 | 0.360 | 1.369 | True |

B3/B6/random at published range (axis x of the method vs Kuhn08..M&O10 x-range; q2_B3_B6_random_range.csv):
| axis | method | x | pub_x_min | pub_x_max | x_in_published_range |
|---|---|---|---|---|---|
| kend | B3 | 0.476 | 0.584 | 0.688 | False |
| kend | B6 | 0.511 | 0.584 | 0.688 | False |
| kend | random | 0.174 | 0.584 | 0.688 | False |
| ndE | B3 | -9.686 | -16.046 | -15.557 | False |
| ndE | B6 | -8.192 | -16.046 | -15.557 | False |
| ndE | random | -26.555 | -16.046 | -15.557 | False |
| ssim | B3 | 0.953 | 0.956 | 0.974 | False |
| ssim | B6 | 0.964 | 0.956 | 0.974 | True |
| ssim | random | 0.895 | 0.956 | 0.974 | False |

Untestable: Kuhn08 and M&O10 at matched dE (ndE) in PD and tritan (no overlap / testable=False); Kuhn08 at matched SSIM in TRI HO_BRE/HO_M2; B3, B6 and random vs Kuhn08/M&O10 at matched Kendall or dE (their x lies outside the published range; extrapolation not done); B3/B6 matched-budget curves do not exist (single operating point each).
## 3. B6 ablation (CSV: q3_ablation.csv, v33 rows; held-out R = mean(R_M2,R_M3), paired diff vs B1, scene-cluster 95% CI)
Caveat: B1_AM2/AM3/AS_* are optimised under M2/M3/S_*, so RHO is not held-out for them. B1_AS_MAC == B1 (merged into M1). B1_AS_VIE has no tritan rows. B1-only init = B1; B6 = B1 + L-BFGS-B; there is no separate "B6 without B1 init" row, so init contribution is untestable.
| arm | stratum | metric | mean | diff_vs_B1 | lo | hi | n_cells |
|---|---|---|---|---|---|---|---|
| B1_lam0 | PD | RHO | 0.986 | 0.020 | 0.012 | 0.029 | 216 |
| B1_lam0 | PD | kendall_sub | 0.283 | -0.140 | -0.157 | -0.124 | 216 |
| B1_lam0 | TRI | RHO | 0.825 | 0.045 | 0.025 | 0.062 | 108 |
| B1_lam0 | TRI | kendall_sub | 0.308 | -0.155 | -0.179 | -0.128 | 108 |
| B1_lam0.5 | PD | RHO | 0.980 | 0.014 | 0.006 | 0.024 | 216 |
| B1_lam0.5 | PD | kendall_sub | 0.379 | -0.045 | -0.054 | -0.036 | 216 |
| B1_lam0.5 | TRI | RHO | 0.810 | 0.030 | 0.015 | 0.046 | 108 |
| B1_lam0.5 | TRI | kendall_sub | 0.398 | -0.067 | -0.100 | -0.045 | 108 |
| B1_lam2 | PD | RHO | 0.905 | -0.061 | -0.071 | -0.049 | 216 |
| B1_lam2 | PD | kendall_sub | 0.527 | 0.104 | 0.081 | 0.125 | 216 |
| B1_lam2 | TRI | RHO | 0.704 | -0.077 | -0.092 | -0.062 | 108 |
| B1_lam2 | TRI | kendall_sub | 0.548 | 0.086 | 0.070 | 0.102 | 108 |
| B1_lam4 | PD | RHO | 0.510 | -0.456 | -0.487 | -0.407 | 216 |
| B1_lam4 | PD | kendall_sub | 0.649 | 0.225 | 0.212 | 0.239 | 216 |
| B1_lam4 | TRI | RHO | 0.509 | -0.271 | -0.325 | -0.235 | 108 |
| B1_lam4 | TRI | kendall_sub | 0.654 | 0.194 | 0.154 | 0.236 | 108 |
| B1_lam8 | PD | RHO | 0.197 | -0.769 | -0.784 | -0.753 | 216 |
| B1_lam8 | PD | kendall_sub | 0.722 | 0.297 | 0.274 | 0.312 | 216 |
| B1_lam8 | TRI | RHO | 0.310 | -0.470 | -0.526 | -0.422 | 108 |
| B1_lam8 | TRI | kendall_sub | 0.743 | 0.280 | 0.224 | 0.340 | 108 |
| B6 | PD | RHO | 0.973 | 0.007 | -0.023 | 0.025 | 216 |
| B6 | PD | kendall_sub | 0.511 | 0.086 | 0.059 | 0.112 | 216 |
| B6 | TRI | RHO | 0.674 | -0.106 | -0.136 | -0.076 | 108 |
| B6 | TRI | kendall_sub | 0.573 | 0.110 | 0.068 | 0.147 | 108 |
Full table incl. AM2/AM3/AS_*: q3_ablation.csv.
## 4. Cross-simulator and severity (CSV: q4_transfer_ratios.csv, q4_matrix_copy.csv, q4_severity_rows.csv)
Transfer ratio = off-diagonal / diagonal R_cc (set=common), from v33_analysis/n3_ratios.csv:
| group | kind | sev | ratio | lo | hi | diag_rcc | off_rcc |
|---|---|---|---|---|---|---|---|
| protan+deutan | protan | 0.400 | 0.536 | 0.174 | 0.809 | 0.880 | 0.472 |
| protan+deutan | protan | 0.700 | 0.861 | 0.765 | 0.936 | 0.701 | 0.603 |
| protan+deutan | protan | 1.000 | 0.962 | 0.917 | 0.985 | 0.720 | 0.693 |
| protan+deutan | deutan | 0.400 | 0.570 | 0.203 | 0.826 | 0.867 | 0.494 |
| protan+deutan | deutan | 0.700 | 0.849 | 0.775 | 0.936 | 0.771 | 0.655 |
| protan+deutan | deutan | 1.000 | 0.951 | 0.866 | 0.999 | 0.760 | 0.723 |
| tritan | tritan | 0.400 | -0.022 | -0.496 | 0.316 | 0.868 | -0.019 |
| tritan | tritan | 0.700 | -0.149 | -0.554 | 0.168 | 0.934 | -0.139 |
| tritan | tritan | 1.000 | 0.245 | 0.148 | 0.318 | 0.881 | 0.216 |
Held-out R by severity (R_HO = mean(R_M2,R_M3), R_M1 = optimised observer), scene-cluster CI:
| cond | kind | sev | R_HO | lo | hi | R_M1 | n |
|---|---|---|---|---|---|---|---|
| B1 | protan | 0.400 | 0.968 | 0.947 | 0.989 | 0.973 | 36 |
| B1 | protan | 0.700 | 0.964 | 0.950 | 0.978 | 0.937 | 36 |
| B1 | protan | 1.000 | 0.951 | 0.917 | 0.973 | 0.955 | 36 |
| B1 | deutan | 0.400 | 0.984 | 0.967 | 0.998 | 0.955 | 36 |
| B1 | deutan | 0.700 | 0.969 | 0.961 | 0.978 | 0.939 | 36 |
| B1 | deutan | 1.000 | 0.960 | 0.941 | 0.978 | 0.949 | 36 |
| B1 | tritan | 0.400 | 0.799 | 0.755 | 0.841 | 0.997 | 36 |
| B1 | tritan | 0.700 | 0.706 | 0.623 | 0.785 | 0.998 | 36 |
| B1 | tritan | 1.000 | 0.835 | 0.776 | 0.878 | 0.995 | 36 |
| B6 | protan | 0.400 | 0.951 | 0.916 | 0.983 | 0.965 | 36 |
| B6 | protan | 0.700 | 0.979 | 0.963 | 0.992 | 0.970 | 36 |
| B6 | protan | 1.000 | 0.971 | 0.952 | 0.986 | 0.972 | 36 |
| B6 | deutan | 0.400 | 0.976 | 0.955 | 0.994 | 0.962 | 36 |
| B6 | deutan | 0.700 | 0.990 | 0.969 | 1.000 | 0.981 | 36 |
| B6 | deutan | 1.000 | 0.972 | 0.958 | 0.984 | 0.975 | 36 |
| B6 | tritan | 0.400 | 0.684 | 0.644 | 0.723 | 0.980 | 36 |
| B6 | tritan | 0.700 | 0.570 | 0.498 | 0.650 | 0.998 | 36 |
| B6 | tritan | 1.000 | 0.770 | 0.683 | 0.839 | 0.960 | 36 |
| KUHN08 | protan | 0.400 | 0.183 | 0.075 | 0.317 | 0.173 | 36 |
| KUHN08 | protan | 0.700 | 0.296 | 0.128 | 0.476 | 0.286 | 36 |
| KUHN08 | protan | 1.000 | 0.349 | 0.192 | 0.517 | 0.337 | 36 |
| KUHN08 | deutan | 0.400 | 0.197 | 0.089 | 0.344 | 0.190 | 36 |
| KUHN08 | deutan | 0.700 | 0.340 | 0.192 | 0.504 | 0.317 | 36 |
| KUHN08 | deutan | 1.000 | 0.370 | 0.234 | 0.511 | 0.352 | 36 |
| KUHN08 | tritan | 0.400 | 0.281 | 0.210 | 0.332 | 0.253 | 36 |
| KUHN08 | tritan | 0.700 | 0.442 | 0.328 | 0.563 | 0.476 | 36 |
| KUHN08 | tritan | 1.000 | 0.467 | 0.351 | 0.590 | 0.511 | 36 |
| MO10 | protan | 0.400 | 0.282 | 0.190 | 0.366 | 0.280 | 36 |
| MO10 | protan | 0.700 | 0.459 | 0.379 | 0.529 | 0.446 | 36 |
| MO10 | protan | 1.000 | 0.507 | 0.417 | 0.578 | 0.488 | 36 |
| MO10 | deutan | 0.400 | 0.325 | 0.205 | 0.435 | 0.325 | 36 |
| MO10 | deutan | 0.700 | 0.471 | 0.325 | 0.607 | 0.471 | 36 |
| MO10 | deutan | 1.000 | 0.517 | 0.378 | 0.647 | 0.504 | 36 |
| MO10 | tritan | 0.400 | 0.410 | 0.342 | 0.478 | 0.382 | 36 |
| MO10 | tritan | 0.700 | 0.587 | 0.456 | 0.714 | 0.616 | 36 |
| MO10 | tritan | 1.000 | 0.627 | 0.498 | 0.756 | 0.660 | 36 |

## Claims
- SUPPORTED (exploratory): B1/B6 held-out R stays ~0.95-0.99 for protan/deutan at all severities (CIs lower bound >= 0.917 B1, 0.916 B6) and exceeds Kuhn08/M&O10 (<=0.52) at every severity; CSV q4_severity_rows.csv.
- SUPPORTED (exploratory): B1 beats Kuhn08 at matched Kendall in PD (diff 2.77 [0.69,4.25]) and tritan HO_BRE; B1 beats Standard/Enhanced at matched dE in PD; q2_matched_copy.csv.
- NOT SUPPORTED: B1 > M&O10 at matched Kendall (CI includes 0, PD and tritan); B1 > anything at matched Kendall in tritan HO_M2.
- NOT SUPPORTED: cross-simulator transfer for tritan: ratio CI includes <=0 at sev 0.4/0.7 and at most 0.25 at sev 1.0 (tritan, held-out R drops 0.98-1.0 -> 0.57-0.84). Protan+deutan transfer only passes the 0.5 descriptive bar at sev >=0.7; at sev 0.4 CI lower bound < 0.5.
- NOT SUPPORTED: B6 improves on B1 held-out in PD (diff 0.007 [-0.023,0.025]); B6 is WORSE than B1 held-out in tritan (-0.106 [-0.136,-0.076]) but better Kendall (+0.086 PD, +0.110 TRI).
- NOT SUPPORTED/trade-off: displacement weight lam trades held-out R against Kendall monotonically; lam >= 8 collapses to identity (R_HO 0.20 PD).
- UNTESTED: false-correction rate on no-need objects; matched-budget comparisons of B3/B6/random against Kuhn08/M&O10; B1-init contribution to B6; matched dE vs Kuhn08/M&O10; anything on real observers.
