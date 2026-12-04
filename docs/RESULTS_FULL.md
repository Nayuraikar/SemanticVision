# RESULTS_FULL: complete evaluation (Track A frozen, Track B development)

Generated 2026-12-04 06:55 by `eval_v2/report.py`. Simulation and model-observer proxies only. **No human study.** See Claims and non-claims.

## 1. Protocol

- Pre-registration of Track B: `eval_v2/PREREG_V2_FROZEN.md`, SHA-256 `daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd` (frozen before any Track B result; the H2 diagnosis ran before the freeze, no Track B number existed). Track A: `eval/PREREG_FROZEN.md` (unchanged).
- Hardware: Apple M1, 8 GB, macOS (Darwin 27.2). Versions: `eval_v2/requirements.lock` (colour-science 0.4.7, numpy 2.5.5, scipy 1.18.1, scikit-image 0.26.0, scikit-learn 1.9.1, torch 2.15.0, cma 4.6.0, statsmodels 0.15.0). Seeds: 20261203 (master, population, bootstrap), trial seeds 20261203 + round, 0-9 (random baselines, perturbations).
- Commands: `eval_v2/run_all.sh` regenerates all tables and figures from the stored captures (`eval_v2/results/csv`, `figures`, `tables`); captures need `scripts/start.sh` then `eval_v2/run_captures_v2.py`. Settings: Realistic lighting OFF, Original geometry ON, sim paused, reads after 'Correcting...' clears.

## 2. Scenes and split

**Scene list with DEV/VAL/TEST labels (generated scenes are synthetic; originals partly seen in Track A, see Limitations)**

| scene | split | kind |
|---|---|---|
| road | dev | original (app GLB/example) |
| industrial | dev | original (app GLB/example) |
| city_street | val | original (app GLB/example) |
| test | val | original (app GLB/example) |
| hospital | test | original (app GLB/example) |
| railway | test | original (app GLB/example) |
| g01 | dev | SYNTHETIC traffic seed 20261204, 20 objects, 5 confusable pairs by construction |
| g02 | dev | SYNTHETIC rail_yard seed 20261205, 22 objects, 5 confusable pairs by construction |
| g03 | dev | SYNTHETIC ward seed 20261206, 25 objects, 5 confusable pairs by construction |
| g04 | dev | SYNTHETIC warehouse seed 20261207, 21 objects, 5 confusable pairs by construction |
| g05 | dev | SYNTHETIC kitchen seed 20261208, 23 objects, 5 confusable pairs by construction |
| g06 | dev | SYNTHETIC control_room seed 20261209, 27 objects, 5 confusable pairs by construction |
| g07 | dev | SYNTHETIC parking seed 20261210, 20 objects, 5 confusable pairs by construction |
| g08 | val | SYNTHETIC construction seed 20261211, 21 objects, 5 confusable pairs by construction |
| g09 | val | SYNTHETIC park seed 20261212, 20 objects, 5 confusable pairs by construction |
| g10 | val | SYNTHETIC apron seed 20261213, 22 objects, 5 confusable pairs by construction |
| g11 | val | SYNTHETIC traffic seed 20261214, 20 objects, 5 confusable pairs by construction |
| g12 | test | SYNTHETIC ward seed 20261215, 25 objects, 5 confusable pairs by construction |
| g13 | test | SYNTHETIC warehouse seed 20261216, 21 objects, 5 confusable pairs by construction |
| g14 | test | SYNTHETIC rail_yard seed 20261217, 22 objects, 5 confusable pairs by construction |
| g15 | test | SYNTHETIC control_room seed 20261218, 27 objects, 5 confusable pairs by construction |

Source: `eval_v2/results/csv/scenes.csv`

## 3. H2 diagnosis (read-only; Track A H2 stays FAILED)

Verdict: **mixed**. Of 549 Enhanced-changed Tier-1 observations: definition mismatch 34, readback or lighting artefact 232, Standard also changed it 249, real or unexplained corrector-side change 34 (all at severity 0.7; no Enhanced code path found by static reading; solver-history difference suspected, unverified). Full text: `eval_v2/diagnose_h2/H2_DIAGNOSIS.md`; objects: `classification.csv`.

**H2 recomputed three ways (as registered, excluding a and c, only b)**

| mode_set | definition | cells | share_cells_zero | mean_changed | max_changed |
|---|---|---|---|---|---|
| measurement_all | registered | 150 | 0.373 | 2.800 | 25 |
| measurement_all | excl_a_c | 150 | 0.500 | 1.490 | 20 |
| measurement_all | only_b | 150 | 0.907 | 0.130 | 3 |
| measurement_test | registered | 42 | 0.286 | 2.810 | 8 |
| measurement_test | excl_a_c | 42 | 0.476 | 1.830 | 8 |
| measurement_test | only_b | 42 | 0.881 | 0.140 | 2 |
| measurement_dev | registered | 72 | 0.556 | 3.710 | 25 |
| measurement_dev | excl_a_c | 72 | 0.708 | 1.540 | 20 |
| measurement_dev | only_b | 72 | 0.875 | 0.180 | 3 |
| shipped_all | registered | 36 | 0.222 | 2.640 | 9 |
| shipped_all | excl_a_c | 36 | 0.278 | 1.670 | 6 |
| shipped_all | only_b | 36 | 0.778 | 0.420 | 3 |
| shipped_test | registered | 12 | 0.083 | 5.080 | 9 |
| shipped_test | excl_a_c | 12 | 0.167 | 3.000 | 6 |
| shipped_test | only_b | 12 | 0.583 | 0.500 | 2 |
| shipped_dev | registered | 12 | 0.583 | 1.750 | 6 |
| shipped_dev | excl_a_c | 12 | 0.667 | 0.920 | 4 |
| shipped_dev | only_b | 12 | 0.750 | 0.750 | 3 |

Source: `eval_v2/results/csv/h2_recompute.csv`

## 4. Track A (frozen)

### 4.1 Pre-registered H1-H8 as reported (unchanged; `eval/results/verdicts.csv`, read-only)

**Track A H1-H8 verdicts (copy of eval/results/verdicts.csv; not re-tuned)**

