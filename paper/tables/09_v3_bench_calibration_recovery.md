# 09_v3_bench_calibration_recovery

Source: docs/final_eval_v3/tables/bench_calibration_recovery.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY calibration_recovery: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| pred_err | eig@40 vs random@40 | 12 | -0.0067 | -0.0136 | -0.0008 | 0.386 | -0.33 |
| pred_err | eig@20 vs random@20 | 12 | -0.0089 | -0.0159 | -0.0029 | 0.0967 | -0.67 |
| width | eig@40 vs random@40 | 12 | -0.1198 | -0.1319 | -0.1073 | 0.00391 | -1.00 |
| width | eig@20 vs random@20 | 12 | -0.1071 | -0.1288 | -0.0867 | 0.00391 | -1.00 |
| kind_acc | eig@40 vs random@40 | 12 | 0.0278 | -0.0694 | 0.1389 | 0.918 | 0.00 |
| kind_acc | eig@20 vs random@20 | 12 | 0.0139 | -0.1250 | 0.1389 | 0.918 | 0.25 |
| logk_err | eig@40 vs random@40 | 12 | -0.0190 | -0.0530 | 0.0118 | 0.611 | -0.50 |
| logk_err | eig@20 vs random@20 | 12 | -0.0316 | -0.0586 | -0.0044 | 0.386 | -0.50 |
