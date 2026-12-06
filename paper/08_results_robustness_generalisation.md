# 08 Results: robustness, simulator transfer, novelty claims, generalisation

Same conventions as 07 (simulated observers; OLD = CONFIRMATORY-ON-MISALIGNED-MASKS; RESCORED = EXPLORATORY-RESCORED, primary).

## 8.1 Question B: does a correction optimised under one simulator hold under others? (R3; v3_2, g22-g27)
**Method.** B1 optimised under simulator A in {M1 (= S_MAC), S_BRE, S_VIE (not tritan)} and scored under B in {M1, M2, M3, S_BRE, S_VIE (not tritan), S_MAC}; transfer ratio = mean off-diagonal R_cc / mean diagonal R_cc; transfer HOLDS iff ratio >= 0.8 with CI lower bound >= 0.6 (PV32 section 5).
**Table 8.1a RESCORED (`rescored/v32root/data/conf32/R3_transfer.csv`)**
| stratum | diag_Rcc | offdiag_Rcc | transfer_ratio | ratio_lo | ratio_hi | transfer_holds | n |
|---|---|---|---|---|---|---|---|
| PD | 0.692 | 0.674 | 0.974 | 0.944 | 1.025 | True | 144 |
| TRI | 0.946 | 0.118 | 0.125 | -0.167 | 0.401 | False | 70 |
**Table 8.1b OLD (`v3_2/data/conf32/R3_transfer.csv`)**
| stratum | diag_Rcc | offdiag_Rcc | transfer_ratio | ratio_lo | ratio_hi | transfer_holds | n |
|---|---|---|---|---|---|---|---|
| PD | 0.972 | 0.882 | 0.908 | 0.833 | 0.946 | True | 110 |
| TRI | 0.853 | 0.056 | 0.065 | -0.708 | 0.442 | False | 62 |
Reading: protan+deutan transfer holds (0.908 [0.833, 0.946] OLD -> 0.974 [0.944, 1.025] RESCORED); tritan does not (0.065 [-0.708, 0.442] -> 0.125 [-0.167, 0.401], CI includes 0, n = 62 -> 70). OLD narrative (RV R3): B1 optimised under S_BRE or S_VIE and scored under M1/S_MAC gives only 0.70-0.71 R_cc (M1 and S_MAC are the same family: duplicates in the matrix). Full matrix: `docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv`; no rescored plot of this matrix was made (MISSING in `14_figure_index.md`). **Not shown:** which simulator is correct.

## 8.2 Tritan: separate strata (never pooled with protan/deutan)
S_BRE and M2 are reported separately (PV32 section 2). M2 is the Viénot-style tritan approximation, not a published tritan model.
**RESCORED, tritan under S_BRE (n per CSV).**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 65 | 0.319 | 0.857 | -3.776 | -4.126 | -3.442 | 0.046 | 0.730 | 1.000 | 0.000 | 0.000 |
| random | 65 | 0.857 | 0.857 | 0.000 | 0.000 | 0.000 | 0.000 | 0.171 | 0.893 | 26.715 | 2.769 |
| Kuhn08 | 65 | 0.455 | 0.857 | -2.823 | -3.509 | -2.263 | 0.000 | 0.668 | 0.965 | 17.702 | 2.769 |
| M&O10 | 65 | 0.554 | 0.857 | -2.127 | -2.618 | -1.636 | 0.031 | 0.684 | 0.968 | 18.815 | 1.985 |
| Enhanced | 65 | 0.501 | 0.857 | -2.502 | -2.764 | -2.214 | 0.138 | 0.649 | 0.989 | 2.333 | 0.446 |
| Standard | 65 | 0.497 | 0.857 | -2.530 | -2.892 | -1.988 | 0.123 | 0.674 | 0.986 | 2.224 | 0.538 |
| B1 | 65 | 0.915 | 0.857 | 0.405 | 0.107 | 0.621 | 0.308 | 0.490 | 0.975 | 5.270 | 0.000 |
| B3 | 65 | 0.866 | 0.857 | 0.059 | -0.438 | 0.407 | 0.308 | 0.538 | 0.966 | 5.499 | 0.000 |
| B6 | 65 | 0.851 | 0.857 | -0.043 | -0.526 | 0.328 | 0.400 | 0.582 | 0.977 | 4.606 | 0.000 |
| B1_wrong_observer | 65 | 0.878 | 0.857 | 0.144 | -0.077 | 0.378 | 0.262 | 0.440 | 0.966 | 8.179 | 0.000 |
**RESCORED, tritan under M2.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 65 | 0.261 | 0.863 | -4.397 | -4.945 | -3.930 | 0.046 | 0.730 | 1.000 | 0.000 | 0.000 |
| random | 65 | 0.863 | 0.863 | 0.000 | 0.000 | 0.000 | 0.000 | 0.171 | 0.893 | 26.715 | 2.769 |
| Kuhn08 | 65 | 0.470 | 0.863 | -2.872 | -3.524 | -2.209 | 0.000 | 0.668 | 0.965 | 17.702 | 2.769 |
| M&O10 | 65 | 0.588 | 0.863 | -2.009 | -2.495 | -1.556 | 0.031 | 0.684 | 0.968 | 18.815 | 1.985 |
| Enhanced | 65 | 0.435 | 0.863 | -3.127 | -3.604 | -2.664 | 0.138 | 0.649 | 0.989 | 2.333 | 0.446 |
| Standard | 65 | 0.421 | 0.863 | -3.229 | -3.617 | -2.953 | 0.123 | 0.674 | 0.986 | 2.224 | 0.538 |
| B1 | 65 | 0.749 | 0.863 | -0.832 | -1.409 | -0.317 | 0.308 | 0.490 | 0.975 | 5.270 | 0.000 |
| B3 | 65 | 0.598 | 0.863 | -1.938 | -2.700 | -1.295 | 0.308 | 0.538 | 0.966 | 5.499 | 0.000 |
| B6 | 65 | 0.629 | 0.863 | -1.708 | -2.214 | -1.237 | 0.400 | 0.582 | 0.977 | 4.606 | 0.000 |
| B1_wrong_observer | 65 | 0.846 | 0.863 | -0.123 | -0.597 | 0.309 | 0.262 | 0.440 | 0.966 | 8.179 | 0.000 |
**OLD, tritan under S_BRE.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 59 | 0.256 | 0.850 | -3.949 | -5.189 | -3.205 | 0.017 | 0.797 | 1.000 | 0.000 | 0.000 |
| random | 59 | 0.850 | 0.850 | 0.000 | 0.000 | 0.000 | 0.000 | 0.093 | 0.901 | 23.198 | 2.898 |
| Kuhn08 | 59 | 0.608 | 0.850 | -1.605 | -2.275 | -0.975 | 0.000 | 0.787 | 0.980 | 12.740 | 2.898 |
| M&O10 | 59 | 0.583 | 0.850 | -1.775 | -3.036 | -1.059 | 0.000 | 0.746 | 0.967 | 12.522 | 1.864 |
| Enhanced | 59 | 0.424 | 0.850 | -2.832 | -4.297 | -1.719 | 0.102 | 0.726 | 0.988 | 2.133 | 0.407 |
| Standard | 59 | 0.454 | 0.850 | -2.634 | -3.627 | -1.757 | 0.119 | 0.722 | 0.986 | 2.341 | 0.271 |
| B1 | 59 | 0.925 | 0.850 | 0.501 | 0.115 | 0.821 | 0.492 | 0.612 | 0.980 | 3.282 | 0.000 |
| B3 | 59 | 0.859 | 0.850 | 0.061 | -0.314 | 0.390 | 0.322 | 0.572 | 0.967 | 5.128 | 0.000 |
| B6 | 59 | 0.871 | 0.850 | 0.143 | -0.200 | 0.494 | 0.356 | 0.636 | 0.984 | 2.948 | 0.000 |
| B1_wrong_observer | 59 | 0.741 | 0.850 | -0.725 | -2.124 | 0.069 | 0.390 | 0.577 | 0.980 | 3.752 | 0.000 |
**OLD, tritan under M2.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 59 | 0.279 | 0.876 | -4.805 | -5.633 | -4.147 | 0.017 | 0.797 | 1.000 | 0.000 | 0.000 |
| random | 59 | 0.876 | 0.876 | 0.000 | 0.000 | 0.000 | 0.000 | 0.093 | 0.901 | 23.198 | 2.898 |
| Kuhn08 | 59 | 0.651 | 0.876 | -1.812 | -2.525 | -0.861 | 0.000 | 0.787 | 0.980 | 12.740 | 2.898 |
| M&O10 | 59 | 0.636 | 0.876 | -1.930 | -2.883 | -0.782 | 0.000 | 0.746 | 0.967 | 12.522 | 1.864 |
| Enhanced | 59 | 0.415 | 0.876 | -3.711 | -4.988 | -2.695 | 0.102 | 0.726 | 0.988 | 2.133 | 0.407 |
| Standard | 59 | 0.406 | 0.876 | -3.782 | -4.960 | -2.877 | 0.119 | 0.722 | 0.986 | 2.341 | 0.271 |
| B1 | 59 | 0.782 | 0.876 | -0.756 | -1.571 | -0.168 | 0.492 | 0.612 | 0.980 | 3.282 | 0.000 |
| B3 | 59 | 0.696 | 0.876 | -1.447 | -2.244 | -0.889 | 0.322 | 0.572 | 0.967 | 5.128 | 0.000 |
| B6 | 59 | 0.688 | 0.876 | -1.517 | -2.224 | -0.804 | 0.356 | 0.636 | 0.984 | 2.948 | 0.000 |
| B1_wrong_observer | 59 | 0.760 | 0.876 | -0.932 | -1.990 | -0.229 | 0.390 | 0.577 | 0.980 | 3.752 | 0.000 |
Reading: under S_BRE B1 R_cc 0.501 [0.115, 0.821] OLD -> 0.405 [0.107, 0.621] RESCORED; under M2 -0.756 [-1.57, -0.17] OLD -> -0.832 RESCORED (below random, unchanged verdict). So tritan results depend on which tritan model is trusted. Tritan wrong-observer margin is not significant (RV R1). **Not shown:** that tritan correction works for any real observer.