| hypothesis | verdict | evidence |
|---|---|---|
| H1 | failed | robust rate (both models) C3 vs C2: diff=0.049 CI[0.000,0.055] holm_p=1 n=40; C3 vs C1: diff=0.160 CI[0.000,0.178] holm_p=0.0212 |
| H2 | failed | Tier-1 objects changed (dE00>1): cells with count 0 = 61.5% of 78; mean count 1.51, max 8 |
| H3 | held | SSIM mean 0.995 (>=0.90 True), p5 0.976 (>=0.85 True), naturalness violation rate 0.011 (<=0.05 True), C3-C2 SSIM -0.002 (>=-0.05 True) |
| H4 | partly | M2 separated-rate C3-C0 diff=0.160 CI[0.000,0.178] holm_p=0.0303; C3-C2 sign M2 1.0 vs M1 1.0; population: see results/population.csv |
| H5 | partly | robust-rate gain C3-C0 dev 0.232 (n=56) vs test 0.160 CI[0.000,0.178] (n=40); gap 0.072 |
| H6 | failed | critical-state accuracy C3-C0 0.000 CI[0.000,0.000] holm_p=1 (n=12); C3-C2 0.000 CI[0.000,0.000] holm_p=1 |
| H7 | partly | A1_no_priority: J(full)-J(abl)=-0.0371 CI_lo=-0.0805 holm_p=3.59e-08; A2_no_tier1_lock: J(full)-J(abl)=+0.0009 CI_lo=-0.0336 holm_p=0.0441; A3_hue_x0.5: J(full)-J(abl)=+0.0010 CI_lo=-0.0015 holm_p=0.765; A3_hue_x2: J(full)-J(abl)=+0.0002 CI_lo=-0.0001 holm_p=0.941; A4_no_naturalness: J(full)-J(abl)=-0.0447 CI_lo=-0.1228 holm_p=0.00119; A5_no_visible_filter: J(full)-J(abl)=+0.0321 CI_lo=+0.0048 holm_p=3.96e-09; A6_limits_x0.5: J(full)-J(abl)=+0.0015 CI_lo=-0.0069 holm_p=0.941; A6_limits_x2: J(full)-J(abl)=+0.0085 CI_lo=+0.0001 holm_p=0.00171  (ablations are eval-side reimplementations: approximation) |
| H8 | failed | Spearman(A,C) C3-C2 diff=0.0000 (C3 0.987 vs C2 0.987) CI[0.0000,0.0000] holm_p=1 n=42 |

Source: `eval_v2/results/csv/trackA_verdicts_frozen.csv`

### 4.2 Track A conditions on the extended coverage, scored with the Track B metric set

**DEV: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured.**

| cond | R_M1 | R_M2 | R_M3 | R_all | assisted_rate | gain_M2 | kendall_sub | F | fid_scielab | fid_de00_mean | tier1_share | nat_rate | unresolved_rate | solve_s | n_cells |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C0 | 0.093 | 0.222 | 0.234 | 0.000 | 0.000 | -0.000 | 0.796 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 1.000 | 0.000 | 192 |
| C1 | 0.093 | 0.222 | 0.234 | 0.000 | 1.000 | -0.000 | 0.796 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 192 |
| C2 | 0.372 | 0.453 | 0.478 | 0.286 | 0.512 | 2.312 | 0.700 | 0.983 | 4.126 | 2.208 | 0.208 | 0.008 | 0.488 | 0.147 | 192 |
| C3 | 0.420 | 0.503 | 0.526 | 0.349 | 0.547 | 2.852 | 0.667 | 0.979 | 5.064 | 2.613 | 0.317 | 0.011 | 0.453 | 0.169 | 192 |
| C4 | 0.330 | 0.383 | 0.367 | 0.306 | 0.306 | 1.597 | 0.727 | 0.978 | 3.998 | 2.267 | 0.455 | 0.023 | 0.694 | 0.137 | 192 |
| C5 | 1.000 | 0.964 | 1.000 | 0.964 | 0.964 | 52.032 | 0.221 | 0.919 | 18.582 | 8.003 | 0.254 | 0.049 | 0.036 | 4.761 | 192 |
| C6_random | 0.856 | 0.868 | 0.871 | 0.851 | 0.851 | 14.439 | 0.081 | 0.917 | 15.701 | 10.542 | 1.000 | 0.109 | 0.149 | 0.000 | 192 |
| X1 | 0.321 | 0.374 | 0.396 | 0.309 | 0.309 | 2.412 | 0.822 | 0.960 | nan | nan | 0.974 | 0.116 | 0.691 | 0.147 | 192 |
| X2 | 0.496 | 0.602 | 0.613 | 0.435 | 0.435 | 4.258 | 0.817 | 0.973 | nan | nan | 1.000 | 0.047 | 0.565 | 51.956 | 192 |
| X3 | 0.559 | 0.616 | 0.586 | 0.512 | 0.512 | 4.138 | 0.788 | 0.980 | nan | nan | 0.990 | 0.035 | 0.488 | 20.416 | 192 |
| X4 | 0.398 | 0.425 | 0.414 | 0.367 | 0.367 | 2.111 | 0.756 | 0.975 | nan | nan | 1.000 | 0.070 | 0.633 | 37.902 | 192 |
| X5 | 0.214 | 0.283 | 0.263 | 0.188 | 0.188 | 1.015 | 0.788 | 0.988 | nan | nan | 0.963 | 0.015 | 0.812 | 0.001 | 192 |
| X6 | 0.915 | 0.927 | 0.941 | 0.896 | 0.896 | 17.935 | 0.290 | 0.843 | nan | nan | 0.989 | 0.113 | 0.103 | 1.598 | 192 |

Source: `eval_v2/results/csv/conditions_dev.csv`

**VAL: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured.**

| cond | R_M1 | R_M2 | R_M3 | R_all | assisted_rate | gain_M2 | kendall_sub | F | tier1_share | nat_rate | unresolved_rate | solve_s | n_cells |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C0 | 0.253 | 0.194 | 0.308 | 0.000 | 0.000 | 0.000 | 0.748 | 1.000 | 0.000 | 0.000 | 1.000 | 0.000 | 166 |
| C1 | 0.253 | 0.194 | 0.308 | 0.000 | 1.000 | 0.000 | 0.748 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 166 |
| C2 | 0.315 | 0.359 | 0.348 | 0.253 | 0.506 | 2.201 | 0.597 | 0.983 | 0.311 | 0.015 | 0.494 | 0.294 | 120 |
| C3 | 0.354 | 0.407 | 0.413 | 0.298 | 0.550 | 3.212 | 0.562 | 0.974 | 0.392 | 0.014 | 0.450 | 0.284 | 120 |
| C4 | 0.406 | 0.411 | 0.428 | 0.349 | 0.349 | 2.801 | 0.644 | 0.942 | 0.757 | 0.093 | 0.651 | 0.062 | 166 |
| C5 | 0.985 | 0.871 | 0.961 | 0.863 | 0.863 | 43.047 | 0.228 | 0.937 | 0.185 | 0.063 | 0.137 | 1.446 | 166 |
| C6_random | 0.858 | 0.870 | 0.872 | 0.828 | 0.828 | 19.502 | 0.078 | 0.877 | 1.000 | 0.175 | 0.172 | 0.000 | 498 |
| X1 | 0.343 | 0.390 | 0.377 | 0.260 | 0.260 | 4.928 | 0.762 | 0.958 | 0.994 | 0.170 | 0.740 | 0.048 | 166 |
| X2 | 0.581 | 0.609 | 0.701 | 0.437 | 0.437 | 5.574 | 0.837 | 0.933 | 1.000 | 0.100 | 0.563 | 15.936 | 166 |
| X3 | 0.623 | 0.612 | 0.613 | 0.506 | 0.506 | 6.130 | 0.759 | 0.972 | 1.000 | 0.098 | 0.494 | 6.649 | 166 |
| X4 | 0.489 | 0.505 | 0.490 | 0.411 | 0.411 | 4.748 | 0.755 | 0.954 | 1.000 | 0.158 | 0.589 | 11.347 | 166 |
| X5 | 0.442 | 0.384 | 0.430 | 0.308 | 0.308 | 1.822 | 0.746 | 0.969 | 0.998 | 0.085 | 0.692 | 0.000 | 166 |
| X6 | 0.913 | 0.886 | 0.919 | 0.856 | 0.856 | 16.950 | 0.372 | 0.839 | 0.992 | 0.166 | 0.144 | 0.563 | 166 |

