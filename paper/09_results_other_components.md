# 09 Results: other components, ablations, V4 tasks

Conventions as in 07. Bench experiments (`python -m bench run`, seeds 31001-31012) read no `ids.npy` (CN section 4: "not examined; bench code reads no ids.npy"); FM labels them CONFIRMATORY-VALID (v3) and they are not independently verified against the id bug. final_eval runs are EXPLORATORY (no prereg).

## 9.1 Lighting model (K3)
Question: does the SH-L2 + shadows + CAT16 lighting model improve the lighting-aware F1 over albedo-only colour? Data: v3 bench 12 seeds (31001-31012). Method: ladder rungs `albedo`, `sh2`, `sh2_shadow`, `sh2_cat16`, `sh2_full` (`03_components/lighting.md`); paired Wilcoxon, Holm within experiment.
**v3 bench contrasts, all experiments (CONFIRMATORY-VALID; `docs/final_eval_v3/data/bench_contrasts.csv`; experiment, metric, arm_a vs arm_b, component; mean_a/mean_b; diff with 95% CI; Holm p). Lighting rows are `experiment = k3_ablation`.**
| experiment | metric | arm_a | arm_b | component | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm |
|---|---|---|---|---|---|---|---|---|---|---|---|
| k3_ablation | f1 | sh2 | albedo | SH-L2 (vs albedo only) | 12 | 0.736 | 0.631 | 0.105 | 0.057 | 0.156 | 0.007 |
| k3_ablation | f1 | sh2_shadow | sh2 | shadows (added to SH-L2) | 12 | 0.735 | 0.736 | -0.000 | -0.042 | 0.030 | 0.679 |
| k3_ablation | f1 | sh2_cat16 | sh2 | CAT16 (added to SH-L2) | 12 | 0.811 | 0.736 | 0.075 | 0.055 | 0.099 | 0.003 |
| k3_ablation | f1 | sh2_full | sh2_cat16 | shadows (marginal, with CAT16) | 12 | 0.800 | 0.811 | -0.010 | -0.082 | 0.036 | 0.679 |
| k3_ablation | f1 | sh2_full | sh2_shadow | CAT16 (marginal, with shadows) | 12 | 0.800 | 0.735 | 0.065 | 0.043 | 0.092 | 0.004 |
| k3_ablation | f1 | sh2_full | albedo | whole lighting model | 12 | 0.800 | 0.631 | 0.169 | 0.137 | 0.206 | 0.003 |
| solver_compare | min_de00 | cd | global_dalt | coordinate descent vs global_dalt | 10 | 8.953 | 4.338 | 4.615 | 2.500 | 6.429 | 0.049 |
| solver_compare | success_rate | cd | global_dalt | coordinate descent vs global_dalt | 10 | 0.906 | 0.324 | 0.581 | 0.296 | 0.815 | 0.049 |
| solver_compare | min_de00 | cd | local_dalt | coordinate descent vs local_dalt | 10 | 8.953 | 4.346 | 4.608 | 2.672 | 6.220 | 0.035 |
| solver_compare | success_rate | cd | local_dalt | coordinate descent vs local_dalt | 10 | 0.906 | 0.323 | 0.583 | 0.301 | 0.812 | 0.049 |
| solver_compare | min_de00 | cd | kuhn2008 | coordinate descent vs kuhn2008 | 10 | 8.953 | 4.559 | 4.395 | 3.064 | 5.595 | 0.020 |
| solver_compare | success_rate | cd | kuhn2008 | coordinate descent vs kuhn2008 | 10 | 0.906 | 0.399 | 0.506 | 0.287 | 0.720 | 0.027 |
| solver_compare | min_de00 | cd | none | coordinate descent vs none | 10 | 8.953 | 3.191 | 5.763 | 4.816 | 6.632 | 0.020 |
| solver_compare | success_rate | cd | none | coordinate descent vs none | 10 | 0.906 | 0.000 | 0.906 | 0.800 | 0.984 | 0.020 |
| solver_compare | min_de00 | cd | de | coordinate descent vs de | 10 | 8.953 | 10.022 | -1.068 | -2.305 | -0.154 | 0.098 |
| solver_compare | success_rate | cd | de | coordinate descent vs de | 10 | 0.906 | 0.928 | -0.022 | -0.071 | 0.011 | 0.625 |
| allocator_quality | wsuccess | dp/f0.15 | greedy/f0.15 | dp vs greedy at f0.15 | 12 | 0.946 | 0.943 | 0.003 | -0.001 | 0.009 | 1.000 |
| allocator_quality | wsuccess | dp/f0.15 | uniform/f0.15 | dp vs uniform at f0.15 | 12 | 0.946 | 0.114 | 0.832 | 0.756 | 0.904 | 0.007 |
| allocator_quality | wsuccess | dp/f0.15 | round_robin/f0.15 | dp vs round_robin at f0.15 | 12 | 0.946 | 0.491 | 0.455 | 0.336 | 0.579 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.15 | greedy/f0.15 | lagrangian vs greedy at f0.15 | 12 | 0.943 | 0.943 | 0.000 | 0.000 | 0.000 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.15 | uniform/f0.15 | greedy vs uniform at f0.15 | 12 | 0.943 | 0.114 | 0.829 | 0.752 | 0.902 | 0.007 |
| allocator_quality | wsuccess | dp/f0.3 | greedy/f0.3 | dp vs greedy at f0.3 | 12 | 0.988 | 0.990 | -0.002 | -0.014 | 0.009 | 1.000 |
| allocator_quality | wsuccess | dp/f0.3 | uniform/f0.3 | dp vs uniform at f0.3 | 12 | 0.988 | 0.991 | -0.003 | -0.015 | 0.006 | 1.000 |
| allocator_quality | wsuccess | dp/f0.3 | round_robin/f0.3 | dp vs round_robin at f0.3 | 12 | 0.988 | 0.672 | 0.316 | 0.211 | 0.425 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.3 | greedy/f0.3 | lagrangian vs greedy at f0.3 | 12 | 0.984 | 0.990 | -0.006 | -0.027 | 0.008 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.3 | uniform/f0.3 | greedy vs uniform at f0.3 | 12 | 0.990 | 0.991 | -0.001 | -0.004 | 0.001 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | greedy/f0.6 | dp vs greedy at f0.6 | 12 | 0.994 | 0.990 | 0.004 | -0.001 | 0.011 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | uniform/f0.6 | dp vs uniform at f0.6 | 12 | 0.994 | 0.996 | -0.002 | -0.004 | 0.000 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | round_robin/f0.6 | dp vs round_robin at f0.6 | 12 | 0.994 | 0.918 | 0.076 | 0.042 | 0.116 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.6 | greedy/f0.6 | lagrangian vs greedy at f0.6 | 12 | 0.994 | 0.990 | 0.004 | -0.001 | 0.011 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.6 | uniform/f0.6 | greedy vs uniform at f0.6 | 12 | 0.990 | 0.996 | -0.006 | -0.012 | -0.001 | 0.625 |
| stability_ablation | flicker | combined | none | stabiliser combined vs none | 12 | 50.346 | 96.923 | -46.577 | -59.521 | -33.954 | 0.010 |
| stability_ablation | flicker | ema | none | stabiliser ema vs none | 12 | 58.770 | 96.923 | -38.154 | -50.441 | -26.862 | 0.010 |
| stability_ablation | flicker | event_driven | none | stabiliser event_driven vs none | 12 | 59.156 | 96.923 | -37.768 | -48.684 | -26.971 | 0.010 |
| stability_ablation | flicker | hysteresis | none | stabiliser hysteresis vs none | 12 | 73.655 | 96.923 | -23.268 | -31.048 | -15.479 | 0.010 |
| stability_ablation | flicker | no_ema | none | stabiliser no_ema vs none | 12 | 52.179 | 96.923 | -44.744 | -57.405 | -32.364 | 0.010 |
| stability_ablation | flicker | slew | none | stabiliser slew vs none | 12 | 73.893 | 96.923 | -23.030 | -33.712 | -13.247 | 0.010 |
| stability_ablation | flicker | uncorrected | none | stabiliser uncorrected vs none | 12 | 46.991 | 96.923 | -49.933 | -63.382 | -36.945 | 0.010 |
| stability_ablation | crit_success_final | combined | none | stabiliser combined vs none | 12 | 0.848 | 0.945 | -0.096 | -0.168 | -0.034 | 0.188 |
| stability_ablation | crit_success_final | ema | none | stabiliser ema vs none | 12 | 0.813 | 0.945 | -0.132 | -0.244 | -0.033 | 0.234 |
| stability_ablation | crit_success_final | event_driven | none | stabiliser event_driven vs none | 12 | 0.947 | 0.945 | 0.003 | -0.015 | 0.022 | 0.844 |
| stability_ablation | crit_success_final | hysteresis | none | stabiliser hysteresis vs none | 12 | 0.925 | 0.945 | -0.020 | -0.061 | 0.014 | 0.594 |
| stability_ablation | crit_success_final | no_ema | none | stabiliser no_ema vs none | 12 | 0.889 | 0.945 | -0.056 | -0.112 | -0.002 | 0.328 |
| stability_ablation | crit_success_final | slew | none | stabiliser slew vs none | 12 | 0.847 | 0.945 | -0.098 | -0.199 | -0.012 | 0.312 |
| stability_ablation | crit_success_final | uncorrected | none | stabiliser uncorrected vs none | 12 | 0.018 | 0.945 | -0.927 | -0.971 | -0.878 | 0.010 |
| stability_ablation | latency_ms | combined | none | stabiliser combined vs none | 12 | 188.772 | 19.098 | 169.674 | 114.625 | 222.974 | 0.012 |
| stability_ablation | latency_ms | ema | none | stabiliser ema vs none | 12 | 192.704 | 19.098 | 173.606 | 120.876 | 226.115 | 0.012 |
| stability_ablation | latency_ms | event_driven | none | stabiliser event_driven vs none | 12 | 38.205 | 19.098 | 19.107 | 9.265 | 28.280 | 0.082 |
| stability_ablation | latency_ms | hysteresis | none | stabiliser hysteresis vs none | 12 | 55.679 | 19.098 | 36.581 | 16.270 | 62.660 | 0.031 |
| stability_ablation | latency_ms | no_ema | none | stabiliser no_ema vs none | 12 | 99.302 | 19.098 | 80.204 | 51.039 | 110.751 | 0.012 |
| stability_ablation | latency_ms | slew | none | stabiliser slew vs none | 12 | 92.754 | 19.098 | 73.656 | 37.344 | 120.951 | 0.012 |
| stability_ablation | latency_ms | uncorrected | none | stabiliser uncorrected vs none | 12 | 629.167 | 19.098 | 610.069 | 549.978 | 651.667 | 0.010 |
| calibration_recovery | pred_err | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.044 | 0.051 | -0.007 | -0.014 | -0.001 | 0.386 |
| calibration_recovery | pred_err | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.057 | 0.066 | -0.009 | -0.016 | -0.003 | 0.097 |
| calibration_recovery | width | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.473 | 0.593 | -0.120 | -0.132 | -0.107 | 0.004 |
| calibration_recovery | width | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.527 | 0.634 | -0.107 | -0.129 | -0.087 | 0.004 |
| calibration_recovery | kind_acc | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.458 | 0.431 | 0.028 | -0.069 | 0.139 | 0.918 |
| calibration_recovery | kind_acc | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.444 | 0.431 | 0.014 | -0.125 | 0.139 | 0.918 |
| calibration_recovery | logk_err | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.120 | 0.139 | -0.019 | -0.053 | 0.012 | 0.611 |
| calibration_recovery | logk_err | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.162 | 0.194 | -0.032 | -0.059 | -0.004 | 0.386 |
| profile_error | min_de00 | correct/point | narrow_wrong/point | correct profile vs narrow_wrong (point) | 10 | 9.411 | 9.007 | 0.404 | 0.016 | 0.827 | 1.000 |
| profile_error | min_de00 | correct/point | sev_over/point | correct profile vs sev_over (point) | 10 | 9.411 | 8.920 | 0.491 | 0.162 | 0.860 | 0.520 |
| profile_error | min_de00 | correct/cvar | narrow_wrong/cvar | correct profile vs narrow_wrong (cvar) | 10 | 8.428 | 8.729 | -0.301 | -0.842 | 0.230 | 1.000 |
| profile_error | min_de00 | correct/cvar | sev_over/cvar | correct profile vs sev_over (cvar) | 10 | 8.428 | 7.967 | 0.461 | 0.072 | 0.875 | 1.000 |
| profile_error | min_de00 | correct/worst | narrow_wrong/worst | correct profile vs narrow_wrong (worst) | 10 | 8.019 | 8.515 | -0.496 | -0.966 | -0.046 | 1.000 |
| profile_error | min_de00 | correct/worst | sev_over/worst | correct profile vs sev_over (worst) | 10 | 8.019 | 7.364 | 0.655 | 0.146 | 1.140 | 0.520 |
| profile_error | min_de00 | correct/cvar | correct/point | correct/cvar vs correct/point | 10 | 8.428 | 9.411 | -0.983 | -1.360 | -0.641 | 0.031 |
| profile_error | min_de00 | correct/worst | correct/point | correct/worst vs correct/point | 10 | 8.019 | 9.411 | -1.392 | -1.898 | -0.928 | 0.031 |
| profile_error | success_rate | correct/point | narrow_wrong/point | correct profile vs narrow_wrong (point) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/point | sev_over/point | correct profile vs sev_over (point) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/cvar | narrow_wrong/cvar | correct profile vs narrow_wrong (cvar) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/cvar | sev_over/cvar | correct profile vs sev_over (cvar) | 10 | 0.996 | 0.988 | 0.008 | 0.000 | 0.025 | 1.000 |
| profile_error | success_rate | correct/worst | narrow_wrong/worst | correct profile vs narrow_wrong (worst) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/worst | sev_over/worst | correct profile vs sev_over (worst) | 10 | 0.996 | 0.976 | 0.019 | 0.000 | 0.047 | 1.000 |
| profile_error | success_rate | correct/cvar | correct/point | correct/cvar vs correct/point | 10 | 0.996 | 0.996 | 0.000 | 0.000 | 0.000 | 1.000 |
| profile_error | success_rate | correct/worst | correct/point | correct/worst vs correct/point | 10 | 0.996 | 0.996 | 0.000 | 0.000 | 0.000 | 1.000 |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | emissive | nan | nan | 12 | 0.004 | nan | nan | 0.002 | 0.006 | nan |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | mixed | nan | nan | 12 | 0.000 | nan | nan | 0.000 | 0.000 | nan |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | reflective | nan | nan | 12 | 0.005 | nan | nan | 0.003 | 0.007 | nan |
Reading (PR section 2; v3 bench, CONFIRMATORY-VALID, canonical): SH-L2 vs albedo +0.105 F1 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099] .003; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] .003. **Not shown:** real-illuminant behaviour (re-render NOT DONE); benefit for people. Figure: `figures/09_v3_lighting_ablation_F1.png`. final_eval values for the same effects are in `15_appendices/consistency_items.md` item 6.

