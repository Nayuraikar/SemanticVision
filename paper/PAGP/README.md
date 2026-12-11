# PAGP research materials

Focused audit package for SemanticVision's PAGP (Parallel Architecture and GPU Processing) component: observer-conditioned CIEDE2000 distance computation on CPU, SIMD, GPU, and hybrid backends.

PAGP is a **standalone kernel benchmark**. It is not called by the live colour-correction solver, and its timings are not correction-quality evidence. The authoritative narrative remains [`docs/PAGP.md`](../../docs/PAGP.md); this folder adds the publication audit, study-by-study comparison, gap matrix, and a traceable benchmark index.

## Files

| path | content |
|---|---|
| [`literature_review.md`](literature_review.md) | Verified review of the three IEEE Access papers, including methods, hardware, workloads, reported results, limitations, and relevance. |
| [`paper_comparison.csv`](paper_comparison.csv) | Study-by-study comparison (published work plus PAGP M1 v3 and M5). |
| [`research_gap_matrix.csv`](research_gap_matrix.csv) | Evidence-linked gaps and project status. |
| [`comparison_tables.md`](comparison_tables.md) | Tables A-D: literature vs implementation, backend performance, architecture, contribution matrix. |
| [`benchmark_evidence_index.csv`](benchmark_evidence_index.csv) | Every quoted PAGP value with its source file, workload, backend, and run. |
| [`references.bib`](references.bib) | BibTeX for the selected papers and the CIEDE2000 reference. |
| [`IEEE_Access_Papers/`](IEEE_Access_Papers/) | Three legally downloaded CC BY 4.0 publisher PDFs plus metadata and checksums. |
| [`Additional_Papers/`](Additional_Papers/) | Non-IEEE-Access records relevant to the metric, not used as performance baselines. |

## Evidence rules used here

- **Runs are never pooled.** The M1 v3 session (2026-12-05), the M5 session (2026-12-09), and the v3_2 Python-baseline rerun are separate experiments with different machines, load, policies, and sample counts.
- **M1 v3 is the primary pre-registered performance result** in [`paper/11_results_pagp.md`](../11_results_pagp.md). The M5 run is a newer, separately tuned replication on different hardware; it is reported alongside, not merged with, M1.
- **Speedups are same-run ratios** of sequential median to backend median. Absolute times are machine-specific. No speedup from one device is treated as a device-generation comparison.
- **Published speedups are not ranked against PAGP.** Euclidean distance transforms, triangle collision detection, and sparse power-flow solves have different algorithms, data dependencies, baselines, and hardware from CIEDE2000 pair distances.
- **Correctness precedes timing.** CPU backends are required to be bit-identical to the sequential C++ reference; Metal/hybrid outputs are checked under fixed tolerances with CPU fallback for numerically delicate pairs.
- **No human data.** PAGP has no observer study and makes no claim about perceived correction quality.

## Quick reference (not pooled)

| run | hardware | workload | sequential | best reported | status |
|---|---|---|---:|---:|---|
| M1 v3 | Apple M1 MacBook Air, 8 GB | `night_all`, 3,828,370 distances | 586.988 ms | hybrid-75 41.473 ms (14.15x) | primary, held out; load criterion not met |
| M1 v3 | Apple M1 MacBook Air, 8 GB | `day150_b1`, 642 distances | 0.091 ms | NEON 0.068 ms (1.34x); Metal 0.418 ms (0.22x) | primary, tuning |
| M5 | Apple M5 MacBook Air, 16 GB | `night_all`, 3,828,370 distances | 284.001 ms | hybrid-75 14.979 ms (18.96x); selected hybrid-50 24.619 ms (11.54x) | newer run, held out; not pooled with M1 |
| M5 | Apple M5 MacBook Air, 16 GB | `day150_b1`, 642 distances | 0.050 ms | NEON 0.038 ms (1.31x); Metal 0.243 ms (0.21x) | newer run, tuning |

The M1 small-workload row uses the GPU-session baseline (`90.583 us` sequential); the M5 row uses its own summary. They are shown separately to make dispatch overhead visible, not to compare machines.

## What this package does not claim

- No universal optimal GPU fraction or distance threshold.
- No cross-vendor GPU portability for PAGP (the GPU path is Apple Metal only).
- No end-to-end solver acceleration.
- No CIEDE2000 comparison against other libraries (not measured).
- No claim that a faster kernel improves colour-correction outcomes.
