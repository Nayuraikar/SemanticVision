# PAGP (standalone benchmark; not connected to the live solver)
One CIEDE2000 kernel (native/, C++): seq, NEON, OpenMP (4/10 threads, static/guided), Metal, hybrid CPU+GPU. Gate before timing: CPU bit-identical, GPU within native/tolerances.py of seq and Python (worst GPU |dE00-seq| 9.7e-12 in the saved session).
Regenerate: `.venv/bin/python -m native.verify; .venv/bin/python -m bench.pagp_gpu; .venv/bin/python -m bench.pagp_report export`; view `#/pagp`. `viewer/public/pagp/data.json` is git-ignored: an empty page means it was not exported.
Saved session `bench/results/pagp_gpu/20261202-043634` (M1, measured under load, low-power mode on; treat as indicative). Median ms, speedup vs seq, largest workloads:
| workload (distances) | seq | omp10-guided | metal | best hybrid |
|---|---|---|---|---|
| syn_large (4.13M) | 1104 | 245 (4.5x) | 113 (9.7x) | hybrid-75 112 (9.8x) |
| night_all (3.83M) | 943 | 205 (4.6x) | 80 (11.8x) | hybrid-75 79 (11.9x) |
| day150_all (386k) | 88.0 | 18.2 (4.9x) | 7.9 (11.1x) | hybrid-75 7.6 (11.6x) |
| fog_all (355k) | 83.1 | 20.9 (4.0x) | 21.3 (3.9x) | hybrid-50 14.0 (5.9x) |
Small workloads (<= ~2k distances) are faster on CPU; policy threshold 2724. Metal rows ran on the GPU (Metal-reported kernel time, cold setup ~38 ms per process). Limitation: single machine, 3 rounds, no memory figures; quiet rerun pending (audit #2).

## Release validation (2026-12-02)
- Re-verified: `python -m native.verify` PASS (294 runs; CPU bit-identical, GPU/hybrid dE00 diff <= ~2.5e-11 vs seq; tolerances unchanged: dE00 1e-9, near-neutral 1e-5, Lab 1e-10) -> `bench/results/pagp_verify/20261202-194633-verify`.
- `viewer/public/pagp/data.json` = 1 session (id 20261202-043634), 207 rows, 12 configs; spot-checked against `summary.csv`: syn_large seq 1104.2 ms, omp10-guided 244.7 ms (4.51x), metal 113.5 ms (9.73x, max |dE00-seq| 9.7e-12) - identical to the table above. night_all seq 943 ms is shown on the page.
- `#/pagp` opened in headless Chromium: no "No benchmark data" message, session picker/workload/backend selectors populated from data.json, banner "PROVISIONAL timings - Low Power Mode was on ... 3 rounds", 0 console errors (`artifacts/final-validation/pages/pagp_page.png`). Only the Overview tab was opened and inspected; the Compare/Performance/Workloads/GPU/Correctness tabs read the same `data.json` but were not individually screenshotted, so per-chart numbers were not verified one by one. The page shows an empty-state message when data.json is absent (audit #1).
- **Quiet rerun BLOCKED**: the disk had 0.3-2.3 GB free (it fluctuates with other applications); a run writes ~1 GB of scratch (`work/`), and the previous attempt died with `write failed`. The leftover partial directory `bench/results/pagp_gpu/20261202-045612/` (337 MB, contains only `work/*.bin` scratch, no result files) could not be deleted by me (delete denied twice); delete it, and `bench/results/pagp_gpu/20261202-043634/work/` (1.0 GB, scratch only; results are the CSV/JSON beside it) to free space, then rerun the three commands above on an idle machine. Timings above therefore stay **indicative**: single machine (M1 MacBook Air, 8 GB, 4P+4E), measured while pytest/vitest ran, low-power mode on.
- Not measured: Metal-unavailable fallback numbers (Metal was available here), memory use, other machines.