Source: `eval_v2/results/csv/conditions_val.csv`

**TEST: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured.**

| cond | R_M1 | R_M2 | R_M3 | R_all | assisted_rate | gain_M2 | kendall_sub | F | fid_scielab | fid_de00_mean | tier1_share | nat_rate | unresolved_rate | solve_s | n_cells |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C0 | 0.145 | 0.273 | 0.175 | 0.000 | 0.000 | -0.000 | 0.775 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 1.000 | 0.000 | 314 |
| C1 | 0.145 | 0.273 | 0.175 | 0.000 | 1.000 | -0.000 | 0.775 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 314 |
| C2 | 0.511 | 0.571 | 0.554 | 0.405 | 0.611 | 4.417 | 0.652 | 0.978 | 5.523 | 3.175 | 0.260 | 0.006 | 0.390 | 0.210 | 196 |
| C3 | 0.505 | 0.552 | 0.532 | 0.404 | 0.585 | 3.382 | 0.677 | 0.979 | 5.048 | 2.954 | 0.242 | 0.008 | 0.415 | 0.206 | 196 |
| C4 | 0.383 | 0.478 | 0.407 | 0.357 | 0.357 | 3.458 | 0.749 | 0.966 | 6.085 | 3.500 | 0.629 | 0.020 | 0.643 | 0.036 | 314 |
| C5 | 0.939 | 0.897 | 0.922 | 0.863 | 0.863 | 41.528 | 0.176 | 0.942 | 11.652 | 4.993 | 0.225 | 0.036 | 0.137 | 0.776 | 314 |
| C6_random | 0.767 | 0.793 | 0.776 | 0.749 | 0.749 | 15.156 | 0.129 | 0.874 | 21.261 | 13.670 | 1.000 | 0.173 | 0.251 | 0.000 | 942 |
| X1 | 0.338 | 0.444 | 0.351 | 0.278 | 0.278 | 3.415 | 0.798 | 0.968 | 11.948 | 8.952 | 0.955 | 0.144 | 0.722 | 0.019 | 314 |
| X2 | 0.504 | 0.555 | 0.538 | 0.438 | 0.438 | 4.789 | 0.851 | 0.976 | 7.397 | 3.797 | 0.984 | 0.041 | 0.562 | 5.084 | 314 |
| X3 | 0.507 | 0.539 | 0.510 | 0.433 | 0.433 | 4.259 | 0.820 | 0.980 | 7.444 | 3.834 | 0.997 | 0.056 | 0.567 | 2.115 | 314 |
| X4 | 0.383 | 0.426 | 0.404 | 0.337 | 0.337 | 1.897 | 0.772 | 0.958 | 13.012 | 6.211 | 1.000 | 0.087 | 0.663 | 3.437 | 314 |
| X5 | 0.329 | 0.400 | 0.344 | 0.285 | 0.285 | 2.377 | 0.771 | 0.971 | 4.681 | 2.908 | 1.000 | 0.021 | 0.715 | 0.000 | 314 |
| X6 | 0.925 | 0.916 | 0.929 | 0.889 | 0.889 | 20.255 | 0.305 | 0.834 | 25.464 | 12.935 | 0.998 | 0.147 | 0.111 | 0.220 | 314 |

Source: `eval_v2/results/csv/conditions_test.csv`

### 4.3 Ablation grid of Enhanced (eval-side reimplementations, approximations)

**Enhanced ablation grid (DEV + VAL cells with captures, cameras 0 and 180, deutan/protan 0.5 and 0.7); A0_port_full is the reimplementation with all rules ON; C2 and C3 are the real app captures in the same cells**

