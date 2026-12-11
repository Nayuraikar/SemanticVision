# paper/: documentation package for the SemanticVision evaluation

Authors: to be completed

Documentation only. Nothing here was re-run, re-scored or re-analysed. Every number is copied from an existing repository file with its path beside it; if no file holds it, it says NOT FOUND. Source of record for labels, numbers and the id-bug correction: `docs/final_eval_v4/FINAL_MASTER.md` (key abbreviations below). All observers are simulated; there is no human data anywhere.

## Reading order
1. `00_abstract_contributions.md`
2. `01_background_related_work.md`, `02_system_overview.md`
3. `03_components/` (14 files)
4. `04_methodology/` (10 files): read `metrics.md`, `confusable_pairs.md`, `preregistration.md` first
5. `05_validation.md`, `06_id_buffer_correction.md` (read 06 before any number in 07-10)
6. Results: `07`, `08`, `09`, `10`, `11`
7. `12_novelty_claims_reviewer_matrix.md`, `13_limitations_threats_not_done.md`, `14_figure_index.md`
8. `15_appendices/` (master numbers table in parts, deviations, hashes, reproduction, consistency items, open questions, glossary, corrections log)
9. `COMPLETENESS_CHECK.md` (what could not be sourced). `MASTER_REPORT.md` = all text parts concatenated.

Focused CGVR research chapter and literature artifacts: [`docs/CGVR_RESEARCH.md`](../docs/CGVR_RESEARCH.md), [`CGVR/README.md`](CGVR/README.md), and [`CGVR/experiment_inventory.csv`](CGVR/experiment_inventory.csv). The original `CGVR.md` under `docs/` remains a separate scene-library validation report. PAGP and CGVR retain separate methods and metrics.

Focused PAGP artifacts: [`docs/PAGP.md`](../docs/PAGP.md) and [`PAGP/README.md`](PAGP/README.md). Publication shortlist: [`MAIN_IEEE_ACCESS_PAPERS.md`](MAIN_IEEE_ACCESS_PAPERS.md). Cross-track map and combined traceability: [`RESEARCH_MAP.md`](RESEARCH_MAP.md), [`RESULTS_TRACEABILITY.csv`](RESULTS_TRACEABILITY.csv).

## Status-label legend (exactly as in FINAL_MASTER.md)
| label | meaning |
|---|---|
| CONFIRMATORY-VALID | pre-registered, run after freeze, not affected by the id bug (bench experiments) |
| CONFIRMATORY-ON-MISALIGNED-MASKS | pre-registered and run after freeze, but scored with the vertically flipped id buffer (D27). Original value, superseded |
| EXPLORATORY-RESCORED | same scenes, seeds and scoring code, re-scored with corrected ids after the data had been seen. Primary numbers |
| EXPLORATORY | added or run without pre-registration |
| NOT-RESCORED (UNTESTED-ON-CORRECT-MASKS) | affected by the bug, never re-scored |
| NOT DONE | not run |
| UNAFFECTED-BY-ID-BUG | browser-side or no captures involved (WebGL V5, INTEGRITY_DE, PAGP) |
Sub-labels used by the source files: CONFIRMATORY-V3.1, EXPLORATORY-V3.1, CONFIRMATORY-V3.2, EXPLORATORY-V3.2, CONFIRMATORY-V3.3, EXPLORATORY-EXTERNAL.
Rule used throughout: corrected (flipped-id) numbers are primary; old numbers appear only in labelled old-vs-rescored tables.

## Source keys (full path = `docs/` + path unless it starts with `eval`)
FM = final_eval_v4/FINAL_MASTER.md; CN = final_eval_v4/CORRECTION_NOTICE.md; RR = final_eval_v4/RESCORE_REPORT.md; D4 = final_eval_v4/DEVIATIONS.md (D27-D33); V4R = final_eval_v4/V4_RESULTS.md; PV4 = final_eval_v4/PREREG_V4.md; D3 = final_eval_v3/DEVIATIONS.md (D1-D26); PR = final_eval_v3/PAPER_RESULTS.md; CC = final_eval_v3/v3_2/CORE_CLAIM.md; RV = final_eval_v3/v3_2/REVIEWER_RESPONSE.md; R7 = final_eval_v3/v3_2/R7_BASELINES.md; NC = final_eval_v3/v3_3/NOVELTY_CLAIMS.md; LN = final_eval_v3/v3_3/LITERATURE_NOVELTY.md; FE = final_eval/FINAL_EVAL_REPORT.md; RW = final_eval_v3/RELATED_WORK.md; PG = PROGRESS.md.