## 8.3 N1: random recolouring vs published methods on separation-only metrics (v3_3, g28-g33; PREREG_V3_3 section 4)
Claim text: "On separation-only metrics, random recolouring of a scene scores above the published methods we tested, while identity is correctly rejected; preservation-aware metrics rank random last." Published = Kuhn08, M&O10, Standard, Enhanced. Data: 6 scenes, 3 kinds x severities 0.4/0.7/1.0; headline protan+deutan held-out, severities pooled (all). OLD n = 168 cells, RESCORED n = 216.
**Table 8.3a RESCORED, PD held-out (`rescored/v33_analysis/n1_methods.csv`, regime HO, sev all).** Columns: R, mn = min pair dE00, me = mean pair dE00, rcc, comp = composite pass, kend, ssim, dE, t1 = Tier-1 changed (each with CI where printed).
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 216 | 6 | 0.169 | 0.147 | 0.187 | 5.360 | 9.309 | -4.373 | -4.761 | -3.931 | 0.065 | 0.014 | 0.125 | 0.722 | 1.000 | 0.000 | 0.000 |
| random | 216 | 6 | 0.845 | 0.831 | 0.857 | 9.597 | 26.889 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.174 | 0.895 | 26.555 | 2.917 |
| hue_rot | 216 | 6 | 0.401 | 0.289 | 0.499 | 5.465 | 12.451 | -2.874 | -3.451 | -2.410 | 0.005 | 0.000 | 0.014 | 0.783 | 0.975 | 14.655 | 2.537 |
| Kuhn08 | 216 | 6 | 0.270 | 0.138 | 0.421 | 4.089 | 12.714 | -3.724 | -4.497 | -2.883 | 0.000 | 0.000 | 0.000 | 0.584 | 0.956 | 16.046 | 2.917 |
| M&O10 | 216 | 6 | 0.391 | 0.288 | 0.482 | 3.950 | 12.298 | -2.937 | -3.715 | -2.251 | 0.042 | 0.000 | 0.125 | 0.688 | 0.974 | 15.557 | 2.028 |
| err_shift | 216 | 6 | 0.321 | 0.269 | 0.380 | 5.437 | 10.871 | -3.392 | -3.679 | -3.110 | 0.005 | 0.000 | 0.014 | 0.696 | 0.980 | 6.149 | 2.028 |
| Enhanced | 216 | 6 | 0.352 | 0.318 | 0.386 | 5.603 | 11.826 | -3.194 | -3.543 | -2.806 | 0.111 | 0.051 | 0.171 | 0.623 | 0.985 | 2.724 | 0.356 |
| Standard | 216 | 6 | 0.282 | 0.255 | 0.309 | 5.681 | 10.695 | -3.644 | -4.007 | -3.230 | 0.074 | 0.019 | 0.130 | 0.673 | 0.991 | 1.330 | 0.426 |
| B1 | 216 | 6 | 0.951 | 0.939 | 0.965 | 14.681 | 26.370 | 0.685 | 0.618 | 0.758 | 0.255 | 0.148 | 0.356 | 0.424 | 0.965 | 8.225 | 0.000 |
| B3 | 216 | 6 | 0.953 | 0.924 | 0.971 | 13.588 | 26.532 | 0.697 | 0.494 | 0.813 | 0.296 | 0.218 | 0.375 | 0.476 | 0.953 | 9.686 | 0.000 |
| B6 | 216 | 6 | 0.969 | 0.947 | 0.984 | 14.066 | 25.141 | 0.802 | 0.646 | 0.894 | 0.394 | 0.255 | 0.532 | 0.511 | 0.964 | 8.192 | 0.000 |
| B1_wrong | 216 | 6 | 0.930 | 0.914 | 0.947 | 13.509 | 25.660 | 0.546 | 0.452 | 0.651 | 0.245 | 0.144 | 0.338 | 0.428 | 0.965 | 8.225 | 0.000 |
**Table 8.3b OLD, PD held-out (`v3_3/data/analysis/n1_methods.csv`).**
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 168 | 6 | 0.119 | 0.075 | 0.172 | 7.079 | 9.109 | -4.352 | -5.995 | -3.085 | 0.030 | 0.005 | 0.069 | 0.648 | 1.000 | 0.000 | 0.000 |
| random | 168 | 6 | 0.835 | 0.787 | 0.875 | 14.885 | 26.623 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.042 | 0.900 | 24.343 | 3.095 |
| hue_rot | 168 | 6 | 0.227 | 0.126 | 0.350 | 7.551 | 9.877 | -3.696 | -5.761 | -2.310 | 0.006 | 0.000 | 0.018 | 0.687 | 0.973 | 15.046 | 2.750 |
| Kuhn08 | 168 | 6 | 0.297 | 0.179 | 0.437 | 9.991 | 17.089 | -3.266 | -4.519 | -2.407 | 0.000 | 0.000 | 0.000 | 0.612 | 0.986 | 8.721 | 3.095 |
| M&O10 | 168 | 6 | 0.314 | 0.285 | 0.341 | 7.076 | 11.091 | -3.164 | -4.498 | -2.285 | 0.018 | 0.000 | 0.073 | 0.653 | 0.971 | 9.841 | 2.006 |
| err_shift | 168 | 6 | 0.338 | 0.235 | 0.428 | 7.754 | 11.093 | -3.018 | -4.567 | -1.959 | 0.030 | 0.000 | 0.061 | 0.664 | 0.978 | 4.256 | 1.863 |
| Enhanced | 168 | 6 | 0.281 | 0.180 | 0.389 | 7.511 | 10.733 | -3.363 | -5.419 | -1.896 | 0.089 | 0.020 | 0.179 | 0.558 | 0.984 | 2.156 | 0.321 |
| Standard | 168 | 6 | 0.241 | 0.181 | 0.319 | 7.783 | 10.392 | -3.611 | -5.458 | -2.183 | 0.060 | 0.016 | 0.138 | 0.622 | 0.991 | 1.470 | 0.268 |
| B1 | 168 | 6 | 0.991 | 0.978 | 1.000 | 20.974 | 25.696 | 0.946 | 0.846 | 1.000 | 0.518 | 0.400 | 0.646 | 0.541 | 0.984 | 3.883 | 0.000 |
| B3 | 168 | 6 | 0.966 | 0.945 | 0.986 | 16.783 | 24.854 | 0.795 | 0.602 | 0.928 | 0.363 | 0.250 | 0.466 | 0.499 | 0.967 | 5.444 | 0.000 |
| B6 | 168 | 6 | 0.976 | 0.955 | 0.996 | 16.671 | 21.509 | 0.856 | 0.713 | 0.973 | 0.607 | 0.500 | 0.730 | 0.601 | 0.986 | 3.373 | 0.000 |
| B1_wrong | 168 | 6 | 0.968 | 0.943 | 0.989 | 19.439 | 24.764 | 0.803 | 0.604 | 0.940 | 0.476 | 0.350 | 0.617 | 0.561 | 0.984 | 3.878 | 0.000 |
**Criteria (pre-registered) and outcome.** (a) R_HO(random) minus best published > 0 with CI lower > 0: OLD +0.52 [0.39, 0.55] PASS; RESCORED R +0.454. (b) same on mean pair dE00: OLD +9.5 [3.5, 15.1] PASS; RESCORED +14.2. (c) composite pass rate random < minimum of four published: 0.000 vs 0.000 (Kuhn08 also 0): FAIL (tie, strict rule, not relaxed, D26) both. (d) AUC(B1 vs identity, R_HO) > 0.9 with lower CI > 0.5: OLD 0.979 [0.961, 0.994] PASS. VERDICT: N1 NOT SUPPORTED as pre-registered (criterion c), unchanged on rescore (CN section 4: TRI M2 criterion d now passes).
**Control discrimination, AUC (B1 vs control, matched cells, HO, PD; `n1_auc.csv`).** RESCORED:
| stratum | regime | sev | metric | control | auc | lo | hi |
|---|---|---|---|---|---|---|---|
| PD | HO | all | R | identity | 1.000 | 1.000 | 1.000 |
| PD | HO | all | R | random | 0.924 | 0.873 | 0.972 |
| PD | HO | all | R | B1_wrong | 0.583 | 0.569 | 0.597 |
| PD | HO | all | mn | identity | 0.995 | 0.986 | 1.000 |
| PD | HO | all | mn | random | 0.917 | 0.847 | 0.977 |
| PD | HO | all | mn | B1_wrong | 0.625 | 0.595 | 0.664 |
| PD | HO | all | me | identity | 1.000 | 1.000 | 1.000 |
| PD | HO | all | me | random | 0.431 | 0.250 | 0.611 |
| PD | HO | all | me | B1_wrong | 0.583 | 0.542 | 0.625 |
| PD | HO | all | comp | identity | 0.595 | 0.551 | 0.648 |
| PD | HO | all | comp | random | 0.627 | 0.574 | 0.678 |
| PD | HO | all | comp | B1_wrong | 0.505 | 0.479 | 0.525 |
| PD | HO | all | kend | identity | 0.019 | 0.002 | 0.051 |
| PD | HO | all | kend | random | 0.974 | 0.957 | 0.991 |
| PD | HO | all | kend | B1_wrong | 0.460 | 0.426 | 0.486 |
| PD | HO | all | ssim | identity | 0.000 | 0.000 | 0.000 |
| PD | HO | all | ssim | random | 0.995 | 0.986 | 1.000 |
| PD | HO | all | ssim | B1_wrong | 0.500 | 0.500 | 0.500 |
OLD (`v3_3/data/analysis/n1_auc.csv`):
| stratum | regime | sev | metric | control | auc | lo | hi |
|---|---|---|---|---|---|---|---|
| PD | HO | all | R | identity | 0.979 | 0.961 | 0.994 |
| PD | HO | all | R | random | 0.958 | 0.934 | 0.978 |
| PD | HO | all | R | B1_wrong | 0.539 | 0.514 | 0.562 |
| PD | HO | all | mn | identity | 0.994 | 0.984 | 1.000 |
| PD | HO | all | mn | random | 0.792 | 0.680 | 0.902 |
| PD | HO | all | mn | B1_wrong | 0.586 | 0.542 | 0.633 |
| PD | HO | all | me | identity | 0.994 | 0.984 | 1.000 |
| PD | HO | all | me | random | 0.452 | 0.189 | 0.750 |
| PD | HO | all | me | B1_wrong | 0.574 | 0.534 | 0.610 |
| PD | HO | all | comp | identity | 0.744 | 0.676 | 0.812 |
| PD | HO | all | comp | random | 0.759 | 0.700 | 0.823 |
| PD | HO | all | comp | B1_wrong | 0.521 | 0.509 | 0.530 |
| PD | HO | all | kend | identity | 0.330 | 0.117 | 0.540 |
| PD | HO | all | kend | random | 0.913 | 0.800 | 0.968 |
| PD | HO | all | kend | B1_wrong | 0.511 | 0.455 | 0.554 |
| PD | HO | all | ssim | identity | 0.006 | 0.000 | 0.016 |
| PD | HO | all | ssim | random | 1.000 | 1.000 | 1.000 |
| PD | HO | all | ssim | B1_wrong | 0.497 | 0.491 | 0.500 |
FM 5c: AUC R vs random 0.958 [0.934, 0.978] OLD, 0.924 [0.873, 0.972] RESCORED; vs wrong observer 0.539 [0.514, 0.562] OLD, 0.583 [0.569, 0.597] RESCORED. Ranks of random among all methods (`n1_ranks.csv`) and Kendall tau between method rankings (`n1_tau.csv`): in `paper/data/final_eval_v4__data__rescored__v33_analysis__n1_ranks.csv`, `..._n1_tau.csv`. OLD narrative (NC N1): random rank 1 on R, min, mean dE, R_cc among random + 4 published; rank 4-5 of 5 on composite, Kendall, SSIM; among all 11 methods R and R_cc rank 4 (below B1, B3, B6), mean pair dE rank 1, composite 10, Kendall 11, SSIM 11; tau R vs Kendall -0.38 [-0.75, -0.09], R vs SSIM -0.35 [-0.53, -0.05], mean dE vs Kendall -0.60 [-0.78, -0.27] (separation and preservation rank methods in opposite directions).
**Tritan rows.** OLD: a and b pass, c fails (0 vs 0), d passes for S_BRE (0.92) and fails for M2 (0.89 < 0.9). Tables:
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 108 | 6 | 0.381 | 0.360 | 0.402 | 5.500 | 11.566 | -4.033 | -4.672 | -3.599 | 0.009 | 0.000 | 0.028 | 0.744 | 1.000 | 0.000 | 0.000 |
| random | 108 | 6 | 0.877 | 0.866 | 0.891 | 10.427 | 28.359 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.156 | 0.895 | 26.555 | 2.917 |
| hue_rot | 108 | 6 | 0.513 | 0.443 | 0.561 | 6.343 | 13.528 | -2.957 | -3.566 | -2.476 | 0.000 | 0.000 | 0.000 | 0.737 | 0.976 | 15.904 | 2.565 |
| Kuhn08 | 108 | 6 | 0.402 | 0.331 | 0.472 | 4.904 | 12.615 | -3.857 | -4.576 | -3.162 | 0.000 | 0.000 | 0.000 | 0.647 | 0.932 | 21.658 | 2.917 |
| M&O10 | 108 | 6 | 0.542 | 0.450 | 0.640 | 4.889 | 15.351 | -2.723 | -3.297 | -2.188 | 0.028 | 0.000 | 0.083 | 0.610 | 0.972 | 18.067 | 2.028 |
| err_shift | 0 | 6 | nan | 0.000 | 0.000 | nan | nan | nan | -8.158 | -6.439 | nan | 0.000 | 0.000 | nan | nan | nan | nan |
| Enhanced | 108 | 6 | 0.554 | 0.511 | 0.589 | 6.031 | 13.863 | -2.623 | -3.061 | -2.248 | 0.093 | 0.019 | 0.194 | 0.663 | 0.984 | 2.452 | 0.491 |
| Standard | 108 | 6 | 0.519 | 0.460 | 0.579 | 5.818 | 13.129 | -2.912 | -3.142 | -2.686 | 0.074 | 0.019 | 0.148 | 0.687 | 0.989 | 1.660 | 0.389 |
| B1 | 108 | 6 | 0.882 | 0.835 | 0.923 | 12.337 | 21.673 | 0.045 | -0.509 | 0.420 | 0.361 | 0.241 | 0.481 | 0.462 | 0.978 | 4.844 | 0.000 |
| B3 | 108 | 6 | 0.815 | 0.780 | 0.850 | 9.788 | 19.349 | -0.504 | -0.955 | -0.148 | 0.278 | 0.194 | 0.380 | 0.522 | 0.977 | 4.878 | 0.000 |
| B6 | 108 | 6 | 0.801 | 0.758 | 0.840 | 10.166 | 18.254 | -0.618 | -1.187 | -0.222 | 0.389 | 0.306 | 0.481 | 0.573 | 0.983 | 3.705 | 0.000 |
| B1_wrong | 108 | 6 | 0.877 | 0.852 | 0.904 | 12.035 | 25.054 | -0.000 | -0.292 | 0.249 | 0.241 | 0.157 | 0.333 | 0.405 | 0.964 | 8.478 | 0.000 |
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 108 | 6 | 0.227 | 0.145 | 0.310 | 3.126 | 10.158 | -4.912 | -5.492 | -4.371 | 0.009 | 0.000 | 0.028 | 0.744 | 1.000 | 0.000 | 0.000 |
| random | 108 | 6 | 0.869 | 0.854 | 0.884 | 10.140 | 33.585 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.156 | 0.895 | 26.555 | 2.917 |
| hue_rot | 108 | 6 | 0.485 | 0.350 | 0.599 | 3.882 | 16.123 | -2.935 | -3.747 | -2.142 | 0.000 | 0.000 | 0.000 | 0.737 | 0.976 | 15.904 | 2.565 |
| Kuhn08 | 108 | 6 | 0.391 | 0.276 | 0.496 | 4.326 | 14.556 | -3.659 | -4.242 | -3.007 | 0.000 | 0.000 | 0.000 | 0.647 | 0.932 | 21.658 | 2.917 |
| M&O10 | 108 | 6 | 0.541 | 0.428 | 0.637 | 3.624 | 18.147 | -2.512 | -3.025 | -2.084 | 0.028 | 0.000 | 0.083 | 0.610 | 0.972 | 18.067 | 2.028 |
| err_shift | 0 | 6 | nan | 0.000 | 0.000 | nan | nan | nan | -7.644 | -5.845 | nan | 0.000 | 0.000 | nan | nan | nan | nan |
| Enhanced | 108 | 6 | 0.384 | 0.282 | 0.495 | 3.395 | 12.873 | -3.706 | -4.247 | -2.987 | 0.093 | 0.019 | 0.194 | 0.663 | 0.984 | 2.452 | 0.491 |
| Standard | 108 | 6 | 0.335 | 0.221 | 0.459 | 3.331 | 12.047 | -4.086 | -4.624 | -3.352 | 0.074 | 0.019 | 0.148 | 0.687 | 0.989 | 1.660 | 0.389 |
| B1 | 108 | 6 | 0.675 | 0.601 | 0.742 | 6.615 | 21.275 | -1.483 | -2.100 | -0.882 | 0.361 | 0.241 | 0.481 | 0.462 | 0.978 | 4.844 | 0.000 |
| B3 | 108 | 6 | 0.558 | 0.474 | 0.640 | 5.347 | 18.449 | -2.378 | -3.237 | -1.645 | 0.278 | 0.194 | 0.380 | 0.522 | 0.977 | 4.878 | 0.000 |
| B6 | 108 | 6 | 0.531 | 0.443 | 0.612 | 4.958 | 17.531 | -2.583 | -3.286 | -1.916 | 0.389 | 0.306 | 0.481 | 0.573 | 0.983 | 3.705 | 0.000 |
| B1_wrong | 108 | 6 | 0.819 | 0.767 | 0.859 | 9.622 | 26.384 | -0.387 | -0.932 | -0.053 | 0.241 | 0.157 | 0.333 | 0.405 | 0.964 | 8.478 | 0.000 |
**What N1 does NOT show:** that random beats B1, B3 or B6 (it does not on R); anything about the original full pipelines of Kuhn08/M&O10 (steps 1 and 3 of Kuhn08 replaced; Rasche, Huang, 2018+ methods not tested); that mean pair dE separates B1 from random (CI includes 0.5); human perception. Literature verdict: novel to our knowledge, with CVD-MET and the 2021 survey unread (LN).

