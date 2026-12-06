# 07 Results: separation and constraints

All data: simulated observers, synthetic scenes from one generator, no human data. Values printed with 3 decimals from the CSV named beside each table (full precision in the CSV; `paper/data/` copies). "OLD" = CONFIRMATORY-ON-MISALIGNED-MASKS (id bug D27); "RESCORED" = EXPLORATORY-RESCORED, primary. Methodology: `04_methodology/metrics.md`, `statistics.md`. Per-condition old-vs-rescored table: `06_id_buffer_correction.md` section 5.

## 7.1 Question A: do constrained searches separate confusable pairs more than shipped and published methods, under simulators they were not optimised on?
**Data.** Scenes g22-g27 (6 scenes, 6 cameras, protan and deutan, severities 0.4 and 1.0). Cells with at least one confusable movable pair: n = 87 OLD, n = 139 RESCORED. Random recolouring 10 seeds (31001-31010). Headline = R_HO (mean of S_BRE and S_VIE), R_cc with ceiling 1.0. Bootstrap: 10,000 scene-cluster resamples, rng 31337.
**Method.** `lib32.prep`, `rcc`; prereg `docs/final_eval_v3/v3_2/PREREG_V3_2.md` sections 2, 4, 6. Code: `docs/final_eval_v3/v3_2/code/analysis_v32.py`; rescoring `docs/final_eval_v4/code/rescore_flip.py`, `an_rescored.py`.
**Table 7.1a, RESCORED (EXPLORATORY-RESCORED; n = 139; source `docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv`).** Columns: method, n, R (held-out), R_rand, Rcc with 95% CI, R minus random with CI (d_lo, d_hi), composite pass with CI, Kendall, SSIM, dE from original, Tier-1 changed per cell.
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | R_minus_rand | d_lo | d_hi | composite | comp_lo | comp_hi | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 139 | 0.135 | 0.835 | -4.228 | -4.944 | -3.672 | -0.699 | -0.741 | -0.656 | 0.058 | 0.014 | 0.130 | 0.732 | 1.000 | 0.000 | 0.000 |
| random | 139 | 0.835 | 0.835 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.164 | 0.896 | 26.725 | 2.978 |
| hue_rot | 139 | 0.350 | 0.835 | -2.928 | -4.079 | -1.863 | -0.484 | -0.648 | -0.302 | 0.000 | 0.000 | 0.000 | 0.777 | 0.976 | 12.736 | 2.734 |
| Kuhn08 | 139 | 0.292 | 0.835 | -3.279 | -3.796 | -2.816 | -0.542 | -0.633 | -0.475 | 0.000 | 0.000 | 0.000 | 0.649 | 0.976 | 15.521 | 2.978 |
| M&O10 | 139 | 0.512 | 0.835 | -1.950 | -2.314 | -1.518 | -0.323 | -0.405 | -0.239 | 0.058 | 0.000 | 0.183 | 0.638 | 0.967 | 19.647 | 2.086 |
| err_shift | 139 | 0.344 | 0.835 | -2.963 | -3.512 | -2.492 | -0.490 | -0.560 | -0.418 | 0.022 | 0.000 | 0.069 | 0.716 | 0.983 | 6.050 | 1.986 |
| Enhanced | 139 | 0.288 | 0.835 | -3.304 | -3.621 | -2.987 | -0.547 | -0.580 | -0.518 | 0.086 | 0.014 | 0.177 | 0.671 | 0.986 | 2.352 | 0.468 |
| Standard | 139 | 0.266 | 0.835 | -3.437 | -3.888 | -3.036 | -0.568 | -0.615 | -0.526 | 0.094 | 0.028 | 0.168 | 0.675 | 0.989 | 1.651 | 0.511 |
| B1 | 139 | 0.946 | 0.835 | 0.676 | 0.554 | 0.794 | 0.112 | 0.085 | 0.145 | 0.259 | 0.174 | 0.346 | 0.439 | 0.967 | 8.131 | 0.000 |
| B3 | 139 | 0.970 | 0.835 | 0.820 | 0.735 | 0.891 | 0.136 | 0.109 | 0.164 | 0.460 | 0.279 | 0.679 | 0.532 | 0.960 | 8.682 | 0.000 |
| B6 | 139 | 0.975 | 0.835 | 0.848 | 0.763 | 0.916 | 0.140 | 0.114 | 0.164 | 0.568 | 0.453 | 0.683 | 0.548 | 0.971 | 7.495 | 0.000 |
| B1_wrong_observer | 139 | 0.913 | 0.835 | 0.472 | 0.295 | 0.666 | 0.078 | 0.045 | 0.121 | 0.338 | 0.245 | 0.428 | 0.446 | 0.967 | 8.134 | 0.000 |
| RS_tm | 139 | 0.925 | 0.835 | 0.546 | 0.448 | 0.614 | 0.090 | 0.071 | 0.112 | 0.137 | 0.064 | 0.212 | 0.339 | 0.950 | 11.133 | 0.000 |
**Table 7.1b, OLD (CONFIRMATORY-ON-MISALIGNED-MASKS; n = 87; source `docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv`).** Same columns. Superseded values, shown for comparison only.
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | R_minus_rand | d_lo | d_hi | composite | comp_lo | comp_hi | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 87 | 0.140 | 0.806 | -3.423 | -5.649 | -2.168 | -0.665 | -0.757 | -0.562 | 0.103 | 0.032 | 0.211 | 0.732 | 1.000 | 0.000 | 0.000 |
| random | 87 | 0.806 | 0.806 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.104 | 0.899 | 23.639 | 3.333 |
| hue_rot | 87 | 0.229 | 0.806 | -2.965 | -4.806 | -1.924 | -0.576 | -0.648 | -0.491 | 0.000 | 0.000 | 0.000 | 0.743 | 0.966 | 18.572 | 2.943 |
| Kuhn08 | 87 | 0.293 | 0.806 | -2.636 | -3.611 | -2.164 | -0.512 | -0.617 | -0.433 | 0.000 | 0.000 | 0.000 | 0.741 | 0.988 | 7.705 | 3.333 |
| M&O10 | 87 | 0.464 | 0.806 | -1.756 | -2.310 | -1.110 | -0.341 | -0.534 | -0.160 | 0.000 | 0.000 | 0.000 | 0.654 | 0.966 | 12.508 | 2.287 |
| err_shift | 87 | 0.347 | 0.806 | -2.360 | -3.663 | -1.673 | -0.459 | -0.552 | -0.361 | 0.011 | 0.000 | 0.034 | 0.698 | 0.979 | 4.461 | 2.023 |
| Enhanced | 87 | 0.343 | 0.806 | -2.379 | -4.291 | -1.329 | -0.462 | -0.587 | -0.351 | 0.161 | 0.069 | 0.278 | 0.652 | 0.982 | 2.496 | 0.345 |
| Standard | 87 | 0.318 | 0.806 | -2.509 | -4.506 | -1.344 | -0.488 | -0.602 | -0.351 | 0.138 | 0.069 | 0.241 | 0.657 | 0.987 | 1.899 | 0.368 |
| B1 | 87 | 0.991 | 0.806 | 0.954 | 0.816 | 1.000 | 0.185 | 0.116 | 0.256 | 0.483 | 0.260 | 0.747 | 0.552 | 0.972 | 4.867 | 0.000 |
| B3 | 87 | 0.975 | 0.806 | 0.872 | 0.682 | 0.958 | 0.169 | 0.093 | 0.249 | 0.471 | 0.350 | 0.625 | 0.532 | 0.963 | 6.520 | 0.000 |
| B6 | 87 | 0.986 | 0.806 | 0.930 | 0.819 | 0.984 | 0.181 | 0.112 | 0.255 | 0.701 | 0.580 | 0.833 | 0.649 | 0.981 | 3.959 | 0.000 |
| B1_wrong_observer | 87 | 0.980 | 0.806 | 0.896 | 0.723 | 0.980 | 0.174 | 0.099 | 0.251 | 0.460 | 0.250 | 0.710 | 0.551 | 0.972 | 4.829 | 0.000 |
| RS_tm | 87 | 0.934 | 0.806 | 0.661 | 0.478 | 0.849 | 0.129 | 0.083 | 0.191 | 0.149 | 0.041 | 0.262 | 0.365 | 0.957 | 7.476 | 0.000 |
**Reading (only what the numbers support).** B1, B3, B6 and the time-matched random search (RS_tm) are far above the shipped (Standard, Enhanced) and reproduced (Kuhn08, M&O10, err_shift, hue_rot) methods on R_cc (baselines negative: -1.95 to -4.23 rescored). B1's rescored R_cc 0.676 is below B3 (0.820) and B6 (0.848): B1 is not the best separator after correction. Random recolouring has R_HO 0.835 by itself, so R_HO alone has a high floor; B1's margin over random on R is +0.112 (CI in table). **What it does NOT show:** that the constrained search helps people; that B1 beats B6; any tritan result (see 08); generalisation beyond the g22-g27 generator.