## Index of files
| path | content |
|---|---|
| 00_abstract_contributions.md | abstract (supported claims only), contributions, what is not claimed |
| 01_background_related_work.md | related-work table with verification status |
| 02_system_overview.md | stack, component table, data flow |
| 03_components/*.md | perception, lighting, solver, allocator, learned_onnx, stabiliser, calibration, server, viewer, play_physics, b1, b3_b6_variants, integrity_guard, pagp |
| 04_methodology/*.md | observers_simulators, distance_metrics, confusable_pairs, scene_generators_old, scene_generator_v4, cameras_tiers_constraints, baselines, metrics, statistics, preregistration |
| 05_validation.md | V1-V5, V3.2 controls, metric validity |
| 06_id_buffer_correction.md | D27 bug, diagnostic, old-vs-rescored tables |
| 07_results_separation_constraints.md | separation, Kendall/SSIM/Tier-1/naturalness |
| 08_results_robustness_generalisation.md | simulator transfer, tritan, N1-N3, severity, external scene |
| 09_results_other_components.md | lighting, solver, allocator, calibration, stabiliser, ablations, V4 tasks |
| 10_results_system_rendering.md | WebGL V5, guard, server, play |
| 11_results_pagp.md | PAGP kernel benchmarks and which run is cited |
| 12_novelty_claims_reviewer_matrix.md | N1-N3, literature status, reviewer concerns R1-R8 |
| 13_limitations_threats_not_done.md | limitations, not-done list |
| 14_figure_index.md | every figure: source, data, label, section; WITHHELD / MISSING list |
| 15_appendices/ | master_numbers_table (+ parts B1-B5), deviations_log, prereg_hashes, reproduction_index, consistency_items (items 1-18 with canonical values), open_questions, glossary, corrections_log |
| figures/ | 5 re-plotted figures from rescored CSVs (EXPLORATORY-RESCORED, `_manifest_replots.json`) plus 66 files copied from `docs/final_eval*/` figures folders (38 PNG, 28 PDF; pre-fix ones marked OLD in `14_figure_index.md`); `_manifest.json` |
| tables/ | 55 `.tex` copied unchanged, plus a generated `.md` version of each; `_manifest.json` |
| data/ | small CSV/JSON copied unchanged (plus `server_latency.csv`) (flattened path names; `_raw.csv` files and per-cell `rows/` excluded); `_manifest.json` |
| MASTER_REPORT.md | concatenation |
| COMPLETENESS_CHECK.md | gaps, disagreements, withheld figures, size, licence note |
| CGVR/ | focused literature review, publication comparison, gap matrix, and BibTeX; no papers are duplicated into the manuscript's existing data/results archive |
| PAGP/ | PAGP literature review, study comparison, gap matrix, tables A-D, benchmark evidence index, BibTeX, and three CC BY IEEE Access PDFs |
| MAIN_IEEE_ACCESS_PAPERS.md | strongest IEEE Access papers for PAGP and CGVR, with verified metadata, methods, hardware, findings, limits, and links |
| RESEARCH_MAP.md | combined CGVR/PAGP map, complementarity without metric merging, joint research questions, combined gap matrix |
| RESULTS_TRACEABILITY.csv | result-by-result index for the key CGVR and PAGP values, including the 4-seed vs 12-seed calibration split |

## Excluded by rule
VirtualCity: named only. No render, capture or screenshot of it, and no figure containing it, is in paper/. glTF-Sample-Assets: nothing copied. `captures/` folders and other large raw data: not copied.
