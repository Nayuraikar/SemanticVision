**Table 9. Runtime per view (single process, Apple M1 8 GB, 3 repeats median) and empirical scaling exponent vs number of confusable pairs**

| method | views | median_ms | p95_ms | max_ms | loglog_slope_vs_pairs |
|---|---|---|---|---|---|
| B1 | 108 | 171.44 | 250.73 | 293.1 | 0.83 |
| B6 | 108 | 1271.77 | 2062.93 | 2709.5 | 0.83 |
| DALT_ER | 108 | 17.98 | 20.37 | 26.8 | -0.03 |
| KUHN08 | 108 | 6.01 | 6.68 | 7.7 | 0.06 |
| MO10 | 108 | 148.11 | 183.41 | 203.0 | 0.01 |

Wall-clock; see timing_env.json for machine load. Complexity from code: B1 O(passes x sum_k |cand_k| x deg_k) simulator calls; candidate count nL*nH*2+1 = 73 per chromatic object.
