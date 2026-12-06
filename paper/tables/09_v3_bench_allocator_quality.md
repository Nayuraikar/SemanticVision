# 09_v3_bench_allocator_quality

Source: docs/final_eval_v3/tables/bench_allocator_quality.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY allocator_quality: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| wsuccess | dp|f0.15 vs greedy|f0.15 | 12 | 0.0033 | -0.0009 | 0.0090 | 1 | 0.08 |
| wsuccess | dp|f0.15 vs uniform|f0.15 | 12 | 0.8323 | 0.7555 | 0.9041 | 0.00732 | 1.00 |
| wsuccess | dp|f0.15 vs round_robin|f0.15 | 12 | 0.4552 | 0.3359 | 0.5786 | 0.00732 | 1.00 |
| wsuccess | lagrangian|f0.15 vs greedy|f0.15 | 12 | 0.0000 | 0.0000 | 0.0000 | 1 | 0.00 |
| wsuccess | greedy|f0.15 vs uniform|f0.15 | 12 | 0.8290 | 0.7521 | 0.9019 | 0.00732 | 1.00 |
| wsuccess | dp|f0.3 vs greedy|f0.3 | 12 | -0.0018 | -0.0145 | 0.0085 | 1 | 0.00 |
| wsuccess | dp|f0.3 vs uniform|f0.3 | 12 | -0.0029 | -0.0149 | 0.0059 | 1 | 0.00 |
| wsuccess | dp|f0.3 vs round_robin|f0.3 | 12 | 0.3164 | 0.2111 | 0.4249 | 0.00732 | 1.00 |
| wsuccess | lagrangian|f0.3 vs greedy|f0.3 | 12 | -0.0057 | -0.0266 | 0.0084 | 1 | 0.00 |
| wsuccess | greedy|f0.3 vs uniform|f0.3 | 12 | -0.0011 | -0.0039 | 0.0009 | 1 | -0.08 |
| wsuccess | dp|f0.6 vs greedy|f0.6 | 12 | 0.0044 | -0.0011 | 0.0109 | 1 | 0.17 |
| wsuccess | dp|f0.6 vs uniform|f0.6 | 12 | -0.0018 | -0.0039 | 0.0001 | 1 | -0.25 |
| wsuccess | dp|f0.6 vs round_robin|f0.6 | 12 | 0.0760 | 0.0417 | 0.1163 | 0.00732 | 1.00 |
| wsuccess | lagrangian|f0.6 vs greedy|f0.6 | 12 | 0.0044 | -0.0011 | 0.0109 | 1 | 0.17 |
| wsuccess | greedy|f0.6 vs uniform|f0.6 | 12 | -0.0062 | -0.0123 | -0.0011 | 0.625 | -0.42 |