## 7.2 Contrasts with mixed model, cluster-robust OLS and leave-one-scene-out (protan+deutan; R4)
Columns: diff = mean paired difference B1 minus comparator; mm_lo/hi = mixed-model Wald 95% CI; cr_lo/hi = cluster-robust (CR1) CI; loso_survives = same sign and CI excludes 0 in every leave-one-scene-out; scenes_same_sign = scenes (of 6) whose scene-mean has the overall sign; mm_p_holm = Holm-adjusted mixed-model p; supported = all conditions of PV32 section 6.2. Metrics: sep = R_HO, kend = Kendall, ssim = SSIM, (composite rows follow in the CSV).
**Table 7.2a RESCORED (n = 139 cells, 6 scenes; `rescored/v32root/data/conf32/R4_contrasts_PD.csv`).**
| contrast | metric | n | diff | mm_lo | mm_hi | cr_lo | cr_hi | loso_survives | scenes_same_sign | mm_p_holm | supported |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 139 | 0.658 | 0.601 | 0.714 | 0.583 | 0.733 | True | 6 | 0.000 | True |
| B1-Standard | sep | 139 | 0.680 | 0.619 | 0.738 | 0.603 | 0.758 | True | 6 | 0.000 | True |
| B1-Kuhn08 | sep | 139 | 0.654 | 0.548 | 0.756 | 0.515 | 0.794 | True | 6 | 0.000 | True |
| B1-M&O10 | sep | 139 | 0.434 | 0.316 | 0.548 | 0.279 | 0.590 | True | 6 | 0.000 | True |
| B1-err_shift | sep | 139 | 0.602 | 0.501 | 0.695 | 0.476 | 0.728 | True | 6 | 0.000 | True |
| B1-random | sep | 139 | 0.112 | 0.078 | 0.145 | 0.067 | 0.156 | True | 6 | 0.000 | True |
| B1-hue_rot | sep | 139 | 0.596 | 0.369 | 0.802 | 0.317 | 0.875 | True | 6 | 0.000 | True |
| B1-Enhanced | kend | 139 | -0.232 | -0.283 | -0.182 | -0.298 | -0.166 | True | 6 | 0.000 | True |
| B1-Standard | kend | 139 | -0.236 | -0.277 | -0.196 | -0.289 | -0.183 | True | 6 | 0.000 | True |
| B1-Kuhn08 | kend | 139 | -0.210 | -0.299 | -0.126 | -0.324 | -0.095 | True | 6 | 0.000 | True |
| B1-M&O10 | kend | 139 | -0.199 | -0.304 | -0.103 | -0.330 | -0.069 | True | 6 | 0.000 | True |
| B1-err_shift | kend | 139 | -0.277 | -0.300 | -0.253 | -0.308 | -0.245 | True | 6 | 0.000 | True |
| B1-random | kend | 139 | 0.275 | 0.215 | 0.330 | 0.205 | 0.345 | True | 6 | 0.000 | True |
| B1-hue_rot | kend | 139 | -0.338 | -0.380 | -0.297 | -0.392 | -0.283 | True | 6 | 0.000 | True |
| B1-Enhanced | ssim | 139 | -0.019 | -0.028 | -0.009 | -0.032 | -0.006 | True | 6 | 0.001 | True |
| B1-Standard | ssim | 139 | -0.022 | -0.035 | -0.008 | -0.039 | -0.004 | True | 6 | 0.006 | True |
| B1-Kuhn08 | ssim | 139 | -0.009 | -0.015 | -0.002 | -0.017 | -0.000 | True | 5 | 0.022 | True |
| B1-M&O10 | ssim | 139 | 0.000 | -0.006 | 0.007 | -0.009 | 0.009 | False | 2 | 0.953 | False |
| B1-err_shift | ssim | 139 | -0.015 | -0.021 | -0.009 | -0.023 | -0.008 | True | 6 | 0.000 | True |
| B1-random | ssim | 139 | 0.072 | 0.051 | 0.091 | 0.045 | 0.098 | True | 6 | 0.000 | True |
| B1-hue_rot | ssim | 139 | -0.009 | -0.025 | 0.007 | -0.030 | 0.012 | False | 5 | 0.512 | False |
| B1-Enhanced | comp | 139 | 0.173 | 0.045 | 0.296 | 0.012 | 0.334 | True | 5 | 0.024 | True |
| B1-Standard | comp | 139 | 0.165 | 0.039 | 0.289 | 0.003 | 0.328 | True | 5 | 0.024 | True |
| B1-Kuhn08 | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
| B1-M&O10 | comp | 139 | 0.201 | 0.034 | 0.357 | 0.001 | 0.402 | False | 5 | 0.024 | False |
| B1-err_shift | comp | 139 | 0.237 | 0.129 | 0.344 | 0.097 | 0.377 | True | 6 | 0.000 | True |
| B1-random | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
| B1-hue_rot | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
**Per-scene effects on R_HO, RESCORED (copied string from the CSV column `scene_effects`).**
| contrast | scene_effects |
|---|---|
| B1-Enhanced | g22:0.605;g23:0.606;g24:0.746;g25:0.747;g26:0.606;g27:0.630 |
| B1-Standard | g22:0.602;g23:0.760;g24:0.702;g25:0.762;g26:0.598;g27:0.643 |
| B1-Kuhn08 | g22:0.612;g23:0.513;g24:0.874;g25:0.731;g26:0.598;g27:0.585 |
| B1-M&O10 | g22:0.353;g23:0.262;g24:0.583;g25:0.625;g26:0.334;g27:0.432 |
| B1-err_shift | g22:0.658;g23:0.538;g24:0.756;g25:0.693;g26:0.469;g27:0.470 |
| B1-random | g22:0.095;g23:0.085;g24:0.126;g25:0.188;g26:0.101;g27:0.073 |
| B1-hue_rot | g22:0.847;g23:0.352;g24:0.824;g25:0.811;g26:0.254;g27:0.425 |
**Table 7.2b OLD (n = 87; `v3_2/data/conf32/R4_contrasts_PD.csv`).**
| contrast | metric | n | diff | mm_lo | mm_hi | cr_lo | cr_hi | loso_survives | scenes_same_sign | mm_p_holm | supported |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 87 | 0.648 | 0.562 | 0.727 | 0.538 | 0.758 | True | 6 | 0.000 | True |
| B1-Standard | sep | 87 | 0.673 | 0.594 | 0.748 | 0.580 | 0.767 | True | 6 | 0.000 | True |
| B1-Kuhn08 | sep | 87 | 0.698 | 0.581 | 0.875 | 0.492 | 0.904 | True | 6 | 0.000 | True |
| B1-M&O10 | sep | 87 | 0.527 | 0.229 | 0.775 | 0.171 | 0.883 | True | 6 | 0.000 | True |
| B1-err_shift | sep | 87 | 0.644 | 0.480 | 0.761 | 0.473 | 0.815 | True | 6 | 0.000 | True |
| B1-random | sep | 87 | 0.185 | 0.106 | 0.251 | 0.085 | 0.286 | True | 6 | 0.000 | True |
| B1-hue_rot | sep | 87 | 0.762 | 0.658 | 0.831 | 0.680 | 0.843 | True | 6 | 0.000 | True |
| B1-Enhanced | kend | 87 | -0.100 | -0.204 | -0.008 | -0.237 | 0.037 | False | 5 | 0.069 | False |
| B1-Standard | kend | 87 | -0.105 | -0.184 | -0.030 | -0.207 | -0.003 | True | 5 | 0.025 | True |
| B1-Kuhn08 | kend | 87 | -0.188 | -0.310 | -0.110 | -0.320 | -0.056 | True | 6 | 0.000 | True |
| B1-M&O10 | kend | 87 | -0.102 | -0.194 | 0.003 | -0.251 | 0.047 | False | 4 | 0.069 | False |
| B1-err_shift | kend | 87 | -0.146 | -0.263 | -0.043 | -0.302 | 0.010 | True | 5 | 0.025 | False |
| B1-random | kend | 87 | 0.448 | 0.290 | 0.572 | 0.234 | 0.662 | True | 6 | 0.000 | True |
| B1-hue_rot | kend | 87 | -0.191 | -0.317 | -0.087 | -0.359 | -0.023 | True | 5 | 0.003 | True |
| B1-Enhanced | ssim | 87 | -0.009 | -0.020 | 0.000 | -0.022 | 0.004 | False | 4 | 0.238 | False |
| B1-Standard | ssim | 87 | -0.014 | -0.022 | -0.006 | -0.024 | -0.004 | True | 5 | 0.003 | True |
| B1-Kuhn08 | ssim | 87 | -0.015 | -0.028 | -0.003 | -0.035 | 0.004 | True | 5 | 0.087 | False |
| B1-M&O10 | ssim | 87 | 0.006 | -0.014 | 0.024 | -0.025 | 0.037 | False | 4 | 1.000 | False |
| B1-err_shift | ssim | 87 | -0.007 | -0.025 | 0.011 | -0.036 | 0.022 | False | 3 | 1.000 | False |
| B1-random | ssim | 87 | 0.073 | 0.064 | 0.084 | 0.059 | 0.087 | True | 6 | 0.000 | True |
| B1-hue_rot | ssim | 87 | 0.006 | -0.008 | 0.021 | -0.015 | 0.028 | False | 5 | 1.000 | False |
| B1-Enhanced | comp | 87 | 0.322 | -0.024 | 0.592 | -0.154 | 0.797 | True | 4 | 0.070 | False |
| B1-Standard | comp | 87 | 0.345 | 0.062 | 0.570 | -0.041 | 0.730 | True | 6 | 0.030 | False |
| B1-Kuhn08 | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-M&O10 | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-err_shift | comp | 87 | 0.471 | 0.230 | 0.698 | 0.091 | 0.851 | True | 6 | 0.000 | True |
| B1-random | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-hue_rot | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
**Per-scene effects on R_HO, OLD.**
| contrast | scene_effects |
|---|---|
| B1-Enhanced | g22:0.800;g23:0.598;g24:0.594;g25:0.628;g26:0.568;g27:0.584 |
| B1-Standard | g22:0.712;g23:0.786;g24:0.601;g25:0.646;g26:0.426;g27:0.626 |
| B1-Kuhn08 | g22:0.499;g23:0.562;g24:0.845;g25:0.868;g26:0.970;g27:0.699 |
| B1-M&O10 | g22:0.300;g23:0.241;g24:0.948;g25:0.743;g26:0.060;g27:0.684 |
| B1-err_shift | g22:0.743;g23:0.484;g24:0.761;g25:0.750;g26:0.604;g27:0.332 |
| B1-random | g22:0.120;g23:0.129;g24:0.300;g25:0.267;g26:0.174;g27:0.074 |
| B1-hue_rot | g22:0.824;g23:0.757;g24:0.842;g25:0.759;g26:0.562;g27:0.564 |
**Reading.** The separation advantage over every comparator is supported by both models, Holm-adjusted, and survives every leave-one-scene-out, before and after rescoring. Verdict flips listed in `06` section 6: composite vs Enhanced/Standard, Kendall vs Enhanced and M&O10, SSIM vs Kuhn08 (now supported, negative), composite vs M&O10 (now not supported). **What it does NOT show:** a "benefit" on Kendall or SSIM: B1 is lower than most comparators on both (negative differences).

