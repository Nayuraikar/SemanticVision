# 09_v3_2_r6_ablation_pool

Source: docs/final_eval_v3/v3_2/tables/r6_ablation_pool.tex
Status label: EXPLORATORY or pooled (old masks)
Caption (copied): [EXPLORATORY-V3.2] R6: component table on the new primary metrics (differences are B1 minus arm).

| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.919 | 0.566 | 0.976 | 0.000 | 0.576 |  |  |  |  |  |  |
| B1_no_cboost | 0.915 | 0.556 | 0.975 | 0.000 | 0.527 | 0.004 | 0.000 | 0.014 | 0.049 | -0.008 | 0.110 |
| B1_no_displacement_cost | 0.975 | 0.401 | 0.954 | 0.000 | 0.239 | -0.057 | -0.130 | 0.000 | 0.337 | 0.166 | 0.503 |
| B1_single_pass | 0.911 | 0.540 | 0.970 | 0.000 | 0.478 | 0.008 | 0.000 | 0.023 | 0.098 | 0.017 | 0.172 |
| B1_coarse_grid | 0.905 | 0.523 | 0.972 | 0.000 | 0.462 | 0.013 | -0.054 | 0.091 | 0.114 | -0.019 | 0.232 |
| RS_tm | 0.693 | 0.400 | 0.960 | 0.000 | 0.212 | 0.226 | 0.120 | 0.359 | 0.364 | 0.258 | 0.468 |
| B3 | 0.800 | 0.554 | 0.965 | 0.000 | 0.511 | 0.118 | -0.025 | 0.285 | 0.065 | -0.100 | 0.246 |
| B6 | 0.913 | 0.652 | 0.982 | 0.000 | 0.745 | 0.006 | -0.097 | 0.103 | -0.168 | -0.270 | -0.063 |
