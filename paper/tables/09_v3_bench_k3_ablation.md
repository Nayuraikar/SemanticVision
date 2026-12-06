# 09_v3_bench_k3_ablation

Source: docs/final_eval_v3/tables/bench_k3_ablation.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY k3_ablation: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| f1 | sh2 vs albedo | 12 | 0.1046 | 0.0569 | 0.1560 | 0.00732 | 0.83 |
| f1 | sh2_shadow vs sh2 | 12 | -0.0004 | -0.0423 | 0.0302 | 0.679 | 0.25 |
| f1 | sh2_cat16 vs sh2 | 12 | 0.0750 | 0.0548 | 0.0988 | 0.00293 | 1.00 |
| f1 | sh2_full vs sh2_cat16 | 12 | -0.0105 | -0.0818 | 0.0360 | 0.679 | 0.33 |
| f1 | sh2_full vs sh2_shadow | 12 | 0.0649 | 0.0431 | 0.0917 | 0.00391 | 0.92 |
| f1 | sh2_full vs albedo | 12 | 0.1692 | 0.1368 | 0.2057 | 0.00293 | 1.00 |
