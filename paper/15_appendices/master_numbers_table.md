# Appendix A: master numbers table
Format: feature | metric | value | CI | n | status | source. **Part A (this file)**: rows from `docs/final_eval_v4/FINAL_MASTER.md` section 5 (5a-5h; source keys as in `paper/README.md`), corrected where a CSV disagreed (`corrections_log.md`) and with non-canonical campaigns removed (`consistency_items.md`). Corrected (rescored) numbers are primary; old numbers appear only in rows labelled CONFIRMATORY-ON-MISALIGNED-MASKS or in the old-vs-rescored tables of 06-08. **Part B**: every row of every table in 05-11 in `master_numbers_table_B1_05_06.md`, `_B2_07.md`, `_B3_08.md`, `_B4_09.md`, `_B5_10_11.md` (same columns), and one number per line in `tables/master_numbers_long.csv`. The 55 tables in `tables/` are verbatim copies of earlier tables (pre-fix runs are OLD).

Columns: feature | metric | value | CI | n | status | source. "R_cc" = chance-corrected separation. "n" is cells unless stated. Rescored CIs/n that the docs do not give are NOT FOUND.

### 5a. Separation (B1, B3, B6 vs baselines)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| H1 B1 vs Enhanced | R_all diff (g16-g21) | +0.692 (0.870 vs 0.179) | [0.597, 0.750] | 156 cells, 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS | final_eval_v3/PAPER_RESULTS.md §1 |
| same, rescored | R_all diff | +0.669 (0.835 vs 0.166) | [0.639, 0.700] | 216 cells, 6 scenes (final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv) | EXPLORATORY-RESCORED | final_eval_v4/CORRECTION_NOTICE.md §3 |
| H2 B1 vs Standard | R_all diff | +0.732 -> rescored +0.732 | [0.645, 0.806] -> [0.695, 0.772] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv |
| H3 vs Kuhn08 | R_all diff | +0.440 -> rescored 0.500 | old [0.333, 0.540]; rescored [0.384, 0.617] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §4 |
| H4 vs M&O10 | R_all diff | +0.434 -> rescored +0.428 | [0.336, 0.544] -> [0.316, 0.565] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv |
| H5 vs error-shift | R_all diff | +0.690 -> rescored 0.587 | old [0.624, 0.766]; rescored [0.553, 0.626] | 102 -> 144 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §4 |
| B1 held-out R_HO (v3_2) | R_HO | 0.991 | NOT FOUND (no R_HO CI in any file; old and new) | 87 cells, 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS | CC |
| same, rescored | R_HO (B1 minus random: 0.112) | 0.946 | R_HO CI NOT FOUND; R_HO minus random [0.085, 0.145] | 139 | EXPLORATORY-RESCORED | RR; CN §3; final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B3 / B6 R_HO rescored | R_HO | 0.970 / 0.975 | NOT FOUND; minus random [0.109, 0.164] / [0.114, 0.164] | 139 | EXPLORATORY-RESCORED | final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B1 R_cc | R_cc | 0.954 | [0.816, 1.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS | CC; CN §3 |
| same, rescored | R_cc | 0.676 | [0.554, 0.794] | 139 | EXPLORATORY-RESCORED | CN §3 |
| B3 R_cc | R_cc | 0.872 (CC CI [0.68, 0.96]) -> 0.820 | rescored [0.735, 0.891] (composite 0.460 [0.279, 0.679]) | 87 / 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §3; final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B6 R_cc | R_cc | 0.930 (CC CI [0.82, 0.98]) -> 0.848 | rescored [0.763, 0.916] (composite 0.568 [0.453, 0.684]) | 87 / 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §3 |
| B1 - Enhanced (R_HO) | diff | 0.648 -> 0.658 | old mixed [0.562, 0.727]; rescored mixed [0.601, 0.714], cluster-robust [0.583, 0.733] (final_eval_v4/data/rescored/v32root/data/conf32/R4_contrasts_PD.csv) | 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §4 |
| B1 - random (R_HO) | diff | 0.185 -> 0.112 | old mixed [0.106, 0.251]; rescored [0.067, 0.156] | 6 scenes | as above | CC; CN §3-4 |
| v3_3 replication B1 R_cc | R_cc | 0.946 -> 0.685 | [0.846, 1.000] -> [0.618, 0.758] | 168 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC (CC addendum); CN §3 |
| v3_3 composite B1 / B6 | composite | 0.518 / 0.607 (OLD) -> 0.255 / 0.394 (RESCORED) | OLD B1 [0.400, 0.646], B6 [0.500, 0.730]; RESCORED B1 [0.148, 0.357], B6 [0.255, 0.532] | 168 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v33_analysis/n1_methods.csv; docs/final_eval_v3/v3_3/data/analysis/n1_methods.csv |
| B1 rendered vs random baselines in WebGL | see 5g | | | | | |
| VirtualCity external, camera 0 | B1 R / R_cc (protan+deutan) | 1.0 / 1.0 (B6 0.987 / 0.968; B3 0.995 / 0.988) | none (n=1) | 4 PD cells, 1 scene | EXPLORATORY-EXTERNAL per source; NOT-RESCORED | final_eval_v3/v3_3_ext/data/ext_vs_g22_27.csv |

### 5b. Constraints (Tier-1, naturalness, Kendall, SSIM)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| Tier-1 changed, B1 (v3) | per cell, B1 vs Enhanced | 0 vs 0.236 (diff -0.236); rescored 0 vs 0.347 (diff -0.347) | [-0.361, -0.120] old; rescored [-0.398, -0.287] | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1 (H8); CN §4 |
| Tier-1 changed, B1/B3/B6 (v3_2) | per cell | 0 -> 0 (Enhanced 0.345 -> 0.468; Standard 0.368 -> 0.511) | NOT FOUND | 87 -> 139 | as above | RR |
| Naturalness violations B1 | per cell | 0 in 216 cells; rescored 0.000 in 216 cells (Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463) | n/a | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED (v3 g16-g21 only) | PR §3 V4; final_eval_v4/data/rescored/v3root/data/conf_conditions.csv. v3_2/v3_3 rescored aggregate naturalness: NOT FOUND (only per-cell rows in data/rescored/v32/rows) |
| Kendall B1 (v3_2) | Kendall | 0.552 -> 0.439; B6 0.649 -> 0.548; B3 0.532 -> 0.532; Enhanced 0.652 -> 0.671 | NOT FOUND | 87 -> 139 | as above | RR |
| H7 B1 - Enhanced Kendall | diff | -0.195 -> -0.220 (B1 worse) | [-0.253, -0.121] -> [-0.258, -0.183] | 147 (old) | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §3 |
| SSIM B1 (v3_2) | SSIM | 0.972 -> 0.967; B6 0.981 -> 0.971; B3 0.963 -> 0.960 | NOT FOUND | 87 -> 139 | as above | RR |
| H6 B1 vs Enhanced SSIM | diff | -0.0003 (supported) -> -0.012 (NOT supported) | [-0.009, 0.009] -> [-0.024, 0.001] | 216 | as above | PR §1; CN §4 |
| Composite pass (v3_2) | composite | B1 0.483 -> 0.259; B6 0.701 -> 0.568; B3 0.471 -> 0.460; Enhanced 0.161 -> 0.086; Standard 0.138 -> 0.094 (OLD -> RESCORED) | RESCORED B1 [0.174, 0.346], B6 [0.453, 0.684], B3 [0.279, 0.679], Enhanced [0.014, 0.177], Standard [0.028, 0.168]; OLD B1 [0.260, 0.748], B6 [0.580, 0.833], B3 [0.350, 0.625], Enhanced [0.069, 0.278], Standard [0.069, 0.241] | 87 -> 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv; docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| dE00 moved from original, B1 | mean | 4.867 -> 8.131 (v3_2); v3: B1 15.8 | NOT FOUND | | as above / EXPLORATORY-V3.1 (v3) | RR; PR §3 V4 |

### 5c. Controls
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| random recolouring | R_HO | 0.806 -> 0.835 (v3_3 rescored in-model/HO "all": 0.836 / 0.845) | NOT FOUND | 87 -> 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | RR; final_eval_v4/data/rescored/v33_analysis/n1_methods.csv |
| random recolouring (v3) | R_all | 0.776-0.816 (B1 beats it by +0.094 [0.035, 0.144]) | as given | 3 seeds | CONFIRMATORY-ON-MISALIGNED-MASKS | PR §1 caveat 2 |
| identity | R_cc | -3.423 [-5.649, -2.168] -> -4.228 [-4.944, -3.672] | | 87 -> 139 | as above | RR "V2 controls PD" |
| B1 minus wrong observer (R) | diff | +0.011 [0.002, 0.024] -> +0.034 [0.023, 0.044] | | | as above | CN §3; RR |
| V2a-V2e controls (PD) | pass/fail | all pass old and rescored | | | as above | RR (V2 controls PD) |
| V2 on v3 R_all | (ii) right vs wrong observer, (iii) random composite below identity | FAIL (+0.044 [0.000, 0.088]; 0.613 vs 0.604) | | 156 | EXPLORATORY-V3.1 (NOT-RESCORED) | PR §3 |
| B1 vs time-matched random search | R_cc diff | +0.293 -> +0.129 | [0.10, 0.49] (CC) -> [0.035, 0.205] | 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §4 |
| v3 budget-matched random search | R_all diff vs B1 | +0.021 ("not worse than B1", Holm .12) | [+0.002, +0.055] | 156 | EXPLORATORY-V3.1 (NOT-RESCORED) | PR §2 |
| B1 vs random AUC (v3_3) | AUC (R, HO) | old 0.958 [0.934, 0.978]; vs wrong observer 0.539 [0.514, 0.562]. Rescored 0.924 [0.873, 0.972]; vs wrong observer 0.583 [0.569, 0.597] | as given | matched cells | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N1; final_eval_v4/data/rescored/v33_analysis/n1_auc.csv |

### 5d. Simulator transfer (PD vs tritan)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| v3_2 transfer ratio PD | ratio | 0.908 -> 0.974 | [0.833, 0.946] -> [0.944, 1.025] | 110 -> 144 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | RR R3; CN §3 |
| v3_2 transfer ratio tritan | ratio | 0.065 -> 0.125 | [-0.708, 0.442] -> [-0.167, 0.401] | 62 -> 70 | as above | RR R3; CN §3 |
| tritan B1 R_cc S_BRE / M2 | R_cc | 0.501 -> 0.405 / -0.756 -> -0.832 | S_BRE [0.115, 0.821] -> [0.107, 0.621] | | as above | CN §3 |
| N3 PD vs tritan ratio (v3_3) | ratio | 0.819 vs 0.163 (diff 0.656) -> 0.774 vs 0.022 (diff 0.753) | [0.524, 0.758] -> [0.580, 0.998] | | as above | CN §3; NC |
| N3 Spearman(drop, disagreement) | rho | 0.41 -> rescored 0.487 | [0.29, 0.48] -> [0.397, 0.540] | 108 pts | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N3; final_eval_v4/data/rescored/v33_analysis/verdicts.json |
| M2 tritan | note | M2 is a Vienot-style approximation, not a published tritan model; unvalidated | | | n/a | NC N3 |

### 5e. Displacement-cost sweep, lighting, solver, allocator, calibration, stabiliser
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| displacement-cost sweep (N2) | R_cc by lambda | old: 0.946 flat up to default, 0.76 (2x), -1.68 (4x), -4.33 (8x), -4.35 (16x); rescored: 0.85, 0.83, 0.79, 0.69 (default), 0.26 (2x), -2.34 (4x) | NOT FOUND | 216 cells (rescored) | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N2; CN §4 |
| remove displacement cost | R_cc / composite | R_cc 0.676 -> 0.847 (minus arm -0.172 [-0.264, -0.109]); composite 0.184 -> 0.050 | as given | 139 | EXPLORATORY-RESCORED | CN §4; RR |
| v3 ablation no displacement | R_all diff | +0.025 [+0.012, +0.054] Holm .036; Kendall -0.14, SSIM -0.019 | | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (F2) | PR §2 |
| lighting: SH-L2 vs albedo | F1 diff | +0.105 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099]; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] | | bench 12 seeds | CONFIRMATORY-VALID (bench; no ids.npy read per CN, not independently verified) | PR §2 |
| solver | min dE00 / success | CD 9.16 [8.59, 9.74] / 0.98; DE 9.58 / 0.98; global daltonisation 4.16 / 0.27; Holm .0012, .0068 | as given | 16 seeds | EXPLORATORY | FE §3 |
| optimiser (v3 bench) | min dE00 vs none/Kuhn/daltonise | +4.4 to +5.8 Holm .02-.05; DE better than CD -1.07 [-2.30, -0.15] Holm .098 (n.s.) | as given | 10 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| NSGA-II / CSP object level | | UNTESTED | | | NOT DONE | PR §2; FE row 3b |
| allocator | weighted success at f0.15 | greedy 0.911, DP 0.904, Lagrangian 0.907, uniform 0.051, round-robin 0.418, full 0.961; all Holm p > 0.28 vs greedy | NOT FOUND | 8 seeds | EXPLORATORY | FE §4 |
| allocator (v3 bench) | DP vs greedy/Lagrangian | indistinguishable; both above uniform at 15% (+0.83 wsuccess, Holm .007) | | NOT FOUND (bench run, 12 seeds) | CONFIRMATORY-VALID (bench) | PR §2 |
| calibration | posterior width EIG vs random | -0.12 [-0.13, -0.11] Holm .004; kind accuracy 0.46 vs 0.43 Holm .92 (not improved) | as given | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| stabiliser (v3 bench) | flicker vs none | -23 to -50 Holm .010; event-driven final critical success +0.003 at +19 ms; combined/EMA lose 0.10-0.13 critical success (p_holm .19-.23) | | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| stabiliser (final_eval) | flicker | none 85.3, combined 51.3 (-34, Holm .0096), latency +191 ms | | 14 seeds | EXPLORATORY | FE §a 5a |
| profile error (K2) | min dE00 | CVaR / worst-case lower than point (-0.983 / -1.392, Holm .03125) | [-1.360, -0.641] / [-1.898, -0.928] | 10 seeds | CONFIRMATORY-VALID (bench) | PR §2; docs/final_eval_v3/data/bench_contrasts.csv |

