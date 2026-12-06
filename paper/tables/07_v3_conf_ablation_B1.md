# 07_v3_conf_ablation_B1

Source: docs/final_eval_v3/tables/conf_ablation_B1.tex
Status label: CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists)
Caption (copied): ABLATION B1 component ablations: arm minus full B1 (negative = the component helps). 95% cluster bootstrap over 6 scenes, Holm over 7 arms.

| label | metric | arm | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|---|
| CONFIRMATORY | R_all | B1_no_cboost | 156 | 0.005 | 0.001 | 0.009 | 1 | 0.02 |
| CONFIRMATORY | R_all | B1_no_displacement_cost | 156 | 0.025 | 0.012 | 0.054 | 0.0355 | 0.10 |
| CONFIRMATORY | R_all | B1_single_pass | 156 | 0.001 | -0.004 | 0.006 | 1 | -0.01 |
| CONFIRMATORY | R_all | B1_coarse_grid | 156 | 0.013 | -0.006 | 0.046 | 1 | 0.01 |
| CONFIRMATORY | R_all | B1_generic_kind | 156 | 0.035 | 0.017 | 0.049 | 0.31 | 0.09 |
| CONFIRMATORY | R_all | B1_generic_blind | 156 | 0.015 | -0.054 | 0.090 | 1 | 0.01 |
| CONFIRMATORY | R_all | B1_preset | 156 | -0.010 | -0.024 | -0.002 | 0.781 | -0.03 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_no_cboost | 156 | 0.000 | 0.000 | 0.000 | 1 | 0.00 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_no_displacement_cost | 156 | 0.008 | 0.002 | 0.013 | 1 | 0.04 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_single_pass | 156 | -0.002 | -0.005 | 0.001 | 1 | -0.02 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_coarse_grid | 156 | -0.001 | -0.019 | 0.018 | 1 | -0.03 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_generic_kind | 156 | -0.006 | -0.011 | 0.001 | 1 | -0.01 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_generic_blind | 156 | -0.043 | -0.080 | 0.001 | 0.0269 | -0.10 |
| EXPLORATORY (held-out simulator) | R_S_BRE | B1_preset | 156 | -0.003 | -0.009 | 0.001 | 1 | -0.01 |
