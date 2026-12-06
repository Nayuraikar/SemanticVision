# 09_v3_bench_profile_error

Source: docs/final_eval_v3/tables/bench_profile_error.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY profile_error: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| min_de00 | correct|point vs narrow_wrong|point | 10 | 0.4038 | 0.0164 | 0.8269 | 1 | 0.20 |
| min_de00 | correct|point vs sev_over|point | 10 | 0.4908 | 0.1618 | 0.8599 | 0.52 | 0.60 |
| min_de00 | correct|cvar vs narrow_wrong|cvar | 10 | -0.3014 | -0.8422 | 0.2298 | 1 | -0.40 |
| min_de00 | correct|cvar vs sev_over|cvar | 10 | 0.4609 | 0.0718 | 0.8746 | 1 | 0.40 |
| min_de00 | correct|worst vs narrow_wrong|worst | 10 | -0.4961 | -0.9658 | -0.0463 | 1 | -0.40 |
| min_de00 | correct|worst vs sev_over|worst | 10 | 0.6552 | 0.1463 | 1.1402 | 0.52 | 0.60 |
| min_de00 | correct|cvar vs correct|point | 10 | -0.9831 | -1.3598 | -0.6408 | 0.0312 | -1.00 |
| min_de00 | correct|worst vs correct|point | 10 | -1.3917 | -1.8983 | -0.9280 | 0.0312 | -1.00 |
| success_rate | correct|point vs narrow_wrong|point | 10 | 0.0042 | 0.0000 | 0.0125 | 1 | 0.10 |
| success_rate | correct|point vs sev_over|point | 10 | 0.0042 | 0.0000 | 0.0125 | 1 | 0.10 |
| success_rate | correct|cvar vs narrow_wrong|cvar | 10 | 0.0042 | 0.0000 | 0.0125 | 1 | 0.10 |
| success_rate | correct|cvar vs sev_over|cvar | 10 | 0.0083 | 0.0000 | 0.0250 | 1 | 0.10 |
| success_rate | correct|worst vs narrow_wrong|worst | 10 | 0.0042 | 0.0000 | 0.0125 | 1 | 0.10 |
| success_rate | correct|worst vs sev_over|worst | 10 | 0.0194 | 0.0000 | 0.0472 | 1 | 0.20 |
| success_rate | correct|cvar vs correct|point | 10 | 0.0000 | 0.0000 | 0.0000 | 1 | 0.00 |
| success_rate | correct|worst vs correct|point | 10 | 0.0000 | 0.0000 | 0.0000 | 1 | 0.00 |