| cond | R_M1 | R_M2 | R_M3 | R_all | kendall_sub | F | nat_rate | J_M1M2 | J_all | solve_s | n_cells |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A0_port_full | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.421 | 105 |
| C2 | 0.285 | 0.384 | 0.386 | 0.266 | 0.533 | 0.984 | 0.011 | 0.619 | 0.595 | 0.157 | 105 |
| C3 | 0.318 | 0.421 | 0.427 | 0.303 | 0.470 | 0.975 | 0.013 | 0.614 | 0.591 | 0.185 | 105 |
| fixed_severity_0.5 | 0.644 | 0.655 | 0.654 | 0.640 | 0.610 | 0.968 | 0.002 | 0.729 | 0.726 | 0.368 | 105 |
| hue_x0.5 | 0.661 | 0.672 | 0.668 | 0.655 | 0.588 | 0.967 | 0.002 | 0.734 | 0.730 | 0.450 | 105 |
| hue_x1 | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.430 | 105 |
| hue_x2 | 0.661 | 0.675 | 0.671 | 0.659 | 0.567 | 0.967 | 0.002 | 0.732 | 0.729 | 0.416 | 105 |
| hue_x4 | 0.661 | 0.675 | 0.671 | 0.659 | 0.567 | 0.967 | 0.002 | 0.732 | 0.729 | 0.428 | 105 |
| huecap_180 | 0.661 | 0.675 | 0.671 | 0.659 | 0.567 | 0.967 | 0.002 | 0.732 | 0.729 | 0.426 | 105 |
| huecap_45 | 0.661 | 0.672 | 0.668 | 0.655 | 0.588 | 0.967 | 0.002 | 0.734 | 0.730 | 0.485 | 105 |
| huecap_90 | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.429 | 105 |
| lightcap_0.1 | 0.608 | 0.662 | 0.651 | 0.603 | 0.693 | 0.976 | 0.002 | 0.738 | 0.727 | 0.475 | 105 |
| lightcap_0.25 | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.415 | 105 |
| lightcap_0.4 | 0.658 | 0.673 | 0.670 | 0.656 | 0.588 | 0.941 | 0.002 | 0.726 | 0.723 | 0.398 | 105 |
| limits_x0.25 | 0.606 | 0.667 | 0.637 | 0.583 | 0.673 | 0.979 | 0.002 | 0.736 | 0.718 | 0.624 | 105 |
| limits_x0.5 | 0.637 | 0.680 | 0.667 | 0.631 | 0.670 | 0.974 | 0.002 | 0.743 | 0.734 | 0.482 | 105 |
| limits_x2 | 0.658 | 0.673 | 0.670 | 0.656 | 0.594 | 0.936 | 0.002 | 0.725 | 0.722 | 0.396 | 105 |
| limits_x4 | 0.658 | 0.673 | 0.670 | 0.656 | 0.596 | 0.935 | 0.002 | 0.725 | 0.722 | 0.416 | 105 |
| no_naturalness | 0.766 | 0.777 | 0.764 | 0.753 | 0.585 | 0.955 | 0.022 | 0.766 | 0.759 | 0.343 | 105 |
| no_priority | 0.708 | 0.713 | 0.708 | 0.702 | 0.600 | 0.958 | 0.004 | 0.748 | 0.745 | 0.488 | 105 |
| no_tier1_lock | 0.731 | 0.741 | 0.730 | 0.722 | 0.639 | 0.973 | 0.003 | 0.740 | 0.735 | 0.430 | 105 |
| no_visible_filter | 0.670 | 0.693 | 0.680 | 0.666 | 0.571 | 0.966 | 0.002 | 0.736 | 0.731 | 1.429 | 105 |
| pair_hue4+no_nat | 0.761 | 0.774 | 0.759 | 0.748 | 0.575 | 0.959 | 0.022 | 0.764 | 0.757 | 0.329 | 105 |
| pair_limits4+no_nat | 0.753 | 0.763 | 0.750 | 0.741 | 0.582 | 0.945 | 0.021 | 0.758 | 0.752 | 0.356 | 105 |
| pair_no_nat+no_lock | 0.765 | 0.776 | 0.755 | 0.745 | 0.619 | 0.966 | 0.025 | 0.748 | 0.739 | 0.335 | 105 |
| pair_no_priority+no_lock | 0.768 | 0.772 | 0.764 | 0.761 | 0.596 | 0.957 | 0.004 | 0.747 | 0.744 | 0.558 | 105 |
| pair_no_vis+no_priority | 0.743 | 0.776 | 0.763 | 0.740 | 0.529 | 0.961 | 0.004 | 0.758 | 0.751 | 2.469 | 105 |
| strength_100 | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.416 | 105 |
| strength_25 | 0.264 | 0.379 | 0.367 | 0.260 | 0.683 | 0.994 | 0.001 | 0.631 | 0.610 | 0.437 | 105 |
| strength_50 | 0.437 | 0.491 | 0.495 | 0.429 | 0.659 | 0.986 | 0.001 | 0.675 | 0.663 | 0.421 | 105 |
| strength_75 | 0.585 | 0.615 | 0.607 | 0.572 | 0.631 | 0.978 | 0.004 | 0.717 | 0.708 | 0.420 | 105 |
| threshold_12 | 0.661 | 0.675 | 0.672 | 0.660 | 0.591 | 0.968 | 0.002 | 0.735 | 0.732 | 0.438 | 105 |
| threshold_16 | 0.642 | 0.656 | 0.666 | 0.640 | 0.616 | 0.965 | 0.002 | 0.732 | 0.729 | 0.484 | 105 |
| threshold_20 | 0.642 | 0.661 | 0.668 | 0.637 | 0.573 | 0.956 | 0.002 | 0.723 | 0.718 | 0.512 | 105 |
| threshold_6 | 0.644 | 0.660 | 0.651 | 0.627 | 0.587 | 0.969 | 0.002 | 0.729 | 0.721 | 0.415 | 105 |
| threshold_8 | 0.644 | 0.660 | 0.651 | 0.627 | 0.587 | 0.969 | 0.002 | 0.729 | 0.721 | 0.432 | 105 |

Source: `eval_v2/results/csv/ablation_means.csv`

Reimplementation vs real corrector (R_M2 per cell, port minus app): mean 0.253, 95% CI [0.143, 0.372], n=105; mean J_M1M2 port 0.735 vs app 0.614. The port is an approximation (no clustering, proxy priority).

**Full port minus ablation, J_M1M2 (positive = the rule helps); scene-clustered bootstrap CI, Wilcoxon, Holm over this list**

