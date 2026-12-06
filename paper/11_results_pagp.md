# 11 Results: PAGP (parallel CIEDE2000 kernel: NEON, OpenMP, Metal, hybrid)

Hardware: M1 MacBook Air (FM 5g header; `paper/data/final_eval_v3__data__pagp_cpu_v3__env.json`, `..._gpu_v3__20261205-183839__env.json`). Status: UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 for the v3 run. Caveat on every row: the pre-registered load criterion (load < 1.5) was NOT met (D9/D16 in D3).

## 11.1 Which run is cited, and why (FM section 17 item 1)
- **Cited for CPU and GPU speedups: the v3 run** (hybrid policy: threshold 24514 distances, fraction 0.75, chosen `hybrid-75`, `docs/final_eval_v3/data/pagp_gpu_v3/20261205-183839/policy.json`) (PAPER_RESULTS section 5; `docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv`, `pagp_gpu_v3_analysis.csv`): interleaved configurations, >= 35 samples per config (configs under 30: 0), load average 1.9-5.5.
- **Cited only for the Python-reference baseline and weak scaling: the v3_2 re-run** (`docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv`, `weak_scaling.csv`, `bandwidth_and_state.json`; 3 Python repetitions, load 2.69-4.27, thermal "no warning" before and after).
- Other PAGP runs (final_eval; the older session in `docs/PAGP.md`) are not cited; their values appear only in `15_appendices/consistency_items.md` item 1 and 17.

## 11.2 Correctness gate (checked before any timing)
CPU variants bit-identical to the sequential C++ kernel (max abs dE00 0); worst GPU/hybrid max abs dE00 vs sequential 9.7e-12 (v3), <= 2.5e-11 (final_eval); `native.verify` PASS in 294 runs (`paper/data/final_eval__data__pagp_verify_report.csv`, FM 5g, PR section 5).

## 11.3 Speedup with CIs against the sequential C++ baseline (night_all, 3,828,370 distances; seq p50 580928.084 us [580330.625, 583345.875])
Columns: p50/p95/p99 in microseconds as in the CSV (latency tails), speedup vs sequential with 95% CI (sp_lo, sp_hi), eff_vs_omp1 = parallel efficiency relative to one OpenMP thread. Source `pagp_cpu_v3_analysis.csv`.
| config | threads | n | p50 us | p50_lo us | p50_hi us | p95 us | p99 us | speedup vs seq | sp_lo | sp_hi | eff_vs_omp1 | ns per distance |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| seq | 1 | 35 | 580928.084 | 580330.625 | 583345.875 | 598660.763 | 636902.671 | 1.000 | 0.996 | 1.004 | nan | 151.743 |
| neon | 1 | 35 | 443482.750 | 441255.250 | 445909.000 | 477590.754 | 535518.273 | 1.310 | 1.303 | 1.317 | nan | 115.841 |
| omp2-static | 2 | 35 | 304196.500 | 302666.916 | 305545.209 | 318169.375 | 333384.451 | 1.910 | 1.890 | 1.932 | 0.966 | 79.458 |
| omp4-static | 4 | 35 | 178163.917 | 176923.416 | 180050.791 | 189260.038 | 226997.382 | 3.261 | 3.226 | 3.286 | 0.825 | 46.538 |
| omp6-static | 6 | 35 | 157490.166 | 152935.167 | 159356.083 | 202778.720 | 250179.537 | 3.689 | 3.629 | 3.795 | 0.622 | 41.138 |
| omp8-static | 8 | 35 | 138938.834 | 132534.500 | 140417.208 | 155517.742 | 165110.506 | 4.181 | 4.138 | 4.372 | 0.529 | 36.292 |
| omp10-static | 10 | 35 | 141328.417 | 138703.333 | 149014.125 | 178511.441 | 232357.134 | 4.110 | 3.872 | 4.174 | 0.416 | 36.916 |
| omp10-guided | 10 | 35 | 128086.250 | 124536.875 | 128925.167 | 133846.546 | 133948.707 | 4.535 | 4.506 | 4.660 | 0.459 | 33.457 |
All values are in the table above (CSV `pagp_cpu_v3_analysis.csv`); latency tails are the p95 and p99 columns. Static scheduling has the worst tails at 10 threads (p99 232357.134 us vs 133948.707 us for guided); "guided" is the best 10-thread schedule. Efficiency is eff_vs_omp1 (relative to one OpenMP thread).

