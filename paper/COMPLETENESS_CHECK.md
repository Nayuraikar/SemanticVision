# COMPLETENESS CHECK (refreshed)

Scope: documentation and plotting only; no re-scoring, re-run or recomputation; no git; wrote only inside `paper/` plus 5 lines in `docs/PROGRESS.md`.

## 1. Consistency items (Appendix D)
18 items. 17 RESOLVED with one canonical value in the body text (non-canonical values only in `15_appendices/consistency_items.md`). 1 UNRESOLVED: item 16 (Brettel 1997: `RELATED_WORK.md` says full text read, `R7_BASELINES.md` says only the abstract is readable; no file settles it; mentioned once in `13_limitations_threats_not_done.md`). Item 15 (B3 = CMA-ES, B6 = B1 + L-BFGS-B) resolved from the code with file:line.

## 2. Corrections (Appendix H)
18 text-vs-CSV corrections logged in `15_appendices/corrections_log.md` (dE-from-original means, 07 case counts and CIs, server throughput labels, small-batch speedups, solver, allocator and stabiliser values, PAGP unit conversions). Mechanical check of decimals in 05-11: the decimals not found in a cited file are listed in H.3 (criterion constants, section numbers, and values that exist only in the FM/CN/RR/PR/NC/RV texts). The check shows a number occurs in a cited file, not that it sits in the right row; 07, 08 N1-N3 and 11 were also checked row by row (H.2).

## 3. Remaining NOT FOUND items
CI on R_HO itself (v3_2 B1/B3/B6; only R_cc and R_HO-minus-random CIs exist); CIs on Kendall and SSIM means in R1_PD.csv; aggregate rescored naturalness for v3_2 and v3_3 (per-cell rows only); v1 Track A headline numbers; g16-g27 scene seeds as a table (rule `20261203 + i` only); rescored Pareto narrative text (the rescored CSV tables are in 07.6); per-scene tables for B3/B6; GPU speedup CIs in the v3 GPU summary; PAGP machine core topology; `learned/` data (excluded from the copy).

## 4. MISSING figures
Rescored plots of the v3_2 R3 matrix, tritan R1, v3_3 N1 methods, per-scene effects, leave-one-scene-out and PAGP weak scaling (see `14_figure_index.md` section 14.3; no recomputation allowed and no plot-ready CSV for some). Five figures were re-plotted from rescored CSVs (14.1). All figures made on pre-fix data are marked OLD, do not use. WITHHELD (licence): none required; no figure contains VirtualCity or glTF-Sample-Assets imagery, none was copied.

## 5. Master numbers table
Part A (FM section 5 rows, corrected) plus Part B (every row of every table in 05-11, 5 files, and `tables/master_numbers_long.csv` with one number per line, 4746 rows). Requirement "every number in the tables of 05-11 is in the table" met by construction (generated from the tables). Numbers in narrative text outside tables are not all in the master table; they are covered by the cited-CSV check in H.3.

## 6. Size
`du -sh paper` = 9.7M (limit 100 MB). No captures, raw rows, scenes or glTF assets copied; PAGP `samples.csv` files (3.5 MB, 7.3 MB) not copied.

## 7. Licence note
VirtualCity (glTF-Sample-Assets): named only; licence LicenseRef-3DRT-Testing, text not in the repository; renders treated as licence-unclear (D23); no image, capture, screenshot or derived figure in `paper/` (result in 08.8 is point estimates only, NOT-RESCORED). Sponza: not used, not copied (D19). No LICENSE file at the repository root; the licence of `paper/` is undetermined. Authors: none named ("to be completed").

## 8. Other
Tests: none run (documentation only). `09_results_other_components.md` exceeds the 600-line guide; generated tables dominate it. final_eval solver, allocator and stabiliser values are retained in 09 as EXPLORATORY (v3 bench rows are in the 9.1 table); no numeric conflict was identified there.