| a | b | n | n_scenes | diff | ci_lo | ci_hi | p | p_holm | r_rb | d | win | tie | loss |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A0_port_full | fixed_severity_0.5 | 105 | 14 | 0.006 | -0.002 | 0.014 | 0.787 | 1.000 | 0.047 | 0.129 | 4 | 9 | 1 |
| A0_port_full | hue_x0.5 | 105 | 14 | 0.001 | -0.003 | 0.006 | 0.600 | 1.000 | 0.122 | 0.061 | 2 | 11 | 1 |
| A0_port_full | hue_x1 | 105 | 14 | 0.000 | 0.000 | 0.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0 | 14 | 0 |
| A0_port_full | hue_x2 | 105 | 14 | 0.003 | -0.000 | 0.009 | 0.040 | 0.875 | 0.648 | 0.205 | 2 | 12 | 0 |
| A0_port_full | hue_x4 | 105 | 14 | 0.003 | -0.000 | 0.009 | 0.040 | 0.875 | 0.648 | 0.205 | 2 | 12 | 0 |
| A0_port_full | huecap_180 | 105 | 14 | 0.003 | -0.000 | 0.009 | 0.040 | 0.875 | 0.648 | 0.205 | 2 | 12 | 0 |
| A0_port_full | huecap_45 | 105 | 14 | 0.001 | -0.003 | 0.006 | 0.600 | 1.000 | 0.122 | 0.061 | 2 | 11 | 1 |
| A0_port_full | huecap_90 | 105 | 14 | 0.000 | 0.000 | 0.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0 | 14 | 0 |
| A0_port_full | lightcap_0.1 | 105 | 14 | -0.003 | -0.019 | 0.014 | 0.328 | 1.000 | -0.129 | -0.051 | 3 | 7 | 4 |
| A0_port_full | lightcap_0.25 | 105 | 14 | 0.000 | 0.000 | 0.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0 | 14 | 0 |
| A0_port_full | lightcap_0.4 | 105 | 14 | 0.009 | -0.001 | 0.020 | 0.026 | 0.645 | 0.435 | 0.200 | 6 | 6 | 2 |
| A0_port_full | limits_x0.25 | 105 | 14 | -0.001 | -0.024 | 0.022 | 0.302 | 1.000 | 0.125 | -0.014 | 5 | 5 | 4 |
| A0_port_full | limits_x0.5 | 105 | 14 | -0.008 | -0.023 | 0.006 | 0.131 | 1.000 | -0.211 | -0.154 | 2 | 8 | 4 |
| A0_port_full | limits_x2 | 105 | 14 | 0.010 | -0.000 | 0.022 | 0.009 | 0.244 | 0.482 | 0.220 | 7 | 5 | 2 |
| A0_port_full | limits_x4 | 105 | 14 | 0.010 | -0.000 | 0.022 | 0.014 | 0.389 | 0.425 | 0.218 | 7 | 5 | 2 |
| A0_port_full | no_naturalness | 105 | 14 | -0.031 | -0.072 | -0.004 | 0.000 | 0.007 | -0.530 | -0.364 | 1 | 7 | 6 |
| A0_port_full | no_priority | 105 | 14 | -0.013 | -0.041 | 0.008 | 0.918 | 1.000 | -0.012 | -0.151 | 4 | 6 | 4 |
| A0_port_full | no_tier1_lock | 105 | 14 | -0.005 | -0.042 | 0.021 | 0.190 | 1.000 | 0.184 | -0.052 | 6 | 5 | 3 |
| A0_port_full | no_visible_filter | 105 | 14 | -0.001 | -0.014 | 0.012 | 0.021 | 0.538 | 0.369 | -0.019 | 3 | 8 | 3 |
| A0_port_full | pair_hue4+no_nat | 105 | 14 | -0.029 | -0.071 | 0.000 | 0.002 | 0.058 | -0.431 | -0.324 | 1 | 7 | 6 |
| A0_port_full | pair_limits4+no_nat | 105 | 14 | -0.023 | -0.058 | 0.004 | 0.037 | 0.847 | -0.283 | -0.261 | 1 | 8 | 5 |
| A0_port_full | pair_no_nat+no_lock | 105 | 14 | -0.013 | -0.058 | 0.018 | 0.472 | 1.000 | 0.093 | -0.131 | 6 | 6 | 2 |
| A0_port_full | pair_no_priority+no_lock | 105 | 14 | -0.012 | -0.042 | 0.014 | 0.129 | 1.000 | 0.172 | -0.114 | 6 | 4 | 4 |
| A0_port_full | pair_no_vis+no_priority | 105 | 14 | -0.022 | -0.065 | 0.012 | 0.126 | 1.000 | -0.177 | -0.203 | 5 | 5 | 4 |
| A0_port_full | strength_100 | 105 | 14 | 0.000 | 0.000 | 0.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0 | 14 | 0 |
| A0_port_full | strength_25 | 105 | 14 | 0.104 | 0.073 | 0.141 | 0.000 | 0.000 | 0.734 | 0.882 | 14 | 0 | 0 |
| A0_port_full | strength_50 | 105 | 14 | 0.060 | 0.037 | 0.087 | 0.000 | 0.000 | 0.538 | 0.680 | 13 | 1 | 0 |
| A0_port_full | strength_75 | 105 | 14 | 0.018 | 0.004 | 0.034 | 0.094 | 1.000 | 0.188 | 0.402 | 6 | 7 | 1 |
| A0_port_full | threshold_12 | 105 | 14 | 0.000 | 0.000 | 0.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0 | 14 | 0 |
| A0_port_full | threshold_16 | 105 | 14 | 0.003 | -0.003 | 0.009 | 0.026 | 0.645 | 0.285 | 0.067 | 3 | 10 | 1 |
| A0_port_full | threshold_20 | 105 | 14 | 0.012 | -0.001 | 0.024 | 0.000 | 0.000 | 0.569 | 0.161 | 10 | 2 | 2 |
| A0_port_full | threshold_6 | 105 | 14 | 0.006 | -0.001 | 0.015 | 0.054 | 1.000 | 0.470 | 0.224 | 3 | 11 | 0 |
| A0_port_full | threshold_8 | 105 | 14 | 0.006 | -0.001 | 0.015 | 0.054 | 1.000 | 0.470 | 0.224 | 3 | 11 | 0 |

Source: `eval_v2/results/csv/ablation_vs_full_J.csv`

## 5. Track B (development)

**Weakness ranking of Enhanced on DEV (pre-registered rule; written before any Track B method ran; see results/weakness_ranking_notes.md)**

| metric | column | higher_better | enhanced | reference | reference_name | range | shortfall | rank | is_loop_target |
|---|---|---|---|---|---|---|---|---|---|
| SCIELAB_A_D | fid_scielab | False | 5.373 | 0.000 | C0 | 5.373 | 1.000 | 1 | True |
| task_AUC_mean3models | auc | True | 0.557 | 0.563 | C4 | 0.006 | 1.000 | 2 | True |
| neighbour_dE_gain_M2 | gain_M2 | True | 2.852 | 17.896 | X6 | 17.896 | 0.841 | 3 | True |
| robust_rate_all3 | R_all | True | 0.349 | 0.898 | X6 | 0.898 | 0.612 | 4 | True |
| robust_rate_M2 | R_M2 | True | 0.503 | 0.929 | X6 | 0.708 | 0.603 | 5 | True |
| unresolved_rate | unresolved_rate | False | 0.453 | 0.000 | target=0.0 | 1.000 | 0.453 | 6 | False |
| tier1_changed_share | tier1_share | False | 0.304 | 0.000 | target=0.0 | 1.000 | 0.304 | 7 | False |
| kendall_confusable_subset | kendall_sub | True | 0.667 | 0.820 | X1 | 0.529 | 0.289 | 8 | False |
| SSIM_A_D | F | True | 0.979 | 1.000 | C0 | 0.156 | 0.137 | 9 | False |
| worst_lamp_pair_dE00 | lamp_de_min | True | 2.066 | 2.129 | C0 | 0.638 | 0.099 | 10 | False |
| solve_time_s | solve_s | False | 0.167 | 0.000 | C0 | 44.084 | 0.004 | 11 | False |

Source: `eval_v2/results/csv/weakness_ranking.csv`

**Improvement loop: trials per method (total 108 logged trials, 6 methods; plus 3 discarded B1 trials from the harness-bug run and 2 repeated B4 trials, see PROGRESS)**

| method | trials | feasible | best_J_dev | mean_J_dev | best_R_M1 |
|---|---|---|---|---|---|
| B1 | 20 | 20 | 0.864 | 0.846 | 1.000 |
| B2 | 20 | 20 | 0.850 | 0.838 | 0.999 |
| B3 | 20 | 20 | 0.850 | 0.827 | 0.993 |
| B4 | 8 | 8 | 0.736 | 0.724 | 0.651 |
| B6 | 20 | 20 | 0.878 | 0.860 | 0.998 |
| B7 | 20 | 20 | 0.859 | 0.837 | 0.995 |

Source: `eval_v2/results/csv/trial_counts.csv`

**VAL selection (deutan/protan 0.5, 0.7; J_M1M2; feasible = no hard-constraint violation anywhere)**