## 9.2 Perception: CIEDE2000 vs CAM16-UCS
Disagreement between CIEDE2000 and CAM16-UCS pair decisions: 0.4% (v3 bench, CONFIRMATORY-VALID, PR section 2; canonical). Held-out observers have a lower confusable rate than train (0.030 vs 0.056, p = 0.057, 5 seeds; final_eval, EXPLORATORY; only source). Other final_eval disagreement rates: `15_appendices/consistency_items.md` item 18.
The SPEC concern that CIEDE2000 misjudges emissive small fields "is not borne out in this synthetic set" (FE).

## 9.3 Solver
Question: does the coordinate-descent solver beat daltonisation and Kuhn 2008 on min dE00 and success rate? final_eval (16 held-out seeds, EXPLORATORY, `paired_holm_solver_compare.csv`):
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| none | global_dalt | min_de00 | 16 | -1.270 | 0.003 | 0.003 | -0.880 | 0.040 | True |
| none | global_dalt | mean_de00 | 16 | -1.343 | 0.003 | 0.003 | -0.896 | 0.040 | True |
| none | global_dalt | success_rate | 16 | -0.266 | 0.001 | 0.003 | -1.098 | 0.040 | True |
| none | global_dalt | infeasible | 16 | 0.323 | 0.001 | 0.003 | 1.052 | 0.040 | True |
| none | global_dalt | deviation | 16 | -19.603 | 0.000 | 0.000 | -6.281 | 0.001 | True |
| none | global_dalt | naturalness | 16 | -10.997 | 0.000 | 0.000 | -6.243 | 0.001 | True |
| none | global_dalt | mem_drift | 16 | -8.867 | 0.000 | 0.000 | -3.082 | 0.001 | True |
| none | global_dalt | solver_ms | 16 | -0.037 | 0.000 | 0.000 | -3.733 | 0.001 | True |
| local_dalt | global_dalt | min_de00 | 16 | 0.376 | 0.280 | 0.272 | 0.280 | 1.000 | False |
| local_dalt | global_dalt | mean_de00 | 16 | 0.382 | 0.274 | 0.279 | 0.284 | 1.000 | False |
| local_dalt | global_dalt | success_rate | 16 | 0.039 | 0.349 | 0.374 | 0.242 | 1.000 | False |
| local_dalt | global_dalt | infeasible | 16 | -0.027 | 0.586 | 0.441 | -0.139 | 1.000 | False |
| local_dalt | global_dalt | deviation | 16 | -6.133 | 0.000 | 0.000 | -1.440 | 0.001 | True |
| local_dalt | global_dalt | naturalness | 16 | -7.862 | 0.000 | 0.000 | -5.109 | 0.001 | True |
| local_dalt | global_dalt | mem_drift | 16 | -7.784 | 0.000 | 0.000 | -2.799 | 0.001 | True |
| local_dalt | global_dalt | solver_ms | 16 | 0.215 | 0.000 | 0.000 | 6.157 | 0.001 | True |
| kuhn2008 | global_dalt | min_de00 | 16 | -0.433 | 0.320 | 0.117 | -0.257 | 0.933 | False |
| kuhn2008 | global_dalt | mean_de00 | 16 | -0.363 | 0.420 | 0.144 | -0.207 | 1.000 | False |
| kuhn2008 | global_dalt | success_rate | 16 | -0.024 | 0.741 | 0.799 | -0.084 | 1.000 | False |
| kuhn2008 | global_dalt | infeasible | 16 | -0.004 | 0.971 | 0.722 | -0.009 | 1.000 | False |
| kuhn2008 | global_dalt | deviation | 16 | 9.818 | 0.000 | 0.000 | 1.985 | 0.001 | True |
| kuhn2008 | global_dalt | naturalness | 16 | 5.314 | 0.000 | 0.000 | 1.959 | 0.001 | True |
| kuhn2008 | global_dalt | mem_drift | 16 | 7.574 | 0.000 | 0.000 | 1.404 | 0.005 | True |
| kuhn2008 | global_dalt | solver_ms | 16 | 313.017 | 0.000 | 0.000 | 3.602 | 0.001 | True |
| cd | global_dalt | min_de00 | 16 | 5.004 | 0.000 | 0.000 | 2.410 | 0.001 | True |
| cd | global_dalt | mean_de00 | 16 | 4.979 | 0.000 | 0.000 | 2.357 | 0.001 | True |
| cd | global_dalt | success_rate | 16 | 0.716 | 0.000 | 0.000 | 2.990 | 0.007 | True |
| cd | global_dalt | infeasible | 16 | -0.949 | 0.000 | 0.000 | -2.254 | 0.007 | True |
| cd | global_dalt | deviation | 16 | -12.681 | 0.000 | 0.000 | -3.876 | 0.001 | True |
| cd | global_dalt | naturalness | 16 | -9.465 | 0.000 | 0.000 | -5.281 | 0.001 | True |
| cd | global_dalt | mem_drift | 16 | -8.519 | 0.000 | 0.000 | -2.960 | 0.001 | True |
| cd | global_dalt | solver_ms | 16 | 309.574 | 0.000 | 0.000 | 3.636 | 0.001 | True |
| de | global_dalt | min_de00 | 16 | 5.417 | 0.000 | 0.000 | 2.634 | 0.001 | True |
| de | global_dalt | mean_de00 | 16 | 5.508 | 0.000 | 0.000 | 2.632 | 0.001 | True |
| de | global_dalt | success_rate | 16 | 0.717 | 0.000 | 0.000 | 2.925 | 0.007 | True |
| de | global_dalt | infeasible | 16 | -0.952 | 0.000 | 0.000 | -2.192 | 0.007 | True |
| de | global_dalt | deviation | 16 | -13.181 | 0.000 | 0.000 | -3.708 | 0.001 | True |
| de | global_dalt | naturalness | 16 | -8.661 | 0.000 | 0.000 | -5.062 | 0.001 | True |
| de | global_dalt | mem_drift | 16 | -7.841 | 0.000 | 0.000 | -2.688 | 0.001 | True |
| de | global_dalt | solver_ms | 16 | 1265.257 | 0.000 | 0.000 | 4.484 | 0.001 | True |
Values from `solver_compare_summary.csv` (n = 16): CD min dE00 9.165 [8.591, 9.739], success 0.982, solver_ms 309.612; DE 9.577 [9.023, 10.131], success 0.983, solver_ms 1265.295; global daltonisation 4.160, success 0.266. Paired Holm (table above): CD minus global daltonisation +5.004, Holm 0.0012; DE minus global daltonisation +5.417, Holm 0.0012; local daltonisation and Kuhn 2008 vs global: Holm 1.000 and 0.933 (not significant). v3 bench (CONFIRMATORY-VALID, 10 seeds): CD beats none/Kuhn/daltonise +4.4 to +5.8 (Holm .02-.05); DE vs CD -1.07 [-2.30, -0.15] Holm .098 (not significant) (rows `experiment = solver_compare` in the bench table). NSGA-II/CSP at object level: UNTESTED. Cue/CSP: `cue_unresolved = 0` (FE).