### 5f. WebGL rendered-vs-predicted, guard, server
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| V5 rendered vs predicted B1 | Pearson r / MAD | 0.986 / 0.030 (solver R_all 0.665 vs rendered 0.635); Enhanced 0.940 / 0.056; Standard 0.965 / 0.025 | | 60 cell-repeats | UNAFFECTED-BY-ID-BUG (CONFIRMATORY per PR §6) | PR §6; CN §2 |
| rendered B1 - Enhanced | diff | +0.339 (one-sided p .0037, Cliff 0.40) | [0.181, 0.541] | 20 cells, 8 scenes | UNAFFECTED-BY-ID-BUG | PR §6 |
| rendered B1 - Standard | diff | +0.377 (p .0015) | [0.224, 0.567] | | UNAFFECTED-BY-ID-BUG | PR §6 |
| guard false refusals | refusals | 0 of 72 | Wilson [0.000, 0.051] | 72 cell-repeats | UNAFFECTED-BY-ID-BUG | PR §6 |
| guard false refusals, B1 overriding | refusals | 0 of 48 | [0.000, 0.074] | 48 | UNAFFECTED-BY-ID-BUG | PR §6 |
| swap faults caught | cells / victims | 8 of 9 / 17 of 18 | [0.565, 0.980] / [0.742, 0.990] | 9 cells | UNAFFECTED-BY-ID-BUG | PR §6 |
| authored faults caught | cells | 0 of 9 (18 of 18 victims remained drawn) | [0.000, 0.299] | 9 | UNAFFECTED-BY-ID-BUG | PR §6 |
| built-in WebGL scenes | | 44 of 45 cells unsettled; not used | | 45 | NOT DONE | D3 D17; RV R4 |
| server /correct latency, 4 / 100 objects | p50/p95 ms | 4 objects cold 7.594/9.443, warm 3.997/4.816; 100 objects cold 79.015/114.435, warm 60.100/96.324 | | | EXPLORATORY | docs/final_eval/data/server_latency.csv |
| server concurrency, 100 objects | req/s; p95 ms | cold sequential 12.655; warm sequential 14.935; 4 clients 13.193; 8 clients 13.103 (p95 903.025) | | | EXPLORATORY | docs/final_eval/data/server_latency.csv |

