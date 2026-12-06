# 09_v3_bench_solver_compare

Source: docs/final_eval_v3/tables/bench_solver_compare.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY solver_compare: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| min_de00 | cd vs global_dalt | 10 | 4.6150 | 2.5000 | 6.4286 | 0.0488 | 0.80 |
| success_rate | cd vs global_dalt | 10 | 0.5811 | 0.2962 | 0.8149 | 0.0488 | 0.80 |
| min_de00 | cd vs local_dalt | 10 | 4.6077 | 2.6725 | 6.2205 | 0.0352 | 0.80 |
| success_rate | cd vs local_dalt | 10 | 0.5827 | 0.3008 | 0.8121 | 0.0488 | 0.80 |
| min_de00 | cd vs kuhn2008 | 10 | 4.3947 | 3.0642 | 5.5948 | 0.0195 | 1.00 |
| success_rate | cd vs kuhn2008 | 10 | 0.5061 | 0.2872 | 0.7199 | 0.0273 | 0.90 |
| min_de00 | cd vs none | 10 | 5.7627 | 4.8160 | 6.6321 | 0.0195 | 1.00 |
| success_rate | cd vs none | 10 | 0.9055 | 0.8004 | 0.9845 | 0.0195 | 1.00 |
| min_de00 | cd vs de | 10 | -1.0682 | -2.3045 | -0.1537 | 0.0977 | -0.60 |
| success_rate | cd vs de | 10 | -0.0220 | -0.0707 | 0.0112 | 0.625 | -0.20 |
