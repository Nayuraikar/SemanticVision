# 09_v3_2_r6_ablation_conf32

Source: docs/final_eval_v3/v3_2/tables/r6_ablation_conf32.tex
Status label: CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists)
Caption (copied): [CONFIRMATORY-V3.2] R6: component table on the new primary metrics (differences are B1 minus arm).

| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.954 | 0.552 | 0.972 | 0.000 | 0.483 |  |  |  |  |  |  |
| B1_no_cboost | 0.946 | 0.543 | 0.970 | 0.000 | 0.471 | 0.007 | 0.000 | 0.033 | 0.011 | -0.056 | 0.062 |
| B1_no_displacement_cost | 0.967 | 0.369 | 0.945 | 0.000 | 0.184 | -0.014 | -0.062 | 0.000 | 0.299 | 0.083 | 0.548 |
| B1_single_pass | 0.954 | 0.544 | 0.965 | 0.000 | 0.471 | 0.000 | 0.000 | 0.000 | 0.011 | -0.083 | 0.065 |
| B1_coarse_grid | 0.907 | 0.525 | 0.968 | 0.000 | 0.437 | 0.046 | 0.000 | 0.176 | 0.046 | -0.118 | 0.190 |
| RS_tm | 0.661 | 0.365 | 0.957 | 0.000 | 0.149 | 0.293 | 0.104 | 0.485 | 0.333 | 0.146 | 0.525 |
| B3 | 0.872 | 0.532 | 0.963 | 0.000 | 0.471 | 0.082 | -0.068 | 0.254 | 0.011 | -0.250 | 0.373 |
| B6 | 0.930 | 0.649 | 0.981 | 0.000 | 0.701 | 0.023 | -0.118 | 0.124 | -0.218 | -0.368 | -0.067 |
