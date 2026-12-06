# 07_v3_v3x_vs_B1

Source: docs/final_eval_v3/tables/v3x_vs_B1.tex
Status label: EXPLORATORY-V3.1 (NOT-RESCORED)
Caption (copied): EXPLORATORY-V3.1 Optimiser, distance-metric, simulation-model and baseline arms versus full B1 (arm - B1; negative means B1 is better). 95% cluster bootstrap over scenes, Holm over 11 arms per metric.

| label | metric | arm | n | diff_ci | p_holm | cliff |
|---|---|---|---|---|---|---|
| EXPLORATORY-V3.1 | R_all | RS | 156 | +0.021 [+0.002, +0.055] | 0.119 | 0.03 |
| EXPLORATORY-V3.1 | R_all | B3 | 156 | -0.064 [-0.098, -0.032] | 0.000346 | -0.24 |
| EXPLORATORY-V3.1 | R_all | B6 | 156 | -0.031 [-0.064, +0.003] | 0.096 | -0.08 |
| EXPLORATORY-V3.1 | R_all | B1_dist_cam16 | 156 | -0.326 [-0.410, -0.233] | 2.65e-15 | -0.58 |
| EXPLORATORY-V3.1 | R_all | B1_dist_de76 | 156 | -0.399 [-0.583, -0.251] | 5.48e-19 | -0.74 |
| EXPLORATORY-V3.1 | R_all | B1_sim_S_BRE | 156 | -0.015 [-0.039, +0.018] | 0.866 | 0.03 |
| EXPLORATORY-V3.1 | R_all | B1_sim_S_VIE | 102 | -0.075 [-0.163, +0.007] | 0.0251 | -0.08 |
| EXPLORATORY-V3.1 | R_all | B1_wrong_observer | 156 | -0.044 [-0.088, +0.000] | 0.177 | -0.08 |
| EXPLORATORY-V3.1 | R_all | HUEROT | 156 | -0.515 [-0.675, -0.418] | 1.5e-18 | -0.69 |
| EXPLORATORY-V3.1 | R_all | MO10 | 156 | -0.434 [-0.544, -0.336] | 1.82e-14 | -0.62 |
| EXPLORATORY-V3.1 | R_all | MO10_nocont | 156 | -0.433 [-0.540, -0.338] | 2.41e-14 | -0.61 |
| EXPLORATORY-V3.1 | R_S_BRE | RS | 156 | +0.008 [-0.002, +0.028] | 0.564 | 0.00 |
| EXPLORATORY-V3.1 | R_S_BRE | B3 | 156 | -0.044 [-0.084, -0.006] | 0.00176 | -0.22 |
| EXPLORATORY-V3.1 | R_S_BRE | B6 | 156 | -0.013 [-0.040, +0.011] | 0.564 | -0.06 |
| EXPLORATORY-V3.1 | R_S_BRE | B1_dist_cam16 | 156 | -0.234 [-0.324, -0.140] | 9.47e-13 | -0.52 |
| EXPLORATORY-V3.1 | R_S_BRE | B1_dist_de76 | 156 | -0.343 [-0.510, -0.216] | 5.97e-18 | -0.69 |
| EXPLORATORY-V3.1 | R_S_BRE | B1_sim_S_BRE | 156 | +0.036 [+0.029, +0.047] | 0.000922 | 0.11 |
| EXPLORATORY-V3.1 | R_S_BRE | B1_sim_S_VIE | 102 | -0.025 [-0.095, +0.023] | 0.564 | 0.00 |
| EXPLORATORY-V3.1 | R_S_BRE | B1_wrong_observer | 156 | -0.073 [-0.115, -0.040] | 0.00142 | -0.17 |
| EXPLORATORY-V3.1 | R_S_BRE | HUEROT | 156 | -0.550 [-0.713, -0.455] | 1.7e-22 | -0.81 |
| EXPLORATORY-V3.1 | R_S_BRE | MO10 | 156 | -0.509 [-0.606, -0.433] | 2.36e-19 | -0.74 |
| EXPLORATORY-V3.1 | R_S_BRE | MO10_nocont | 156 | -0.509 [-0.602, -0.436] | 3.12e-19 | -0.74 |