## 11.4 Speedup against the second baseline (Python reference), v3_2 re-run
Baseline 1 is the sequential C++ kernel (table 11.3, v3 run). Baseline 2 is the Python reference implementation, measured only in the v3_2 re-run (`docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv`, columns speedup_vs_python, py_lo, py_hi; 3 Python repetitions, so these CIs are wide).
| workload | config | vs Python reference [CI] | Python reps |
|---|---|---|---|
| night_all | seq | 1.338 [1.314, 1.496] | 3 |
| night_all | neon | 1.760 [1.726, 1.969] | 3 |
| night_all | omp4-static | 5.010 [4.910, 5.602] | 3 |
| night_all | omp8-static | 6.645 [6.498, 7.570] | 3 |
| night_all | omp10-guided | 7.038 [6.855, 7.875] | 3 |
| day_all | omp4-static | 4.726 [4.324, 5.607] | 3 |
| day_all | omp10-guided | 6.461 [5.850, 7.749] | 3 |
Source rows copied from `speedup_baselines.csv` (night_all and day_all; other workloads are in the CSV). The sequential C++ kernel is 1.338x faster than the Python reference on night_all (first row).

## 11.5 Small batches (overhead regime)
| workload | config | n | distances | p50 us | speedup vs seq | sp_lo | sp_hi |
|---|---|---|---|---|---|---|---|
| day_b6 | omp10-forced | 1500 | 3852 | 274.000 | 1.980 | 1.962 | 1.998 |
| day_b6 | omp10-static | 1500 | 3852 | 281.730 | 1.926 | 1.908 | 1.940 |
| day_b6 | omp4-static | 1500 | 3852 | 192.333 | 2.821 | 2.807 | 2.837 |
| day_b6 | seq | 1500 | 3852 | 542.500 | 1.000 | 1.000 | 1.000 |
| toy_b6 | omp10-forced | 1500 | 36 | 130.355 | 0.043 | 0.042 | 0.044 |
| toy_b6 | omp10-static | 1500 | 36 | 5.834 | 0.964 | 0.964 | 0.964 |
| toy_b6 | omp4-static | 1500 | 36 | 5.834 | 0.964 | 0.964 | 0.964 |
| toy_b6 | seq | 1500 | 36 | 5.625 | 1.000 | 1.000 | 1.000 |
Values are in the table above. GPU-run rows for the 642-distance batch (`day150_b1`, `pagp_gpu_v3/20261205-183839/summary.csv`): omp4-static speedup 0.991, metal 0.217 (median 418.146 us vs 90.583 us sequential). The `toy_b6` row with forced 10 threads is 0.043 (36 distances; CSV row omp10-forced).