## 8.4 N2: displacement-cost sweep and trade-off curve (v3_3; PREREG_V3_3 section 5)
Sweep: lam in {0, 6.53294, 13.06588, 26.13176 (default), 52.26353, 104.52706, 209.05412, 418.10824} (multiples 0, 0.25, 0.5, 1, 2, 4, 8, 16 of default); other B1 parameters fixed; optimised under M1; scored held-out. Hypervolume reference points R_cc = -4.0 and preservation 0.0 (Kendall), 0.80 (SSIM), -30 (minus dE_orig).
**Hypervolume, RESCORED (`rescored/v33_analysis/n2_hv.csv`; hv_sweep vs hv_published, diff with CI).**
| stratum | regime | axis | hv_sweep | hv_published | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | 2.686 | 0.731 | 1.955 | 1.518 | 2.307 | True |
| PD | HO | ssim | 0.878 | 0.196 | 0.682 | 0.587 | 0.750 | True |
| PD | HO | ndE | 122.059 | 26.189 | 95.870 | 87.128 | 102.159 | True |
| TRI | HO_BRE | kend | 2.424 | 0.939 | 1.486 | 0.945 | 1.719 | True |
| TRI | HO_BRE | ssim | 0.785 | 0.259 | 0.525 | 0.385 | 0.578 | True |
| TRI | HO_BRE | ndE | 112.855 | 38.785 | 74.069 | 62.437 | 80.829 | True |
| TRI | HO_M2 | kend | 1.592 | 0.925 | 0.667 | -0.007 | 1.218 | False |
| TRI | HO_M2 | ssim | 0.575 | 0.259 | 0.316 | 0.122 | 0.493 | True |
| TRI | HO_M2 | ndE | 81.582 | 22.338 | 59.244 | 39.046 | 74.478 | True |
**Hypervolume, OLD (`v3_3/data/analysis/n2_hv.csv`).**
| stratum | regime | axis | hv_sweep | hv_published | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | 2.906 | 0.546 | 2.360 | 1.579 | 3.033 | True |
| PD | HO | ssim | 0.944 | 0.156 | 0.788 | 0.539 | 0.944 | True |
| PD | HO | ndE | 137.680 | 22.114 | 115.566 | 78.084 | 138.160 | True |
| TRI | HO_BRE | kend | 2.736 | 1.459 | 1.277 | 0.501 | 1.958 | True |
| TRI | HO_BRE | ssim | 0.800 | 0.379 | 0.421 | 0.285 | 0.617 | True |
| TRI | HO_BRE | ndE | 118.470 | 50.422 | 68.048 | 52.033 | 91.605 | True |
| TRI | HO_M2 | kend | 2.076 | 1.503 | 0.573 | -0.223 | 1.136 | False |
| TRI | HO_M2 | ssim | 0.629 | 0.375 | 0.254 | 0.088 | 0.404 | True |
| TRI | HO_M2 | ndE | 92.892 | 40.269 | 52.622 | 32.770 | 68.333 | True |
**Matched preservation, RESCORED (`n2_matched.csv`; diff = curve minus published at the published method's x; testable only inside the sweep range).**
| stratum | regime | axis | published | testable | diff | lo | hi | frac_finite | supported |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | Kuhn08 | True | 2.769 | 0.691 | 4.252 | 1.000 | True |
| PD | HO | kend | M&O10 | True | -0.500 | -1.552 | 2.096 | 0.777 | False |
| PD | HO | kend | Standard | True | 0.626 | 0.299 | 1.306 | 1.000 | True |
| PD | HO | kend | Enhanced | True | 1.397 | 0.916 | 1.947 | 1.000 | True |
| PD | HO | ssim | Kuhn08 | True | 4.519 | 2.819 | 5.228 | 0.745 | True |
| PD | HO | ssim | M&O10 | True | 3.342 | 2.675 | 4.113 | 1.000 | True |
| PD | HO | ssim | Standard | True | 1.654 | 0.564 | 3.689 | 1.000 | True |
| PD | HO | ssim | Enhanced | True | 2.146 | 1.037 | 3.726 | 1.000 | True |
| PD | HO | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | Standard | True | 0.733 | 0.384 | 1.205 | 1.000 | True |
| PD | HO | ndE | Enhanced | True | 1.428 | 1.163 | 1.764 | 1.000 | True |
| TRI | HO_BRE | kend | Kuhn08 | True | 1.932 | 0.280 | 3.087 | 0.991 | True |
| TRI | HO_BRE | kend | M&O10 | True | 1.398 | -1.038 | 2.965 | 0.999 | False |
| TRI | HO_BRE | kend | Standard | True | 0.145 | -0.421 | 0.865 | 1.000 | False |
| TRI | HO_BRE | kend | Enhanced | True | 0.400 | -0.133 | 0.923 | 1.000 | False |
| TRI | HO_BRE | ssim | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ssim | M&O10 | True | 2.834 | 2.107 | 3.508 | 0.933 | True |
| TRI | HO_BRE | ssim | Standard | True | 2.216 | 1.051 | 2.904 | 0.998 | True |
| TRI | HO_BRE | ssim | Enhanced | True | 2.420 | 1.574 | 2.891 | 0.997 | True |
| TRI | HO_BRE | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | Standard | True | 1.018 | 0.413 | 2.007 | 1.000 | True |
| TRI | HO_BRE | ndE | Enhanced | True | 1.495 | 1.054 | 2.198 | 1.000 | True |
| TRI | HO_M2 | kend | Kuhn08 | True | 0.143 | -0.965 | 0.871 | 0.991 | False |
| TRI | HO_M2 | kend | M&O10 | True | -0.527 | -2.262 | 0.473 | 0.999 | False |
| TRI | HO_M2 | kend | Standard | True | 0.002 | -0.513 | 0.566 | 1.000 | False |
| TRI | HO_M2 | kend | Enhanced | True | -0.022 | -0.515 | 0.471 | 1.000 | False |
| TRI | HO_M2 | ssim | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ssim | M&O10 | True | 1.462 | 0.504 | 2.273 | 0.933 | True |
| TRI | HO_M2 | ssim | Standard | True | 1.545 | 0.622 | 2.495 | 0.998 | True |
| TRI | HO_M2 | ssim | Enhanced | True | 1.719 | 0.788 | 2.587 | 0.997 | True |
| TRI | HO_M2 | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | Standard | True | 0.593 | 0.057 | 1.313 | 1.000 | True |
| TRI | HO_M2 | ndE | Enhanced | True | 0.822 | 0.360 | 1.369 | 1.000 | True |
**Matched preservation, OLD.**
| stratum | regime | axis | published | testable | diff | lo | hi | frac_finite | supported |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | Kuhn08 | True | 2.049 | -0.550 | 4.948 | 0.744 | False |
| PD | HO | kend | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | kend | Standard | True | 2.066 | -0.649 | 5.329 | 0.928 | False |
| PD | HO | kend | Enhanced | True | 3.991 | 1.209 | 6.288 | 1.000 | True |
| PD | HO | ssim | Kuhn08 | True | 4.038 | 1.789 | 5.344 | 0.992 | True |
| PD | HO | ssim | M&O10 | True | 4.110 | 3.127 | 5.220 | 0.872 | True |
| PD | HO | ssim | Standard | True | 3.230 | 1.264 | 5.909 | 1.000 | True |
| PD | HO | ssim | Enhanced | True | 4.274 | 2.165 | 6.318 | 0.999 | True |
| PD | HO | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | Standard | True | 2.434 | 1.112 | 4.471 | 1.000 | True |
| PD | HO | ndE | Enhanced | True | 3.008 | 1.485 | 5.080 | 1.000 | True |
| TRI | HO_BRE | kend | Kuhn08 | True | -0.588 | -1.853 | 2.320 | 0.817 | False |
| TRI | HO_BRE | kend | M&O10 | True | 1.741 | -1.218 | 2.821 | 0.973 | False |
| TRI | HO_BRE | kend | Standard | True | 1.742 | -0.439 | 3.264 | 0.999 | False |
| TRI | HO_BRE | kend | Enhanced | True | 2.150 | -0.263 | 3.258 | 1.000 | False |
| TRI | HO_BRE | ssim | Kuhn08 | True | 2.424 | 1.694 | 3.225 | 1.000 | True |
| TRI | HO_BRE | ssim | M&O10 | True | 2.124 | 1.349 | 3.530 | 0.964 | True |
| TRI | HO_BRE | ssim | Standard | True | 2.006 | 1.226 | 3.181 | 1.000 | True |
| TRI | HO_BRE | ssim | Enhanced | True | 2.656 | 1.487 | 3.423 | 1.000 | True |
| TRI | HO_BRE | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | Standard | True | 1.788 | 0.968 | 2.888 | 1.000 | True |
| TRI | HO_BRE | ndE | Enhanced | True | 2.105 | 1.015 | 3.152 | 1.000 | True |
| TRI | HO_M2 | kend | Kuhn08 | True | -1.736 | -2.969 | 0.601 | 0.817 | False |
| TRI | HO_M2 | kend | M&O10 | True | 0.631 | -2.163 | 1.363 | 0.973 | False |
| TRI | HO_M2 | kend | Standard | True | 1.404 | -0.504 | 2.593 | 0.999 | False |
| TRI | HO_M2 | kend | Enhanced | True | 1.922 | -0.148 | 2.782 | 1.000 | False |
| TRI | HO_M2 | ssim | Kuhn08 | True | 1.103 | 0.208 | 1.853 | 1.000 | True |
| TRI | HO_M2 | ssim | M&O10 | True | 1.222 | 0.192 | 2.125 | 0.964 | True |
| TRI | HO_M2 | ssim | Standard | True | 1.645 | 0.949 | 2.696 | 1.000 | True |
| TRI | HO_M2 | ssim | Enhanced | True | 2.330 | 1.536 | 3.208 | 1.000 | True |
| TRI | HO_M2 | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | Standard | True | 1.446 | 0.682 | 2.328 | 1.000 | True |
| TRI | HO_M2 | ndE | Enhanced | True | 1.881 | 0.770 | 2.883 | 1.000 | True |
**R_cc vs lambda (PD, HO), numbers quoted from sources.** OLD (NC N2): lam 0, 0.25x, 0.5x, default: R_cc 0.946 each (Kendall 0.39, 0.49, 0.50, 0.54); 2x 0.76 (0.55); 4x -1.68 (0.63); 8x -4.33 (0.646); 16x -4.35 (0.648) = identity: a plateau then a cliff. RESCORED (CN section 4): 0.85, 0.83, 0.79, 0.69 (default), 0.26 (2x), -2.34 (4x): a graded trade-off, no plateau. Sweep points: `rescored/v33_analysis/n2_points.csv` (PD/HO subset):
| stratum | regime | axis | method | x | x_lo | x_hi | rcc | rcc_lo | rcc_hi |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | identity | 0.722 | 0.673 | 0.767 | -4.373 | -4.761 | -3.931 |
| PD | HO | kend | random | 0.174 | 0.138 | 0.214 | 0.000 | 0.000 | 0.000 |
| PD | HO | kend | hue_rot | 0.783 | 0.752 | 0.815 | -2.874 | -3.451 | -2.410 |
| PD | HO | kend | Kuhn08 | 0.584 | 0.519 | 0.657 | -3.724 | -4.497 | -2.883 |
| PD | HO | kend | M&O10 | 0.688 | 0.622 | 0.744 | -2.937 | -3.715 | -2.251 |
| PD | HO | kend | err_shift | 0.696 | 0.662 | 0.737 | -3.392 | -3.679 | -3.110 |
| PD | HO | kend | Enhanced | 0.623 | 0.565 | 0.668 | -3.194 | -3.543 | -2.806 |
| PD | HO | kend | Standard | 0.673 | 0.616 | 0.718 | -3.644 | -4.007 | -3.230 |
| PD | HO | kend | B3 | 0.476 | 0.414 | 0.540 | 0.697 | 0.494 | 0.813 |
| PD | HO | kend | B6 | 0.511 | 0.438 | 0.578 | 0.802 | 0.646 | 0.894 |
| PD | HO | kend | lam0 | 0.283 | 0.234 | 0.332 | 0.846 | 0.752 | 0.930 |
| PD | HO | kend | lam0.25 | 0.359 | 0.312 | 0.408 | 0.828 | 0.729 | 0.912 |
| PD | HO | kend | lam0.5 | 0.379 | 0.331 | 0.422 | 0.787 | 0.681 | 0.889 |
| PD | HO | kend | lam1 | 0.424 | 0.367 | 0.473 | 0.685 | 0.618 | 0.758 |
| PD | HO | kend | lam2 | 0.527 | 0.453 | 0.594 | 0.261 | 0.180 | 0.345 |
| PD | HO | kend | lam4 | 0.649 | 0.586 | 0.708 | -2.338 | -2.706 | -1.989 |
| PD | HO | kend | lam8 | 0.722 | 0.673 | 0.767 | -4.371 | -4.761 | -3.930 |
| PD | HO | kend | lam16 | 0.722 | 0.673 | 0.767 | -4.373 | -4.761 | -3.931 |
| PD | HO | ssim | identity | 1.000 | 1.000 | 1.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ssim | random | 0.895 | 0.870 | 0.920 | 0.000 | 0.000 | 0.000 |
| PD | HO | ssim | hue_rot | 0.975 | 0.955 | 0.992 | -2.874 | -3.451 | -2.410 |
| PD | HO | ssim | Kuhn08 | 0.956 | 0.905 | 0.985 | -3.724 | -4.497 | -2.883 |
| PD | HO | ssim | M&O10 | 0.974 | 0.965 | 0.982 | -2.937 | -3.715 | -2.251 |
| PD | HO | ssim | err_shift | 0.980 | 0.971 | 0.989 | -3.392 | -3.679 | -3.110 |
| PD | HO | ssim | Enhanced | 0.985 | 0.981 | 0.989 | -3.194 | -3.543 | -2.806 |
| PD | HO | ssim | Standard | 0.991 | 0.987 | 0.994 | -3.644 | -4.007 | -3.230 |
| PD | HO | ssim | B3 | 0.953 | 0.936 | 0.971 | 0.697 | 0.494 | 0.813 |
| PD | HO | ssim | B6 | 0.964 | 0.951 | 0.975 | 0.802 | 0.646 | 0.894 |
| PD | HO | ssim | lam0 | 0.935 | 0.914 | 0.959 | 0.846 | 0.752 | 0.930 |
| PD | HO | ssim | lam0.25 | 0.951 | 0.937 | 0.966 | 0.828 | 0.729 | 0.912 |
| PD | HO | ssim | lam0.5 | 0.958 | 0.946 | 0.971 | 0.787 | 0.681 | 0.889 |
| PD | HO | ssim | lam1 | 0.965 | 0.955 | 0.976 | 0.685 | 0.618 | 0.758 |
| PD | HO | ssim | lam2 | 0.978 | 0.968 | 0.987 | 0.261 | 0.180 | 0.345 |
| PD | HO | ssim | lam4 | 0.992 | 0.987 | 0.997 | -2.338 | -2.706 | -1.989 |
| PD | HO | ssim | lam8 | 1.000 | 1.000 | 1.000 | -4.371 | -4.761 | -3.930 |
| PD | HO | ssim | lam16 | 1.000 | 1.000 | 1.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ndE | identity | -0.000 | -0.000 | 0.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ndE | random | -26.555 | -27.752 | -25.188 | 0.000 | 0.000 | 0.000 |
| PD | HO | ndE | hue_rot | -14.655 | -21.823 | -7.906 | -2.874 | -3.451 | -2.410 |
| PD | HO | ndE | Kuhn08 | -16.046 | -21.507 | -11.968 | -3.724 | -4.497 | -2.883 |
| PD | HO | ndE | M&O10 | -15.557 | -18.262 | -13.178 | -2.937 | -3.715 | -2.251 |
| PD | HO | ndE | err_shift | -6.149 | -6.673 | -5.608 | -3.392 | -3.679 | -3.110 |
| PD | HO | ndE | Enhanced | -2.724 | -3.280 | -2.214 | -3.194 | -3.543 | -2.806 |
| PD | HO | ndE | Standard | -1.330 | -1.657 | -1.023 | -3.644 | -4.007 | -3.230 |
| PD | HO | ndE | B3 | -9.686 | -11.408 | -8.190 | 0.697 | 0.494 | 0.813 |
| PD | HO | ndE | B6 | -8.192 | -9.357 | -7.164 | 0.802 | 0.646 | 0.894 |
| PD | HO | ndE | lam0 | -12.772 | -14.537 | -10.996 | 0.846 | 0.752 | 0.930 |
| PD | HO | ndE | lam0.25 | -10.159 | -11.632 | -8.869 | 0.828 | 0.729 | 0.912 |
| PD | HO | ndE | lam0.5 | -9.558 | -10.983 | -8.313 | 0.787 | 0.681 | 0.889 |
| PD | HO | ndE | lam1 | -8.225 | -9.551 | -7.011 | 0.685 | 0.618 | 0.758 |
| PD | HO | ndE | lam2 | -5.821 | -7.034 | -4.671 | 0.261 | 0.180 | 0.345 |
| PD | HO | ndE | lam4 | -1.851 | -2.378 | -1.337 | -2.338 | -2.706 | -1.989 |
| PD | HO | ndE | lam8 | -0.003 | -0.009 | 0.000 | -4.371 | -4.761 | -3.930 |
| PD | HO | ndE | lam16 | -0.000 | -0.000 | 0.000 | -4.373 | -4.761 | -3.931 |
**Criteria and outcome.** (i) Kendall(16x) - Kendall(0) > 0 and R_cc(0) - R_cc(16x) > 0, CI > 0: OLD +0.26 [0.13, 0.43] and +5.3 [4.1, 6.9] met. (ii) hypervolume curve minus published > 0 on all three axes: met on PD (OLD Kendall +2.36 [1.58, 3.03], SSIM +0.79 [0.54, 0.94], -dE +115.6 [78.1, 138.2]). (iii) matched-preservation diff > 0 with CI lower bound > 0 for every testable pair, at least 6 of 12 testable: OLD 9 of 12 testable, 7 of 9 pass (Kuhn08 and Standard on Kendall fail); not met. VERDICT: N2 NOT SUPPORTED as pre-registered, UNCHANGED on rescore; RESCORED Kendall axis Kuhn08 +2.77 [0.69, 4.25] and Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails. Tritan: S_BRE met on all axes; M2 fails the Kendall axis (OLD +0.57 [-0.22, 1.14]; RESCORED +0.667 [-0.007, 1.218], see table). Pareto: B1 default and 4x on the front on all three axes; B6 also on the front (OLD, NC). **What N2 does NOT show:** baselines have R_cc about -3 to -4, so "above them at matched preservation" is an easy bar; B6 sits on the front too; no extrapolation beyond the sweep.

## 8.5 N3: simulator dependence, tritan vs protan/deutan (v3_3; PREREG_V3_3 section 6)
Matrix: B1 optimised under A and scored under B; R_cc_B = (R_B(B1_A) - R_B(random))/(1 - R_B(random)). Transfer ratio = sum of off-diagonal R_cc / sum of diagonal R_cc over the COMMON simulators (M1, M2, M3, S_BRE; S_MAC merged into M1, S_VIE excluded) (D25(a)). Disagreement = mean dE2000 between simulated object colours.
**Ratios by kind and severity, RESCORED (`n3_ratios.csv`).**
| kind | sev | set | ratio | lo | hi | diag_rcc | off_rcc |
|---|---|---|---|---|---|---|---|
| protan | 0.400 | common | 0.536 | 0.174 | 0.809 | 0.880 | 0.472 |
| protan | 0.400 | all_available | 0.600 | 0.303 | 0.834 | 0.886 | 0.532 |
| protan | 0.700 | common | 0.861 | 0.765 | 0.936 | 0.701 | 0.603 |
| protan | 0.700 | all_available | 0.873 | 0.770 | 0.947 | 0.670 | 0.585 |
| protan | 1.000 | common | 0.962 | 0.917 | 0.985 | 0.720 | 0.693 |
| protan | 1.000 | all_available | 0.973 | 0.923 | 0.995 | 0.708 | 0.689 |
| deutan | 0.400 | common | 0.570 | 0.203 | 0.826 | 0.867 | 0.494 |
| deutan | 0.400 | all_available | 0.597 | 0.276 | 0.842 | 0.820 | 0.490 |
| deutan | 0.700 | common | 0.849 | 0.775 | 0.936 | 0.771 | 0.655 |
| deutan | 0.700 | all_available | 0.840 | 0.764 | 0.916 | 0.737 | 0.619 |
| deutan | 1.000 | common | 0.951 | 0.866 | 0.999 | 0.760 | 0.723 |
| deutan | 1.000 | all_available | 0.953 | 0.875 | 0.995 | 0.738 | 0.704 |
| tritan | 0.400 | common | -0.022 | -0.496 | 0.316 | 0.868 | -0.019 |
| tritan | 0.400 | all_available | -0.022 | -0.496 | 0.316 | 0.868 | -0.019 |
| tritan | 0.700 | common | -0.149 | -0.554 | 0.168 | 0.934 | -0.139 |
| tritan | 0.700 | all_available | -0.149 | -0.554 | 0.168 | 0.934 | -0.139 |
| tritan | 1.000 | common | 0.245 | 0.148 | 0.318 | 0.881 | 0.216 |
| tritan | 1.000 | all_available | 0.245 | 0.148 | 0.318 | 0.881 | 0.216 |
**OLD.**
| kind | sev | set | ratio | lo | hi | diag_rcc | off_rcc |
|---|---|---|---|---|---|---|---|
| protan | 0.400 | common | 0.645 | 0.266 | 0.824 | 1.000 | 0.645 |
| protan | 0.400 | all_available | 0.664 | 0.257 | 0.843 | 1.000 | 0.664 |
| protan | 0.700 | common | 0.827 | 0.656 | 0.931 | 1.000 | 0.827 |
| protan | 0.700 | all_available | 0.845 | 0.703 | 0.938 | 1.000 | 0.845 |
| protan | 1.000 | common | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| protan | 1.000 | all_available | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| deutan | 0.400 | common | 0.609 | 0.232 | 0.839 | 1.000 | 0.609 |
| deutan | 0.400 | all_available | 0.643 | 0.252 | 0.841 | 1.000 | 0.643 |
| deutan | 0.700 | common | 0.905 | 0.825 | 0.969 | 1.000 | 0.905 |
| deutan | 0.700 | all_available | 0.920 | 0.851 | 0.974 | 1.000 | 0.920 |
| deutan | 1.000 | common | 0.929 | 0.785 | 1.000 | 1.000 | 0.929 |
| deutan | 1.000 | all_available | 0.933 | 0.797 | 1.000 | 1.000 | 0.933 |
| tritan | 0.400 | common | 0.068 | -0.471 | 0.475 | 1.000 | 0.068 |
| tritan | 0.400 | all_available | 0.068 | -0.471 | 0.475 | 1.000 | 0.068 |
| tritan | 0.700 | common | -0.012 | -0.244 | 0.249 | 1.000 | -0.012 |
| tritan | 0.700 | all_available | -0.012 | -0.244 | 0.249 | 1.000 | -0.012 |
| tritan | 1.000 | common | 0.434 | 0.120 | 0.612 | 1.000 | 0.434 |
| tritan | 1.000 | all_available | 0.434 | 0.120 | 0.612 | 1.000 | 0.434 |
**Outcome.** H3a (PD ratio - tritan ratio > 0, CI > 0): OLD 0.819 vs 0.163, diff 0.656 [0.524, 0.758] PASS; RESCORED 0.774 vs 0.022, diff 0.753 [0.580, 0.998]. H3b Spearman(drop, disagreement) > 0: OLD 0.41 [0.29, 0.48] (108 points) PASS; RESCORED 0.487 [0.397, 0.540]. H3c: tritan disagreement 8.06 vs PD 2.27 (+5.79 [5.21, 6.52]) but tritan residual after regressing drop on disagreement +0.18 [0.12, 0.23] (OLD) / +0.141 [0.083, 0.245] (RESCORED) excludes 0: tritan fails more than disagreement predicts. VERDICT: transfer failure SUPPORTED; explanation "partly". Secondary without M2: OLD "supported" (diff +0.18 [0.06, 0.39], residual CI includes 0); RESCORED NOT supported (diff 0.187 [-0.003, 0.475]). Most of tritan's 8 dE disagreement and transfer failure is M2 (unvalidated approximation); B1 optimised under S_BRE/M3 transfers to M1/M3/S_BRE (0.77-1.00) while M1-to-M2 is 0.27 and M2-optimised to others negative (NC N3; OLD). **Not shown:** which simulator is correct; that M2 is wrong; causal direction.
Verdict files: `docs/final_eval_v4/data/rescored/v33_analysis/verdicts.json`, `docs/final_eval_v3/v3_3/data/analysis/verdicts.json` (copies in `paper/data/`).

## 8.6 Observer-model robustness and severity (V3; v3 data; EXPLORATORY-V3.1; NOT-RESCORED)
See 05 V3: B1 solved at the true severity exceeds identity under Brettel at all 15 kind x severity cells; mismatched-observer drop deutan 0.092, protan 0.102, tritan 0.022; solving for a lower severity than the viewer's is the costly direction. Data `docs/final_eval_v3/data/V3_mismatch.csv` (the plot `figures/08_v3_severity_mismatch.png` is marked OLD in the index). The severity sweep with v3_3 severities 0.4/0.7/1.0 is in `n3_ratios.csv` above (protan 0.54 / 0.86 / 0.96 at 0.4 / 0.7 / 1.0 RESCORED common set). Severity sweep in V4: NOT DONE.

## 8.7 Per-scene and leave-one-scene-out
v3_2: per-scene R_HO effects of B1 minus each comparator are in table 7.2 (column `scene_effects`, strings copied); LOSO survives for all separation contrasts. Per-scene tables for B6/B3: NOT FOUND as a table (R1 is aggregated). v3: scenes agree 6/6 except H3 5/6 (PR section 1); per-scene values in the `scene_means` column of `conf_hypotheses.csv`. v4: only s01 (`paper/data/final_eval_v4__data__analysis__per_scene_worstcase_pass.csv`). LOSO re-tuning of B1 parameters (PREREG_V3 section 9): NOT DONE.

## 8.8 External scene (VirtualCity; PREREG_V3_3_EXT; EXPLORATORY-EXTERNAL; n = 1; NOT-RESCORED)
Named only; no imagery is included in this package (licence-unclear model; D23). Camera 0 has 49-112 confusable pairs per observer cell; cameras 60-300 have 0 pairs (R undefined). All meshes labelled uncertain/neutral so Tier-1 is not evaluated. Standard/Enhanced = identity (dE 0). Point estimates (camera 0, protan+deutan, 4 PD cells, 1 scene; `docs/final_eval_v3/v3_3_ext/data/ext_vs_g22_27.csv`): B1 R / R_cc 1.0 / 1.0; B6 0.987 / 0.968; B3 0.995 / 0.988 (FM 5a). No CI is defined with one scene. B1/B6 direction agrees with g22-g27 on R and composite. Unexplained: SSIM < 1 with dE 0 in zero-pair cameras. These numbers are OLD-mask values. **Not shown:** anything about generalisation beyond one single-view scene.

## 8.9 Replication on richer scenes (V4)
Planned 5 scenes; only s01 complete; primary claim NOT ESTIMABLE (G = 1) = NOT SUPPORTED. Details in `09_results_other_components.md` section 9.8 and V4R.


**Figures (re-plotted from the rescored CSVs, EXPLORATORY-RESCORED; `14_figure_index.md`):** `figures/08_rescored_displacement_sweep.png` (8.4), `figures/08_rescored_transfer_matrix.png` (8.5; transfer ratios printed in the panel titles).