| cond | J | R_M1 | R_M2 | F | K | viol | viol_cap | nan | t1 | n | feasible |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.896 | 0.980 | 0.985 | 0.973 | 0.562 | 0 | 0 | 0 | 0 | 106 | True |
| B2 | 0.877 | 0.973 | 0.976 | 0.964 | 0.438 | 0 | 0 | 0 | 0 | 106 | True |
| B3 | 0.883 | 0.949 | 0.971 | 0.956 | 0.568 | 0 | 0 | 0 | 0 | 106 | True |
| B4 | 0.783 | 0.710 | 0.747 | 0.922 | 0.491 | 0 | 0 | 0 | 0 | 106 | True |
| B6 | 0.892 | 0.964 | 0.982 | 0.967 | 0.558 | 0 | 0 | 0 | 0 | 106 | True |
| B7 | 0.878 | 0.982 | 0.985 | 0.962 | 0.442 | 0 | 0 | 0 | 0 | 106 | True |
| C0 | 0.622 | 0.019 | 0.210 | 1.000 | 0.696 | 0 | 0 | 0 | 0 | 106 | True |
| C3 | 0.638 | 0.315 | 0.410 | 0.971 | 0.532 | 30 | 18 | 0 | 92 | 106 | False |

Source: `eval_v2/results/csv/val_selection.csv`

Shortlist (top 3 by VAL J among feasible): **['B1', 'B6', 'B3']**. Best = B1.

**TEST (touched once): condition means over cells with confusable pairs, all kinds and severities where available**

| cond | R_M1 | R_M2 | R_M3 | R_all | assisted_rate | gain_M2 | kendall_sub | F | fid_scielab | fid_de00_mean | tier1_share | nat_rate | unresolved_rate | solve_s | n_cells |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.966 | 0.898 | 0.927 | 0.864 | 0.864 | 13.735 | 0.585 | 0.982 | 2.511 | 1.211 | 0.000 | 0.000 | 0.136 | 0.100 | 314 |
| B3 | 0.960 | 0.868 | 0.911 | 0.815 | 0.815 | 13.386 | 0.506 | 0.976 | 3.667 | 1.967 | 0.000 | 0.000 | 0.185 | 0.158 | 314 |
| B6 | 0.977 | 0.881 | 0.924 | 0.838 | 0.838 | 10.659 | 0.634 | 0.984 | 2.452 | 1.319 | 0.000 | 0.000 | 0.162 | 1.323 | 314 |
| C0 | 0.145 | 0.273 | 0.175 | 0.000 | 0.000 | -0.000 | 0.775 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 1.000 | 0.000 | 314 |
| C1 | 0.145 | 0.273 | 0.175 | 0.000 | 1.000 | -0.000 | 0.775 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 314 |
| C2 | 0.511 | 0.571 | 0.554 | 0.405 | 0.611 | 4.417 | 0.652 | 0.978 | 5.523 | 3.175 | 0.260 | 0.006 | 0.390 | 0.210 | 196 |
| C3 | 0.505 | 0.552 | 0.532 | 0.404 | 0.585 | 3.382 | 0.677 | 0.979 | 5.048 | 2.954 | 0.242 | 0.008 | 0.415 | 0.206 | 196 |
| C4 | 0.383 | 0.478 | 0.407 | 0.357 | 0.357 | 3.458 | 0.749 | 0.966 | 6.085 | 3.500 | 0.629 | 0.020 | 0.643 | 0.036 | 314 |
| C5 | 0.939 | 0.897 | 0.922 | 0.863 | 0.863 | 41.528 | 0.176 | 0.942 | 11.652 | 4.993 | 0.225 | 0.036 | 0.137 | 0.776 | 314 |
| C6_random | 0.767 | 0.793 | 0.776 | 0.749 | 0.749 | 15.156 | 0.129 | 0.874 | 21.261 | 13.670 | 1.000 | 0.173 | 0.251 | 0.000 | 942 |
| X1 | 0.338 | 0.444 | 0.351 | 0.278 | 0.278 | 3.415 | 0.798 | 0.968 | 11.948 | 8.952 | 0.955 | 0.144 | 0.722 | 0.019 | 314 |
| X2 | 0.504 | 0.555 | 0.538 | 0.438 | 0.438 | 4.789 | 0.851 | 0.976 | 7.397 | 3.797 | 0.984 | 0.041 | 0.562 | 5.084 | 314 |
| X3 | 0.507 | 0.539 | 0.510 | 0.433 | 0.433 | 4.259 | 0.820 | 0.980 | 7.444 | 3.834 | 0.997 | 0.056 | 0.567 | 2.115 | 314 |
| X4 | 0.383 | 0.426 | 0.404 | 0.337 | 0.337 | 1.897 | 0.772 | 0.958 | 13.012 | 6.211 | 1.000 | 0.087 | 0.663 | 3.437 | 314 |
| X5 | 0.329 | 0.400 | 0.344 | 0.285 | 0.285 | 2.377 | 0.771 | 0.971 | 4.681 | 2.908 | 1.000 | 0.021 | 0.715 | 0.000 | 314 |
| X6 | 0.925 | 0.916 | 0.929 | 0.889 | 0.889 | 20.255 | 0.305 | 0.834 | 25.464 | 12.935 | 0.998 | 0.147 | 0.111 | 0.220 | 314 |

Source: `eval_v2/results/csv/test_conditions.csv`

**TEST by observer kind**

| cond | kind | R_M2 | R_M3 | R_all | F |
|---|---|---|---|---|---|
| B1 | deutan | 0.962 | 0.958 | 0.958 | 0.982 |
| B1 | protan | 0.958 | 0.957 | 0.956 | 0.983 |
| B1 | tritan | 0.778 | 0.867 | 0.685 | 0.982 |
| C0 | deutan | 0.200 | 0.133 | 0.000 | 1.000 |
| C0 | protan | 0.209 | 0.158 | 0.000 | 1.000 |
| C0 | tritan | 0.406 | 0.232 | 0.000 | 1.000 |
| C2 | deutan | 0.512 | 0.489 | 0.370 | 0.981 |
| C2 | protan | 0.631 | 0.585 | 0.471 | 0.977 |
| C2 | tritan | 0.574 | 0.592 | 0.375 | 0.975 |
| C3 | deutan | 0.508 | 0.500 | 0.410 | 0.980 |
| C3 | protan | 0.578 | 0.547 | 0.452 | 0.977 |
| C3 | tritan | 0.575 | 0.552 | 0.348 | 0.981 |
| C4 | deutan | 0.336 | 0.281 | 0.237 | 0.993 |
| C4 | protan | 0.393 | 0.359 | 0.295 | 0.990 |
| C4 | tritan | 0.696 | 0.576 | 0.532 | 0.916 |
| X3 | deutan | 0.541 | 0.527 | 0.482 | 0.983 |
| X3 | protan | 0.547 | 0.533 | 0.477 | 0.984 |
| X3 | tritan | 0.530 | 0.471 | 0.344 | 0.975 |
| X6 | deutan | 0.951 | 0.934 | 0.909 | 0.837 |
| X6 | protan | 0.919 | 0.914 | 0.897 | 0.840 |
| X6 | tritan | 0.879 | 0.939 | 0.863 | 0.825 |

Source: `eval_v2/results/csv/test_by_kind.csv`

**TEST by observer sev**

