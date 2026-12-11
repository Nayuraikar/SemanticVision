# Component: PAGP (parallel CIEDE2000 colour-difference kernel benchmark)
Files: `native/` (`src/kernel.cpp`, `kernel_neon.cpp`, `kernel_omp.cpp`, `kernel_hybrid.cpp`, `metal_backend.mm`, `metal/kernel.metal`, `harness.py`, `verify.py`, `tolerances.py`, `workloads.py`), `bench/pagp_cpu.py`, `bench/pagp_gpu.py`, `bench/pagp_report.py`, `viewer/src/pagp/`, `docs/PAGP.md`. Standalone: "not connected to the live solver" (`docs/PAGP.md:1`).

**Research chapter and current cross-backend evidence:** [`docs/PAGP.md`](../../docs/PAGP.md) contains the IEEE Access review, scoped research-gap analysis, contribution matrix, and the separately reported M1 and M5 runs. The detailed implementation notes and CPU-only table below include earlier dated runs; do not combine those historical timings with the M1 v3 or M5 session results in the research chapter.

## Purpose
One CIEDE2000 pair-distance kernel (C++) implemented as: sequential (`seq`, `seq-novec`), NEON, OpenMP (static/guided, 1-10 threads), Metal GPU, and a hybrid CPU+GPU split; used to measure speedup, scaling and correctness (`docs/PAGP.md:2`).

## Inputs and outputs
Input: a workload of colour pairs (Lab or derived from scenes; seeded workloads in `native/workloads.py`, e.g. `night_all` 3.83 M distances, `syn_large` 4.13 M, `day150_all` 386k, `fog_all` 355k, `day_b6` 3852, `day150_b12` 7704). Output: array of dE00 per pair; timings (median, p50/p95/p99) per configuration.

## Algorithm / measurement protocol (as implemented and as pre-registered)
1. Correctness gate before timing: `python -m native.verify`: CPU bit-identical to sequential; GPU/hybrid within tolerances `dE00 1e-9, near-neutral 1e-5, Lab 1e-10` (`docs/PAGP.md` release validation; `native/tolerances.py`).
2. Timing: interleaved runs in a seeded random order over rounds (D7 in `docs/final_eval_v3/DEVIATIONS.md`) instead of a 60 s cool-down between configurations; `bench/pagp_cpu.py:28-31`: `SEED = 20261129`, `ROUNDS = 3` (overridden at run time to 5 CPU, 7 GPU in v3; D7), `SIZES = {"small": (50, 300), "medium": (3, 20), "large": (2, 7)}` (warm-up, measured calls per process). Forced-parallel configs for small workloads: `omp4-forced`, `omp10-forced` (`pagp_cpu.py:42`).
3. `pmset -g therm` logged before and after; 1-minute load average logged per round (D7, D9).
4. Hybrid policy chosen on the tuning set only and evaluated on held-out workloads (PR section 5): M1 v3 run, hybrid-75, threshold 24,514 distances, fraction 0.75 ([saved policy](../../paper/data/final_eval_v3__data__pagp_gpu_v3__20261205-183839__policy.json)). A later M5 run selected a different policy (see [`docs/PAGP.md`](../../docs/PAGP.md)). Policies tuned in other runs: `15_appendices/consistency_items.md` item 17.

## Key parameters
| name | value | file:line |
|---|---|---|
| SEED | 20261129 | `bench/pagp_cpu.py:28` |
| ROUNDS (repo default) | 3 (v3 run: 5 CPU / 7 GPU, D7) | `bench/pagp_cpu.py:29` |
| SIZES | small (50, 300), medium (3, 20), large (2, 7) | `bench/pagp_cpu.py:30` |
| tolerances | dE00 1e-9, near-neutral 1e-5, Lab 1e-10 | `docs/PAGP.md` |
| min samples (v3) | >= 35 per large config | PR section 5 |

## Complexity / runtime (recorded)
Historical M1 v3 run: 151.743 ns per distance sequential (night_all); sequential p50 580928.084 us [580330.625, 583345.875] on night_all (PR section 5). Strong scaling and latency tails: `11_results_pagp.md`; weak scaling was not tested.

## Dependencies
C++20 compiler, OpenMP, Metal (macOS), numpy; Python reference implementation as second baseline.

## Tests
`tests/test_pagp_kernel.py` (13 test functions), `test_pagp_parallel.py` (9), `test_pagp_gpu.py` (17), `test_pagp_gpu_bench.py` (3), `test_pagp_bench.py` (3), `test_pagp_live.py` (19), `test_pagp_dashboard.py` (12); `viewer/src/pagp/pagp.test.tsx`, `frames.test.ts`, `settle.test.ts`, `live.test.tsx`. Definition counts at build time. `native.verify`: PASS, 294 runs (FE row 10a; `docs/final_eval/data/pagp_verify_report.csv`).

## Known limitations
- The benchmark history now includes Apple M1 and M5 MacBook Air runs, both on macOS; this is still a narrow hardware range and does not establish behavior on other vendors or operating systems. The M1 v3 run was not idle (load average rose 1.53–8.90); the M5 run had lower load (2.10–2.61). No hardware counters were collected; V4 re-run was not done (load 8.49, 50.40, 84.26, D33).
- Compute-bound claim rests on a probe with no hardware counters; the memory ceiling used (5.6 GB/s single-thread numpy copy) is itself weak (RV R8).
- The explanation of sub-linear scaling beyond 4 threads (4P+4E cores) is not tested (PR section 5).

## Results that depend on it
All of `11_results_pagp.md`. No perceptual result depends on PAGP.
