# 10 Results: system, rendering, guard, server

Conventions as in 07. Sources: FM = `docs/final_eval_v4/FINAL_MASTER.md` section 5f; PR = `docs/final_eval_v3/PAPER_RESULTS.md` section 6; log `docs/final_eval_v3/logs/webgl_analysis.log` (copy: `paper/data/final_eval_v3__logs__webgl_analysis.log`). WebGL rows (216, three repeats run1-3, plus rep1, stress, v32_deutan): `paper/data/final_eval_v3__data__webgl__rows__*.jsonl`. Status for all: UNAFFECTED-BY-ID-BUG (the browser pipeline reads no offline `ids.npy`).

## 10.1 V5: rendered pixels vs solver prediction (real WebGL)
**Question.** Does the rendered result agree with the solver's prediction of R_all? **Data.** 8 scenes (road, city_street, g16-g21) x 3 observers x 3 repeats x 3 variants (B1, Enhanced, Standard) = 216 rows, 24 cells; rows per cell x variant min/max 3/3; unsettled rows 0 (log). 60 cell-repeats with confusable pairs. **Method.** Real browser WebGL capture; criterion r >= 0.7 and mean abs difference <= 0.15 (PREREG_V3_1 V5).
| variant | n | solver R_all | rendered R_all | Pearson r | MAD | between-repeat SD | source |
|---|---|---|---|---|---|---|---|
| B1 | 60 | 0.665 | 0.635 | 0.986 | 0.030 | 0.001 | webgl_analysis.log |
| Enhanced | 60 | 0.345 | 0.296 | 0.940 | 0.056 | 0.007 | same |
| Standard | 60 | 0.283 | 0.258 | 0.965 | 0.025 | 0.000 | same |
**Interpretation.** Criterion met for B1 (PASS). Rendered values are lower than predicted for every variant. **Not shown:** agreement on built-in scenes (44 of 45 cells unsettled; D3, D17: NOT DONE); agreement for real displays or lighting (rendering is a software canvas).

## 10.2 Rendered B1 vs shipped methods (20 cells with all variants, 8 scenes)
| contrast | n | mean B1 | mean other | diff [95% CI] | p (one-sided) | Cliff | scenes agree | source |
|---|---|---|---|---|---|---|---|---|
| B1 - Enhanced | 20 | 0.635 | 0.2962 | 0.3388 [0.1814, 0.5409] | 0.0037 | 0.4 | 7 | webgl_analysis.log |
| B1 - Standard | 20 | 0.635 | 0.2583 | 0.3767 [0.2238, 0.5667] | 0.0015 | 0.5 | 7 | same |
Metric is R_all (legacy, includes the in-model simulator; see 07 section 7.4 caveat). **Not shown:** an advantage on held-out simulators in the rendered setting.

## 10.3 INTEGRITY_DE bracket guard
`INTEGRITY_DE = 6` (`03_components/integrity_guard.md`). **False refusals** (unmodified B1, no fault injected): 0 of 72 cell-repeats, Wilson 95% [0.000, 0.051]; among cell-repeats where B1 actually overrode objects 0 of 48 [0.000, 0.074] (log).
**Tamper test** (30 rows; 12 rows with no victim, because B1 overrode nothing, not counted as trials): mode `authored` (a colour authored by the page): cells caught (>= 1 rejection) 0 of 9, Wilson [0.000, 0.299]; victims no longer drawn after watch 0 of 18 [0.000, 0.176]. Mode `swap`: caught 8 of 9 [0.565, 0.980]; victims no longer drawn 17 of 18 [0.742, 0.990]. Rows (road/city_street, deutan/tritan, severity 1.0): see `docs/final_eval_v3/logs/webgl_tamper.log`. **Reading:** the guard catches swapped colours but does NOT catch authored faults (0 of 9).

## 10.4 Server latency and concurrency (EXPLORATORY; `docs/final_eval/data/server_latency.csv`, copy `paper/data/final_eval__data__server_latency.csv`)
`/correct`, scene toy_fixture (4 objects): cold sequential p50/p95 7.594/9.443 ms (115.399 req/s); warm sequential 3.997/4.816 ms (241.215 req/s).
Scene synth_100 (100 objects): cold sequential p50/p95 79.015/114.435 ms (12.655 req/s); warm sequential 60.100/96.324 ms (14.935 req/s); cold with 4 clients p50/p95 325.342/394.769 ms (13.193 req/s); cold with 8 clients 527.780/903.025 ms (13.103 req/s): throughput does not rise with clients, i.e. effectively serial (single process). Other sizes (10, 50 objects) are in the CSV. **Not shown:** multi-user scaling.

## 10.5 Viewer and play mode
Test counts only (no outcome study): vitest 714 pass, 8 skip, 0 fail (88 files) in the final_eval record; B1 TS vs committed fixtures 104/106 pass; vs regenerated Python reference 4 of 53 fail (`09` section 9.9). Play-mode physics: unit tests only, NOT evaluated on observers.