| cond | sev | R_M2 | R_M3 | R_all | F |
|---|---|---|---|---|---|
| B1 | 0.300 | 0.896 | 0.952 | 0.889 | 0.984 |
| B1 | 0.500 | 0.860 | 0.947 | 0.847 | 0.983 |
| B1 | 0.700 | 0.878 | 0.909 | 0.838 | 0.983 |
| B1 | 1.000 | 0.955 | 0.903 | 0.884 | 0.980 |
| C0 | 0.300 | 0.292 | 0.163 | 0.000 | 1.000 |
| C0 | 0.500 | 0.314 | 0.290 | 0.000 | 1.000 |
| C0 | 0.700 | 0.276 | 0.197 | 0.000 | 1.000 |
| C0 | 1.000 | 0.214 | 0.058 | 0.000 | 1.000 |
| C2 | 0.300 | 0.580 | 0.497 | 0.403 | 0.976 |
| C2 | 0.500 | 0.533 | 0.581 | 0.362 | 0.977 |
| C2 | 0.700 | 0.602 | 0.578 | 0.450 | 0.980 |
| C3 | 0.300 | 0.533 | 0.449 | 0.370 | 0.980 |
| C3 | 0.500 | 0.536 | 0.530 | 0.341 | 0.981 |
| C3 | 0.700 | 0.587 | 0.611 | 0.499 | 0.976 |
| C4 | 0.300 | 0.382 | 0.305 | 0.215 | 0.991 |
| C4 | 0.500 | 0.475 | 0.419 | 0.350 | 0.983 |
| C4 | 0.700 | 0.504 | 0.425 | 0.402 | 0.958 |
| C4 | 1.000 | 0.540 | 0.472 | 0.447 | 0.935 |
| X3 | 0.300 | 0.453 | 0.441 | 0.317 | 0.985 |
| X3 | 0.500 | 0.511 | 0.510 | 0.420 | 0.981 |
| X3 | 0.700 | 0.571 | 0.536 | 0.482 | 0.981 |
| X3 | 1.000 | 0.612 | 0.546 | 0.503 | 0.976 |
| X6 | 0.300 | 0.946 | 0.948 | 0.918 | 0.837 |
| X6 | 0.500 | 0.915 | 0.944 | 0.894 | 0.834 |
| X6 | 0.700 | 0.911 | 0.938 | 0.893 | 0.830 |
| X6 | 1.000 | 0.893 | 0.889 | 0.854 | 0.835 |

Source: `eval_v2/results/csv/test_by_sev.csv`

**T1 paired comparisons (R_M2, TEST, severity >= 0.5, scene-clustered bootstrap, Holm over the three)**

| a | b | metric | n | n_scenes | diff | ci_lo | ci_hi | p | r_rb | d | win | tie | loss | indicative_only | p_holm | family |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | C2 | R_M2 | 135 | 5 | 0.306 | 0.247 | 0.390 | 0.000 | 0.833 | 0.764 | 5 | 0 | 0 | False | 0.000 | T1 |
| B1 | C3 | R_M2 | 135 | 5 | 0.312 | 0.252 | 0.386 | 0.000 | 0.866 | 0.841 | 5 | 0 | 0 | False | 0.000 | T1 |
| B1 | C4 | R_M2 | 240 | 5 | 0.391 | 0.221 | 0.571 | 0.000 | 0.821 | 0.851 | 5 | 0 | 0 | False | 0.000 | T1 |

Source: `eval_v2/results/csv/t1_comparisons.csv`

**T1-T10 verdicts (held / partly / failed / inconclusive / not run) with numbers**

| hypothesis | verdict | evidence |
|---|---|---|
| T1 | held | Standard v2: diff=0.306 CI[0.248,0.390] holm_p=2.34e-12 n=135 scenes=5 win; Enhanced: diff=0.312 CI[0.252,0.386] holm_p=1.41e-13 n=135 scenes=5 win; daltonise: diff=0.391 CI[0.221,0.571] holm_p=6.88e-23 n=240 scenes=5 win |
| T2 | held | cells with a Tier-1 change: 0 of 576 (B1); fuzz test pass=True; all splits |
| T3 | held | SSIM mean 0.987 (>=0.90 True), p5 0.955 (>=0.85 True), pixel dE00 mean 0.88 (<=5 True), nat violation rate 0.000 (<=0.05 True), SSIM minus Enhanced 0.003 (>=-0.05 True) |
| T4 | held | gain vs C0 M2: 0.631 CI[0.543,0.717]; gain vs C0 M3: 0.740 CI[0.682,0.793]; sign(B-Enhanced) M1/M2/M3 = +1/+1/+1 |
| T7 | failed | B-C3: -0.121 CI[-0.165,-0.074] n=124; B-C2: -0.095 CI[-0.165,-0.011] n=124; SD of condition means 0.260 (non-saturated if >=0.02) |
| T5 | held | 200 observers: mean gain 0.736, p5 0.452, worst 0.404; anomalous-shift subset (106) mean 0.737 (R under the true observer, M3) |
| T6 | held | template: C0 mid acc 0.60, per-level gains [np.float64(0.226), np.float64(0.215), np.float64(0.211), np.float64(0.24), np.float64(0.201)], AUC gain 0.220 CI[0.137,0.303] ok; logistic: C0 mid acc 0.61, per-level gains [np.float64(0.212), np.float64(0.23), np.float64(0.198), np.float64(0.203), np.float64(0.211)], AUC gain 0.211 CI[0.134,0.284] ok; cnn: C0 mid acc 0.60, per-level gains [np.float64(0.192), np.float64(0.172), np.float64(0.144), np.float64(0.133), np.float64(0.078)], AUC gain 0.146 CI[0.072,0.212] ok |
| T8 | partly | no_displacement_cost: dJ=0.0394 CI[0.0268,0.0512]; single_pass: dJ=0.0135 CI[0.0070,0.0226]; no_chroma_boost: dJ=0.0019 CI[-0.0026,0.0090]; coarse_grid: dJ=0.0237 CI[0.0087,0.0356] |
| T9 | held | nominal M2 gain 0.696; 22 perturbation conditions, share with gain>0 1.00, mean retained 0.95; real illuminant re-render (relit) mean gain nan (not part of the share) |
| T10 | held | p95 solve time 0.090 s over 12 cells (<=100 objects), Python offline, Apple M1 8 GB (labelled: not the app TypeScript) |

Source: `eval_v2/results/csv/verdicts_t1_t10.csv`

## 6. Claims and non-claims

- Claims: simulated model-space, image-metric and model-observer results under the stated scenes and observers.
- Non-claims: no human study; Enhanced and Track B methods are NOT shown to help real people; synthetic scenes are synthetic; M1 shares the corrector's simulator; M2 is shared by the Vienot-based baselines; model observers and image metrics are proxies; ablations of Enhanced are approximations; Track B methods are offline Python implementations, not shipped in the app.

