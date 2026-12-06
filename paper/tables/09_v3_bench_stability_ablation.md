# 09_v3_bench_stability_ablation

Source: docs/final_eval_v3/tables/bench_stability_ablation.tex
Status label: CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e)
Caption (copied): CONFIRMATORY stability_ablation: paired contrasts over seeds (n=12). diff = mean(a)-mean(b), 95% bootstrap CI.

| metric | cmp | n | diff | ci_lo | ci_hi | p_holm | cliff |
|---|---|---|---|---|---|---|---|
| flicker | combined vs none | 12 | -46.5772 | -59.5208 | -33.9540 | 0.0103 | -1.00 |
| flicker | ema vs none | 12 | -38.1538 | -50.4409 | -26.8622 | 0.0103 | -1.00 |
| flicker | event_driven vs none | 12 | -37.7675 | -48.6841 | -26.9707 | 0.0103 | -1.00 |
| flicker | hysteresis vs none | 12 | -23.2681 | -31.0481 | -15.4794 | 0.0103 | -1.00 |
| flicker | no_ema vs none | 12 | -44.7440 | -57.4048 | -32.3644 | 0.0103 | -1.00 |
| flicker | slew vs none | 12 | -23.0301 | -33.7117 | -13.2466 | 0.0103 | -1.00 |
| flicker | uncorrected vs none | 12 | -49.9325 | -63.3818 | -36.9450 | 0.0103 | -1.00 |
| crit_success_final | combined vs none | 12 | -0.0965 | -0.1682 | -0.0340 | 0.188 | -0.50 |
| crit_success_final | ema vs none | 12 | -0.1316 | -0.2440 | -0.0333 | 0.234 | -0.42 |
| crit_success_final | event_driven vs none | 12 | 0.0027 | -0.0151 | 0.0220 | 0.844 | 0.00 |
| crit_success_final | hysteresis vs none | 12 | -0.0202 | -0.0611 | 0.0145 | 0.594 | -0.25 |
| crit_success_final | no_ema vs none | 12 | -0.0556 | -0.1124 | -0.0016 | 0.328 | -0.33 |
| crit_success_final | slew vs none | 12 | -0.0978 | -0.1993 | -0.0124 | 0.312 | -0.25 |
| crit_success_final | uncorrected vs none | 12 | -0.9265 | -0.9708 | -0.8784 | 0.0103 | -1.00 |
| latency_ms | combined vs none | 12 | 169.6741 | 114.6250 | 222.9738 | 0.0117 | 0.92 |
| latency_ms | ema vs none | 12 | 173.6060 | 120.8756 | 226.1154 | 0.0117 | 0.92 |
| latency_ms | event_driven vs none | 12 | 19.1065 | 9.2651 | 28.2804 | 0.082 | 0.67 |
| latency_ms | hysteresis vs none | 12 | 36.5813 | 16.2698 | 62.6599 | 0.0312 | 0.75 |
| latency_ms | no_ema vs none | 12 | 80.2041 | 51.0388 | 110.7515 | 0.0117 | 0.92 |
| latency_ms | slew vs none | 12 | 73.6562 | 37.3440 | 120.9512 | 0.0117 | 0.92 |
| latency_ms | uncorrected vs none | 12 | 610.0685 | 549.9779 | 651.6667 | 0.0103 | 1.00 |