## 11.6 Metal and hybrid (GPU run 20261205-183839; speedup column from `summary.csv`)
| workload | config | samples | median_us | p95_us | speedup |
|---|---|---|---|---|---|
| day150_all | seq | 105 | 54684.792 | 66542.800 | 1.000 |
| day150_all | omp10-guided | 105 | 12139.500 | 13734.858 | 4.505 |
| day150_all | metal | 105 | 5878.083 | 8432.892 | 9.303 |
| day150_all | hybrid-75 | 105 | 4647.125 | 5624.783 | 11.767 |
| syn_large | seq | 35 | 687900.417 | 755034.767 | 1.000 |
| syn_large | omp10-guided | 35 | 148564.541 | 156726.200 | 4.630 |
| syn_large | metal | 35 | 66798.291 | 69609.596 | 10.298 |
| syn_large | hybrid-75 | 35 | 45958.458 | 49502.296 | 14.968 |
| fog_all | seq | 105 | 51328.916 | 54082.100 | 1.000 |
| fog_all | omp10-guided | 105 | 11964.916 | 14160.591 | 4.290 |
| fog_all | metal | 105 | 15492.667 | 19143.475 | 3.313 |
| fog_all | hybrid-75 | 105 | 12553.042 | 15779.725 | 4.089 |
| day384_all | seq | 105 | 70999.834 | 73366.133 | 1.000 |
| day384_all | omp10-guided | 105 | 16451.000 | 19091.417 | 4.316 |
| day384_all | metal | 105 | 11801.750 | 15346.483 | 6.016 |
| day384_all | hybrid-75 | 105 | 9449.250 | 11543.300 | 7.514 |
| night_all | seq | 35 | 586988.333 | 636445.559 | 1.000 |
| night_all | omp10-guided | 35 | 134031.084 | 160523.913 | 4.379 |
| night_all | metal | 35 | 56899.458 | 62049.300 | 10.316 |
| night_all | hybrid-75 | 35 | 41473.375 | 83221.029 | 14.153 |
FM 5g: Metal / hybrid-75 night_all 10.3x / 14.2x (OpenMP-10-guided 4.379x in the same GPU run, own sequential baseline p50 586988.333 us); syn_large 10.3x / 15.0x; day150_all 9.3x / 11.8x; day384_all 6.0x / 7.5x; fog_all 3.3x / 4.1x (hybrid not better than OpenMP there). No CI is printed for the GPU summary speedups in this CSV (`speedup` is a ratio of medians; 35+ samples, p95 in table): CI NOT FOUND. Fixed cost of a Metal call is about 0.2 ms (day150_b1 tiny, 642 distances: 418 us vs 91 us sequential).

## 11.7 Scaling and efficiency
Strong scaling efficiency (log `pagp_analysis.log` lines 76-82): night_all 0.97 / 0.82 / 0.62 / 0.53 / 0.42, syn_large 0.97 / 0.81 / 0.64 / 0.54 / 0.41 for 2 / 4 / 6 / 8 / 10 threads. Core topology of the test machine is not recorded in the run files (NOT FOUND); the cause of the efficiency fall is not established. Weak scaling (`weak_scaling.csv`, 20 samples): efficiency 1.0 (1), 0.981 [0.965, 1.002] (2), 0.947 [0.938, 0.967] (4), 0.636 [0.612, 0.655] (8).

## 11.8 Compute-bound vs memory-bound
Sequential kernel: 151.743 ns per distance on night_all (`us_per_distance_ns` column in `pagp_cpu_v3_analysis.csv`, despite its name the unit is ns). Intensity probe (`pagp_v32/intensity_probe.csv`): log-log slope of time vs distances 0.968405 (seq) and 0.969552 (omp8-static); estimated lower-bound memory traffic 0.2303311562822499 GB/s at omp8 full, traffic_fraction_of_bw 0.04114479579739773 of the numpy copy bandwidth 5.598062934044688 GB/s (`bandwidth_and_state.json`). Consistent with compute-bound; no hardware counters were read, so this is an inference, not a measurement.

## 11.9 Load and thermal
v3_2 re-run `bandwidth_and_state.json`: before 2026-12-06 01:02:10, AC power, low-power mode 0, load average 2.69 / 3.27 / 4.03, busiest process a 91.6% Python; thermal "No thermal warning level has been recorded"; after 01:09:47, load 4.27 / 3.54 /...; thermal not escalated. v3 run load 1.9-5.5; `pmset -g therm` logged, no warnings. Criterion load < 1.5 not met in any run: absolute times are inflated by an unknown amount; interleaving makes ratios comparable within a run.

## 11.10 What PAGP does NOT show
Nothing about colour-correction quality (kernel only); speedups are on one machine (M1 MacBook Air), one OS build and these workloads; no hardware counters; the CPU/GPU run and the Python-baseline run differ in load, so the two are not mixed in one table. Kernel results are not compared with other published CIEDE2000 libraries (NOT DONE).
