# 09_v3_2_r6_ablation_expl

Source: docs/final_eval_v3/v3_2/tables/r6_ablation_expl.tex
Status label: EXPLORATORY or pooled (old masks)
Caption (copied): [EXPLORATORY-V3.2] R6: component table on the new primary metrics (differences are B1 minus arm).

| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.886 | 0.578 | 0.980 | 0.000 | 0.660 |  |  |  |  |  |  |
| B1_no_cboost | 0.886 | 0.568 | 0.980 | 0.000 | 0.577 | 0.000 | 0.000 | 0.000 | 0.082 | 0.000 | 0.174 |
| B1_no_displacement_cost | 0.982 | 0.430 | 0.962 | 0.000 | 0.289 | -0.096 | -0.196 | 0.000 | 0.371 | 0.106 | 0.570 |
| B1_single_pass | 0.871 | 0.536 | 0.976 | 0.000 | 0.485 | 0.015 | 0.000 | 0.043 | 0.175 | 0.070 | 0.258 |
| B1_coarse_grid | 0.903 | 0.522 | 0.974 | 0.000 | 0.485 | -0.017 | -0.125 | 0.097 | 0.175 | -0.036 | 0.341 |
| RS_tm | 0.722 | 0.432 | 0.962 | 0.000 | 0.268 | 0.164 | 0.102 | 0.290 | 0.392 | 0.297 | 0.481 |
| B3 | 0.734 | 0.574 | 0.966 | 0.000 | 0.546 | 0.153 | -0.080 | 0.442 | 0.113 | 0.013 | 0.203 |
| B6 | 0.897 | 0.655 | 0.983 | 0.000 | 0.784 | -0.011 | -0.156 | 0.155 | -0.124 | -0.231 | 0.011 |