## 9.4 Allocator and learned tier
final_eval (8 seeds, EXPLORATORY, `k4_equal_budget_holm.csv`):
| budget | metric | solver | vs | n | mean_solver | mean_vs | diff | wilcoxon_p | holm_p |
|---|---|---|---|---|---|---|---|---|---|
| f0.15 | wsuccess | dp | greedy | 8 | 0.904 | 0.911 | -0.007 | 0.500 | 1.000 |
| f0.15 | wsuccess | dp | uniform | 8 | 0.904 | 0.051 | 0.852 | 0.008 | 0.281 |
| f0.15 | wsuccess | dp | round_robin | 8 | 0.904 | 0.418 | 0.485 | 0.008 | 0.281 |
| f0.15 | wsuccess | lagrangian | greedy | 8 | 0.907 | 0.911 | -0.004 | 1.000 | 1.000 |
| f0.15 | wsuccess | lagrangian | uniform | 8 | 0.907 | 0.051 | 0.856 | 0.008 | 0.281 |
| f0.15 | wsuccess | lagrangian | round_robin | 8 | 0.907 | 0.418 | 0.489 | 0.008 | 0.281 |
| f0.15 | min_de00 | dp | greedy | 8 | 6.446 | 6.690 | -0.243 | 0.625 | 1.000 |
| f0.15 | min_de00 | dp | uniform | 8 | 6.446 | 1.072 | 5.374 | 0.008 | 0.281 |
| f0.15 | min_de00 | dp | round_robin | 8 | 6.446 | 2.107 | 4.339 | 0.008 | 0.281 |
| f0.15 | min_de00 | lagrangian | greedy | 8 | 6.686 | 6.690 | -0.004 | 1.000 | 1.000 |
| f0.15 | min_de00 | lagrangian | uniform | 8 | 6.686 | 1.072 | 5.614 | 0.008 | 0.281 |
| f0.15 | min_de00 | lagrangian | round_robin | 8 | 6.686 | 2.107 | 4.579 | 0.008 | 0.281 |
| f0.3 | wsuccess | dp | greedy | 8 | 0.933 | 0.952 | -0.019 | 0.125 | 1.000 |
| f0.3 | wsuccess | dp | uniform | 8 | 0.933 | 0.954 | -0.021 | 0.094 | 1.000 |
| f0.3 | wsuccess | dp | round_robin | 8 | 0.933 | 0.571 | 0.362 | 0.016 | 0.375 |
| f0.3 | wsuccess | lagrangian | greedy | 8 | 0.934 | 0.952 | -0.019 | 0.125 | 1.000 |
| f0.3 | wsuccess | lagrangian | uniform | 8 | 0.934 | 0.954 | -0.020 | 0.094 | 1.000 |
| f0.3 | wsuccess | lagrangian | round_robin | 8 | 0.934 | 0.571 | 0.362 | 0.016 | 0.375 |
| f0.3 | min_de00 | dp | greedy | 8 | 7.602 | 7.847 | -0.245 | 0.109 | 1.000 |
| f0.3 | min_de00 | dp | uniform | 8 | 7.602 | 7.866 | -0.264 | 0.055 | 0.984 |
| f0.3 | min_de00 | dp | round_robin | 8 | 7.602 | 2.439 | 5.163 | 0.008 | 0.281 |
| f0.3 | min_de00 | lagrangian | greedy | 8 | 7.611 | 7.847 | -0.236 | 0.109 | 1.000 |
| f0.3 | min_de00 | lagrangian | uniform | 8 | 7.611 | 7.866 | -0.255 | 0.055 | 0.984 |
| f0.3 | min_de00 | lagrangian | round_robin | 8 | 7.611 | 2.439 | 5.172 | 0.008 | 0.281 |
| f0.6 | wsuccess | dp | greedy | 8 | 0.942 | 0.952 | -0.011 | 0.125 | 1.000 |
| f0.6 | wsuccess | dp | uniform | 8 | 0.942 | 0.964 | -0.022 | 0.031 | 0.688 |
| f0.6 | wsuccess | dp | round_robin | 8 | 0.942 | 0.835 | 0.106 | 0.031 | 0.688 |
| f0.6 | wsuccess | lagrangian | greedy | 8 | 0.942 | 0.952 | -0.011 | 0.125 | 1.000 |
| f0.6 | wsuccess | lagrangian | uniform | 8 | 0.942 | 0.964 | -0.022 | 0.031 | 0.688 |
| f0.6 | wsuccess | lagrangian | round_robin | 8 | 0.942 | 0.835 | 0.106 | 0.031 | 0.688 |
| f0.6 | min_de00 | dp | greedy | 8 | 7.669 | 7.852 | -0.183 | 0.156 | 1.000 |
| f0.6 | min_de00 | dp | uniform | 8 | 7.669 | 7.501 | 0.168 | 0.945 | 1.000 |
| f0.6 | min_de00 | dp | round_robin | 8 | 7.669 | 4.427 | 3.242 | 0.008 | 0.281 |
| f0.6 | min_de00 | lagrangian | greedy | 8 | 7.669 | 7.852 | -0.183 | 0.156 | 1.000 |
| f0.6 | min_de00 | lagrangian | uniform | 8 | 7.669 | 7.501 | 0.168 | 0.945 | 1.000 |
| f0.6 | min_de00 | lagrangian | round_robin | 8 | 7.669 | 4.427 | 3.242 | 0.008 | 0.281 |
Weighted success at f0.15 (`bench/allocator_quality/allocator_quality_summary.csv`): uniform 0.0510, round-robin 0.4180, greedy 0.9109, DP 0.9035, Lagrangian 0.9073, full 0.9612; MCKP does not beat greedy at any budget; at f0.3 and f0.6 uniform equals or slightly exceeds MCKP; with n = 8 nothing passes Holm over 36 tests (min Wilcoxon p 0.0078 = 0.0078125). Bandit +0.131 under distribution shift (Holm significant): `paired_holm_allocator_bandit.csv`:
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| static/noshift | static/shift | late | 16 | 0.170 | 0.000 | 0.000 | 57.138 | 0.000 | True |
| static/noshift | static/shift | early | 16 | 0.171 | 0.000 | 0.000 | 30.869 | 0.000 | True |
| static/noshift | static/shift | overall | 16 | 0.170 | 0.000 | 0.000 | 64.337 | 0.000 | True |
| bandit/noshift | static/shift | late | 16 | 0.169 | 0.000 | 0.000 | 48.518 | 0.000 | True |
| bandit/noshift | static/shift | early | 16 | 0.163 | 0.000 | 0.000 | 29.471 | 0.000 | True |
| bandit/noshift | static/shift | overall | 16 | 0.167 | 0.000 | 0.000 | 57.654 | 0.000 | True |
| bandit/shift | static/shift | late | 16 | 0.138 | 0.000 | 0.000 | 33.150 | 0.000 | True |
| bandit/shift | static/shift | early | 16 | 0.119 | 0.000 | 0.000 | 24.854 | 0.000 | True |
| bandit/shift | static/shift | overall | 16 | 0.131 | 0.000 | 0.000 | 43.506 | 0.000 | True |
Kalman predictor recall 0.89 vs 0. Learned ONNX tier (`bench.learned_report`, scale small, 80 samples per split): relative gap 0.155 (train), 0.097 (held-out observers), 0.054 (held-out scenes); ORT 2.4-2.7 ms vs about 1017 ms exact (about 400x); fallback 0.00-0.06; violations 0; 1.19 MB; 163k parameters (FE rows 4a-4b). v3 bench (CONFIRMATORY-VALID, 12 seeds): DP vs greedy and Lagrangian indistinguishable at all budgets; both above uniform at 15% (+0.83 weighted success, Holm .007).