## 7.3 Constraints and preservation
- **Tier-1 changed (per cell).** B1, B3, B6: 0 before and after rescoring; Enhanced 0.345 -> 0.468, Standard 0.368 -> 0.511 (table 7.1, column tier1). Random 3.333 -> 2.978. Source RR. v3 g16-g21: B1 0 vs Enhanced 0.236 (OLD) -> 0 vs 0.347 (RESCORED, diff -0.347 [-0.398, -0.287], n = 216) (7.4).
- **Naturalness violations.** v3 g16-g21: B1 0 in 216 cells (OLD and RESCORED); RESCORED Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463 (`rescored/v3root/data/conf_conditions.csv`). v3_2 and v3_3 rescored aggregate naturalness: NOT FOUND (per-cell rows only in `docs/final_eval_v4/data/rescored/v32/rows`, `v33/rows`).
- **Kendall (relationship preservation).** B1 0.552 -> 0.439, B6 0.649 -> 0.548, B3 0.532 -> 0.532, Enhanced 0.652 -> 0.671 (v3_2). v3 H7: B1 minus Enhanced -0.195 [-0.253, -0.121] OLD -> -0.220 [-0.258, -0.183] RESCORED. V4 s01: B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306 (threshold 0.56 unmet; one scene, no CI; V4R section 2).
- **SSIM.** B1 0.972 -> 0.967, B6 0.981 -> 0.971, B3 0.963 -> 0.960 (v3_2); v3 H6 B1 vs Enhanced -0.0003 [-0.009, 0.009] supported (OLD) -> -0.012 [-0.024, 0.001] NOT supported (RESCORED).
- **Composite pass.** B1 0.483 -> 0.259, B6 0.701 -> 0.568, B3 0.471 -> 0.460, Enhanced 0.161 -> 0.086, Standard 0.138 -> 0.094; random 0.000. B6 > B1 in both. Composite thresholds (R_HO >= 0.5, Kendall >= 0.5, SSIM >= 0.95) were round numbers chosen after seeing g16-g21 means.
- **dE from original.** B1 4.867 -> 8.131 (v3_2); v3 `de_orig_moved`: B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147) (`docs/final_eval_v3/data/v3x_vs_B1.csv`; v3, OLD).
**What 7.3 does NOT show:** that B1 preserves relationships as well as Enhanced (it does not: Kendall lower in every table); that rank-order loss matters perceptually (not measured).