### Metric audit (which metrics share the corrector's simulator)

**Metric audit**

| metric | simulator / basis | independence |
|---|---|---|
| R_M1, gain_M1, disc_M1 | Machado 2009 | shared with corrector (not independent for C2, C3, Track B tuned on it) |
| R_M2 | Vienot 1999 constants | independent of corrector; shared with X1, X4, X5 and C4 (their own simulator) |
| R_M3 / R_all | Brettel in cone space | independent of corrector and of tuning; shared with X2 |
| kendall_sub, spearman_sub, stress, nn_rank | observer M1 distances vs typical-vision distances | uses M1: shared with corrector |
| SSIM, PSNR, S-CIELAB, pixel dE00, CAM16-UCS | none | independent of any simulator |
| tier1_changed, nat_rate | none | independent (labels from corrector rule) |
| task accuracy (primary) | M3 percept; models trained on C0/C6 only | independent of corrector and of tuning; M1 percept is a supplementary column |
| solve time | none | Python offline, not the app |

Source: `eval_v2/results/csv/metric_audit.csv`

## 7. Numbers and sources

| table | file |
|---|---|
| Scene list with DEV/VAL/TEST labels (generated scenes are synthetic; originals partly seen in Track A, see Limitations) | eval_v2/results/csv/scenes.csv |
| H2 recomputed three ways (as registered, excluding a and c, only b) | eval_v2/results/csv/h2_recompute.csv |
| Track A H1-H8 verdicts (copy of eval/results/verdicts.csv; not re-tuned) | eval_v2/results/csv/trackA_verdicts_frozen.csv |
| DEV: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured. | eval_v2/results/csv/conditions_dev.csv |
| VAL: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured. | eval_v2/results/csv/conditions_val.csv |
| TEST: condition means over cells with confusable pairs (R_* = robust rate under M1/M2/M3, R_all = all three, K = Kendall on confusable subset, F = SSIM). C2/C3 exist only where captured. | eval_v2/results/csv/conditions_test.csv |
| Enhanced ablation grid (DEV + VAL cells with captures, cameras 0 and 180, deutan/protan 0.5 and 0.7); A0_port_full is the reimplementation with all rules ON; C2 and C3 are the real app captures in the same cells | eval_v2/results/csv/ablation_means.csv |
| Full port minus ablation, J_M1M2 (positive = the rule helps); scene-clustered bootstrap CI, Wilcoxon, Holm over this list | eval_v2/results/csv/ablation_vs_full_J.csv |
| Weakness ranking of Enhanced on DEV (pre-registered rule; written before any Track B method ran; see results/weakness_ranking_notes.md) | eval_v2/results/csv/weakness_ranking.csv |
| Improvement loop: trials per method (total 108 logged trials, 6 methods; plus 3 discarded B1 trials from the harness-bug run and 2 repeated B4 trials, see PROGRESS) | eval_v2/results/csv/trial_counts.csv |
| VAL selection (deutan/protan 0.5, 0.7; J_M1M2; feasible = no hard-constraint violation anywhere) | eval_v2/results/csv/val_selection.csv |
| TEST (touched once): condition means over cells with confusable pairs, all kinds and severities where available | eval_v2/results/csv/test_conditions.csv |
| TEST by observer kind | eval_v2/results/csv/test_by_kind.csv |
| TEST by observer sev | eval_v2/results/csv/test_by_sev.csv |
| T1 paired comparisons (R_M2, TEST, severity >= 0.5, scene-clustered bootstrap, Holm over the three) | eval_v2/results/csv/t1_comparisons.csv |
| T1-T10 verdicts (held / partly / failed / inconclusive / not run) with numbers | eval_v2/results/csv/verdicts_t1_t10.csv |
| Metric audit | eval_v2/results/csv/metric_audit.csv |
## 8. Weakness ranking: how each target metric changed (DEV ranking -> TEST, Enhanced C3 vs best method B1)
Source: `results/csv/test_conditions.csv`, `task_test` rows (M3 percept, mean AUC over the three model observers).
| metric | Enhanced C3 | B1 | note |
|---|---|---|---|
| S-CIELAB (lower better) | 5.05 | 2.51 | improved; B1 changes less |
| task AUC | 0.581 | 0.787 | improved (C0 0.595); models trained on C0/C6 only |
| neighbour dE gain M2 | 3.38 | 13.73 | improved |
| robust rate all 3 models | 0.404 | 0.864 | improved |
| robust rate M2 | 0.553 | 0.898 | improved |
Not targets, still worse for Track B: Kendall on confusable subset (C3 0.677, B1 0.585; C0 0.775), see T7.

## 9. Results against the method / caveats
- T7 FAILED: every Track B method lowers relationship preservation (B1 minus C3 = -0.121, CI [-0.165, -0.074]); the C0 no-op keeps 0.775. Separation is bought with rank-order loss.
- Real Enhanced (C3) fails the hard constraints on VAL (Tier-1 changed in 92/106 cells, 30 nat + 18 cap violations); Track A H2 stays FAILED. Track B satisfies them by construction, so this comparison is not like-for-like.
- Enhanced is not better than Standard v2 on robust rate (R_M2 C3 0.553 vs C2 0.571) and not better than the published-daltonisation baseline X3 on R_M2 in TEST (0.539), while X6 (palette-level optimiser, Tier 1 changed) reaches 0.916.
- T1 passes against C2, C3 and daltonisation: but robust-rate under M1 is shared with the tuned objective; M2/M3 columns are the independent evidence.
- T1 uses only 5 test-scene clusters (CIs indicative). T8 partly: removing chroma boost does not change J (CI includes 0).
- Logistic-observer C0 accuracy over all DEV cells was 0.511 (outside the registered 0.55-0.85 window); on TEST C0 mid-level accuracy is 0.60-0.61 for all models.
- Method / trial count: 6 methods (B1, B2, B3, B4, B6, B7), 108 trials logged (B4 cut to 8 for runtime), plus 3 discarded B1 trials (harness bug, fixed) and 2 repeated B4 trials. 3 methods scored on TEST once (B1, B6, B3). B5, B8, cue augmentation not attempted.
- Hit the CLAUDE.md runtime rule: B4 trial budget cut; no runtime optimisation attempted.

## 10. Unverified / not run
Real-illuminant re-renders (illum.py capture/analyse): not run, T9 uses perturbation conditions only; severities 0.3/1.0 and tritan for some originals only where captured (G6/G7); supplied01: not implemented, needs the paper; lamp-state task 2, temporal stability: not run; shipped-settings supplementary run: not run; leave-one-scene-out cross-validation: not run; M2 constants and all citations (Vienot 1999, Brettel 1997, Machado 2009, Weibull constants): from memory, verify; performance run not on a fully idle machine (servers had just stopped; a Python process still used CPU), Python offline, not the app solver; H2 mechanism for the ~34 unexplained changes unverified; Track B is offline Python, not shipped in the app.