## 9.5 Stabiliser
final_eval (14 seeds, EXPLORATORY; `bench/stability_ablation/stability_ablation_summary.csv`): flicker none 85.273, EMA 56.574, hysteresis 70.700, slew 70.080, event-driven 59.453, combined 51.300; paired contrasts with Holm are in the table below (rows `flicker`, `latency_ms`, `final_critical_success`). v3 bench (CONFIRMATORY-VALID): all stabilisers cut flicker (-23 to -50, Holm .010); event-driven final critical success +0.003 at +19 ms; combined/EMA lose 0.10-0.13 critical success (p_holm .19-.23). final_eval Holm table (`paired_holm_stability_ablation.csv`, 79 rows):
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| uncorrected | none | flicker | 14 | -38.021 | 0.000 | 0.000 | -1.819 | 0.010 | True |
| uncorrected | none | flicker_excess | 14 | -38.021 | 0.000 | 0.000 | -1.819 | 0.010 | True |
| uncorrected | none | flicker_quiet | 14 | -13.797 | 0.000 | 0.000 | -1.524 | 0.010 | True |
| uncorrected | none | flicker_quiet_excess | 14 | -13.797 | 0.000 | 0.000 | -1.524 | 0.010 | True |
| uncorrected | none | latency_frames | 14 | 19.049 | 0.000 | 0.001 | 14.802 | 0.030 | True |
| uncorrected | none | latency_ms | 14 | 634.971 | 0.000 | 0.001 | 14.802 | 0.030 | True |
| uncorrected | none | unresolved | 14 | 0.955 | 0.000 | 0.001 | 11.768 | 0.025 | True |
| uncorrected | none | crit_min_de00 | 14 | -5.071 | 0.000 | 0.000 | -4.241 | 0.010 | True |
| uncorrected | none | crit_success | 14 | -0.950 | 0.000 | 0.001 | -16.371 | 0.031 | True |
| uncorrected | none | crit_success_final | 14 | -0.938 | 0.000 | 0.001 | -11.893 | 0.031 | True |
| uncorrected | none | solves_per_frame | 14 | -1.000 | 0.000 | 0.000 | nan | 0.010 | True |
| uncorrected | none | cue_changes | 14 | -1.929 | 0.220 | 0.102 | -0.345 | 1.000 | False |
| ema | none | flicker | 14 | -28.699 | 0.000 | 0.000 | -1.522 | 0.010 | True |
| ema | none | flicker_excess | 14 | -28.699 | 0.000 | 0.000 | -1.522 | 0.010 | True |
| ema | none | flicker_quiet | 14 | -11.246 | 0.000 | 0.000 | -1.461 | 0.010 | True |
| ema | none | flicker_quiet_excess | 14 | -11.246 | 0.000 | 0.000 | -1.461 | 0.010 | True |
| ema | none | latency_frames | 14 | 6.458 | 0.000 | 0.000 | 2.511 | 0.010 | True |
| ema | none | latency_ms | 14 | 215.269 | 0.000 | 0.000 | 2.511 | 0.010 | True |
| ema | none | unresolved | 14 | 0.039 | 0.048 | 0.066 | 0.583 | 0.787 | False |
| ema | none | crit_min_de00 | 14 | -2.728 | 0.000 | 0.000 | -3.039 | 0.010 | True |
| ema | none | crit_success | 14 | -0.319 | 0.000 | 0.001 | -2.490 | 0.032 | True |
| ema | none | crit_success_final | 14 | -0.077 | 0.017 | 0.018 | -0.727 | 0.341 | False |
| hysteresis | none | flicker | 14 | -14.573 | 0.000 | 0.000 | -1.459 | 0.016 | True |
| hysteresis | none | flicker_excess | 14 | -14.573 | 0.000 | 0.000 | -1.459 | 0.016 | True |
| hysteresis | none | flicker_quiet | 14 | -6.168 | 0.000 | 0.001 | -1.549 | 0.025 | True |
| hysteresis | none | flicker_quiet_excess | 14 | -6.168 | 0.000 | 0.001 | -1.549 | 0.025 | True |
| hysteresis | none | latency_frames | 14 | 0.721 | 0.001 | 0.017 | 1.126 | 0.332 | False |
| hysteresis | none | latency_ms | 14 | 24.049 | 0.001 | 0.018 | 1.126 | 0.341 | False |
| hysteresis | none | crit_min_de00 | 14 | 0.184 | 0.429 | 0.761 | 0.218 | 1.000 | False |
| hysteresis | none | crit_success | 14 | -0.036 | 0.001 | 0.023 | -1.126 | 0.341 | False |
| hysteresis | none | crit_success_final | 14 | 0.010 | 0.336 | 0.317 | 0.267 | 1.000 | False |
| hysteresis | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| slew | none | flicker | 14 | -15.193 | 0.002 | 0.001 | -1.002 | 0.032 | True |
| slew | none | flicker_excess | 14 | -15.193 | 0.002 | 0.001 | -1.002 | 0.032 | True |
| slew | none | flicker_quiet | 14 | -6.848 | 0.001 | 0.000 | -1.160 | 0.011 | True |
| slew | none | flicker_quiet_excess | 14 | -6.848 | 0.001 | 0.000 | -1.160 | 0.011 | True |
| slew | none | latency_frames | 14 | 2.860 | 0.000 | 0.001 | 2.295 | 0.032 | True |
| slew | none | latency_ms | 14 | 95.318 | 0.000 | 0.001 | 2.295 | 0.032 | True |
| slew | none | unresolved | 14 | 0.010 | 0.336 | 0.317 | 0.267 | 1.000 | False |
| slew | none | crit_min_de00 | 14 | -1.184 | 0.000 | 0.000 | -1.999 | 0.010 | True |
| slew | none | crit_success | 14 | -0.152 | 0.000 | 0.000 | -2.908 | 0.010 | True |
| slew | none | crit_success_final | 14 | -0.007 | 0.189 | 0.180 | -0.370 | 1.000 | False |
| slew | none | clamped_per_frame | 14 | 1.066 | 0.000 | 0.001 | 2.296 | 0.032 | True |
| event_driven | none | flicker | 14 | -25.820 | 0.000 | 0.000 | -1.473 | 0.010 | True |
| event_driven | none | flicker_excess | 14 | -25.820 | 0.000 | 0.000 | -1.473 | 0.010 | True |
| event_driven | none | flicker_quiet | 14 | -11.931 | 0.000 | 0.000 | -1.381 | 0.010 | True |
| event_driven | none | flicker_quiet_excess | 14 | -11.931 | 0.000 | 0.000 | -1.381 | 0.010 | True |
| event_driven | none | latency_frames | 14 | 0.681 | 0.002 | 0.018 | 1.064 | 0.341 | False |
| event_driven | none | latency_ms | 14 | 22.689 | 0.002 | 0.018 | 1.064 | 0.341 | False |
| event_driven | none | crit_min_de00 | 14 | -0.276 | 0.000 | 0.000 | -1.597 | 0.016 | True |
| event_driven | none | crit_success | 14 | -0.044 | 0.000 | 0.001 | -2.832 | 0.032 | True |
| event_driven | none | crit_success_final | 14 | -0.001 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| event_driven | none | solves_per_frame | 14 | -0.705 | 0.000 | 0.001 | -15.452 | 0.032 | True |
| event_driven | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| combined | none | flicker | 14 | -33.973 | 0.000 | 0.000 | -1.666 | 0.010 | True |
| combined | none | flicker_excess | 14 | -33.973 | 0.000 | 0.000 | -1.666 | 0.010 | True |
| combined | none | flicker_quiet | 14 | -13.544 | 0.000 | 0.000 | -1.504 | 0.010 | True |
| combined | none | flicker_quiet_excess | 14 | -13.544 | 0.000 | 0.000 | -1.504 | 0.010 | True |
| combined | none | latency_frames | 14 | 5.743 | 0.000 | 0.000 | 1.968 | 0.010 | True |
| combined | none | latency_ms | 14 | 191.435 | 0.000 | 0.000 | 1.968 | 0.010 | True |
| combined | none | unresolved | 14 | 0.057 | 0.028 | 0.042 | 0.661 | 0.548 | False |
| combined | none | crit_min_de00 | 14 | -2.604 | 0.000 | 0.000 | -2.646 | 0.010 | True |
| combined | none | crit_success | 14 | -0.284 | 0.000 | 0.000 | -1.997 | 0.010 | True |
| combined | none | crit_success_final | 14 | -0.064 | 0.036 | 0.028 | -0.625 | 0.388 | False |
| combined | none | solves_per_frame | 14 | -0.905 | 0.000 | 0.001 | -129.045 | 0.031 | True |
| combined | none | clamped_per_frame | 14 | 0.026 | 0.049 | 0.011 | 0.580 | 0.238 | False |
| combined | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| no_ema | none | flicker | 14 | -32.173 | 0.000 | 0.000 | -1.615 | 0.010 | True |
| no_ema | none | flicker_excess | 14 | -32.173 | 0.000 | 0.000 | -1.615 | 0.010 | True |
| no_ema | none | flicker_quiet | 14 | -13.629 | 0.000 | 0.000 | -1.502 | 0.010 | True |
| no_ema | none | flicker_quiet_excess | 14 | -13.629 | 0.000 | 0.000 | -1.502 | 0.010 | True |
| no_ema | none | latency_frames | 14 | 2.571 | 0.000 | 0.001 | 2.045 | 0.032 | True |
| no_ema | none | latency_ms | 14 | 85.683 | 0.000 | 0.001 | 2.045 | 0.032 | True |
| no_ema | none | crit_min_de00 | 14 | -1.040 | 0.000 | 0.000 | -1.578 | 0.010 | True |
| no_ema | none | crit_success | 14 | -0.131 | 0.000 | 0.001 | -2.060 | 0.032 | True |
| no_ema | none | crit_success_final | 14 | 0.007 | 0.487 | 0.655 | 0.191 | 1.000 | False |
| no_ema | none | solves_per_frame | 14 | -0.905 | 0.000 | 0.001 | -129.045 | 0.031 | True |
| no_ema | none | clamped_per_frame | 14 | 0.422 | 0.000 | 0.001 | 2.465 | 0.032 | True |
| no_ema | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |

## 9.6 Calibration and profile error
Source: v3 bench, CONFIRMATORY-VALID (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`, rows `experiment = calibration_recovery` and `profile_error` in the table of 9.1). Canonical.
**Calibration (12 seeds; `bench_contrasts.csv`, EIG vs random at 40 / 20 labels).** Posterior width: -0.120 [-0.132, -0.107] / -0.107 [-0.129, -0.087], Holm .0039 each. Observer-kind accuracy: +0.028 [-0.069, 0.139] / +0.014 [-0.125, 0.139], Holm .918 (not improved; PR section 2 reports means 0.46 vs 0.43). Prediction error: -0.0067 [-0.0136, -0.0008] Holm .386 / -0.0089 [-0.0159, -0.0029] Holm .097.
**Profile error (10 seeds).** min dE00, CVaR vs point -0.983 [-1.360, -0.641], worst-case vs point -1.392 [-1.898, -0.928], Holm .03125 each (rows `profile_error`, `bench_contrasts.csv`): the robust modes lower min dE; PR section 2 calls this "a robustness trade-off". Success rate, correct profile vs narrow_wrong or sev_over (point): 0.996 vs 0.992, Holm 1.000.
**Not shown:** that robust modes help; that calibration identifies the observer type. Other final_eval values: `15_appendices/consistency_items.md` items 5 and 18.

## 9.7 B1 components and cross-family arms (ablations)
**R6 ablation, RESCORED (v3_2, protan+deutan; `rescored/v32root/data/conf32/R6_ablation_PD.csv`; B1_minus_* = B1 minus arm, with CI).**
| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.676 | 0.439 | 0.967 | 0.000 | 0.259 | nan | nan | nan | nan | nan | nan |
| B1_no_cboost | 0.640 | 0.436 | 0.970 | 0.000 | 0.266 | 0.036 | 0.001 | 0.089 | -0.007 | -0.042 | 0.021 |
| B1_no_displacement_cost | 0.847 | 0.292 | 0.934 | 0.000 | 0.050 | -0.172 | -0.264 | -0.109 | 0.209 | 0.139 | 0.291 |
| B1_single_pass | 0.663 | 0.421 | 0.965 | 0.000 | 0.245 | 0.013 | -0.022 | 0.047 | 0.014 | -0.031 | 0.050 |
| B1_coarse_grid | 0.385 | 0.383 | 0.965 | 0.000 | 0.173 | 0.290 | 0.220 | 0.357 | 0.086 | 0.035 | 0.147 |
| RS_tm | 0.546 | 0.339 | 0.950 | 0.000 | 0.137 | 0.129 | 0.035 | 0.205 | 0.122 | 0.057 | 0.183 |
| B3 | 0.820 | 0.532 | 0.960 | 0.000 | 0.460 | -0.144 | -0.259 | -0.036 | -0.201 | -0.393 | 0.015 |
| B6 | 0.848 | 0.548 | 0.971 | 0.000 | 0.568 | -0.173 | -0.319 | -0.037 | -0.309 | -0.393 | -0.225 |
**R6 ablation, OLD (`v3_2/data/conf32/R6_ablation_PD.csv`).**
| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.954 | 0.552 | 0.972 | 0.000 | 0.483 | nan | nan | nan | nan | nan | nan |
| B1_no_cboost | 0.946 | 0.543 | 0.970 | 0.000 | 0.471 | 0.007 | 0.000 | 0.033 | 0.011 | -0.056 | 0.062 |
| B1_no_displacement_cost | 0.967 | 0.369 | 0.945 | 0.000 | 0.184 | -0.014 | -0.062 | 0.000 | 0.299 | 0.083 | 0.548 |
| B1_single_pass | 0.954 | 0.544 | 0.965 | 0.000 | 0.471 | 0.000 | 0.000 | 0.000 | 0.011 | -0.083 | 0.065 |
| B1_coarse_grid | 0.907 | 0.525 | 0.968 | 0.000 | 0.437 | 0.046 | 0.000 | 0.176 | 0.046 | -0.118 | 0.190 |
| RS_tm | 0.661 | 0.365 | 0.957 | 0.000 | 0.149 | 0.293 | 0.104 | 0.485 | 0.333 | 0.146 | 0.525 |
| B3 | 0.872 | 0.532 | 0.963 | 0.000 | 0.471 | 0.082 | -0.068 | 0.254 | 0.011 | -0.250 | 0.373 |
| B6 | 0.930 | 0.649 | 0.981 | 0.000 | 0.701 | 0.023 | -0.118 | 0.124 | -0.218 | -0.368 | -0.067 |
Reading: removing the displacement cost raises R_cc 0.676 -> 0.847 (B1 minus arm -0.172 [-0.264, -0.109]) but composite 0.259 -> 0.050 and Kendall 0.439 -> 0.292: displacement cost trades separation for preservation. Time-matched random search (RS_tm) R_cc 0.546 vs B1 0.676: B1 minus RS_tm +0.129 [0.035, 0.205] (CN; OLD +0.293 [0.10, 0.49]). Coarse grid R_cc 0.385 vs B1 0.676 rescored. B1 minus-component rows with CIs are in the CSV columns above.
**v3 B1 component arms, F2 (g16-g21; CONFIRMATORY-ON-MISALIGNED-MASKS; Holm over 7 arms; `docs/final_eval_v3/data/conf_ablation_B1.csv`; effect_arm_minus_full: positive = removing the component helps).**
| cond_a | cond_b | metric | n | n_scenes | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | scenes_agree | effect_arm_minus_full |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1_no_cboost | B1 | R_all | 156 | 6 | 0.876 | 0.870 | 0.005 | 0.001 | 0.009 | 1.000 | 3 | 0.005 |
| B1_no_displacement_cost | B1 | R_all | 156 | 6 | 0.895 | 0.870 | 0.025 | 0.012 | 0.054 | 0.036 | 6 | 0.025 |
| B1_single_pass | B1 | R_all | 156 | 6 | 0.871 | 0.870 | 0.001 | -0.004 | 0.006 | 1.000 | 4 | 0.001 |
| B1_coarse_grid | B1 | R_all | 156 | 6 | 0.883 | 0.870 | 0.013 | -0.006 | 0.046 | 1.000 | 4 | 0.013 |
| B1_generic_kind | B1 | R_all | 156 | 6 | 0.905 | 0.870 | 0.035 | 0.017 | 0.049 | 0.310 | 5 | 0.035 |
| B1_generic_blind | B1 | R_all | 156 | 6 | 0.886 | 0.870 | 0.015 | -0.054 | 0.090 | 1.000 | 4 | 0.015 |
| B1_preset | B1 | R_all | 156 | 6 | 0.860 | 0.870 | -0.010 | -0.024 | -0.002 | 0.781 | 4 | -0.010 |
| B1_no_cboost | B1 | R_S_BRE | 156 | 6 | 0.957 | 0.957 | 0.000 | 0.000 | 0.000 | 1.000 | 6 | 0.000 |
| B1_no_displacement_cost | B1 | R_S_BRE | 156 | 6 | 0.964 | 0.957 | 0.008 | 0.002 | 0.013 | 1.000 | 3 | 0.008 |
| B1_single_pass | B1 | R_S_BRE | 156 | 6 | 0.955 | 0.957 | -0.002 | -0.005 | 0.001 | 1.000 | 2 | -0.002 |
| B1_coarse_grid | B1 | R_S_BRE | 156 | 6 | 0.955 | 0.957 | -0.001 | -0.019 | 0.018 | 1.000 | 3 | -0.001 |
| B1_generic_kind | B1 | R_S_BRE | 156 | 6 | 0.951 | 0.957 | -0.006 | -0.011 | 0.001 | 1.000 | 3 | -0.006 |
| B1_generic_blind | B1 | R_S_BRE | 156 | 6 | 0.914 | 0.957 | -0.043 | -0.080 | 0.001 | 0.027 | 4 | -0.043 |
| B1_preset | B1 | R_S_BRE | 156 | 6 | 0.954 | 0.957 | -0.003 | -0.009 | 0.001 | 1.000 | 2 | -0.003 |
| B1_no_cboost | B1 | J_all | 156 | 6 | 0.862 | 0.861 | 0.000 | -0.003 | 0.006 | 0.693 | 3 | 0.000 |
| B1_no_displacement_cost | B1 | J_all | 156 | 6 | 0.838 | 0.861 | -0.023 | -0.036 | -0.005 | 0.000 | 5 | -0.023 |
| B1_single_pass | B1 | J_all | 156 | 6 | 0.855 | 0.861 | -0.007 | -0.010 | -0.004 | 0.000 | 5 | -0.007 |
| B1_coarse_grid | B1 | J_all | 156 | 6 | 0.855 | 0.861 | -0.007 | -0.018 | 0.010 | 0.006 | 3 | -0.007 |
| B1_generic_kind | B1 | J_all | 156 | 6 | 0.872 | 0.861 | 0.010 | -0.002 | 0.020 | 0.564 | 4 | 0.010 |
| B1_generic_blind | B1 | J_all | 156 | 6 | 0.860 | 0.861 | -0.001 | -0.029 | 0.029 | 0.564 | 2 | -0.001 |
| B1_preset | B1 | J_all | 156 | 6 | 0.858 | 0.861 | -0.003 | -0.006 | -0.001 | 0.261 | 4 | -0.003 |
| B1_no_cboost | B1 | kendall_sub | 147 | 6 | 0.563 | 0.570 | -0.007 | -0.026 | 0.019 | 1.000 | 3 | -0.007 |
| B1_no_displacement_cost | B1 | kendall_sub | 147 | 6 | 0.433 | 0.570 | -0.137 | -0.202 | -0.064 | 0.000 | 6 | -0.137 |
| B1_single_pass | B1 | kendall_sub | 147 | 6 | 0.537 | 0.570 | -0.033 | -0.043 | -0.022 | 0.000 | 5 | -0.033 |
| B1_coarse_grid | B1 | kendall_sub | 147 | 6 | 0.521 | 0.570 | -0.049 | -0.107 | 0.038 | 0.002 | 5 | -0.049 |
| B1_generic_kind | B1 | kendall_sub | 147 | 6 | 0.567 | 0.570 | -0.003 | -0.047 | 0.040 | 1.000 | 2 | -0.003 |
| B1_generic_blind | B1 | kendall_sub | 147 | 6 | 0.549 | 0.570 | -0.021 | -0.065 | 0.037 | 0.228 | 4 | -0.021 |
| B1_preset | B1 | kendall_sub | 147 | 6 | 0.572 | 0.570 | 0.002 | -0.009 | 0.017 | 0.911 | 2 | 0.002 |
| B1_no_cboost | B1 | F | 156 | 6 | 0.982 | 0.982 | -0.000 | -0.001 | 0.000 | 1.000 | 1 | -0.000 |
| B1_no_displacement_cost | B1 | F | 156 | 6 | 0.964 | 0.982 | -0.019 | -0.025 | -0.012 | 0.000 | 6 | -0.019 |
| B1_single_pass | B1 | F | 156 | 6 | 0.978 | 0.982 | -0.004 | -0.007 | -0.000 | 0.000 | 5 | -0.004 |
| B1_coarse_grid | B1 | F | 156 | 6 | 0.977 | 0.982 | -0.005 | -0.009 | -0.001 | 0.000 | 6 | -0.005 |
| B1_generic_kind | B1 | F | 156 | 6 | 0.979 | 0.982 | -0.003 | -0.003 | -0.002 | 0.000 | 6 | -0.003 |
| B1_generic_blind | B1 | F | 156 | 6 | 0.978 | 0.982 | -0.004 | -0.006 | -0.001 | 0.000 | 6 | -0.004 |
| B1_preset | B1 | F | 156 | 6 | 0.981 | 0.982 | -0.001 | -0.002 | -0.000 | 1.000 | 5 | -0.001 |
**v3 cross-family arms (EXPLORATORY-V3.1, NOT-RESCORED; `v3x_vs_B1.csv`; arm minus B1).**
| cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | scenes_agree |
|---|---|---|---|---|---|---|---|---|---|---|
| RS | B1 | R_all | 156 | 0.891 | 0.870 | 0.021 | 0.002 | 0.055 | 0.119 | 5 |
| B3 | B1 | R_all | 156 | 0.806 | 0.870 | -0.064 | -0.098 | -0.032 | 0.000 | 6 |
| B6 | B1 | R_all | 156 | 0.839 | 0.870 | -0.031 | -0.064 | 0.003 | 0.096 | 5 |
| B1_dist_cam16 | B1 | R_all | 156 | 0.544 | 0.870 | -0.326 | -0.410 | -0.233 | 0.000 | 5 |
| B1_dist_de76 | B1 | R_all | 156 | 0.471 | 0.870 | -0.399 | -0.583 | -0.251 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | R_all | 156 | 0.856 | 0.870 | -0.015 | -0.039 | 0.018 | 0.866 | 4 |
| B1_sim_S_VIE | B1 | R_all | 102 | 0.902 | 0.977 | -0.075 | -0.163 | 0.007 | 0.025 | 3 |
| B1_wrong_observer | B1 | R_all | 156 | 0.827 | 0.870 | -0.044 | -0.088 | 0.000 | 0.177 | 5 |
| HUEROT | B1 | R_all | 156 | 0.356 | 0.870 | -0.515 | -0.675 | -0.418 | 0.000 | 6 |
| MO10 | B1 | R_all | 156 | 0.437 | 0.870 | -0.434 | -0.544 | -0.336 | 0.000 | 6 |
| MO10_nocont | B1 | R_all | 156 | 0.437 | 0.870 | -0.433 | -0.540 | -0.338 | 0.000 | 6 |
| RS | B1 | R_S_BRE | 156 | 0.965 | 0.957 | 0.008 | -0.002 | 0.028 | 0.564 | 3 |
| B3 | B1 | R_S_BRE | 156 | 0.913 | 0.957 | -0.044 | -0.084 | -0.006 | 0.002 | 5 |
| B6 | B1 | R_S_BRE | 156 | 0.944 | 0.957 | -0.013 | -0.040 | 0.011 | 0.564 | 4 |
| B1_dist_cam16 | B1 | R_S_BRE | 156 | 0.723 | 0.957 | -0.234 | -0.324 | -0.140 | 0.000 | 5 |
| B1_dist_de76 | B1 | R_S_BRE | 156 | 0.614 | 0.957 | -0.343 | -0.510 | -0.216 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | R_S_BRE | 156 | 0.993 | 0.957 | 0.036 | 0.029 | 0.047 | 0.001 | 6 |
| B1_sim_S_VIE | B1 | R_S_BRE | 102 | 0.954 | 0.979 | -0.025 | -0.095 | 0.023 | 0.564 | 2 |
| B1_wrong_observer | B1 | R_S_BRE | 156 | 0.884 | 0.957 | -0.073 | -0.115 | -0.040 | 0.001 | 5 |
| HUEROT | B1 | R_S_BRE | 156 | 0.407 | 0.957 | -0.550 | -0.713 | -0.455 | 0.000 | 6 |
| MO10 | B1 | R_S_BRE | 156 | 0.448 | 0.957 | -0.509 | -0.606 | -0.433 | 0.000 | 6 |
| MO10_nocont | B1 | R_S_BRE | 156 | 0.448 | 0.957 | -0.509 | -0.602 | -0.436 | 0.000 | 6 |
| RS | B1 | J_all | 156 | 0.839 | 0.861 | -0.022 | -0.031 | -0.008 | 0.000 | 5 |
| B3 | B1 | J_all | 156 | 0.830 | 0.861 | -0.032 | -0.041 | -0.019 | 0.000 | 6 |
| B6 | B1 | J_all | 156 | 0.863 | 0.861 | 0.002 | -0.018 | 0.014 | 0.324 | 5 |
| B1_dist_cam16 | B1 | J_all | 156 | 0.759 | 0.861 | -0.102 | -0.138 | -0.068 | 0.000 | 6 |
| B1_dist_de76 | B1 | J_all | 156 | 0.742 | 0.861 | -0.119 | -0.181 | -0.068 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | J_all | 156 | 0.854 | 0.861 | -0.008 | -0.017 | 0.005 | 0.978 | 3 |
| B1_sim_S_VIE | B1 | J_all | 102 | 0.877 | 0.899 | -0.022 | -0.047 | 0.004 | 0.368 | 4 |
| B1_wrong_observer | B1 | J_all | 156 | 0.845 | 0.861 | -0.017 | -0.029 | -0.005 | 0.298 | 5 |
| HUEROT | B1 | J_all | 156 | 0.614 | 0.861 | -0.247 | -0.300 | -0.219 | 0.000 | 6 |
| MO10 | B1 | J_all | 156 | 0.646 | 0.861 | -0.216 | -0.248 | -0.188 | 0.000 | 6 |
| MO10_nocont | B1 | J_all | 156 | 0.649 | 0.861 | -0.212 | -0.243 | -0.185 | 0.000 | 6 |
| RS | B1 | de_orig_moved | 150 | 17.593 | 15.848 | 1.745 | 1.240 | 2.404 | 0.000 | 6 |
| B3 | B1 | de_orig_moved | 150 | 13.442 | 15.848 | -2.405 | -4.715 | -0.096 | 0.005 | 5 |
| B6 | B1 | de_orig_moved | 150 | 9.393 | 15.848 | -6.455 | -7.578 | -5.351 | 0.000 | 6 |
| B1_dist_cam16 | B1 | de_orig_moved | 118 | 15.216 | 15.930 | -0.714 | -1.565 | 0.225 | 1.000 | 3 |
| B1_dist_de76 | B1 | de_orig_moved | 115 | 15.033 | 16.122 | -1.088 | -2.567 | 0.404 | 1.000 | 3 |
| B1_sim_S_BRE | B1 | de_orig_moved | 146 | 15.562 | 15.724 | -0.163 | -0.627 | 0.175 | 1.000 | 4 |
| B1_sim_S_VIE | B1 | de_orig_moved | 97 | 16.110 | 15.853 | 0.257 | -0.311 | 1.143 | 1.000 | 4 |
| B1_wrong_observer | B1 | de_orig_moved | 145 | 15.823 | 15.796 | 0.027 | -0.873 | 0.762 | 1.000 | 3 |
| HUEROT | B1 | de_orig_moved | 147 | 19.132 | 15.948 | 3.184 | 0.274 | 5.431 | 0.001 | 4 |
| MO10 | B1 | de_orig_moved | 150 | 11.478 | 15.848 | -4.370 | -5.930 | -2.325 | 0.000 | 6 |
| MO10_nocont | B1 | de_orig_moved | 150 | 11.261 | 15.848 | -4.587 | -6.469 | -2.282 | 0.000 | 6 |
PR section 2 reading (v3, OLD): "on the confirmatory metric no component of B1 improves R_all"; "budget-matched random search +0.021 [+0.002, +0.055], not worse than B1 (Holm .12)"; distance dE76 inside B1 -0.399 [-0.583, -0.251]; hue rotation -0.515 [-0.675, -0.418]; M&O 2010 -0.434 [-0.544, -0.336]; CAM16-UCS inside B1 -0.326 [-0.410, -0.233]; CMA-ES B3 -0.064 [-0.098, -0.032]; B6 (B1 + L-BFGS-B) -0.031 [-0.064, +0.003]; wrong observer -0.044 [-0.088, 0.000]; Viénot inside B1 -0.075 [-0.163, +0.007]; Brettel inside B1 -0.015 [-0.039, +0.018]. Distance-metric swaps keep B1's dE2000-scaled parameters (D8). (the plot `figures/09_v3_ablation_arms_vs_B1.png` is marked OLD in the index).

## 9.8 V4: richer-scene replication (INCOMPLETE; EXPLORATORY descriptive; one scene)
Scope actually run: s01 only (plaza, day lighting), protan+deutan, severity 1.0, 3 cameras, 3 random seeds; 6 cells; 2 of 6 views low-information. Primary claim: NOT ESTIMABLE (G = 1) = NOT SUPPORTED (V4R section 2).
**Primary table (`docs/final_eval_v4/data/analysis/primary.csv`).**
| family | a | b | mean_a | mean_b | diff | se | G | n_cells | p_one_sided | ci95_lo | ci95_hi | ci90_lo | ci90_hi | mm_lo | mm_hi | loso_min | loso_max | p_holm | reject | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| primary | B1 | Enhanced | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | Kuhn08 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | M&O10 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | random | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | identity | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | Enhanced | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | Kuhn08 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | M&O10 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | random | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | identity | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
**Per-method summary (worst-case and ensemble composite pass, R_cc, Kendall, SSIM, Tier-1 changed).**
| Unnamed: 0 | worst_case_pass | ensemble_pass | rcc_mean | kendall | ssim | tier1_changed |
|---|---|---|---|---|---|---|
| identity | 0.000 | 0.000 | -4.057 | 0.306 | 1.000 | 0.000 |
| random | 0.000 | 0.000 | 0.000 | 0.111 | 0.873 | 24.667 |
| hue_rot | 0.000 | 0.000 | -0.936 | 0.661 | 0.941 | 24.667 |
| Kuhn08 | 0.000 | 0.000 | -3.557 | 0.319 | 0.985 | 4.333 |
| M&O10 | 0.000 | 0.000 | -1.120 | 0.717 | 0.943 | 18.667 |
| err_shift | 0.000 | 0.000 | -0.649 | 0.458 | 0.945 | 18.667 |
| Enhanced | 0.000 | 0.000 | -2.755 | 0.249 | 0.982 | 0.667 |
| Standard | 0.000 | 0.000 | -3.205 | 0.246 | 0.989 | 1.167 |
| B1 | 0.000 | 0.000 | 0.136 | 0.198 | 0.956 | 0.000 |
| B3 | 0.000 | 0.000 | 0.408 | 0.154 | 0.965 | 0.000 |
| B6 | 0.000 | 0.000 | 0.536 | 0.179 | 0.958 | 0.000 |
| B1_wrong | 0.000 | 0.000 | -0.462 | 0.206 | 0.956 | 0.000 |
**Task A / Task B (simulated observer, not human; worst of S_BRE and S_VIE; `tasks_summary.csv`; A_psep = pair separation, A_ari = adjusted Rand index, B_acc = legend-matching accuracy; Pareto flag).**
| Unnamed: 0 | A_psep | A_ari | B_acc | n_cells | pareto |
|---|---|---|---|---|---|
| identity | 0.669 | 0.756 | 0.823 | 6.000 | False |
| random | 0.739 | 0.700 | 0.369 | 6.000 | False |
| hue_rot | 0.770 | 0.737 | 0.879 | 6.000 | True |
| Kuhn08 | 0.669 | 0.737 | 0.823 | 6.000 | False |
| M&O10 | 0.778 | 0.654 | 0.728 | 6.000 | False |
| err_shift | 0.669 | 0.496 | 0.733 | 6.000 | False |
| Enhanced | 0.760 | 0.685 | 0.879 | 6.000 | False |
| Standard | 0.842 | 0.749 | 0.851 | 6.000 | True |
| B1 | 0.757 | 0.832 | 0.823 | 6.000 | False |
| B3 | 0.709 | 0.711 | 0.823 | 6.000 | False |
| B6 | 0.759 | 0.837 | 0.823 | 6.000 | False |
| B1_wrong | 0.760 | 0.798 | 0.823 | 6.000 | False |
| original (normal vision) | 0.847 | 0.821 | 1.000 | 6.000 | False |
**Pairs per view (`pairs_per_view.csv`).**
| scene | cam | kind | sev | n_pairs | low_info |
|---|---|---|---|---|---|
| s01 | 0 | deutan | 1.000 | 112.000 | False |
| s01 | 0 | protan | 1.000 | 172.000 | False |
| s01 | 1 | deutan | 1.000 | 46.000 | False |
| s01 | 1 | protan | 1.000 | 82.000 | False |
| s01 | 2 | deutan | 1.000 | 1.000 | True |
| s01 | 2 | protan | 1.000 | 3.000 | True |
V4R section 2-3 text: worst-case composite pass 0.00 for every method including B1 and B6; reasons: Kendall threshold 0.56 not met by any constrained-search method (B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306) and mean held-out R_cc B6 0.54, B3 0.41, B1 0.14; Tier-1 changed 0 for B1/B3/B6, 0.7-1.2 Enhanced/Standard, 4-25 for Kuhn08/hue/M&O/random; SSIM 0.956-0.965 for B1/B3/B6. Task B expectation "random recolouring fails" point estimate -0.454 (random 0.369 vs uncorrected 0.823) without CI: "expectation confirmed" is NOT claimed. Figures: `figures/10_v4_primary_claim_s01.png` (listed under 10 for the V4 file prefix), `09_v4_taskA_vs_taskB_s01.png`. Power (`power_composite.csv`): B1 arms 32 / 39 scenes (80% / 90%), B6 6 / 7, B1-B6 non-inferiority 25 / 31. **What V4 does NOT show:** anything about the rescored v3 findings on richer scenes (needs >= 6 scenes for B6 arms, about 32 for B1 arms); not independent or external (scenes authored by us).

## 9.9 Test suites (FE section a, rows 1.1-1.5; EXPLORATORY run record)
pytest 756 tests: 752 pass, 1 fail, 2 skip, 1 xfail (321 s); the failure `tests/test_clip_compat.py::test_projected_normalised_and_old_path_fails` is a negative-stride numpy view vs transformers 5.25.0 (test-input defect; later fixed per D1 in `docs/final_eval_v3/DEVIATIONS.md`). eval_v2/tests 20/20. vitest 714 pass, 8 skip, 0 fail (88 files). `tsc --noEmit` exit 2 on `look.test.ts(9,71)` (later fixed per D1: "tsc silent, look.test 5 pass"). B1 parity: TS vs committed fixtures pass (104/106, 2 skipped), vs freshly regenerated Python reference 4 of 53 fail; committed fixtures differ from the regenerated reference in 19 of 20 files.