## 7.4 v3 Track S hypotheses H1-H8 (g16-g21; R_all legacy metric; EXPLORATORY-V3.1 caveat: R_all includes M1, which B1 optimises)
Question: does B1 exceed shipped and published methods on the pre-registered R_all, and what are its costs? Data: 6 scenes, 216 cells maximum; OLD n = 156 (R metrics, cells without pairs excluded; H5 102; H7 147; H6 and H8 216); RESCORED n = 216 (H5 144; H7 209; `rescored/v3root/data/conf_hypotheses.csv`). Holm over 8; supported only if Holm p < .05, CI excludes null, and sign agrees in >= 5 of 6 scenes.
**Table 7.4a OLD (`docs/final_eval_v3/data/conf_hypotheses.csv`; CONFIRMATORY-ON-MISALIGNED-MASKS).**
| id | cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | cliff | scenes_agree | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1 | B1 | C3 | R_all | 156 | 0.870 | 0.179 | 0.692 | 0.597 | 0.750 | 0.000 | 0.853 | 6 | SUPPORTED |
| H2 | B1 | C2 | R_all | 156 | 0.870 | 0.138 | 0.732 | 0.645 | 0.806 | 0.000 | 0.904 | 6 | SUPPORTED |
| H3 | B1 | KUHN08 | R_all | 156 | 0.870 | 0.430 | 0.440 | 0.333 | 0.540 | 0.000 | 0.654 | 5 | SUPPORTED |
| H4 | B1 | MO10 | R_all | 156 | 0.870 | 0.437 | 0.434 | 0.336 | 0.544 | 0.000 | 0.615 | 6 | SUPPORTED |
| H5 | B1 | DALT_ER | R_all | 102 | 0.977 | 0.287 | 0.690 | 0.624 | 0.766 | 0.000 | 0.882 | 6 | SUPPORTED |
| H6 | B1 | C3 | F | 216 | 0.987 | 0.987 | -0.000 | -0.009 | 0.009 | 0.000 | -0.102 | 2 | SUPPORTED |
| H7 | B1 | C3 | kendall_sub | 147 | 0.570 | 0.765 | -0.195 | -0.253 | -0.121 | 0.000 | -0.490 | 6 | SUPPORTED |
| H8 | B1 | C3 | tier1_changed | 216 | 0.000 | 0.236 | -0.236 | -0.361 | -0.120 | 0.000 | -0.199 | 6 | SUPPORTED |
**Table 7.4b RESCORED (`rescored/v3root/data/conf_hypotheses.csv`; EXPLORATORY-RESCORED).**
| id | cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | cliff | scenes_agree | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1 | B1 | C3 | R_all | 216 | 0.835 | 0.166 | 0.669 | 0.639 | 0.700 | 0.000 | 0.954 | 6 | SUPPORTED |
| H2 | B1 | C2 | R_all | 216 | 0.835 | 0.103 | 0.732 | 0.695 | 0.772 | 0.000 | 0.977 | 6 | SUPPORTED |
| H3 | B1 | KUHN08 | R_all | 216 | 0.835 | 0.335 | 0.500 | 0.384 | 0.617 | 0.000 | 0.796 | 6 | SUPPORTED |
| H4 | B1 | MO10 | R_all | 216 | 0.835 | 0.407 | 0.428 | 0.316 | 0.565 | 0.000 | 0.769 | 6 | SUPPORTED |
| H5 | B1 | DALT_ER | R_all | 144 | 0.912 | 0.325 | 0.587 | 0.553 | 0.626 | 0.000 | 0.986 | 6 | SUPPORTED |
| H6 | B1 | C3 | F | 216 | 0.975 | 0.987 | -0.012 | -0.024 | 0.001 | 0.000 | -0.407 | 5 | not supported |
| H7 | B1 | C3 | kendall_sub | 209 | 0.456 | 0.676 | -0.220 | -0.258 | -0.183 | 0.000 | -0.842 | 6 | SUPPORTED |
| H8 | B1 | C3 | tier1_changed | 216 | 0.000 | 0.347 | -0.347 | -0.398 | -0.287 | 0.000 | -0.259 | 6 | SUPPORTED |
Condition names in the CSV: C3 = Enhanced, C2 = Standard, KUHN08, MO10, DALT_ER = error-shift (copied from `PREREG_V3.md` section 1). Caveats from the source (PR section 1): (1) R_all averages M1, M2, M3, and B1 optimises under M1; scoring under held-out Brettel (R_S_BRE, OLD masks) gives B1 0.957 vs 0.333 / 0.314 / 0.447 / 0.448 / 0.366 (Enhanced, Standard, Kuhn, M&O, error-shift; H1-H5 rows, B1 0.979 on the 102 cells of H5) (EXPLORATORY, `docs/final_eval_v3/data/conf_heldout_H.csv`). (2) Random recolouring scores R_all 0.776-0.816 (3 seeds); B1 beats it by +0.094 [0.035, 0.144] on R_all (Holm p = 5e-4) and +0.149 under Brettel. (3) 60 of 216 cells have no confusable pair (OLD). (4) 13 of 14 B1 failure cells are tritan (`docs/final_eval_v3/logs/failure_analysis.log`; tritan R_all 0.4 is 0.56 under M1 but 0.99 under Brettel).
**Reading.** H1-H5 supported old and rescored (R_all, direction unchanged). H6 flips to not supported. H7 stays a negative finding (B1 worse than Enhanced on Kendall). H8 supported. **Not shown:** that R_all discriminates good from random correction: V2 criteria (ii) for R_all and (iii) FAIL (see 05).