### 5g. PAGP (M1 MacBook Air; load/idle caveat on every row: criterion load < 1.5 NOT met, D9/D16 in D3)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| CPU NEON, night_all (3.83 M distances; seq p50 580928.084 us) | speedup vs seq C++ | 1.31x | [1.30, 1.32] | >= 35 samples | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 | PR §5 |
| OpenMP 2 / 4 / 8 / 10-guided threads | speedup | 1.91x / 3.26x / 4.18x / 4.54x | [1.89,1.93] / [3.23,3.29] / [4.14,4.37] / [4.51,4.66] | | same | PR §5 |
| parallel efficiency 2/4/6/8/10 | efficiency | 0.97 / 0.82 / 0.62 / 0.53 / 0.42 | | | same | PR §5 |
| Metal / hybrid-75 (night_all) | speedup | 10.3x / 14.2x (OpenMP-10-guided 4.379x in the same GPU run, own sequential baseline p50 586988.333 us); syn_large 10.3x / 15.0x; fog_all 3.3x / 4.1x (hybrid not better than OpenMP) | | | same | PR §5 |
| small batches (day_b6) | speedup vs seq | omp4-static 2.821 [2.807, 2.837]; omp10-static 1.926 [1.908, 1.940]; omp10-forced 1.980 [1.962, 1.998]; 642-distance batch (GPU run): omp4-static 0.991, metal 0.217 | as shown | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv; pagp_gpu_v3/20261205-183839/summary.csv |
| speedup vs Python reference, night_all (v3_2 re-run) | speedup | omp4 5.010, omp8 6.645, omp10-guided 7.038, NEON 1.760, seq C++ 1.338 | omp4 [4.910, 5.602]; omp8 [6.498, 7.570]; omp10-guided [6.855, 7.875]; NEON [1.726, 1.969]; seq [1.314, 1.496] | 3 Python reps | UNAFFECTED-BY-ID-BUG; v3_2 run under load 2.69-4.27 | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| weak scaling | efficiency | 0.98 (2), 0.95 (4), 0.64 [0.61, 0.66] (8) | as given | 20 samples | same | RV R8; WS |
| compute-bound probe | slope / traffic | 0.97 / 4% of 5.6 GB/s copy bandwidth; "consistent with compute-bound", no hardware counters | | | same | RV R8 |
| correctness | max abs dE00 vs seq | CPU bit-identical; worst GPU 9.7e-12 | | 294 verify runs | UNAFFECTED-BY-ID-BUG | PR §5 |