## 7.5 Replication on new scenes g28-g33 (v3_3), B1 and B6 headline
protan+deutan, held-out; OLD n = 168 cells, RESCORED n = 216. B1 R_cc 0.946 [0.846, 1.000] -> 0.685 [0.618, 0.758]; composite B1 0.518 -> 0.255, B6 0.607 -> 0.394; Kendall B1 0.541 -> 0.424; SSIM B1 0.984 -> 0.965; random R_HO 0.845 [0.831, 0.857] on g28-g33 (RESCORED, `rescored/v33_analysis/n1_methods.csv`); the core table (g22-g27) has random 0.835, a different data set. Composite pass with CI (`n1_methods.csv`, PD held-out, all severities): B1 0.255 [0.148, 0.357] (RESCORED) vs 0.518 [0.400, 0.646] (OLD); B6 0.394 [0.255, 0.532] (RESCORED) vs 0.607 [0.500, 0.730] (OLD).

## 7.6 Pareto fronts and matched preservation (R2; v3_2, protan+deutan)
Method: PV32 section 4: 11 methods, three preservation axes (Kendall, SSIM, minus dE-from-original), CI by shared scene-cluster resample; P_dom = share of replicates in which the method is dominated; robustly dominated if >= 0.95, robustly non-dominated if <= 0.05. Matched preservation: strength sweeps alpha (own CIELab interpolation, not a published parameter), no extrapolation outside the sweep range.
**RESCORED Pareto (`rescored/v32root/data/conf32/R2_pareto_PD.csv`).**
| axis | method | x | y_Rcc | on_front | n_dominating | P_dominated | robustly_dominated | robustly_nondominated |
|---|---|---|---|---|---|---|---|---|
| kendall | identity | 0.732 | -4.228 | False | 1 | 0.986 | True | False |
| kendall | random | 0.164 | 0.000 | False | 3 | 1.000 | True | False |
| kendall | hue_rot | 0.777 | -2.928 | True | 0 | 0.000 | False | True |
| kendall | Kuhn08 | 0.649 | -3.279 | False | 2 | 0.989 | True | False |
| kendall | M&O10 | 0.638 | -1.950 | True | 0 | 0.041 | False | True |
| kendall | err_shift | 0.716 | -2.963 | False | 1 | 0.531 | False | False |
| kendall | Enhanced | 0.671 | -3.304 | False | 2 | 0.978 | True | False |
| kendall | Standard | 0.675 | -3.437 | False | 2 | 0.963 | True | False |
| kendall | B1 | 0.439 | 0.676 | False | 2 | 0.998 | True | False |
| kendall | B3 | 0.532 | 0.820 | False | 1 | 0.734 | False | False |
| kendall | B6 | 0.548 | 0.848 | True | 0 | 0.000 | False | True |
| ssim | identity | 1.000 | -4.228 | True | 0 | 0.000 | False | True |
| ssim | random | 0.896 | 0.000 | False | 3 | 1.000 | True | False |
| ssim | hue_rot | 0.976 | -2.928 | True | 0 | 0.522 | False | False |
| ssim | Kuhn08 | 0.976 | -3.279 | False | 2 | 0.969 | True | False |
| ssim | M&O10 | 0.967 | -1.950 | False | 2 | 0.977 | True | False |
| ssim | err_shift | 0.983 | -2.963 | True | 0 | 0.102 | False | False |
| ssim | Enhanced | 0.986 | -3.304 | True | 0 | 0.381 | False | False |
| ssim | Standard | 0.989 | -3.437 | True | 0 | 0.212 | False | False |
| ssim | B1 | 0.967 | 0.676 | False | 1 | 0.968 | True | False |
| ssim | B3 | 0.960 | 0.820 | False | 1 | 0.915 | False | False |
| ssim | B6 | 0.971 | 0.848 | True | 0 | 0.000 | False | True |
| negdE | identity | -0.000 | -4.228 | True | 0 | 0.000 | False | True |
| negdE | random | -26.725 | 0.000 | False | 3 | 1.000 | True | False |
| negdE | hue_rot | -12.736 | -2.928 | False | 3 | 1.000 | True | False |
| negdE | Kuhn08 | -15.521 | -3.279 | False | 5 | 1.000 | True | False |
| negdE | M&O10 | -19.647 | -1.950 | False | 3 | 1.000 | True | False |
| negdE | err_shift | -6.050 | -2.963 | True | 0 | 0.046 | False | True |
| negdE | Enhanced | -2.352 | -3.304 | True | 0 | 0.235 | False | False |
| negdE | Standard | -1.651 | -3.437 | True | 0 | 0.000 | False | True |
| negdE | B1 | -8.131 | 0.676 | False | 1 | 0.977 | True | False |
| negdE | B3 | -8.682 | 0.820 | False | 1 | 0.915 | False | False |
| negdE | B6 | -7.495 | 0.848 | True | 0 | 0.000 | False | True |
**OLD Pareto (`v3_2/data/conf32/R2_pareto_PD.csv`).**
| axis | method | x | y_Rcc | on_front | n_dominating | P_dominated | robustly_dominated | robustly_nondominated |
|---|---|---|---|---|---|---|---|---|
| kendall | identity | 0.732 | -3.423 | False | 2 | 0.972 | True | False |
| kendall | random | 0.104 | 0.000 | False | 3 | 1.000 | True | False |
| kendall | hue_rot | 0.743 | -2.965 | True | 0 | 0.410 | False | False |
| kendall | Kuhn08 | 0.741 | -2.636 | True | 0 | 0.227 | False | False |
| kendall | M&O10 | 0.654 | -1.756 | True | 0 | 0.603 | False | False |
| kendall | err_shift | 0.698 | -2.360 | True | 0 | 0.366 | False | False |
| kendall | Enhanced | 0.652 | -2.379 | False | 2 | 0.808 | False | False |
| kendall | Standard | 0.657 | -2.509 | False | 1 | 0.856 | False | False |
| kendall | B1 | 0.552 | 0.954 | True | 0 | 0.338 | False | False |
| kendall | B3 | 0.532 | 0.872 | False | 2 | 0.998 | True | False |
| kendall | B6 | 0.649 | 0.930 | True | 0 | 0.000 | False | True |
| ssim | identity | 1.000 | -3.423 | True | 0 | 0.000 | False | True |
| ssim | random | 0.899 | 0.000 | False | 3 | 1.000 | True | False |
| ssim | hue_rot | 0.966 | -2.965 | False | 7 | 1.000 | True | False |
| ssim | Kuhn08 | 0.988 | -2.636 | True | 0 | 0.236 | False | False |
| ssim | M&O10 | 0.966 | -1.756 | False | 2 | 0.999 | True | False |
| ssim | err_shift | 0.979 | -2.360 | False | 1 | 0.680 | False | False |
| ssim | Enhanced | 0.982 | -2.379 | True | 0 | 0.713 | False | False |
| ssim | Standard | 0.987 | -2.509 | True | 0 | 0.216 | False | False |
| ssim | B1 | 0.972 | 0.954 | True | 0 | 0.324 | False | False |
| ssim | B3 | 0.963 | 0.872 | False | 2 | 0.998 | True | False |
| ssim | B6 | 0.981 | 0.930 | True | 0 | 0.017 | False | True |
| negdE | identity | -0.000 | -3.423 | True | 0 | 0.000 | False | True |
| negdE | random | -23.639 | 0.000 | False | 3 | 1.000 | True | False |
| negdE | hue_rot | -18.572 | -2.965 | False | 8 | 1.000 | True | False |
| negdE | Kuhn08 | -7.705 | -2.636 | False | 6 | 1.000 | True | False |
| negdE | M&O10 | -12.508 | -1.756 | False | 3 | 1.000 | True | False |
| negdE | err_shift | -4.461 | -2.360 | False | 1 | 0.937 | False | False |
| negdE | Enhanced | -2.496 | -2.379 | True | 0 | 0.312 | False | False |
| negdE | Standard | -1.899 | -2.509 | True | 0 | 0.003 | False | True |
| negdE | B1 | -4.867 | 0.954 | True | 0 | 0.338 | False | False |
| negdE | B3 | -6.520 | 0.872 | False | 2 | 0.998 | True | False |
| negdE | B6 | -3.959 | 0.930 | True | 0 | 0.000 | False | True |
**RESCORED matched preservation (`R2_matched_PD.csv`).**
| sweep | axis | B1_x | B1_Rcc | curve_Rcc_at_B1x | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| Kuhn08_alpha | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| Kuhn08_alpha | dE_orig | -8.131 | 0.676 | -3.792 | 4.468 | 3.990 | 5.055 | True |
| Kuhn08_tau | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| Kuhn08_tau | dE_orig | -8.131 | 0.676 | nan | nan | nan | nan | False |
| M&O10_alpha | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| M&O10_alpha | dE_orig | -8.131 | 0.676 | -4.013 | 4.689 | 4.234 | 5.271 | True |
**OLD matched preservation.**
| sweep | axis | B1_x | B1_Rcc | curve_Rcc_at_B1x | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| Kuhn08_alpha | kendall | 0.552 | 0.954 | nan | nan | nan | nan | False |
| Kuhn08_alpha | dE_orig | -4.867 | 0.954 | -3.157 | 4.110 | 3.243 | 6.009 | True |
| Kuhn08_tau | kendall | 0.552 | 0.954 | nan | nan | nan | nan | False |
| Kuhn08_tau | dE_orig | -4.867 | 0.954 | nan | nan | 3.190 | 4.162 | False |
| M&O10_alpha | kendall | 0.552 | 0.954 | nan | nan | 2.553 | 6.789 | False |
| M&O10_alpha | dE_orig | -4.867 | 0.954 | -3.279 | 4.232 | 3.233 | 6.178 | True |
Source narrative (OLD, RV R2, CC): "B1 is on the front on all three axes but not robustly (P_dominated 0.34 on Kendall); B6 nearly dominates it; B3, Standard, Enhanced, random, identity dominated; at matched dE-from-original B1 beats both sweeps (+4.1 and +4.2 R_cc, CI > 0); matched Kendall NOT TESTABLE (B1's Kendall 0.55 lies below every sweep point)". Rescored narrative text: NOT FOUND in a document (tables above are the rescored data). **Not shown:** that B1 is uniquely Pareto-optimal.


**Figures (re-plotted from the rescored CSVs, EXPLORATORY-RESCORED; `14_figure_index.md`):** `figures/07_rescored_Rcc_composite_all_methods.png` (7.1), `figures/07_rescored_pareto_fronts.png` (7.6), `figures/07_old_vs_rescored_B1_B6.png` (06 and 7.1). Figures made on the pre-fix data are marked OLD in the index and are not used.