### 5h. Power and V4 (incomplete)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| V4 primary claim | B1 and B6 vs 5 comparators, worst-case composite | NOT ESTIMABLE (G = 1); worst-case composite 0.00 for every method in s01 | infinite / not estimable | 6 cells, 1 scene | NOT SUPPORTED (per rule); CONFIRMATORY-VALID design, test not runnable | final_eval_v4/V4_RESULTS.md §2 |
| V4 s01 Kendall | Kendall | B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306 (threshold 0.56 unmet) | none | 6 cells | EXPLORATORY (descriptive, one scene) | V4R §2 |
| V4 s01 held-out R_cc | mean R_cc | B6 0.54, B3 0.41, B1 0.14 | none | 6 cells | EXPLORATORY | V4R §2 |
| Task A (s01, descriptive, simulated observer) | pair separation | original 0.847, identity 0.669, random 0.739, B1 0.757, B6 0.759, B3 0.709, Standard 0.842, Enhanced 0.760 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| Task B (s01, descriptive) | legend-matching accuracy | original 1.000, identity 0.823, random 0.369, B1/B3/B6 0.823 each, Standard 0.851, Enhanced 0.879, hue rotation 0.879 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| power (from rescored v3_2) | scenes needed 80% / 90% | B1 vs comparators 32 / 39; B6 6 / 7; B1 vs B6 non-inferiority (margin 0.15) 25 / 31; power with 24 scenes 0.61 (B1 arms) | | | EXPLORATORY-RESCORED | V4R §1 |



---