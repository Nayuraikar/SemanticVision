# MASTER REPORT (all parts concatenated in order; each part begins with its file path)


<!-- ===== README.md ===== -->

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

## Excluded by rule
VirtualCity: named only. No render, capture or screenshot of it, and no figure containing it, is in paper/. glTF-Sample-Assets: nothing copied. `captures/` folders and other large raw data: not copied.


<!-- ===== 00_abstract_contributions.md ===== -->

# 00 Abstract and contributions

Source for all text and numbers in this file: `docs/final_eval_v4/FINAL_MASTER.md` section 14 and sections 1, 4, 5 (FM), `docs/final_eval_v4/CORRECTION_NOTICE.md` section 3 (CN). Rescored values are EXPLORATORY-RESCORED. No human data exist.

## Abstract (supported claims only; copied from FM section 14)
People with colour-vision deficiency can lose the distinction between objects that differ only in colour. We study object-level palette recolouring in dynamic 3D scenes, with a safety tier (Tier-1) that is never altered, and evaluate it with simulated observers only; no human data exist. On synthetic scenes from one generator, with simulators held out from the optimiser, constrained-search recolouring (B1) separates confusable pairs far more than shipped and published baselines (rescored R_cc 0.68, 95% CI 0.55-0.79; baselines negative), changes no Tier-1 object, and its rendered separation tracks solver predictions in real WebGL (r = 0.986). Two controls qualify this: random recolouring already reaches held-out separation 0.84, and every constrained method pays in rank-order preservation (B1 Kendall 0.44). A sibling method (B6) preserves more and passes the composite more often (0.57 vs 0.26). Transfer across simulators holds for protan and deutan (ratio 0.97) but not tritan (0.13, CI includes 0). An id-buffer misalignment found after the main evaluation lowered headline separation from 0.95 to 0.68; we report both. Findings are exploratory after rescoring, and a pre-registered replication on richer scenes was incomplete.

Number provenance for the abstract (value | file):
| value | source file |
|---|---|
| B1 R_cc 0.676 [0.554, 0.794], n = 139 cells, 6 scenes g22-g27 | CN section 3; `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| random R_HO 0.835 | `docs/final_eval_v4/RESCORE_REPORT.md` (R1 PD table); `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| B1 Kendall 0.439 (abstract: 0.44) | CN section 3 |
| composite B6 0.568, B1 0.259 (abstract: 0.57, 0.26) | CN section 3; RR |
| WebGL rendered-vs-predicted r 0.986 | `docs/final_eval_v3/PAPER_RESULTS.md` section 6 |
| PD transfer ratio 0.974 (abstract: 0.97) | CN section 3 |
| tritan transfer ratio 0.125, CI [-0.167, 0.401] (abstract: 0.13) | CN section 3 |
| old B1 R_cc 0.954 [0.816, 1.000] | `docs/final_eval_v3/v3_2/CORE_CLAIM.md`; CN section 3 |
NOTE: the abstract rounds to two decimals; the three-decimal values are the ones in the tables. Rounding was done by the FINAL_MASTER author, not here.

## Contributions (supported only; FM section 14)
1. Object-level constrained recolouring (B1, with siblings B3, B6) with Tier-1 protection, and an evaluation protocol with random, identity and wrong-observer controls. Components: `03_components/b1.md`, `b3_b6_variants.md`; protocol: `04_methodology/`.
2. A measured weakness of the separation metric: random R_HO 0.835 (RR); AUC of B1 vs wrong observer 0.539 (old, NC) / 0.583 [0.569, 0.597] (rescored, `docs/final_eval_v4/data/rescored/v33_analysis/n1_auc.csv`). See `05_validation.md`, `08_results_robustness_generalisation.md`.
3. Simulator transfer: protan+deutan 0.974 vs tritan 0.125 (CN). See 08.
4. Real-WebGL rendered-vs-predicted validation and integrity-guard behaviour, including the guard's failure to detect a missing correction (authored fault caught 0 of 9). See `10_results_system_rendering.md`, `03_components/integrity_guard.md`.
5. A documented measurement-bug correction (id buffer flip, D27) with old-vs-rescored tables. See `06_id_buffer_correction.md`.
6. PAGP parallel colour-difference kernel study (separate engineering section, not part of the perceptual claim). See `11_results_pagp.md`.

## What is NOT claimed (must stay with the abstract)
- No human benefit, legibility or preference was measured (FM section 10, UNTESTED).
- B1 is not the best separator after correction: B3 R_cc 0.820, B6 0.848 > B1 0.676 (RR).
- The V4 pre-registered primary claim is NOT SUPPORTED (G = 1 scene, not estimable; V4R section 2).
- N1 and N2 are not supported as pre-registered (NC; unchanged on rescore, CN section 4).
- Tritan: simulator-dependent; M2 (Viénot-style tritan approximation) is below random (-0.832).
- v1 Track A, v2 Track A/B and B1 parameter tuning were not rescored (CN section 4).
- Simulated observers only; 6 synthetic scenes (g22-g27) from one generator; kernel timings not on an idle machine.


<!-- ===== 01_background_related_work.md ===== -->

# 01 Background and related work

Source: `docs/final_eval_v3/RELATED_WORK.md` (RW, verification method: bibliographic record found AND paper text read), `docs/final_eval_v3/v3_2/R7_BASELINES.md` (R7), `docs/final_eval_v3/v3_3/LITERATURE_NOVELTY.md` (LN, shallow search, 2026-12-06; absence of a hit is not proof of absence). Status words are copied from those files. This file contains no result numbers.

## Problem statement (as in FM section 1)
Observer-conditioned, lighting-aware colour correction for dynamic 3D scenes. Research tool, not a diagnostic (`README.md`). Confusable pair: two objects that differ in typical vision but whose simulated colour difference is small for a colour-vision-deficient observer (definition: `04_methodology/confusable_pairs.md`).

## Simulators (CVD models)
| reference | verified | used as | faithfulness (RW, R7) |
|---|---|---|---|
| Brettel, Viénot, Mollon 1997, JOSA A 14(10):2647 | anchors 575/475 and 660/485 nm confirmed against the published abstract (R7, RV R5); extent of text read: UNRESOLVED (13 limitations) | S_BRE (`docs/final_eval_v3/code/sims_v3.py` `s_bre`) | algorithm as in paper; NOT the paper's CRT-specific LMS transform: Stockman-Sharpe 2-deg fundamentals through a least-squares XYZ-to-LMS map (RW R1); anchors 475/575 nm (protan, deutan), 485/660 nm (tritan) |
| Viénot, Brettel, Mollon 1999, Color Res. Appl. 24(4):243 | record found | S_VIE (`s_vie`), protan and deutan only (no tritan model in paper) | printed constants used; constants and copunctal points UNVERIFIED (RV R5) |
| Machado, Oliveira, Fernandes 2009, IEEE TVCG 15(6):1291 | record yes; severity matrices not recoverable from extracted text (RW R3) | M1 and S_MAC (colour-science `matrix_cvd_Machado2009`) | matrices equal the authors' project-page table, max abs diff 0 (RV R5); M1 is the same call, so the check is near-tautological (PR section 3) |

## Recolouring baselines
| reference | status | note (RW, R7, PR section 4) |
|---|---|---|
| Kuhn, Oliveira, Fernandes 2008, IEEE TVCG 14(6):1747 | reproduced, palette-level core | mass-spring step as in paper; Verlet step and damping not in paper (fixed once, untuned); quantisation and reconstruction steps replaced by palette = objects |
| Machado, Oliveira 2010, CGF 29(3):933 | reproduced at image level | cross-view sign continuity instead of video |
| Fidaner, Lin, Ozguven 2005 (Stanford PSYCH221 report) | **not reproduced under this name** | report does not state the shift matrix; `DALT_ER` = common daltonize, matrix not from the paper |
| Rasche, Geist, Westall 2005 (CGF 24(3):423) | not reproduced | no fetchable text or code |
| Huang et al. 2007 (IEEE SPL 14(10):711) | not reproduced | `HUEROT` (= X1) is a global hue rotation, NOT Huang 2007 |
| Flatla and Gutwin (CHI 2012) | not reproduced | citation unverified: the DOI found was a different paper (R7) |
| Swin-transformer recolouring (2023), InnoColor/DALT-NET, Hue4U 2025 (arXiv:2509.06776), Zhu et al./DaltonGAN | not reproduced | no licence / external weights / correction matrix not given / unverified (RW R10-R13) |
| 2018+ methods generally | not reproduced | no permissively licensed recolouring code found (R7) |

## Novelty-related literature status (LN; via FM section 7)
VERIFIED: L1 Hue4U (arXiv:2509.06776), L2 Machado 2009 (project page), L3 CVDLoss (arXiv:2603.09832). UNVERIFIED (sources unread or unreadable, to be read by hand): L4 CVD-MET (Optics Express 2022; title, authors, DOI unverified), L5 survey of CVD recolouring evaluation (Springer s00371-021-02240-0), L6 Image Adaptation for CVD Viewers Using Vision Transformers (WACV 2025), L7 Luque et al. 2013 and DaltonLens notebook, L8 Unity VisionUtility / Unreal forum, L9 Capilla et al. 2004, L10 behavioural daltonization evaluation, patents US 9398844, 10565872, 12430816, 11657545 (claims unread).
Verdicts per claim are in `12_novelty_claims_reviewer_matrix.md`.

## Other references named in repository documents
CAM16-UCS, CAT16, Stockman-Sharpe cone fundamentals, spherical-harmonic lighting: "were not re-verified in v3: unverified" (RW). Weibull discrimination curve p = 1 - exp(-(dE00/6)^2): hand-set, "verify citation" (`eval_v2/PREREG_V2_FROZEN.md` section 3; `eval_v2/metrics2.py:9`).


<!-- ===== 02_system_overview.md ===== -->

# 02 System overview

Source: FM section 2 (`docs/final_eval_v4/FINAL_MASTER.md`), `docs/ARCHITECTURE.md` (via FM), `README.md`, FE header (`docs/final_eval/FINAL_EVAL_REPORT.md`), directory listing of the repository at build time. Per-component detail: `03_components/`.

## Stack (FM section 2; FE header)
Python (app tested 3.11.16; eval `.venv` 3.12.6), FastAPI/uvicorn core server on :8000 (via `extras.profile_app`), Node (app tested 22.21.1; evaluation machine 26.13.1), Vite + React + Three.js viewer on :5173, pydantic protocol + JSON schemas, C++17 / ARM NEON / OpenMP / Metal native kernel, ONNX learned allocator tier (`core/allocator/learned.onnx`, git-ignored), colour-science, pytest, vitest, Playwright `chromium_headless_shell-1254` (D3 in `docs/final_eval_v3/DEVIATIONS.md`; Playwright wanted 1255). Hardware for all timings: one MacBook Air M1, 4 performance + 4 efficiency cores, 8 GB, fanless (PR section 5).

## Components
| component | where | role / status |
|---|---|---|
| Protocol | `protocol/` | snapshot/override schemas v1.0 |
| Core solver server | `core/` (hash-frozen, `tests/test_core_hash.py`) | `/correct`: palette solve (coordinate descent; DE reference), gate, allocator |
| Perception | `core/perception/` | Machado/Viénot/Brettel simulators, CIEDE2000, CAM16-UCS, CAT16 |
| Lighting | `core/lighting/` | SH-L2 irradiance, CAT16, shadow state |
| Calibration | `calibration/` | EIG probing for observer profile |
| Stabiliser | `core/stabiliser/` | flicker control: EMA, hysteresis, slew, event-driven, combined |
| Allocator + learned tier | `core/allocator/` | greedy/DP/Lagrangian MCKP, bandit, ONNX tier |
| Corrections v2/v2.1 (Standard, Enhanced) | `viewer/src/live/paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts` | shipped app corrections |
| B1 variant | `viewer/src/live/paletteCorrectorB1.ts`, `eval_v2/methods/b1.py` | object-level constrained search with Tier-1 lock |
| Integrity guard | `viewer/src/live/b1Protection.ts` (`INTEGRITY_DE = 6`, line 12) | refuses/rolls back wrong renders |
| PAGP | `native/`, `bench/pagp_*.py`, `viewer/src/pagp/` | CIEDE2000 kernel benchmark; not called by the live solver |
| SceneAct (AI) | `kaggle/`, `extras/sceneact` | offline; live inference blocked (ARCHITECTURE.md) |
| Study framework | `viewer/src/study`, `docs/STUDY_PROTOCOL.md` | no participants run |
| Evaluation | `eval/` (v1 Track A), `eval_v2/` (Track B), `docs/final_eval*/` | simulated-observer harness |

## Data flow (evaluation path, from the code)
1. A scene (GLB with `labels.json`) is opened by the viewer; the capture driver (`eval/capture.py`, `eval/pwlib.py`) renders six orbit views and saves `A.png`, `D.png` and `ids.npy` per view (A = original, D = corrected-by-app; ids = per-pixel object id).
2. Offline loaders (`eval/objects.py` Cell, `eval_v2/metrics2.py` View) compute per-object median colours and confusable pairs from A and ids.
3. Offline methods (B1, B3, B6, baselines) output one colour per object; the scorer (`eval_v2/metrics2.py:cell_scores`) computes R, Kendall, SSIM, Tier-1 and naturalness counts.
4. Analysis scripts (`docs/final_eval_v3/v3_2/code/lib32.py` and per-campaign `analysis_*.py`) aggregate with a scene-cluster bootstrap.
The id-buffer orientation bug (D27) sits between steps 1 and 2: see `06_id_buffer_correction.md`.

## Who built what
NOT RECORDED in any file read (FM section 2). Equal authorship is assumed; this package attributes nothing to individuals. Authors: to be completed.


<!-- ===== 03_components/allocator.md ===== -->

# Component: allocator (`core/allocator/allocator.py`, `mckp.py`, `tiers.py`, `bandit.py`, `predictor.py`, `tables.py`)

## Purpose
Budgeted allocation (SPEC 5.8): for each palette group choose one correction tier by multiple-choice knapsack (MCKP) under a time budget `budget_ms`, then run only the chosen tiers (`allocator.py:1`).

## Inputs and outputs
- `Allocator(tables="auto", method="lagrangian", bandit=None, tiers=None, ...)` (`allocator.py:156-157`); `estimates(pb, scene_keys, deficit, deg, F, imp)` (`:168`), `choose(ben, cost, B, method=None)` (`:192`).
- MCKP solvers take benefit and cost arrays `b, c` of shape (n, T), tier 0 = (0, 0), budget `B`, and return the chosen tier per item (`mckp.py:1-8`). `SOLVERS = {"uniform", "greedy", "lagrangian", "dp"}` (`mckp.py:183`); also `RoundRobin` (`:42`), `lp_bound` (`:128`), `bnb` (`:140`, node_limit 300000, time_limit 5.0).
- `Plan` dataclass (`allocator.py:20`).

## Algorithm as implemented
1. Tier names: `TIER_NAMES = ("skip", "reuse", "learned", "coarse", "fine")` (`allocator.py:15`). Tiers are objects with `run(pb, P, groups, deadline, cache, keys)` (`tiers.py:43-48`): `Skip`, `Reuse` (cache hit if the original colour changed by less than `REUSE_TOL = 6.0` dE00, `tiers.py:11`), `LearnedStandIn`, exact tiers (`_Exact`, `tiers.py:93`), and the ONNX tier (`learned_onnx.md`).
2. Group statistics and priority (`group_stats`, `priority_groups`, `guard_priority` `allocator.py:33-66`).
3. Benefit/cost tables come from calibrated tables (`core/allocator/tables.py`, `tables.json`) plus optional bandit and Kalman-style predictor (`bandit.py`, `predictor.py`).
4. MCKP: `greedy` (hull steps, `mckp.py:13,61`), `lagrangian` (`iters=40`, `:77`), `dp` (`bins=None`, `:101`), `uniform` (`:34`).
5. `guard_confusion` is DISABLED in the live path: `GUARD_CONFUSION = False` (`allocator.py:16`; docs/SCOPE.md).

## Key parameters
| name | value | file:line |
|---|---|---|
| default method | "lagrangian" | `core/allocator/allocator.py:157` |
| REUSE_TOL | 6.0 dE00 | `core/allocator/tiers.py:11` |
| Lagrangian iterations | 40 | `core/allocator/mckp.py:77` |
| GUARD_CONFUSION | False | `core/allocator/allocator.py:16` |
| bnb limits | 300000 nodes, 5.0 s | `core/allocator/mckp.py:140` |
| GroupCache per_key | 16 | `core/allocator/tiers.py:17` |

## Complexity / runtime
Not recorded for the MCKP solvers separately (NOT FOUND). Learned tier vs exact: see `learned_onnx.md`.

## Tests
`tests/test_allocator.py` (10 test functions), `tests/test_allocator_diagnosis.py` (2), `tests/test_critical_priority.py` (5), `tests/test_learning.py` (11, shared with the learned tier). Definition counts at build time.

## Known limitations
- MCKP (DP, Lagrangian) does NOT beat greedy at any budget; with n = 8 seeds nothing can pass Holm over 36 tests (FE section b.4).
- At f0.3 and f0.6 uniform equals or slightly exceeds MCKP (FE).

## Results in the paper that depend on it
- final_eval, 8 seeds, EXPLORATORY: weighted success at f0.15: greedy 0.911, DP 0.904, Lagrangian 0.907, uniform 0.051, round-robin 0.418, full 0.961; all Holm p > 0.28 vs greedy (FE section a row 4a; `docs/final_eval/data/k4_equal_budget_holm.csv`). Bandit +0.131 under distribution shift (Holm significant); Kalman predictor recall 0.89 vs 0 (FE section b.4).
- v3 bench, 12 seeds, CONFIRMATORY-VALID: DP vs greedy and Lagrangian indistinguishable at all budgets; both above uniform at 15% budget (+0.83 weighted success, Holm .007) (PR section 2).
See `09_results_other_components.md`.


<!-- ===== 03_components/b1.md ===== -->

# Component: B1 (object-level constrained palette search)
Files: reference `eval_v2/methods/b1.py`; TypeScript port `viewer/src/live/paletteCorrectorB1.ts`; shared problem and constraints `eval_v2/methods/common.py`, `eval_v2/constraints.py`; parameters `eval_v2/results/best_params.json`.

## Purpose
Assign one corrected colour to each movable object so that confusable pairs become distinguishable under an assumed observer, within hard constraints (Tier-1 unchanged, lightness and hue caps, naturalness), by greedy graph colouring: "maximise the minimum simulated dE00 to already-placed neighbours minus a displacement cost; several passes" (`eval_v2/methods/b1.py:1-2`).

## Inputs and outputs
- `run(view, obs, p)` (`b1.py:14`): `view` = `eval_v2/metrics2.View` (object medians, ids, tiers, naturalness class), `obs` = observer model (callable, linear sRGB -> simulated), `p` = parameter dict; returns per-object target colours (linear sRGB, shape (n, 3)).
- `candidates(P, k, p)` (`b1.py:7`): per-object candidate colours.
- TS: `correctObjectsB1`, `validateB1`, `runB1` (`paletteCorrectorB1.ts:1-8`).

## Algorithm step by step (`b1.py:7-30`)
1. Candidates per object: lightness offsets `np.linspace(-C.DL, C.DL, nL)` combined with hue offsets `np.linspace(-C.HUE, C.HUE, nH)` (hue offsets only for chromatic objects, chroma >= `HUELESS`), chroma factor in `{1.0, cboost}` for chromatic objects (`b1.py:9-11`), repaired to the hard constraints (`constraints.py`).
2. Process the connected component's objects in an order: by `area` or `degree` (`order` parameter; `b1.py:19`).
3. For each object k, for `passes` passes: for every candidate, compute the worst-case simulated dE00 to already-placed confusable neighbours, each capped at `cap` (`np.minimum(d, p["cap"])`, `b1.py:26`), and choose `argmax(worst - lam * cost)` where `cost` is the displacement of the candidate from the original (`b1.py:29`).
4. Tier-1 objects are never changed (hard constraint, `constraints.py:43`).
5. TS port adds `validateB1`: constraints re-checked on the output; violating objects are restored and reported (`paletteCorrectorB1.ts:5`).

## Key parameters
Frozen best parameters, `eval_v2/results/best_params.json["B1"]`: `nL 6, nH 6, cboost 1.266633688795898, lam 26.13176462604729, passes 2, cap 21.019389378170914, order "degree"` (also `B1_PARAMS`, `paletteCorrectorB1.ts:92`). Search space `SPACE = dict(nL=(3,9), nH=(3,9), cboost=(1.0,1.6), lam=(0,40), passes=(1,4), cap=(12,30), order=("area","degree"))` (`b1.py:5`).
Constraint constants (`eval_v2/constraints.py:6`): `DL = 0.25` (Oklab L cap), `HUE = 90.0` deg, `VEG_HUE = (85.0, 175.0)`, `LIGHT_HUE = 10.0`, `VEG_KEEP = 5.0`, `GREY_C = 0.08`, `HUELESS = 0.02`.
Targets: `PAIR_TYP = 10.0`, `T_MAIN = 12.0` (`metrics2.py:8`).

## Complexity / runtime (recorded)
B1 0.08 s per cell (Track S mean), MO10 0.25 s, Kuhn 0.02 s (PR section 4; `docs/final_eval_v3/data/conf_conditions.csv`). Real WebGL B1 solve time 83 ms vs Enhanced 373 ms (FE section b.7). Python offline p95 0.090 s per cell (T10, FE section c).

## Dependencies
numpy, colour-science (offline); `eval_v2/colours` (`de00`, Oklab); `eval_v2/observers2.py`.

## Tests
`viewer/src/live/paletteCorrectorB1.test.ts`, `b1Engine.test.ts`, `b1Eval.test.ts`, `b1Protection.test.ts` (vitest); `eval_v2/tests/` (4 files, 20/20 pass, FE row 1.2); `eval_v2/b1_parity.py` regenerates parity fixtures deterministically (two runs byte-identical). `docs/final_eval_v3/code/test_v3.py` (4 passed), `test_v32.py` (5), `test_v33.py` (4) (PG).

## Known limitations
- Parameters were tuned on DEV scenes (M1, deutan/protan 0.5 and 0.7) in v2 on MISALIGNED masks (D27): "B1 parameters may not be optimal" (CN section 4). NOT-RESCORED.
- B1 optimises under M1, a simulator inside the legacy headline R_all (D5 in `docs/final_eval_v3/DEVIATIONS.md`).
- B1 gives no correction at protan 0.5 in the real-WebGL harness (FE section b.7: B1 per triple 0 for city and road protan 0.5).
- No B1 component improves R_all (PR section 2); displacement cost trades separation for preservation (CN section 4).
- TS port vs fresh Python reference: 4 of 53 parity checks fail; committed fixtures stale (FE section b.7).
- Budget-matched random search is "not worse than B1" in v3 (+0.021 [+0.002, +0.055], Holm .12, EXPLORATORY-V3.1, NOT-RESCORED); rescored v3_2: B1 beats time-matched random search by R_cc +0.129 [0.035, 0.205] (CN).

## Results in the paper that depend on it
Every result in 07 and 08 (B1 rows), 06 (old-vs-rescored), 10 (rendered B1), `12` (N1-N3).


<!-- ===== 03_components/b3_b6_variants.md ===== -->

# Component: B3 and B6 variants (and B2, B4, B7 siblings)
Files: `eval_v2/methods/b3.py`, `b6.py`, `b2.py`, `b4.py`, `b7.py`, shared `optim.py`, `common.py`. Parameters: `eval_v2/results/best_params.json`.

## Purpose
B3 = evolutionary search (CMA-ES, package `cma`: `eval_v2/methods/b3.py:6` calls `solve_cma`, `eval_v2/methods/optim.py:30-35`) over the same objective as B2 (B2 is the L-BFGS-B method, `optim.py:27-29`); `pareto()` returns the non-dominated set per cell over scalarisation weights (separation vs fidelity) (`b3.py:1`). B6 = "hybrid: B1 maximin assignment as initialisation, then B2 L-BFGS-B refinement started from the B1 solution" (`b6.py:1`).

## Inputs and outputs
Same as B1: `run(view, obs, params)` returning per-object colours in linear sRGB (module convention, `methods/__init__.py`). The B2/B3/B4 objective terms are in `methods/optim.py` (not read in detail in this build: NOT CONFIRMED FROM CODE beyond the docstrings and parameter names).

## Algorithm
- B3: CMA-ES with population `pop`, step `sigma`, `iters` generations, box constraint `box`, fidelity weight `lam_f`, relationship weight `lam_r`, margin `margin` (`b3.py:4` sample ranges).
- B6: B1 maximin (parameters nL, nH, cboost, lam, passes, cap, order as B1) -> L-BFGS-B refinement with `lam_f`, `lam_r`, `box`, `iters`, `margin`.
- Call chain from the row label to the optimiser (read in this build): result rows labelled `B3` and `B6` are produced in `docs/final_eval_v3/code/run_v3x.py:64-65` and `docs/final_eval_v3/v3_2/code/run_v32.py:75-76`: `importlib.import_module(f"methods.{nm.lower()}")` then `mod.run(view, M1, params[nm])`, with `params = RE.load_best()` (`eval_v2/run_eval.py:14`, reads `best_params.json`). `methods.b3.run` (`b3.py:6`) calls `solve_cma` = `cma.CMAEvolutionStrategy` (`optim.py:31,33`): **B3 = CMA-ES**. `methods.b6.run` (`b6.py:7-9`) runs `b1.run` for initialisation then `solve_lbfgs` = `scipy.optimize.minimize(method="L-BFGS-B")` (`optim.py:29`): **B6 = B1 + L-BFGS-B**. Earlier result documents that call the B3 rows "L-BFGS B3" use a wrong name; see `15_appendices/consistency_items.md` item 15.

## Key parameters (frozen, `eval_v2/results/best_params.json`)
| method | parameters |
|---|---|
| B3 | `lam_f 0.24039158640103955, lam_r 0.47466939881058834, box 0.33335131519730393, iters 20, pop 10, sigma 0.0418381624435614, margin 2.1611471036488963` |
| B6 | `nL 5, nH 9, cboost 1.3157442801375459, lam 28.878557608368194, passes 2, cap 20.717942830043146, order "degree", lam_f 0.5779940618981482, lam_r 1.3218157850569856, box 0.3337227156228553, iters 36, margin 2.97539011071388` |
| B2 | `lam_f 0.9648197532137298, lam_r 0.9323016720826667, box 0.15386327378189166, iters 48, margin 2.9024817950530606` |
| B4 | `lam_f 0.007852614137008398, lam_r 0.34601702378024973, box 0.1246851164617735, iters 55, margin 0.32238122118528956, typ_min 13.764638813114452` |
Note on naming: PREREG_V2 describes "B1..B8 as listed in the task"; B5 and B8 have no method files (FE section 11: "Cannot run").

## Complexity / runtime
B3 / B6 per-call runtime: not found separately. v3 reports dE00 moved from original: B3 13.4, B6 9.4 (PR section 3 V4; v3, misaligned masks).

## Tests
Same harness tests as B1 (`eval_v2/tests/`, 20/20 pass; `test_v3.py`, `test_v32.py`, `test_v33.py`). No dedicated B3/B6 unit tests identified in this build.

## Known limitations
- Frozen parameters were tuned in v2 on misaligned masks (D27), not rescored.
- B6 "nearly dominates" B1 on the Pareto front in the original data (RV R2); N2 table shows B6 also on the front (NC).
- Under the held-out Brettel simulator the CMA-ES B3 arm is worse than B1 (-0.064 [-0.098, -0.032], Holm .0003, v3, EXPLORATORY-V3.1, NOT-RESCORED) and B6 equal (-0.031 [-0.064, +0.003]) (PR section 2).

## Results in the paper that depend on it (rescored, EXPLORATORY-RESCORED; protan+deutan, held-out, v3_2; CN section 3, RR)
| method | R_cc | composite | Kendall | SSIM | source |
|---|---|---|---|---|---|
| B3 | 0.820 [0.735, 0.891] | 0.460 [0.279, 0.679] | 0.532 | 0.960 | FM 5a/5b; RR; `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| B6 | 0.848 [0.763, 0.916] | 0.568 [0.453, 0.684] | 0.548 | 0.971 | same |
Old values (CONFIRMATORY-ON-MISALIGNED-MASKS): B3 R_cc 0.872 (CI [0.68, 0.96]), composite 0.471, Kendall 0.532, SSIM 0.963; B6 R_cc 0.930 (CI [0.82, 0.98]), composite 0.701, Kendall 0.649, SSIM 0.981 (CC; RR). See 07.


<!-- ===== 03_components/calibration.md ===== -->

# Component: calibration (`calibration/`)

## Purpose
Estimate an observer profile from a short interactive session: a particle-filter posterior over observer parameters with maximum-expected-information-gain (EIG) stimulus selection, QUEST+ style: EIG = H(E[p(resp)]) - E[H(p(resp))] over the posterior; deterministic given (seed, history) (`calibration/bayes.py:1-3`).

## Inputs and outputs
- Observer parameter vector theta = (w[3] type mixture over protan/deutan/tritan on the simplex, severity s, log k, rho, bg_gain); perceived colour = (sum_i w_i M_i(s)) rgb with Machado matrices on linear sRGB (`calibration/model.py:3-6`). `PARAMS = ("e_protan","e_deutan","e_tritan","severity","k","s_L","s_C","bg_gain")` (`model.py:25`).
- Response models: modes `MODES = ("same_different", "slider")` (`bayes.py:9`); ratings `RATINGS = [0, .25, .5, .75, 1]`, bin edges `[.125, .375, .625, .875]` (`model.py:20-21`).
- `Calibrator` (`bayes.py:24`), `Session` (`session.py:33`, next stimulus, answer, stop rule, replay from stored trials), `CalibConfig` (`session.py:11`).
- Stimulus pool: colour pairs along cone-confusion lines (protan = L, deutan = M, tritan = S) plus a lightness axis, linear sRGB (`stimuli.py:1-4`).

## Algorithm as implemented
Particle posterior; for each candidate stimulus compute EIG from the predicted response distribution; present the max-EIG stimulus; update weights from the response; stop by the session stop rule (`session.py`). Stop-rule thresholds and resampling details: not read in this build (NOT CONFIRMED FROM CODE).

## Key parameters
| name | value | file:line |
|---|---|---|
| MAP_DELTAS | geomspace(0.02, 1.0, 24) | `calibration/bayes.py:10` |
| stimulus base luminance LEVELS_Y | (0.08, 0.2, 0.4, 0.7) | `calibration/stimuli.py:11` |
| DELTAS (relative modulation) | (0.04, 0.07, 0.12, 0.2, 0.33, 0.55) | `calibration/stimuli.py:13` |
| SIZES (deg) | (0.5, 2.0, 6.0) | `calibration/stimuli.py:14` |
| BGS (background rel. luminance) | (0.02, 0.2, 0.6) | `calibration/stimuli.py:15` |
| BG_RANGE | (0.05, 0.6) | `calibration/model.py:23` |
| REF_COMBO | 2 deg on 0.2 background | `calibration/stimuli.py:17` |
The note shown to users: "Accessibility parameters estimated from your answers; not a medical diagnosis." (`core/server.py:279`).

## Complexity / runtime
NOT FOUND.

## Tests
`tests/test_calibration.py` (18 test functions), `viewer/src/calibLib.test.ts` (7), `tests/test_manual_profile.py` (6). Definition counts at build time.

## Known limitations
- The calibration does not recover observer type: kind accuracy 0.46 (EIG) vs 0.43 (random), Holm .92 (v3 bench, CONFIRMATORY-VALID; PR section 2). Other runs: `15_appendices/consistency_items.md` item 5.
- Simulation only; no humans.

## Results in the paper that depend on it
- v3 bench, 12 seeds, CONFIRMATORY-VALID: posterior width EIG vs random -0.12 [-0.13, -0.11] Holm .004; kind accuracy not improved (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`).
See `09_results_other_components.md`.


<!-- ===== 03_components/integrity_guard.md ===== -->

# Component: integrity guard (`viewer/src/live/b1Protection.ts`, `tier1.ts`, `webglStress.ts`)

## Purpose
Protection policy of the B1 variant (docs/PHASE3D_PROTECTION_POLICY_REPORT.md): refuse or roll back a correction when (a) a Tier-1 object's own material changed or its rendered colour moved because of it ("tier1"), or (b) an overridden object's rendered colour is not the colour its own material change predicts, i.e. a wrong draw or wrong mapping ("integrity") (`b1Protection.ts:1-6`). B1's objective has no never-worse rule over every measured pair, so a lower separation of some pair never triggers rollback by itself (`b1Protection.ts:3-5`).

## Inputs and outputs
- `predictedAfter(before, original, shown)`: per channel `before * (shown/original)` where `original > 1e-3`, else additive; clamped to [0, 1] (`:18-20`).
- `bracketAfter(before, original, shown, after)`: Phase 3F physical bracket. A real draw is `rendered = albedo*D + S` (D light, S >= 0 reflection/emission/see-through, same in both draws); with r = a'/a, `after = before*r - S*(r-1)`, so `after` lies between `before` and `before*r`. A channel whose original albedo is ~0 has bound `[before, 1]` (`:21-37`). Replaces the point predictor that over-reported for glossy and dark-albedo objects.
- `integrityAudit(...)` (`:44`): `de` = dE00 of the rendered colour to the bracket (0 = inside; what the decision uses); `dePoint` = dE00 to the old point prediction (diagnostic only) (`:39,59`).
- `renderIntegrity`, `tier1Violations`, `b1Violations(audit, failures) -> Map<string, "tier1"|"integrity">` (`:67-78`).

## Algorithm
An object fails integrity when the dE00 of its rendered `after` colour to the bracket exceeds `INTEGRITY_DE`; judged only if the eroded mask has at least `INTEGRITY_MIN_PX` pixels. The engine acts on failures by rollback/hold (engine apply / rollback / hold machinery, `paletteCorrectorB1.ts:7`).

## Key parameters
| name | value | file:line |
|---|---|---|
| INTEGRITY_DE | 6 (dE00; "A priori, not tuned") | `viewer/src/live/b1Protection.ts:12` |
| INTEGRITY_MIN_PX | = THIN_PX of the Tier-1 audit | `b1Protection.ts:14` |
Comment records the evidence behind the choice: the old point predictor reached 13 dE for glossy/dark-albedo objects and injected faults reached 16-34 dE in Phase 3E real WebGL (`b1Protection.ts:11`).

## Complexity / runtime
NOT FOUND.

## Tests
`viewer/src/live/b1Protection.test.ts`, `integrityAudit.test.ts` (includes a "KNOWN LIMITATION" test recording current behaviour of the unchanged point predictor, `:2`), `integrityReal.test.ts`, `tier1.test.ts`, `tier1Lock.test.ts`. Counts not tallied in this build. The audit tests are explicitly "not real-WebGL evidence" (`integrityAudit.test.ts:2`).

## Known limitations (measured)
- Does not detect a missing correction: authored-fault catch 0 of 9 cells, Wilson [0.000, 0.299]; 18 of 18 victims remained drawn (PR section 6, UNAFFECTED-BY-ID-BUG). Interpretation in the source, "not proven": reverting to the authored colour is a legal colour, and the guard flags only corrections whose simulated distance from the original exceeds the threshold.
- Catch-rate intervals wide (9 eligible cells; 6 of 15 cells had no eligible victim).
- Harness-side `integrity_over` metric is the legacy point predictor and still flags objects above 6 dE in some B1 cells (v3: 15 of 72 cell-repeats, max 12.2; final_eval: 4 B1 cells, max 15.5) while the engine's bracket guard refused none (PR section 6; FE section b.7).

## Results in the paper that depend on it (UNAFFECTED-BY-ID-BUG; PR section 6; WebGL v3 campaign, 8 scenes x 3 observers x 3 repeats)
- False refusals: 0 of 72 cell-repeats, Wilson 95% [0.000, 0.051]; 0 of 48 where B1 actually overrode objects, [0.000, 0.074].
- Swap fault caught: 8 of 9 cells [0.565, 0.980]; victims no longer drawn 17 of 18 [0.742, 0.990].
- Authored fault caught: 0 of 9 [0.000, 0.299]; 18 of 18 victims remained drawn.
Full table in `10_results_system_rendering.md`.


<!-- ===== 03_components/learned_onnx.md ===== -->

# Component: learned ONNX allocator tier (`core/allocator/onnx_tier.py`, `core/learned/`, `core/allocator/learned.onnx`)

## Purpose
Tier 2 of the allocator: one ONNX Runtime forward pass predicts the whole corrected palette, conditioned on the scene and observer features; the result is checked and, on failure, repaired or replaced by a fallback tier (`onnx_tier.py:1`; SPEC 5.6 deployment).

## Inputs and outputs
- `OnnxTier(path=DEFAULT_MODEL, fallback=None, z=None, threads=1, verify=True, ...)` (`onnx_tier.py:23-26`); `DEFAULT_MODEL = core/allocator/learned.onnx` (`:19`, git-ignored; its presence is checked by the core-hash test, FE section b "Stage 1").
- `infer(inp: dict) -> ndarray` (`:49`), `predict(pb)` (`:55`), `check(pb, P, Q, groups)` (`:62`), `repair(pb, Q, hit, deadline)` (`:83`), `run(...)` (`:88`), `fallback_rate` (`:43`), `stats` (`:46`), `load_learned_tier` (`:117`).
- Features/embedding: `core/learned/features.py`, `core/learned/embed.py`. Metrics file: `core/allocator/learned.metrics.json`.

## Algorithm as implemented
Predict -> `check` (constraint verification) -> `repair` the violating groups -> `fallback` tier for failures; fallback rate counted (`onnx_tier.py:43-117`). Internals of `check`/`repair` not read line by line in this build (NOT CONFIRMED FROM CODE beyond signatures and docstring).

## Key parameters
`threads=1`, `verify=True` (defaults, `onnx_tier.py:26`). Model size 1.19 MB, 163k parameters (FE section a row 4b; source `bench.learned_report`, log `docs/final_eval/logs/learned_report.log`).

## Complexity / runtime (recorded)
ORT 2.4-2.7 ms vs about 1017 ms for the exact solver (about 400x) (FE section a row 4b).

## Tests
`tests/test_learning.py` (11 test functions, shared); `tests/test_sceneact_load.py` is a different model (SceneAct). Definition counts at build time.

## Known limitations
- Small-n: scale "small", 80 samples per split (FE section b.4).
- Relative optimality gap 0.155 (train), 0.097 (held-out observers), 0.054 (held-out scenes); `tier rel` goes negative on held-out splits, "meaning the deployed tier beats the exact reference there, from the verification step" (FE section b.4; the sentence is truncated in my copy, see `docs/final_eval/FINAL_EVAL_REPORT.md`).
- Fallback rate 0.00-0.06; violations 0 (FE).

## Results in the paper that depend on it (EXPLORATORY, FE row 4b)
Gap 0.05-0.26, ORT 2.4-2.7 ms vs ~1017 ms exact, fallback 0-6%, violations 0, 1.19 MB, 163k params; verdict in source: SUPPORTED (small-n). Data: `paper/data/final_eval__data__learned__*` NOT copied (the `learned/` folder was excluded from the data copy; source `docs/final_eval/data/learned/`). See `09_results_other_components.md`.


<!-- ===== 03_components/lighting.md ===== -->

# Component: lighting (`core/lighting/`)

## Purpose
Predict the colour a surface appears with under the scene lighting: spherical-harmonic (SH, bands L0-L2) irradiance by surface normal, optional shadow visibility, chromatic adaptation (CAT16), emission added separately (`core/lighting/lit.py:1`, `sh.py:1`).

## Inputs and outputs
- `sh.irradiance(coeffs, n)`: coeffs (9, 3) radiance coefficients, `n` unit normals; returns diffuse irradiance (`sh.py:25`). `sh.project(radiance_fn, n=2048)` projects a radiance function on a Fibonacci sphere (`sh.py:46-53`); `delta_coeffs`, `uniform_coeffs` for point/uniform lights (`sh.py:33,39`).
- `LightField.from_lighting(L)` from the protocol lighting message; `.irradiance(n, p, vis)`, `.dominant_sh(p)`, `.white_rgb()`, `.white_xyz()` (`field.py:26-76`).
- `lit_color(albedo, emissive, E, exposure)` -> lit colour; `rung_colors(field, objs, rung)` returns colours for ablation rungs (`lit.py:21,30`); `shadow_state(vis)` (`lit.py:9`).

## Algorithm as implemented
1. Band index `BAND = [0,1,1,1,2,2,2,2,2]`; band weights `A_L = [1, 2/3, 1/4][BAND]` (`sh.py:6-7`), i.e. the standard cosine-lobe convolution weights.
2. Irradiance E(n) = sum over 9 coefficients of `A_L * c_lm * Y_lm(n)` (`sh.py:25`).
3. Reflected colour = albedo * E; emissive added separately (`lit.py:16-21`).
4. Ablation ladder used by the K3 bench: `albedo` -> `sh2` -> `sh2_shadow` -> `sh2_cat16` -> `sh2_full` (`lit.py:30`; rung names from PREREG_V3 section 5.2).
Exact CAT16 and shadow-classification code paths in `lit.py:48-58`: not read in detail in this build (NOT CONFIRMED FROM CODE beyond signatures).

## Key parameters
| name | value | file:line |
|---|---|---|
| SH band index | [0,1,1,1,2,2,2,2,2] | `core/lighting/sh.py:6` |
| band weights A_L | [1, 2/3, 1/4] | `core/lighting/sh.py:7` |
| Fibonacci sphere samples | 2048 | `core/lighting/sh.py:46,53` |
| CAT16 degree | `cat16_degree(L_A, F=1.0)` | `core/perception/color.py:70` |

## Complexity / runtime
NOT FOUND.

## Dependencies
`core/perception/color.py` (CAT16, XYZ), protocol lighting model.

## Tests
`tests/test_lighting.py` (12 test functions), `tests/test_k3_bench.py` (6). Counts = definitions at build time.

## Known limitations
- Synthetic lighting only; real-illuminant re-render not run (PREREG_V3 section 9; FE section 11: "Illuminant re-renders: Not run").
- Shadows: no effect (see below).

## Results in the paper that depend on it (copied; source in parentheses; all bench-based, CONFIRMATORY-VALID per FM 5e, bench reads no `ids.npy`, not independently verified)
- K3 lighting F1, 12 seeds 31001-31012: SH-L2 vs albedo +0.105 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099] Holm .003; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] Holm .003 (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`).
See `09_results_other_components.md`.


<!-- ===== 03_components/pagp.md ===== -->

# Component: PAGP (parallel CIEDE2000 colour-difference kernel benchmark)
Files: `native/` (`src/kernel.cpp`, `kernel_neon.cpp`, `kernel_omp.cpp`, `kernel_hybrid.cpp`, `metal_backend.mm`, `metal/kernel.metal`, `harness.py`, `verify.py`, `tolerances.py`, `workloads.py`), `bench/pagp_cpu.py`, `bench/pagp_gpu.py`, `bench/pagp_report.py`, `viewer/src/pagp/`, `docs/PAGP.md`. Standalone: "not connected to the live solver" (`docs/PAGP.md:1`).

## Purpose
One CIEDE2000 pair-distance kernel (C++) implemented as: sequential (`seq`, `seq-novec`), NEON, OpenMP (static/guided, 1-10 threads), Metal GPU, and a hybrid CPU+GPU split; used to measure speedup, scaling and correctness (`docs/PAGP.md:2`).

## Inputs and outputs
Input: a workload of colour pairs (Lab or derived from scenes; seeded workloads in `native/workloads.py`, e.g. `night_all` 3.83 M distances, `syn_large` 4.13 M, `day150_all` 386k, `fog_all` 355k, `day_b6` 3852, `day150_b12` 7704). Output: array of dE00 per pair; timings (median, p50/p95/p99) per configuration.

## Algorithm / measurement protocol (as implemented and as pre-registered)
1. Correctness gate before timing: `python -m native.verify`: CPU bit-identical to sequential; GPU/hybrid within tolerances `dE00 1e-9, near-neutral 1e-5, Lab 1e-10` (`docs/PAGP.md` release validation; `native/tolerances.py`).
2. Timing: interleaved runs in a seeded random order over rounds (D7 in `docs/final_eval_v3/DEVIATIONS.md`) instead of a 60 s cool-down between configurations; `bench/pagp_cpu.py:28-31`: `SEED = 20261129`, `ROUNDS = 3` (overridden at run time to 5 CPU, 7 GPU in v3; D7), `SIZES = {"small": (50, 300), "medium": (3, 20), "large": (2, 7)}` (warm-up, measured calls per process). Forced-parallel configs for small workloads: `omp4-forced`, `omp10-forced` (`pagp_cpu.py:42`).
3. `pmset -g therm` logged before and after; 1-minute load average logged per round (D7, D9).
4. Hybrid policy chosen on the tuning set only and evaluated on held-out workloads (PR section 5): v3 run, hybrid-75, threshold 24514 distances, fraction 0.75 (`docs/final_eval_v3/data/pagp_gpu_v3/20261205-183839/policy.json`). Policies tuned in other runs: `15_appendices/consistency_items.md` item 17.

## Key parameters
| name | value | file:line |
|---|---|---|
| SEED | 20261129 | `bench/pagp_cpu.py:28` |
| ROUNDS (repo default) | 3 (v3 run: 5 CPU / 7 GPU, D7) | `bench/pagp_cpu.py:29` |
| SIZES | small (50, 300), medium (3, 20), large (2, 7) | `bench/pagp_cpu.py:30` |
| tolerances | dE00 1e-9, near-neutral 1e-5, Lab 1e-10 | `docs/PAGP.md` |
| min samples (v3) | >= 35 per large config | PR section 5 |

## Complexity / runtime (recorded)
151.743 ns per distance sequential (night_all); sequential p50 580928.084 us [580330.625, 583345.875] on night_all (PR section 5). Strong scaling, weak scaling, latency tails: `11_results_pagp.md`.

## Dependencies
C++17 compiler, OpenMP, Metal (macOS), numpy; Python reference implementation as second baseline.

## Tests
`tests/test_pagp_kernel.py` (13 test functions), `test_pagp_parallel.py` (9), `test_pagp_gpu.py` (17), `test_pagp_gpu_bench.py` (3), `test_pagp_bench.py` (3), `test_pagp_live.py` (19), `test_pagp_dashboard.py` (12); `viewer/src/pagp/pagp.test.tsx`, `frames.test.ts`, `settle.test.ts`, `live.test.tsx`. Definition counts at build time. `native.verify`: PASS, 294 runs (FE row 10a; `docs/final_eval/data/pagp_verify_report.csv`).

## Known limitations
- One machine (MacBook Air M1, fanless), one OS; no hardware counters; idle criterion (1-min load < 1.5) NOT met in any run (D9, D16 in D3 file; load 1.9-5.5 in v3, 2.69-4.27 in v3_2); V4 re-run NOT done (load 8.49 50.40 84.26, D33).
- Compute-bound claim rests on a probe with no hardware counters; the memory ceiling used (5.6 GB/s single-thread numpy copy) is itself weak (RV R8).
- The explanation of sub-linear scaling beyond 4 threads (4P+4E cores) is not tested (PR section 5).

## Results that depend on it
All of `11_results_pagp.md`. No perceptual result depends on PAGP.


<!-- ===== 03_components/perception.md ===== -->

# Component: perception (`core/perception/`)

## Purpose
Simulate colour-vision deficiency (CVD) on linear sRGB, convert colours to perceptual spaces, and give pair distances D(i,j) = dE(CVD(Ci), CVD(Cj)) used by the solver, the confusion graph, and the lighting model (`core/perception/distance.py:1`).

## Inputs and outputs
- `machado(rgb_lin, kind, severity=1.0, clip=True)`: `rgb_lin` array (..., 3) float, linear sRGB; `kind` in {protan, deutan, tritan}; `severity` float in [0, 1]; returns array same shape (`cvd.py:29`).
- `vienot(rgb_lin, kind, clip=True)` (`cvd.py:53`), `brettel(rgb_lin, kind, clip=True)` (`cvd.py:97`), `simulate(rgb_lin, model, kind, severity)` dispatcher (`cvd.py:109`).
- `ciede2000(lab1, lab2, kL, kC, kH)` (`color.py:102`), `xyz_to_cam16ucs` (`color.py:141`), `cam16ucs_distance` (`color.py:178`), `cat16_adapt` (`color.py:75`), `linear_to_lab` (`color.py:98`).
- `pair_distance(ci, cj, space="de2000", **kw)`, `pair_matrix(colors, ...)` (`distance.py:35`, `:39`).

## Algorithm as implemented
1. Machado 2009: `machado_matrix` takes the published matrices at severity steps of 0.1 (table `core/perception/_machado_table.py`) and interpolates linearly: `x = severity*10; i = min(floor(x), 9); f = x - i; M = (1-f)*tab[i] + f*tab[i+1]` (`cvd.py:18-26`). Applied as a 3x3 on linear RGB.
2. Viénot 1999: RGB-to-LMS matrix `VIENOT_RGB2LMS` (rows `[17.8824, 43.5161, 4.11935]`, `[3.45565, 27.1554, 3.86714]`, `[0.0299566, 0.184309, 1.46709]`, `cvd.py:36-38`); missing-cone row `VIENOT_COEF` protan `(0, [0, 2.02344, -2.52581])`, deutan `(1, [0.494207, 0, 1.24827])`, tritan `(2, [-0.395913, 0.801109, 0])` (`cvd.py:38-42`); matrix = `inv(RGB2LMS) @ S @ RGB2LMS` (`cvd.py:45-50`).
3. Brettel 1997: anchors `_ANCHORS` protan/deutan (475, 575) nm, tritan (485, 660) nm (`cvd.py:58`); two half-plane projection in LMS (`_brettel_params` `cvd.py:69`, `brettel_matrices` `:84`).
4. Distances: CIEDE2000 default; CAM16-UCS available (`color.py:138` `SURROUND = {"average": (1.0, 0.69, 1.0), "dim": (0.9, 0.59, 0.9), "dark": (0.8, 0.525, 0.8)}`).
5. Evaluation-side simulators are separate Python code (not this module): M1/M2/M3 in `eval_v2/observers2.py`, S_BRE/S_VIE/S_MAC in `docs/final_eval_v3/code/sims_v3.py`; see `04_methodology/observers_simulators.md`.

## Key parameters and constants
| name | value | file:line |
|---|---|---|
| Viénot copunctal rows | see algorithm 2 | `core/perception/cvd.py:38-42` |
| Brettel anchors (nm) | 475/575, 485/660 | `core/perception/cvd.py:58` |
| CAM16 surround | average (1.0, 0.69, 1.0) | `core/perception/color.py:138` |
| Machado severity grid | 0.1 steps, linear interpolation | `core/perception/cvd.py:18-26` |

## Complexity / runtime
NOT FOUND for the module in isolation. The PAGP kernel (`11_results_pagp.md`) times the CIEDE2000 pair-distance workload: about 152 ns per distance sequential (PR section 5).

## Dependencies
numpy; `core/perception/_machado_table.py`; colour-science only in evaluation code, not here.

## Tests covering it
`tests/test_perception.py` (15 test functions), `tests/test_sharma_ciede2000.py` (1), `tests/test_cvd_correction.py` (4), `viewer/src/cvd.test.ts` (4), `viewer/src/sharma.test.ts` (1), `viewer/src/machadoIndependent.test.ts` (1). Counts are `grep` counts of test definitions at build time, not pass counts. Full-suite result (FE section a): pytest 752 pass, 1 fail (`test_clip_compat`, unrelated), 2 skip, 1 xfail; vitest 714 pass, 8 skip, 0 fail.

## Known limitations
- No ground truth against physiological data exists (FE section b.1).
- Viénot constants and copunctal points could not be verified against the paper (RV R5).
- Tritan: Viénot-style tritan row is "an approximation", not a published tritan model (`eval_v2/observers2.py:1-3`).
- CIEDE2000 vs CAM16-UCS disagree on 0.4% of pair decisions (v3 bench, CONFIRMATORY-VALID, PR section 2); other runs: `15_appendices/consistency_items.md` item 18.

## Results in the paper that depend on it
All separation results (07, 08) if the evaluation-side M1 shares Machado with this module (M1 is "the corrector's own simulator", PR section 8); CAM16 vs dE2000 disagreement (09).


<!-- ===== 03_components/play_physics.md ===== -->

# Component: play mode and physics (`adapters/threejs/physics.ts`, `adapters/threejs/play/`, `viewer/src/play/`)

## Purpose
Rapier3D physics for the Three.js adapter (SPEC 6): fixed timestep with accumulator, contact/sensor events converted to `PhysEvent`; play mode with player movement, missions and per-scene actions (`physics.ts:1-2`). Engine code lives only in `adapters/` (core never imports an engine, CLAUDE.md rule).

## Inputs and outputs
- `initPhysics(): Promise<void>` (`physics.ts:10`), `physicsReady()` (`:14`); collision groups `G_VEH = 1, G_PED = 2, G_SENSOR = 4` (`:37`).
- Player: `spawnPlayer(g: Ground)`, `setKeys(p, k)`, `look`, `zoom`, `walkTo`, `flyTo`, `stepPlayer(p, g, dt)` (`play/movement.ts:29-52`); grounds `GROUNDS` for `"traffic" | "dashboard" | "toy"` (`:98`).
- Missions: pure scoring, "a demo task log, not a validated study" (`viewer/src/play/missions.ts:1,7` `LOG_LABEL`).
- Input helpers: keyboard/pointer, alarm beep (`viewer/src/play/input.ts:1`).

## Algorithm
Fixed timestep `DT = 1/60` with accumulator (`physics.ts:5`); no wall-clock time or `Math.random` in the physics module (`physics.ts:2`). Movement: `SPRINT = 2, TURN_RATE = 1.8, EASE = 7, PITCH_LIMIT = 1.2, ZOOM_MIN = 0.35, ZOOM_MAX = 1.3` (`movement.ts:16`). Body of `stepPlayer`: not read in detail (NOT CONFIRMED FROM CODE).

## Complexity / runtime (recorded; EXPLORATORY; smoke only)
Play entered in road, dashboard and toy; frame time p50 16.6-16.7 ms, p95 17.5 (road), 19.4 (dashboard), 19.7 (toy); max 17.8 / 20.2 / 23.1 ms; HUD present; 0 console errors (`docs/final_eval/data/play_smoke.json`; FE row 8a). Camera before/after = null in Play, so "movement not verified through the camera" (FE).

## Tests
`adapters/threejs/play/play.test.ts` (10 test definitions at build time), `viewer/src/play/play.test.ts` (5), `adapters/threejs/adapter.test.ts`, `dashboard.test.ts`, `traffic.test.ts`. Vitest covers movement, missions and physics, all passing in the final_eval run (FE section b.8).

## Known limitations
- Smoke test only; the held-out dashboard has n_critical = 0 in all 3 conditions x 8 seeds, so pair metrics are censored and task success is 1.0 for corrected and uncorrected: "no benefit demonstrable" (FE row 8b; `docs/final_eval/logs/transfer_censoring.log`).
- Traffic night and rain: 37.5% and 50% of seeds have no critical pair (FE section b.8).
- Pipeline total about 91 ms on dashboards, 139-164 ms on traffic (FE).

## Results in the paper that depend on it
Only the smoke row in `10_results_system_rendering.md`. No perceptual claim depends on play mode.


<!-- ===== 03_components/server.md ===== -->

# Component: server (`core/server.py`)

## Purpose
FastAPI service. `/correct`: Snapshot -> Overrides (real solver, signature-cached); `/observers`; dev-only `/gt` ground-truth sink (`core/server.py:1`).

## Inputs and outputs
- Request: protocol `Snapshot` (pydantic, `protocol/models`); response `Overrides`. Observer table via `observer_table()` (`server.py:56`), solver observers via `solver_observers` (`:60`).
- `signature(snap, extra)` computes a cache key; colours rounded to 3 decimals (`server.py:68`; `SAME_RGB = 1e-3` in the stabiliser).
- `Corrector(resolve_every=0, max_cache=64, robust="point", allocate=True, ...)` with `__call__(snap, observer, posterior)` (`server.py:155-209`); `StabSessions` (`:240`).
- Image buffers for `/gt`: `BUFFERS = {"instance": 4, "class": 4, "state": 4, "color": 4}` bytes/pixel; `MAX_PIXELS = 4096*4096` (`server.py:35-37`).

## Algorithm as implemented
Snapshot -> `Scene.from_snapshot` -> `solve()` (`server.py:96`) with live config `LIVE_CFG = dict(retries=1, grid=3, sweeps=1, max_iter=20)` (`:49`), optional robust mode over `POSTERIOR_M = 6` posterior samples ("latency scales ~M", `:79-80`; `ROBUST_MODES = ("point", "cvar", "worst")`), allocator on by default, product gate at the API only (`solver.md`). Cue parameters `CUE_PARAMS` (`:50`). CORS origins `DEV_ORIGINS` = localhost:5173, 127.0.0.1:5173 (`:33`).

## Key parameters
| name | value | file:line |
|---|---|---|
| LIVE_CFG | retries 1, grid 3, sweeps 1, max_iter 20 | `core/server.py:49` |
| POSTERIOR_M | 6 | `core/server.py:79-80` |
| max_cache | 64 | `core/server.py:159` |
| MAX_PIXELS | 16 777 216 | `core/server.py:35` |

## Complexity / runtime (recorded; EXPLORATORY; FE row 9; `docs/final_eval/data/server_latency.csv`)
Real HTTP to `core.server:app` (`docs/final_eval/data/server_latency.csv`). 4 objects: p50/p95 7.594/9.443 ms cold sequential, 3.997/4.816 ms warm sequential. 100 objects: 79.015/114.435 ms cold sequential (12.655 req/s), 60.100/96.324 ms warm sequential (14.935 req/s); with 4 clients 13.193 req/s, with 8 clients 13.103 req/s (p95 903.025 ms): effectively serial.

## Tests
`tests/test_server.py` (8 test functions), `tests/test_protocol.py` (12), `tests/test_profiles_list.py` (1), `tests/test_core_hash.py` (core hash freeze). Definition counts at build time.

## Known limitations
Effectively serial under concurrent load; latency measured on the M1 laptop with the load caveat of FE header (bench tail still running).

## Results in the paper that depend on it
Server latency figure and table in `10_results_system_rendering.md`; figure `figures/10_server_correct_latency_final_eval.png`.


<!-- ===== 03_components/solver.md ===== -->

# Component: solver (`core/solver/`, `core/gate.py`)

## Purpose
Palette-level correction: choose a corrected Lab colour per palette entry so that pairs that are confusable for the selected observer(s) become distinguishable, within deviation, luminance and naturalness constraints (SPEC 5.5; `core/solver/solver.py:1`). A product gate (`core/gate.py`) additionally guards safety-lamp corrections.

## Inputs and outputs
- `correct(scene: Scene, observers, cfg: SolverConfig, seed=0) -> Solution` (`solver.py:127`). `Scene.from_snapshot(snap, fov=60.0, adj_margin=0.3, far_weight=0.0, bg_lum=0.2, brand=None, ...)` builds the problem from a protocol snapshot (`problem.py:137`). `Scene.to_overrides(colors)` converts back (`problem.py:179`).
- `Solution` (dataclass, `solver.py:14`) holds the palette, objective, `n_infeasible` (`:28`).
- `de_reference(scene, observers, cfg, seed, maxiter=80, popsize=10)` = differential-evolution reference (`solver.py:159`).
- `gate_lamps(snap, ov, obs, base=None) -> (Overrides, GateReport)` (`gate.py:49`).

## Algorithm as implemented (`coordinate_descent`, `solver.py:36-73`)
1. Start from `P = pb.lab0` (original Lab palette) or a projected warm start.
2. Grid init (if no warm start): offsets `g = linspace(-1, 1, cfg.grid)` on each Lab axis (grid^3 candidates), `cfg.sweeps` sweeps over active entries; each candidate set is scored by `pb.objective` and the best is kept after `pb.project` (constraint projection).
3. Coordinate descent: loop up to `cfg.max_iter*4` times; for each active entry try six moves (+/- step on each Lab axis, step = `step * delta[e]`); accept the best if it improves the objective by more than 1e-7; if no entry improved, halve `step`; stop when `step < cfg.step_min`.
4. A deadline (`perf_counter`) is checked before every candidate batch (`_late`, `solver.py:32`), so the best feasible palette so far is returned when the budget is spent.
5. `correct()` adds retries and a verification loop (`solver.py:127-157`, `screen_check` `:76`): not read line by line in this build.
6. Gate: guarantees listed in the docstring (`gate.py:1-24`): distinguishable pairs stay distinguishable, confusing pairs never get closer, no lamp changes if no needed pair is fixed or improved by more than `MIN_GAIN`, entries tested one at a time. The gate runs only at the `/correct` API; benchmarks do not use it ("gated output must NOT be reported as independent (held-out) evidence", `gate.py:3-6`).

## Key parameters (`SolverConfig`, `core/solver/problem.py:29-47`)
| name | value | note |
|---|---|---|
| delta | 15.0 | max dE00 deviation per entry |
| delta_mem | 3.0 | tight region for memory colours (`MEMORY_CLASSES = ("sky","skin","grass","brand")`, `problem.py:11`) |
| L_range | (8.0, 95.0) | CIE L* bounds |
| cap | 2.0 | separation beyond cap*tau earns nothing |
| beta | 1.0 | soft-min sharpness |
| lam | 0.02 | naturalness penalty weight |
| grid / sweeps | 5 / 2 | coarse grid |
| step0 / step_min | 0.33 / 0.02 | CD step fraction of delta |
| max_iter / budget_ms / retries | 60 / 1500.0 / 3 | |
| n_cues | 8 | |
| risk / alpha | "softmin" / 0.25 | softmin, cvar or worst over observers (K2) |
Other: `LIT = 0.05` lamp-on emission threshold (`problem.py:13`); `SAME_LAB = 1e-2` (`solver.py:93`); `MIN_GAIN = 0.5`, `EPS = 1e-6` (`gate.py:29-30`). Live server overrides: `LIVE_CFG = dict(retries=1, grid=3, sweeps=1, max_iter=20)` (`core/server.py:49`).

## Complexity / runtime (recorded)
Fresh run, 16 held-out seeds (FE section b.3; `docs/final_eval/data/paired_holm_solver_compare.csv`): coordinate descent 310 ms, DE reference 1265 ms. Server `/correct` latency in `10_results_system_rendering.md`.

## Dependencies
`core/perception` (distance, CVD), `core/observers.py`, `protocol/models`.

## Tests
`tests/test_solver.py` (9 test functions), `tests/test_lamp_gate.py` (16), `tests/test_robust.py` (5). Definition counts at build time.

## Known limitations
- Coordinate descent is a local search; DE is nominally better but not significantly (-1.07 [-2.30, -0.15], Holm .098, PR section 2).
- Robust variants (CVaR, worst-case) were not better than point on any listed arm in the final_eval run (4 seeds, FE section c, K2).
- NSGA-II (`bench/pareto.py`) and CSP at object level: UNTESTED (NOT DONE).
- The gate's guarantees hold for the core colour model, not rendered pixels (`gate.py:23`).

## Results in the paper that depend on it (bench, CONFIRMATORY-VALID or EXPLORATORY as labelled)
- final_eval, EXPLORATORY: CD min dE00 9.16 [8.59, 9.74], success 0.98; DE 9.58, 0.98; global daltonisation 4.16, 0.27; Holm p .0012 and .0068; 16 seeds (FE section a row 3).
- v3 bench, CONFIRMATORY-VALID: CD beats none/Kuhn/daltonise on min dE00 by +4.4 to +5.8 (Holm .02-.05), 10 seeds (PR section 2).
See `09_results_other_components.md`. Note: the object-level B1/B3/B6 results in 07/08 do NOT use this solver (they use `eval_v2/methods/`), see `b1.md`.


<!-- ===== 03_components/stabiliser.md ===== -->

# Component: stabiliser (`core/stabiliser/`; viewer live path)

## Purpose
Temporal stabiliser (SPEC 5.9): wraps a per-frame solver to control flicker. Each mechanism is an independent switch so ablations are possible (`stabiliser.py:1`; `MECHANISMS = ("ema", "hysteresis", "slew", "event_driven")`, `:24`).

## Inputs and outputs
- `Stabiliser(cfg: StabConfig, verify=None)`; `step(snap, solve_fn, analyse_fn=None) -> StepResult` per frame (`stabiliser.py:93-142`); `replay(snaps, cfg, solve_fn, analyse_fn, verify)` (`:300`).
- Triggers: `TriggerDetector.detect(snap, new_pairs=()) -> list[str]`, `ORDER = ("profile_change","enter_view","collision","state_change","lighting_change","importance_jump","new_pair")` (`triggers.py:6,41-49`).
- Hysteresis: `PairHysteresis(enter, exit, dwell, hold).update(ratios, frame)`, `CueHysteresis(hold=15)` (`hysteresis.py:5,40`). Slew: `slew_limit(prev, target, max_de, iters=30)` (`slew.py:7`).

## Algorithm as implemented
1. EMA smoothing of palette colours with time constant `ema_tau`.
2. Hysteresis on confusion decisions: a pair becomes active when dE00/tau < `enter` and inactive when > `exit`, with `dwell` and `hold` frame counts.
3. Perceptual slew limiter: dE00(p(t), p(t-1)) <= `r_max` * dt per palette entry (`slew.py:1`).
4. Event-driven recompute: re-solve only on trigger events (list above) or after `max_age` frames if set.
5. `StabConfig.all_on()` = combined; `StabConfig.only(*names)` for single mechanisms (`stabiliser.py:58-62`).
Frame-by-frame detail of `step()` (`stabiliser.py:142-298`): not read line by line in this build.

## Key parameters (`StabConfig`, `core/stabiliser/stabiliser.py:39-57`)
| name | value |
|---|---|
| ema_tau | 0.25 s |
| enter / exit | 1.8 / 2.2 (dE00/tau) |
| dwell / hold / cue_hold | 8 / 8 / 15 frames |
| r_max | 60.0 dE00/s |
| compute_frames, max_age | 0, 0 (off) |
| default_dt | 1/30 |
| importance_jump, lighting_eps | 0.5, 0.05 (`triggers.py:36-38`) |
| SAME_RGB | 1e-3 (`stabiliser.py:26`) |
All mechanisms default to False (`stabiliser.py:39-43`).

## Complexity / runtime
Latency costs are recorded below (measured in benches, not per-call complexity).

## Tests
`tests/test_stabiliser.py` (17 test functions), `tests/test_stabiliser_stale.py` (3), `tests/test_hold.py` (6). Definition counts at build time.

## Known limitations
- EMA and combined lose critical success 0.10-0.13 (v3 bench, not significant after Holm, p_holm .19-.23); final_eval combined: critical-success -0.064 (raw p .028, Holm .39) at +191 ms latency (PR section 2; FE row 5a).
- Lamp-state task 2 not implemented (FE section 11).

## Results in the paper that depend on it
- v3 bench, 12 seeds, CONFIRMATORY-VALID: all stabilisers cut flicker (-23 to -50 vs none, Holm .010); event-driven keeps final critical success equal to none (+0.003) at +19 ms (PR section 2).
- final_eval, 14 seeds, EXPLORATORY: flicker none 85.3, EMA 56.6, hysteresis 70.7, slew 70.1, event-driven 59.5, combined 51.3 (-34, Holm .0096); EMA latency +215 ms with critical-success -0.077; combined +191 ms (FE section b.5; `docs/final_eval/data/paired_holm_stability_ablation.csv`).
See `09_results_other_components.md`.


<!-- ===== 03_components/viewer.md ===== -->

# Component: viewer (`viewer/`, Vite + React + Three.js)

## Purpose
In-browser application: scene loading, rendering, live correction loop, shipped corrections (Standard v2, Enhanced), the B1 port, the integrity guard, in-page WebGL evaluation harness, calibration UI, PAGP panel, play mode, study framework.

## Inputs and outputs (files read for this document: directory listing only, plus headers)
- Live correction: `viewer/src/live/` (`engine.ts`, `correction.ts`, `paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts`, `paletteCorrectorB1.ts`, `b1Protection.ts`, `webglEval.ts`, `webglStress.ts`, `tier1.ts`, `cues.ts`, `cuesV2.ts`, `rendered.ts`).
- `paletteCorrectorB1.ts`: faithful port of `eval_v2/methods/b1.py`; "The offline file is the reference; parity is tested against its outputs (`eval_v2/b1_parity.py` -> fixtures/b1, `paletteCorrectorB1.test.ts`). Pure: no scene, no renderer, no engine" (`paletteCorrectorB1.ts:1-4`). Details in `b1.md`.
- PAGP panel: `viewer/src/pagp/` (`Dashboard.tsx`, `Gpu.tsx`, `runner.ts`, `settle.ts`, `liveClient.ts`, ...). Study: `viewer/src/study/`. Play: `viewer/src/play/`.
- Evaluation hooks used by the harness: `window.__sim`, `__live`, `__svPause` (`?dev=1`) (PREREG_V2 section 1; `eval/pwlib.py:38-41`).

## Algorithm
Not summarised here: the viewer is a large TypeScript application; only the B1 and guard parts are described in `b1.md` and `integrity_guard.md`. Whole-application algorithms: NOT CONFIRMED FROM CODE in this build.

## Key constants found
`INTEGRITY_DE = 6` (`b1Protection.ts:12`); `B1_PARAMS` (`paletteCorrectorB1.ts:92`); `PAIR_TYP = 10.0, TARGET_MIN = 12.0, TARGET_MAX = 25.0, MARGIN = 1.0, T_MAIN = 12.0` (`:93`); `MIN_OBJ_PX = 30, NEAR_FRAC = 0.25` (`:228`); `DL = 0.25, HUE = 90.0, VEG_HUE = [85, 175], LIGHT_HUE = 10, VEG_KEEP = 5` (`:44`); `TIE_EPS = 1e-9` (`:150`).

## Complexity / runtime
In-page harness: 55-80 s per cell on road, 429 s per cell on built-in industrial, which did not settle (D10 in `docs/final_eval_v3/DEVIATIONS.md`). B1 solve time 83 ms vs Enhanced 373 ms (FE section b.7, real WebGL).

## Tests
vitest: 714 pass, 8 skip, 0 fail (88 files, 5 skipped) (FE row 1.3; `docs/final_eval/logs/vitest.log`). `tsc --noEmit` exit 2 on `look.test.ts(9,71)` (FE row 1.4); the later project history records a fix (D1 in D3 file; `viewer/src/live/look.test.ts` in git status as modified). No Playwright test suite exists in `viewer/` (FE row 1.5). B1 TS port vs freshly regenerated Python reference: 4 failures of 53 checks; vs committed fixtures: pass (FE row 7a).

## Known limitations
Committed B1 parity fixtures are stale relative to the regenerated Python reference (19 of 20 files differ); cause unconfirmed ("tie-flip or version drift", FE section b.7).

## Results that depend on it
Real-WebGL results (`10_results_system_rendering.md`), integrity guard, B1 parity statement.


<!-- ===== 04_methodology/baselines.md ===== -->

# 04 Methodology: baselines

Sources: `docs/final_eval_v3/code/baselines_v3.py`, `docs/final_eval_v3/RELATED_WORK.md` (RW), `docs/final_eval_v3/v3_2/R7_BASELINES.md` (R7), `PREREG_V3.md` section 4, `PREREG_V3_2.md` section 1, FM section 8.
Fidelity vocabulary is copied from the sources: reproduced / approximation / not reproduced.

| method (id in code) | fidelity | what was changed from the paper | code |
|---|---|---|---|
| Identity C0 | exact | none | `PREREG_V3.md` section 4 |
| Standard C2, Enhanced C3 | the app's shipped corrections (own code), captured from the running app | not baselines from literature | `viewer/src/live/paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts` |
| Random recolouring C6 (`C6s31001..C6s31010`, 10 seeds in v3_2/v3_3; 3 seeds in v3 and V4) | control | each object colour replaced by a random colour with Oklab L within 0.25 and chroma kept (`eval/PREREG_FROZEN.md` section 0) | `lib32.py:6` RAND |
| Kuhn 2008 (`KUHN08`) | reproduced, palette-level core | Mass-spring step reproduced: Lab, plane angles `THETA_FIG = {"protan": -11.48, "deutan": -8.11, "tritan": 46.37}` deg (`baselines_v3.py:15`), mass 1/‖q - Dq‖, complete spring graph, rest length = Lab distance, b* sign switch tau = 15, 500 iterations. The paper does not give the Verlet time step or damping: fixed once and untuned. Image quantisation and reconstruction steps (1 and 3) replaced by palette = objects | `baselines_v3.py:22` `kuhn08` |
| Machado and Oliveira 2010 (`MO10`) | reproduced at image level (partial) | Gaussian pairing, contrast-loss direction v_ab = principal eigenvector of M^T M, projection on (L*, v_ab) plane, rotation to dichromat plane, v_ab sign continuity across the six camera views in order (not video). Dichromat model only; applied unchanged for severities 0.4 and 1.0 (no severity parameter in paper) | `baselines_v3.py:41,54,56` |
| Error-shift daltonisation (`DALT_ER`) | approximation under its own name ("common daltonize, matrix not from the paper") | error = original - Viénot-simulated original, redistributed with `SHIFT = [[0,0,0],[0.7,1,0],[0.7,0,1]]` (`baselines_v3.py:63`); Fidaner et al. 2005 report does not state the transform | `baselines_v3.py:64` `dalt_er` |
| Global hue rotation (`HUEROT` = X1) | approximation, NOT Huang 2007 | rotation chosen to maximise summed simulated pair distance; written from memory in v2 | `eval_v2/baselines/x1..x6` |
| Rasche 2005, Huang 2007, Flatla and Gutwin SSMRecolor | not reproduced | no fetchable text/code (R7) | none |
| Swin 2023, InnoColor/DALT-NET, Hue4U 2025, Zhu/DaltonGAN, 2018+ methods | not reproduced | licence / weights / matrix / verification (RW R10-R13; R7) | none |
| Legacy X1-X6 (v2) | approximations written from memory, EXPLORATORY only | | `eval_v2/baselines/` |
| B1, B3, B6, RS (random search, time-matched to B1 in the same cell), B1 ablations | own methods | see `03_components/b1.md`, `b3_b6_variants.md` | `eval_v2/methods/` |
| Wrong-observer B1 | control | B1 optimised for kind WRONG[kind] (protan->deutan, deutan->protan, tritan->deutan), scored under the true observer | `PREREG_V3_3.md` section 2 |

"Published methods" in N1/N2 statements = Kuhn08, M&O10, Standard, Enhanced; `err_shift` and `hue_rot` are reference baselines, not "published" (PREREG_V3_3 section 2).
Runtime per call (single process, Track S mean): B1 0.08 s per cell, M&O10 0.25 s, Kuhn 0.02 s, random search not faster (PR section 4; `docs/final_eval_v3/data/conf_conditions.csv`).
Strength-sweep baselines (v3_2 R2): KUHN08 and MO10 alpha in {0.25, 0.5, 0.75, 1} (own CIELab interpolation between original and method colour; NOT a published naturalness parameter), KUHN08 tau in {0, 15, 30, 60} (PREREG_V3_2 section 1, 4.3).


<!-- ===== 04_methodology/cameras_tiers_constraints.md ===== -->

# 04 Methodology: cameras, Tier definitions, constraints

## Cameras
Old campaigns (v1, v2, v3, v3_2, v3_3): six fixed orbit azimuths `CAMS = [0, 60, 120, 180, 240, 300]` (`eval/capture.py:12`); orbit mode, elevation 20 deg (`elev_rad=0.349`), radius = the scene's default orbit radius `s.__r0` (`eval/pwlib.py:38-41` `set_camera`). Fixed before results; not chosen by pair counts. Deviation allowed in v2: fewer cameras if capture time forces it (logged).
V4 (geometric rule, never chosen by pair counts; `docs/final_eval_v4/code/gen_v4_scenes.py:217-224` `cameras_for`; PV4 section 1):
| camera | target (m) | azimuth | elevation | radius |
|---|---|---|---|---|
| cam0 orbit | (0, 0.8, 0) | 0 | 20 deg | 1.15 * R0 |
| cam1 eye | (0, 1.6, 0) | 0 | 2 deg | 0.75 * R0 |
| cam2 close | mean xz of box centres of Tier-1 objects with role status_indicator or wayfinding and not legend (fallback `[0, 1.0, -D/2+1.3]`), y = 1.0 | 0 | 12 deg | 0.38 * R0 |
R0 = half footprint diagonal = `hypot(18, 12)/2`. Views with < 20 confusable pairs are reported as low-information, not dropped.
VirtualCity (external): same six orbit cameras (`PREREG_V3_3_EXT.md` section 4); only camera 0 has pairs (D22).

## Tier-1 / Tier-2
- Tier-1 = safety-critical colour-coded objects whose colour must not change. Rule (the corrector's own): `isTier1 = o.lamp || o.role === "status_indicator" || o.role === "wayfinding" || EMERGENCY.test(o.cls ?? "")` (`viewer/src/live/paletteCorrectorEnhanced.ts:25`); eval-side Python port in `eval/objects.py`; disagreements logged to `eval_v2/results/tier1_mismatch.csv` (PREREG_V2 section 1). EMERGENCY pattern text not read in this build (v1: emergency|sign|signal|traffic light|brake..., from `eval/PREREG_FROZEN.md` section 3).
- Tier-2 = all other (movable) objects.
- "Tier-1 changed" per cell: `exact` mode: count of visible Tier-1 objects with `max|medD - medA| > 1e-6` (`eval_v2/metrics2.py:85`; `constraints.py:43` tol 1e-6); pixel mode with purity gate and dE00 > 1.0 (`metrics2.py:86`; PREREG_V2 section 3).
- VirtualCity: every mesh labelled `{"class":"uncertain","role":"neutral"}` by rule (PREREG_V3_3_EXT section 2.1), so Tier-1 is identically 0 and "not evaluated".

## Hard constraints and naturalness (`eval_v2/constraints.py:6,37-50`)
| constant | value |
|---|---|
| `DL` (Oklab lightness cap) | 0.25 |
| `HUE` (hue cap, Tier-2) | 90.0 deg |
| `VEG_HUE` | (85.0, 175.0) deg |
| `LIGHT_HUE` (sky, road, ground, building, wall, floor, platform, rail, track) | 10.0 deg |
| `VEG_KEEP` | 5.0 deg |
| `GREY_C` | 0.08 |
| `HUELESS` (chroma below which hue is undefined) | 0.02 |
Violations counted per cell (`violations()`): `tier1` (changed), `nat` ("light" class hue change >= `LIGHT_HUE`; "veg" class leaving `VEG_HUE` unless within `VEG_KEEP` of original), `cap` (lightness change > `DL`, or hue change > `HUE`, or gamut violation outside [0, 1]), `nan`. Candidate violating any hard constraint is disqualified for that cell (PREREG_V2 section 3). Naturalness class from `naturalnessOf` (`paletteCorrectorEnhanced.ts:27-32`: "veg", "light" (LIGHT_ONLY pattern or role surface_path), "free").


<!-- ===== 04_methodology/confusable_pairs.md ===== -->

# 04 Methodology: the confusable-pair definition

Sources: `eval_v2/metrics2.py:11-37` (`View`, `conf_pairs`, `pairs_with_boundary`), `eval/objects.py:59-77` (`pairs_near`), `eval_v2/PREREG_V2_FROZEN.md` section 3, `docs/final_eval_v3/PREREG_V3.md` section 2.

## Definition as implemented
A **cell** = scene x camera x observer (kind, severity); `n_pairs` = number of confusable movable pairs of that cell.
For one view (scene x camera, observer independent):
1. Visible objects: those with enough eroded pixels (>= 30) in the id buffer (`cell.vis`).
2. Candidate pairs `pairs_near(cell, frac=0.25)`: both visible and (touching in the id buffer, i.e. different ids in 4-neighbours, OR centroids within 0.25 x image diagonal) (`eval/objects.py:59-77`). `pairs_with_boundary` adds the shared-boundary pixel count (`metrics2.py:30-36`).
3. `conf_pairs(obs3)` (`metrics2.py:23-28`): with typical dE00 `typ = de00(medA[i], medA[j])` and simulated dE00 `sims` under each of the observer triple `obs3` (M1, M2, M3): keep pairs with `typ >= PAIR_TYP (10.0)` AND `sims.min(0) < T_MAIN (12.0)`, i.e. confusable under at least one model.
4. Movable pairs: drop pairs whose two members are both Tier-1 (`separability`, `metrics2.py:43`: `mv = ~(tier1[a] & tier1[b])`). Headline pair set = MOVABLE confusable pairs.
5. In v3_2 and later, held-out simulators score the same pair list (pairs are defined once, under the legacy triple M1/M2/M3, v3_2 loader convention; cells with `n_pairs == 0` are dropped from R-based aggregates (`lib32.py:14` `d[d.n_pairs > 0]`; PREREG_V3 exclusion rule 1).

## Thresholds
| quantity | value | file:line |
|---|---|---|
| PAIR_TYP | 10.0 dE00 | `eval_v2/metrics2.py:8` |
| T_MAIN | 12.0 dE00 | `eval_v2/metrics2.py:8` |
| near fraction | 0.25 x image diagonal | `eval/objects.py:59` |
| visible | >= 30 eroded px | PREREG_V2 section 3 |

## Effect of the id-flip bug (D27)
`View.ids` was vertically flipped relative to `A` in all pre-V4 offline runs, so `cell.vis`, `medA`, touching test and centroids all used the mirrored mask. Rescored runs (flipped-id loader) give more valid cells: v3_2 87 -> 139, v3_3 168 -> 216 (CN section 3). Pairs-per-view tables: `paper/data/final_eval_v4__data__analysis__pairs_per_view.csv` (V4, s01), `final_eval_v3__v3_3_ext__data__pairs_per_view.csv` (VirtualCity camera data, counts only).

## Pairs in generated scenes
Generated scenes plant confusable pairs by construction: `confusable_pair(rng, kind, veg)` returns two sRGB8 colours with typical dE00 in [12, 30] and simulated (M1, severity 0.7) dE00 < 7, up to 4000 tries (`eval_v2/scenes/gen.py:58-68`). Old generator: 5 pairs per scene, kinds `["deutan","protan","tritan","deutan","protan"]` (`gen.py:83-84`). V4 generator: 6 pairs per scene (`gen_v4_scenes.py:112`). Pairs actually counted by the metric are those detected from captured pixels, not the planted list.

## Pair counts recorded
- VirtualCity (external; counts only, no imagery): only camera 0 has confusable pairs (49-112 per observer cell); cameras 60-300 see 3-7 visible objects and 0 pairs (D22).
- V4 s01: 2 of 6 views low-information (1 and 3 pairs on cam2) (V4R section 0).
- v3 g20: 3 of 36 cells have no confusable pair; 60 of 216 cells overall in the original (misaligned) run (PR section 1 caveat 3).


<!-- ===== 04_methodology/distance_metrics.md ===== -->

# 04 Methodology: distance metrics and thresholds

Sources: `eval_v2/metrics2.py`, `eval_v2/PREREG_V2_FROZEN.md` section 3, `docs/final_eval_v3/PREREG_V3_1.md` section 2 (distance-metric arms), `docs/final_eval_v3/PREREG_V3_3.md` section 3.

## Colour distance
- Primary: CIEDE2000 (`de00`, `eval/colours.py`, imported at `eval_v2/metrics2.py:5`; core version `core/perception/color.py:102`). Object colour = per-object median over eroded pixels of the A image (`eval/objects.py`), converted to linear sRGB, then simulated; distance computed between simulated colours (`metrics2.py:39`: `sim_pair_de`).
- Alternatives: CAM16-UCS (`core/perception/color.py:141,178`; colour-science in eval) and dE76, used only as distance substitutes inside B1 (v3 cross-family arms, EXPLORATORY-V3.1; B1's dE2000-scaled parameters `cap`, `lam` were NOT rescaled, D8: "swap without retuning").
- CIEDE2000 vs CAM16-UCS disagree on 0.4% of pair decisions (v3 bench, PR section 2).

## Thresholds (each with its derivation)
| constant | value | derivation as documented | file:line |
|---|---|---|---|
| `T_MAIN` (separated) | 12.0 dE00 | "TARGET_MIN, docs/CORRECTION_V2.md" (`PREREG_V2` section 3) | `eval_v2/metrics2.py:8` |
| `PAIR_TYP` (typically distinguishable) | 10.0 dE00 | "docs/PRIORITY.md V" | `eval_v2/metrics2.py:8` |
| discrimination curve | `p = 1 - exp(-(dE00/6)^2)` | hand-set; "verify citation" | `eval_v2/metrics2.py:9` |
| visible object | >= 30 eroded pixels | PREREG_V2 section 3 | `paletteCorrectorB1.ts:228` `MIN_OBJ_PX = 30` |
| near pair | touching in id buffer OR centroid distance <= 0.25 x image diagonal | `eval/objects.py:59-77` `pairs_near(cell, frac=0.25)` | |
| purity gate (Tier-1 pixel readback) | >= 150 eroded px and A std <= 0.15 | PREREG_V2 section 1 (diagnose_h2) | `metrics2.py:19-22` |
| composite R threshold | 0.5 | "round numbers chosen after seeing g16-g21 means" (disclosed, PREREG_V3_2 section 0) | `lib32.py:19` |
| composite Kendall threshold | >= 0.5 | same | `lib32.py:19` |
| composite SSIM threshold | >= 0.95 | same | `lib32.py:19` |
| V4 Kendall / SSIM thresholds | 0.56 / 0.96 | 25th percentile of rescored v3_2 Kendall = 0.5643; 10th percentile of rescored v3_2 SSIM = 0.9699 (PV4 section 3; protan+deutan, Standard and Enhanced pooled, n = 288 cell-method rows) | `docs/final_eval_v4/PREREG_V4.md` |
| V4 separation threshold | R_cc >= 0.5 (halfway between random and perfect) | PV4 section 3 | |
| V4 delta_sup | 0.05 | superiority margin | PV4 section 3 |
| V4 non-inferiority margin | 0.15 | | PV4 section 3 |
| Task A merge threshold | 12 dE00 | project constant `T_MAIN`; first attempt (max normal-vision ARI) gave TAU 2 / 4 and could not discriminate (D29) | `docs/final_eval_v4/DEVIATIONS.md` D29 |

## Metrics computed per cell (`eval_v2/metrics2.py:88-97` `cell_scores`)
`R_<model>` fraction of confusable pairs with simulated dE00 >= T_MAIN under each model (`:47`); `R_all` fraction separated under all three (`:48`); `R_any`; `min_de_all`; `gain_<model>`, `de_<model>`, `disc_<model>`; relationship metrics `spearman_sub`, `kendall_sub`, `stress_sub`, `nn_rank_sub` (`:52-67`); `viol_nat`, `viol_cap`, `viol_nan` (`constraints.py:37-50`); `tier1_changed`, `tier1_n`, `tier1_share` (`:83-87`); `F` = SSIM (`:77-79`); `J_all` composite (`:81`). Formulas: `metrics.md`.


<!-- ===== 04_methodology/metrics.md ===== -->

# 04 Methodology: metrics (exact formulas)

Sources: `eval_v2/metrics2.py` (M2F), `docs/final_eval_v3/v3_2/code/lib32.py` (L32), `docs/final_eval_v3/v3_2/PREREG_V3_2.md` section 2 (PV32), `docs/final_eval_v3/v3_3/PREREG_V3_3.md` section 3 (PV33), `docs/final_eval_v4/PREREG_V4.md` section 3 (PV4). Per cell = scene x camera x kind x severity; P = movable confusable pairs of the cell (`confusable_pairs.md`). All simulated observers; T = `T_MAIN` = 12 dE00.

## Separation R
- Per simulator s: `d_s(pair) = dE00(sim_s(colour_i), sim_s(colour_j))` using the corrected per-object colours `medD`; `R_s = mean(d_s >= 12)` over P (M2F:46-47). `R_all = mean(all three simulators >= 12)` (M2F:48, legacy). `R_any`, `min_de_all` = mean over pairs of min over simulators.
- Held-out R_HO (protan, deutan) = `(R_S_BRE + R_S_VIE)/2` (L32:17; PV32 section 2). Tritan is never pooled: reported per S_BRE and M2 (L32:17; PV32).
- "in-model" = `R_M1` (= `R_S_MAC`).

## Chance-corrected separation R_cc (ceiling and random baseline)
`R_cc(method) = (mean R_method - mean R_rand) / (R_ceil - mean R_rand)` with `R_ceil = 1.0` ("all pairs separated; stated explicitly; no per-cell optimum is used", PV32 section 2). `R_rand` = per-cell mean over the 10 random-recolouring seeds (31001-31010) under the same simulator (v3_2, v3_3); 3 seeds in V4 (C6s31001-31003). Computed as a ratio of group means (strata protan+deutan = headline; tritan per model), not per cell, because the denominator can approach 0 (PV32; L32:29 `rcc(m, r) = (m - r)/(1.0 - r)`). CI: scene-cluster bootstrap in which the resample is applied to numerator and denominator jointly (PV32). Random's own R_cc is 0 by definition; identity's is strongly negative (e.g. -3.42 old, -4.23 rescored).
Random-baseline value: random R_HO 0.806 (old) -> 0.835 (rescored) (RR). "Ceiling" R_ceil = 1.0 is not an empirical optimum.
Variants: V4: per-cell `R_s >= Rrand_s + 0.5*(1 - Rrand_s)`, i.e. R_cc >= 0.5, with `Rrand_s` = mean over the 3 random seeds in the same cell (PV4 section 3). V3_3 transfer ratio uses the "ratio of sums" (D25(a)).

## Composite pass (per cell, binary; all five must hold)
v3_2/v3_3 (L32:19; PV32 section 2; PV33 section 3):
| component | condition | derivation |
|---|---|---|
| (a) separation | R_HO >= 0.5 (tritan: min(R_S_BRE, R_M2) >= 0.5) | round number, chosen after seeing g16-g21 means (disclosed) |
| (b) Tier-1 | `tier1_changed == 0` | hard constraint |
| (c) naturalness | `viol_nat == 0` | hard constraint |
| (d) Kendall | `kendall_sub >= 0.5` | round number, as (a) |
| (e) SSIM | `F >= 0.95` | round number, as (a) |
Sensitivity (EXPLORATORY): Kendall >= 0.3 and 0.7; R threshold 0.3 and 0.7. Reported: fraction of cells passing, with cluster CI. Composite in the FM/RR tables is called "old def." because V4 changes thresholds.
V4 (PV4 section 3): pass = separation (R_cc >= 0.5, per simulator, worst case = min over S_BRE and S_VIE; ensemble variant uses mean R vs mean Rrand) AND `tier1_changed == 0` AND `viol_nat == 0` AND `kendall_sub >= 0.56` AND `F >= 0.96`. Derivation: Kendall 0.56 = 25th percentile (0.5643) and SSIM 0.96 = 10th percentile (0.9699) of rescored v3_2, protan+deutan, Standard and Enhanced pooled (n = 288 cell-method rows). Random contributes its mean pass over the 3 seeds.
Legacy composite J (v2, not the pass): `J = 0.35 R + 0.25 F + 0.20 max(0, K) + 0.10 N + 0.10 T` with N = 1 - naturalness violation rate and T = 1 - Tier-1 share (M2F:81); `J_all` uses `R_all` (M2F:96).

## Kendall (relationship preservation)
`kendall_sub`: over the subset S of objects taking part in at least one confusable pair (needs >= 3 objects), u = pairwise typical-vision dE00 of the ORIGINAL colours, v = pairwise dE00 of the observer-simulated CORRECTED colours; `kendall_sub = kendalltau(u, v)`; also `spearman_sub`, `stress_sub` (Kruskal stress-1 after scaling), `nn_rank_sub` (M2F:52-67). In `cell_scores` the simulator used is `obs3[0]` (the first model of the triple, M2F:91). Kendall and SSIM "favour identity by construction" (PV33 section 4).

## SSIM (F)
`ssim_ab(A, D)`: scikit-image `structural_similarity` on 8-bit images (`to8`), `channel_axis=2`, `data_range=255` (M2F:77-79), between the original capture A and the recoloured image from `recolour(view, medD)`: A pixels scaled per channel by `medD/medA` per object, keeping shading, `clip(.,0,1)` (M2F:69-75). It is NOT SSIM of the app's own D capture for offline methods.

## dE from original
`de_orig_all` = mean dE00 between original and recoloured per-object colour over ALL visible objects (0 for unmoved) (PV32 section 2). `de_orig_moved` = mean over moved objects only (PREREG_V3_1 V4 metric; v3). Values: RR (e.g. B1 4.867 -> 8.131 in v3_2, FM 5b).

## Tier-1 changed and naturalness
Per cell count of Tier-1 objects changed (`metrics2.py:83-87`), `tier1_share = changed / n`, `viol_nat`, `viol_cap`, `viol_nan` (`constraints.py:37-50`). Details and constants: `cameras_tiers_constraints.md`.

## Rescored vs original definition
The formulas are identical before and after rescoring; only the id orientation changed (D27). R1_PD.csv carries the label CONFIRMATORY-V3.2 inside the file, but the values are the EXPLORATORY-RESCORED ones (FM section 17 note).


<!-- ===== 04_methodology/observers_simulators.md ===== -->

# 04 Methodology: observers and simulators

Sources: `eval_v2/observers2.py`, `docs/final_eval_v3/code/sims_v3.py`, `docs/final_eval_v3/RELATED_WORK.md` (RW), `docs/final_eval_v3/v3_2/PREREG_V3_2.md` section 7 (PV32), `docs/final_eval_v3/PAPER_RESULTS.md` section 3 (PR), `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` R5 (RV). "Observer" = a simulated colour-vision-deficient viewer; no human data.

## Observer settings used
| campaign | kinds | severities | source |
|---|---|---|---|
| v2 (Track B) | protan, deutan, tritan | 0.3, 0.5, 0.7, 1.0 (+ 0 identity), plus 200 synthetic observers (seed 20261203) and cone-peak shift +/-5 nm (M3) | `eval_v2/PREREG_V2_FROZEN.md` section 2 |
| v3 (g16-g21) | protan, deutan, tritan | 0.4, 1.0 | `docs/final_eval_v3/PREREG_V3.md` section 3 |
| v3_2 (g22-g27) | protan, deutan, tritan | 0.4, 1.0 | `PREREG_V3_2.md` section 1 |
| v3_3 (g28-g33) | protan, deutan, tritan | 0.4, 0.7, 1.0 | `PREREG_V3_3.md` section 1 |
| v4 (s01-s05; only s01 complete) | protan, deutan | 1.0 | `docs/final_eval_v4/PREREG_V4.md` section 1 |
| v3 V3 robustness | protan, deutan, tritan | 0.2, 0.4, 0.6, 0.8, 1.0 (tritan 0.4-1.0) | `PREREG_V3_1.md` section 3 |
| WebGL | deutan 1.0, protan 0.5, tritan 1.0 | | `PREREG_V3.md` section 8 |

## Simulators (name | definition | source citation | verification status)
| name | definition (code) | citation | verification status |
|---|---|---|---|
| M1 | `m1_apply` from `eval/observers.py` (colour-science Machado 2009 matrices); "shares the corrector's simulator" (`eval_v2/observers2.py:1-3`, `Obs.__call__` line 21) | Machado, Oliveira, Fernandes 2009, IEEE TVCG 15(6) | matrices equal the authors' page table, max abs diff 0 (RV R5); check near-tautological (PR section 3 V1a). B1's own model: "in-model" |
| M2 | `m2_vienot(rgb_lin, kind, sev)`: `_M[kind] = inv(V99_RGB2LMS) @ V99[kind] @ V99_RGB2LMS`; output `clip((1-sev)*x + sev*full, 0, 1)` (`observers2.py:9-16`). V99 rows: protan `[0, 2.02344, -2.52581]`, deutan `[0.494207, 0, 1.24827]`, tritan `[-0.395913, 0.801109, 0]` (`:10-11`) | Viénot, Brettel, Mollon 1999 | constants "from memory: verify citation" (`observers2.py:1-3`); tritan is "a Vienot-style approximation", NOT a published tritan model (NC N3). Not verified |
| M3 | Brettel-style projection in Stockman-Sharpe 2-deg cone space from colour-science with cone-peak shift (`eval/observers.m2_apply` relabelled M3; `observers2.py:3,22-23`) | Brettel et al. 1997 (style) | not independently verified |
| S_BRE | `s_bre` (`sims_v3.py:40`): faithful Brettel 1997 algorithm; LMS = Stockman-Sharpe through a least-squares XYZ-to-LMS map (`sims_v3.py:28-33`, `FIT_RESIDUAL` 2.5% relative residual per PR); anchors `_ANCH`: protan/deutan (575, 475), tritan (660, 485) nm (`sims_v3.py:36`) | Brettel, Viénot, Mollon 1997, JOSA A 14(10):2647 | anchors confirmed against the abstract only (R7); full text claimed read in RW R1 (disagreement, see consistency item 16). V1c: dE2000 vs M3 on 3000 seeded colours 0.77 (protan), 0.70 (deutan): pass; tritan 4.49 reported only (PR section 3) |
| S_VIE | `s_vie` (`sims_v3.py:16`): printed constants `V_RGB2LMS`, `V_DICH`, gamut scalings `V_SCALE` protan (0.992052, 0.003974), deutan (0.957237, 0.0213814) (`sims_v3.py:13-15`); protan and deutan only | Viénot et al. 1999 | printed constants used; constants and copunctal points "could not be obtained" later (RV R5): UNVERIFIED |
| S_MAC | `s_mac` (`sims_v3.py:25`) = colour-science Machado | Machado 2009 | identical to M1 to 1e-6 on 1000 seeded colours at every kind/severity; merged into M1 (`PREREG_V3_3.md` section 3; D25(e); `docs/final_eval_v3/v3_3/data/analysis/smac_vs_m1.csv`) |
| core simulators | `core/perception/cvd.py` machado / vienot / brettel | as above | used by the solver, not by evaluation scoring |

## Simulator validation (V1; PR section 3, RV R5, all EXPLORATORY-V3.1 / V3.2; numbers in `05_validation.md`)
(a) M1 vs colour-science: max abs diff 0.0, 3 kinds x 5 severities. (b) Viénot Table II: not testable. (c) S_BRE vs M3: as above. (d) printed constants: Machado matrices verified against the authors' page in V3.2 (max abs diff 0). Viénot constants and copunctal points: UNVERIFIED (RV R5). Confusion-axis invisibility passes for S_BRE, S_VIE, M1, M2 (tritan M1 0.16) (RV R5) (internal consistency check, not independent data, PV32 7.1(c)).

## Which simulators score which claim
- Legacy headline R_all = fraction of confusable pairs separated under ALL of M1, M2, M3 (`eval_v2/metrics2.py:48`). B1 optimises under M1.
- Held-out headline for protan and deutan R_HO = mean(R_S_BRE, R_S_VIE) (`lib32.py:17`, STRATA["PD"]). Tritan is never pooled: reported per model S_BRE and M2 (`lib32.py:17`).
- Inter-simulator disagreement (mean dE2000 between simulated object colours): PD 2.27, tritan 8.06 (NC N3; `docs/final_eval_v3/v3_3/data/analysis/`).


<!-- ===== 04_methodology/preregistration.md ===== -->

# 04 Methodology: pre-registration process

A pre-registration (prereg) is a markdown file written before the corresponding data were produced, frozen by a SHA-256 in a sibling `.sha256` file, and never edited afterwards; deviations go to a DEVIATIONS file (e.g. `docs/final_eval_v3/PREREG_V3.md` header; `PREREG_V3_2.md` header). Hash verification: `15_appendices/prereg_hashes.md` (all 8 verified OK; two from repo root). Dates are as logged (mixed time zones). Outcomes are copied from FM section 3 and the per-campaign results files; criteria that I could not check against the source are marked.

## Chronology (FM section 3)
| # | stage | prereg file | sha256 (full) | frozen (as logged) |
|---|---|---|---|---|
| 1 | v1 Track A | `eval/PREREG_FROZEN.md` | f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd | "written 2026-12-03 before any result" (file header) |
| 2 | v2 Track B | `eval_v2/PREREG_V2_FROZEN.md` | daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd | "written 2026-12-03 before any Track B result" (header); git tag `prereg-v2` exists (FM; not read) |
| 3 | v3 | `docs/final_eval_v3/PREREG_V3.md` | 471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b | `docs/final_eval_v3/logs/prereg_frozen_at.txt`: 2026-12-05T10:57:46Z and 2026-12-05T12:03:57Z (which belongs to V3 vs V3_1 is not labelled; consistency item 2) |
| 4 | v3.1 | `PREREG_V3_1.md` | 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 | frozen AFTER the v3 confirmatory run (D4) |
| 5 | v3.2 | `v3_2/PREREG_V3_2.md` | 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 | 2026-12-05T21:24:52+05:30 (FM) before scoring g22-g27 |
| 6 | v3.3 ext (VirtualCity) | `PREREG_V3_3_EXT.md` | ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 | 2026-12-05T20:08:41Z (FM) |
| 7 | v3.3 N1-N3 | `v3_3/PREREG_V3_3.md` | 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493 | 2026-12-06T02:11:47+05:30 (FM) before g28-g33 generated |
| 8 | V4 | `docs/final_eval_v4/PREREG_V4.md` | 9962797dcf61c390029588e4f49ed8079f31904a64c7542f11dc1341f9e56a01 | 2026-12-06T11:45:01 (no tz; `docs/final_eval_v4/logs/prereg_frozen_at.txt`); 60-minute run from 11:42:22 |
No prereg was written for `final_eval` (2026-12-05 fresh bench/PAGP/WebGL/server run): EXPLORATORY.
Time-zone note: converting the logged stamps to UTC gives the order v3 10:57Z / 12:03Z (2026-12-05), v3_2 21:24:52+05:30 = 15:54:52Z, v3_3_ext 20:08:41Z, v3_3 2026-12-06T02:11:47+05:30 = 2026-12-05T20:41:47Z, consistent with the chronology above (conversion arithmetic done here, not stated in a source file).

## 1. v1 Track A (`eval/PREREG_FROZEN.md`)
Hypotheses H1-H8 (first five read): H1 Enhanced separates more confusable pairs than C2 and C1 (robust-separation rate; held if positive paired difference vs both, Holm p < 0.05, CI excludes 0); H2 Tier 1 unchanged (held if = 0 in every cell; partly if = 0 in >= 90%); H3 bounded fidelity cost (mean SSIM >= 0.90, p5 cell SSIM >= 0.85, naturalness violation <= 5%, C3 SSIM no more than 0.05 below C2); H4 holds under unused observer model M2 and 200-observer population; H5 held-out scenes gain >= 50% of dev gain. H6-H8 text: not read in this build (NOT FOUND here). Outcomes of v1 Track A: NOT FOUND in the files read (FM section 3, 16 item 4); NOT-RESCORED.

## 2. v2 Track B (`eval_v2/PREREG_V2_FROZEN.md`)
Hypotheses T1-T10 (criteria copied from section 8 of the file; outcome from FE section c, recomputed from stored rows, TEST split not re-scored):
| T | criterion (summary) | outcome (FE section c) |
|---|---|---|
| T1 | best B separates more than Standard, Enhanced AND daltonisation; CI lower > 0, Holm < 0.05 | held: +0.306 / +0.312 / +0.391, Holm p < 1e-11 (5 test scenes) |
| T2 | Tier 1 changed = 0 in every cell | held: 0 of 576 cells |
| T3 | mean SSIM >= 0.90, p5 >= 0.85, pixel dE00 <= 5.0, violations <= 5%, SSIM no more than 0.05 below Enhanced | held: SSIM 0.987, p5 0.955, pixel dE00 0.88, violations 0 |
| T4 | gain over C0 under M2 and M3, sign agrees with M1 | held: 0.631 (M2), 0.740 (M3) |
| T5 | 200 observers: mean gain > 0, p5 >= 0, worst >= -0.05 | held: mean 0.736, p5 0.452, worst 0.404 |
| T6 | task accuracy improves at each of 5 noise levels, 3 model observers | held (CNN top-noise gain 0.078) |
| T7 | confusable-subset Kendall of best B exceeds Enhanced and Standard | FAILED: vs Enhanced -0.121 (CI -0.165 to -0.074), vs Standard -0.095 |
| T8 | each component contributes (full - ablated J CI lower > 0 on VAL) | PARTLY: 3 of 4; `no_chroma_boost` dJ 0.0019 (CI -0.0026 to 0.0090) does not |
| T9 | stability under perturbations | held (22 conditions, 0.95 retained gain; real-illuminant part not run) |
| T10 | p95 solve time <= 1000 ms per cell | held: p95 0.090 s (Python offline) |
Severity-format bug fix (R7 in V3.2): rescoring 180 missing TEST rows changed no verdict (T1 +0.306 -> +0.384 vs Standard, +0.312 -> +0.335 vs Enhanced, n 135 -> 203; T3 held; T4 held; T7 failed -0.121 -> -0.113, n 124 -> 188) (`docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` R7; `v3_2/data/v2_verdicts_before_after.csv`). NOT-RESCORED for the id bug; B1 tuning on misaligned masks.

## 3. v3 (PREREG_V3 section 1; outcomes PR section 1; labelled CONFIRMATORY-ON-MISALIGNED-MASKS, rescored in CN)
| id | hypothesis | outcome old | outcome rescored |
|---|---|---|---|
| H1 | B1 > Enhanced on R_all | supported +0.692 [0.597, 0.750] | supported +0.669 [0.639, 0.700] |
| H2 | B1 > Standard on R_all | supported +0.732 [0.645, 0.806] | supported +0.732 [0.695, 0.772] |
| H3 | B1 > Kuhn08 on R_all | supported +0.440 [0.333, 0.540] | supported 0.500 [0.384, 0.617] |
| H4 | B1 > M&O10 on R_all | supported +0.434 [0.336, 0.544] | supported +0.428 [0.316, 0.565] |
| H5 | B1 > error-shift on R_all | supported +0.690 [0.624, 0.766] | supported 0.587 [0.553, 0.626] |
| H6 | SSIM non-inferior to Enhanced (margin -0.02) | supported -0.0003 [-0.009, 0.009] | NOT supported -0.012 [-0.024, 0.001] |
| H7 | Kendall differs from Enhanced (two-sided) | B1 significantly WORSE -0.195 [-0.253, -0.121] | -0.220 [-0.258, -0.183] (still a cost) |
| H8 | fewer Tier-1 changes than Enhanced | supported 0 vs 0.236 (-0.236 [-0.361, -0.120]) | 0 vs 0.347 (-0.347 [-0.398, -0.287]) |
Sources: PR section 1, CN sections 3-4, FM 5a/5b. v3.1 addendum: V1-V5 validation, cross-family ablation (EXPLORATORY-V3.1), PAGP (CONFIRMATORY-V3.1; criteria in `11_results_pagp.md`); V2 criteria (ii) for R_all and (iii) FAILED (D8).

## 4. v3.2 (PREREG_V3_2 sections 2-8; scenes g22-g27 confirmatory)
V2 controls on the new metrics (section 3 of the file): V2a identity R_cc < 0; V2b B1 R_cc > 0 with CI lower > 0; V2c right observer > wrong observer; V2d random composite pass <= 0.05 and B1 - random > 0; V2e B1 R_cc > Enhanced R_cc. All five PASS for protan+deutan, old and rescored (RR "V2 controls PD"; RV R1); tritan passes under S_BRE and fails under M2. R3 criterion: transfer holds iff ratio >= 0.8 with CI lower >= 0.6: PD 0.908 [0.833, 0.946] old -> 0.974 [0.944, 1.025] rescored (holds); tritan 0.065 -> 0.125 (does not hold). R4: contrast supported iff both models' CIs exclude 0, Holm p < 0.05, LOSO survives; changed verdicts listed in `06_id_buffer_correction.md`. R6: "B1's search beats random search" iff R_cc(B1) - R_cc(RS) > 0 with CI excluding 0 AND composite B1 - RS >= 0: R_cc +0.293 [0.10, 0.49] old -> +0.129 [0.035, 0.205] rescored (CC; CN). R5 plate test: both variants FAIL the sensitivity criterion (uninformative, D18). R8/D14: compute-bound claim criterion (log-log slope >= 0.9 AND traffic < 10% of copy bandwidth): slope 0.97, 4%: SUPPORTED (RV R8). R4 external scenes: NOT DONE at that time (folder absent). R4 WebGL built-in scenes: 44 of 45 cells unsettled.

## 5. v3.3 ext (VirtualCity; PREREG_V3_3_EXT)
Frozen labelling rule; pilot gate (one cell, >= 20 pairs, settle < 120 s): PASS (86 pairs, 3.9 s; D21). n = 1: no CI claimed; "direction agrees" per metric. Outcome (EXPLORATORY-EXTERNAL; NOT-RESCORED): only camera 0 has confusable pairs.

## 6. v3.3 N1-N3 (PREREG_V3_3 sections 4-6; outcomes NC; rescored CN)
| claim | criteria | outcome as pre-registered | rescored |
|---|---|---|---|
| N1 | (a) R_HO(random) - max published > 0 with CI lower > 0; (b) same for mean_HO; (c) composite pass rate random < min of four published; (d) AUC(B1 vs identity, R_HO) > 0.9 (lower CI > 0.5) | a PASS +0.52 [0.39, 0.55]; b PASS +9.5 [3.5, 15.1]; c FAIL 0.000 vs 0.000 (strict rule not relaxed, D26); d PASS 0.979 [0.961, 0.994] => NOT SUPPORTED | UNCHANGED: R +0.454, mean dE +14.2, c 0 vs 0; TRI M2 criterion d now passes (CN) |
| N2 | (i) Kendall(16x) - Kendall(0) > 0 and R_cc(0) - R_cc(16x) > 0 with CI > 0; (ii) hypervolume curve - published > 0 on all three axes; (iii) matched-preservation diff > 0 with CI lower > 0 for every testable pair, >= 6 of 12 testable | (i) +0.26 [0.13, 0.43] and +5.3 [4.1, 6.9] met; (ii) met (+2.36 [1.58, 3.03], +0.79 [0.54, 0.94], +115.6 [78.1, 138.2]); (iii) 7 of 9 testable (not all) => NOT SUPPORTED | UNCHANGED prereg form; Kendall-axis Kuhn08 +2.77 [0.69, 4.25] and Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails |
| N3 | H3a PD ratio - tritan ratio > 0, CI > 0; H3b Spearman(drop, disagreement) > 0, CI lower > 0; H3c tritan more disagreement and tritan residual CI includes 0. Supported iff H3a and H3b (D25(b)); H3c grades the explanation | H3a +0.66 [0.52, 0.76] PASS; H3b 0.41 [0.29, 0.48] PASS; H3c residual +0.18 [0.12, 0.23] excludes 0 => transfer failure SUPPORTED, explanation "partly" | UNCHANGED primary (0.774 vs 0.022, +0.753 [0.580, 0.998]; rho 0.487 [0.397, 0.540]; residual +0.141 [0.083, 0.245]); secondary without M2 CHANGED to not supported (diff 0.187 [-0.003, 0.475]) |

## 7. V4 (PREREG_V4 section 3)
One primary claim: B1 and B6 each exceed Enhanced, Kuhn08, M&O10, random and identity by more than 0.05 in worst-case composite pass rate, paired by cell, scene cluster, Holm over 10. Outcome: not estimable (G = 1), listed NOT SUPPORTED per the rule; descriptive s01: worst-case composite pass 0.00 for every method (V4R section 2). Secondary tests: NOT ESTIMABLE. Deviations D30-D33 (`15_appendices/deviations_log.md`). Stopping rule: capturing stops at minute 38 (12:20:22); analysis uses only scenes with all cells complete; only s01 qualified (D32).


<!-- ===== 04_methodology/scene_generator_v4.md ===== -->

# 04 Methodology: scene generator V4

Sources: `docs/final_eval_v4/code/gen_v4_scenes.py`, `docs/final_eval_v4/PREREG_V4.md` sections 1-2 (PV4), `docs/final_eval_v4/DEVIATIONS.md` D28. "Richer synthetic scenes authored by us: NOT independent, NOT external" (PV4 header).

## Parameters
| item | value | file:line |
|---|---|---|
| base seed | `SEED0 = 20270100`; scene j uses seed 20270100 + j, j = 1..5 (s01..s05: 20270101-20270105) | `gen_v4_scenes.py:10`; PV4 section 1 |
| lighting | `LIGHTS = ["day", "dusk", "indoor_warm", "mixed_colour"]`; scene j uses `LIGHTS[(j-1) % 4]` (s01 day, s02 dusk, s03 indoor_warm, s04 mixed_colour, s05 day) | `:11`, `:101` |
| themes | `THEMES = ["plaza","market","lab","control_hall","depot","clinic"]`; scene j uses `THEMES[(j-1) % 6]` (PV4 lists plaza, market, lab, control_hall, depot for s01-s05); `INDOOR = {lab, control_hall, clinic}` | `:12-13` |
| footprint | `W, D = 18.0, 12.0` metres | `:14` |
| shapes | non-box primitives: sphere, cone, torus, lathe, extruded prism, fused irregular blobs (`blob(rng, r, k=5)`) | `:30-76` |
| pairs | 6 confusable pairs per scene, 3 columns x 2 rows, non-box-dominated classes; colours from `confusable_pair` (typical dE00 in [12, 30], simulated dE00 under M1 at 0.7 < 7) | `:112-120`; `eval_v2/scenes/gen.py:58-68` |
| clutter / occluders | 10-14 clutter blobs, 3 occluders (tall thin columns/screens in front of pair rows) | PV4 section 2; `:125` |
| Tier-1 objects | 3 single-lamp signals, 4 status LEDs, 6-region colour-coded map, 3 signs, 5 coloured cables, legend swatches per family; Tier-2 fruit with ripeness colours | PV4 section 2; `SEM` family states `:92` |
| lights | 4 setups with KHR_lights_punctual (`lights_for` `:165`) | |
| textures | gradient textures on ~60% of Tier-2 objects and ground/floor/walls (`tex_png` `:178`) | PV4 section 2 |
| emissive | `EMIS` red/amber/green/fault/ok colours | `:100` |

Generator code hash is "frozen after this file's hash" (PV4 section 1; `docs/final_eval_v4/data/code_hashes_pre.txt`). Scenes s06..s24 of the 24-scene plan were NOT generated.

## Feasibility pilot (D28)
Run on DEBUG scenes p01-p04 (seeds 900001-900004, not among confirmatory seeds), one observer (deutan 0.7/1.0, Enhanced/Standard). Pilot rows were looked at only to confirm that task observers respond (Task B: random recolouring 0.38 vs original 1.0; Task A: B1 0.95 vs uncorrected 0.68); "no method result guided any prereg threshold". Generator changes made after seeing pilot images: layout (Tier-1 row moved behind the pair rows), legend swatch size; lighting intensities unchanged. These pilot numbers are quoted from D4 D28, not from a data file in paper/.

## Cameras
See `cameras_tiers_constraints.md` (geometric rule, `cameras_for`, `gen_v4_scenes.py:217-224`).

## What was run
Only s01 was fully captured and scored (V4R section 0): 5 scenes generated, G = 1 usable scene.


<!-- ===== 04_methodology/scene_generators_old.md ===== -->

# 04 Methodology: scene generator (old; v2, v3, v3_2, v3_3)

Sources: `eval_v2/scenes/gen.py` (unmodified; reused by every campaign), `eval_v2/PREREG_V2_FROZEN.md` section 2, `docs/final_eval_v3/PREREG_V3.md` section 3, `PREREG_V3_2.md` section 1, `PREREG_V3_3.md` section 1, `docs/final_eval_v3/DEVIATIONS.md` D24.

## Generator
`eval_v2/scenes/gen.py`: synthetic GLB scenes built from boxes and cylinders (`box` `gen.py:33`, `cyl` `:44`), deterministic. Master seed `MASTER = 20261203` (`gen.py:8`); scene index i uses `np.random.default_rng(MASTER + idx)` (`gen.py:71`: `rng = np.random.default_rng(MASTER + idx)`). Themes `THEMES` (`gen.py:13`): floor class/colour, optional walls, pairable Tier-2 classes, fixed Tier-1 kinds. 5 confusable pairs per scene, kinds `["deutan","protan","tritan","deutan","protan"]` (`gen.py:83-84`), two rows of pairs. Tier-1 objects: lamps with 3 states, signs etc. (loop `for k, t1 in enumerate(T["t1"])` at `gen.py:95`; the end of the block was not checked). Scene list `SPEC` (`gen.py:25`).

## Scene sets, seeds and splits
| set | scenes | themes | seed rule | role | status of results |
|---|---|---|---|---|---|
| v2 DEV | g01-g07 | traffic, rail_yard, ward, warehouse, kitchen, control_room, parking | 20261203 + i | B1 tuning | misaligned masks, not rescored |
| v2 VAL | g08-g11 | construction, park, apron, traffic2 | 20261203 + i | selection | same |
| v2 TEST | g12-g15 | ward2, warehouse2, rail2, control2 | 20261203 + i | touched once (`TEST_RUN_DONE` guard) | same |
| v3 | g16-g21 | traffic, rail_yard, ward, warehouse, kitchen, parking | 20261203 + i, i = 16..21 (so 20261219-20261224) | confirmatory Track S | CONFIRMATORY-ON-MISALIGNED-MASKS; tag `conf` rescored |
| v3_2 | g22-g27 | same themes, same order | 20261203 + i, i = 22..27 | confirmatory V3.2 | same; rescored |
| v3_3 | g28-g33 | same themes, same order | 20261203 + i = 20261231-20261236 (D24) | N1-N3 | same; rescored |
Seeds for g16-g27: the rule `20261203 + i` is stated in PREREG_V3/V3_2; explicit seed list for g16-g27 "NOT FOUND" as a table in FM section 15, but the rule gives them (arithmetic of the stated rule, not a separate source). Original (app-supplied) scenes: DEV = road, industrial; VAL = city_street, test; TEST = hospital, railway (`PREREG_V2` section 2); contamination note: city_street, hospital, railway were seen in Track A.
Scene files: `docs/final_eval_v3/scenes/out/g16..g21`, `v3_2/scenes/out/g22..g27`, `v3_3/scenes/out/g28..g33`, `eval_v2/scenes/out` (not copied to paper/: raw scene data).

## Cameras and observers
See `cameras_tiers_constraints.md` (six orbit azimuths) and `observers_simulators.md`.

## Properties that matter for interpretation
- All scenes come from one generator: "same author, same colour pair sampler"; confusable pairs are planted with typical dE00 in [12, 30] and simulated dE00 < 7 under M1 at severity 0.7 (`gen.py:58-68`). The pair sampler uses M1, so planted pairs are confusable by construction under B1's own simulator.
- Six-scene CIs are rough (cluster bootstrap with 6 clusters; CC).
- Symlinks needed to re-capture: `examples/v3fresh_g16..g21` currently present; g22-g33 removed after use (D11, D26).


<!-- ===== 04_methodology/statistics.md ===== -->

# 04 Methodology: statistical procedures

Sources: `docs/final_eval_v3/code/stats_v3.py` (S3), `docs/final_eval_v3/v3_2/code/lib32.py` (L32), `PREREG_V3.md` section 7, `PREREG_V3_2.md` sections 6, 8, 10, `PREREG_V3_3.md` section 3, `eval_v2/PREREG_V2_FROZEN.md` section 9, `PREREG_V4.md` section 3.

## Common constants
`RNG_SEED, NBOOT = 31337, 10000` (`stats_v3.py:3`); `KEY = ["scene","cam","kind","sev"]; NB, SEED = 10000, 31337` (`lib32.py:6`). v2 used seed 20261203 (population, bootstrap, scene generator master; PREREG_V2 section 9). Random-recolouring seeds: 31001-31003 (v3), 31001-31010 (v3_2, v3_3), 31001-31003 (V4). Bench seeds 31001-31012 (12 seeds).

## Procedures
| procedure | definition | file:line |
|---|---|---|
| Scene-cluster bootstrap CI | resample scenes with replacement (all cameras and observers of a scene kept), 10,000 replicates, `np.random.default_rng(31337)`, percentile 2.5 / 97.5; mean = sum of scene sums / sum of scene counts. One resample matrix is shared by every quantity (`Boot` class) | `stats_v3.py:11-14`; `lib32.py` `Boot` |
| Bench CI (seed = unit) | paired percentile bootstrap over seeds, 10,000, rng 31337 | `stats_v3.py:15-16` |
| Paired Wilcoxon | on per-cell differences, zero differences dropped and counted, two-sided unless one-sided stated; non-inferiority via shifted differences (`shift = -null`) | `stats_v3.py:17-29` |
| Holm | step-down: sorted p, `adj = min(1, max(running, (m - rank) * p))` | `stats_v3.py:4-7` |
| Cliff's delta (paired) | `(#d>0 - #d<0)/n` | `stats_v3.py:8` |
| Cohen's d_z | `mean(d)/sd(d)` | `stats_v3.py:10` |
| Scenes-agree count | number of scenes whose mean difference has the sign of the overall mean | `stats_v3.py:28` |
| Mixed model (v3_2 R4) | `d ~ 1` with scene random intercept, statsmodels MixedLM, REML, Wald 95% CI; plus cluster-robust OLS (CR1, cluster = scene, `use_correction=True`, t with G-1 df) | `lib32.py:49-57` |
| Leave-one-scene-out | drop each scene, re-estimate mean and cluster CI; "survives" = same sign and CI excludes 0 in EVERY drop | `lib32.py:42-48` |
| Pareto, hypervolume | `dominated(X, Y)` maximise both; `hv(P, ref)` 2-D hypervolume; P_dom = share of bootstrap replicates in which a method is dominated; "robustly dominated" if >= 0.95, "robustly non-dominated" if <= 0.05 | `lib32.py:30-41`; PV32 4.2 |

## "Supported" rule and correction families
- v3 (PREREG_V3 section 7): supported only if ALL: Holm-adjusted p < 0.05 in the family, the cluster-bootstrap CI excludes the null (0, or -0.02 for H6), and the sign agrees in at least 5 of 6 scenes. Families: F1 = {H1..H8} (8 tests); F2 = the 5.1 ablation arms vs full (7 arms); per-experiment families for bench; alpha 0.05.
- v3_2 R4 (PV32 section 6.2): contrast supported iff both models' CIs exclude 0 AND Holm p < 0.05 (mixed model) AND LOSO survives; Holm over the contrast family per metric. Main contrasts: B1-C3, B1-C2, B1-KUHN08, B1-MO10, B1-DALT_ER, B1-C6mean, B1-HUEROT on R_HO, kendall_sub, F, composite pass.
- v3_3 (PV33): headline stratum protan+deutan, severities pooled; tau between method rankings 2000 resamples, only for all-severity pooled rows (D25(d)); criteria evaluated per stratum and regime (D25(c)).
- V4 (PV4 section 3): paired difference d_cell = pass_A - pass_B; estimate = mean over cells; scene-cluster-robust OLS intercept (CR1, t with G-1 df) for H0: diff <= 0.05; one-sided p; Holm over 10 tests (B1 and B6 vs Enhanced, Kuhn08, M&O10, random, identity), alpha 0.05; also 95% cluster-robust CI, mixed-model CI, LOSO. Labels: superior (Holm-rejected), TIE (90% CI inside +/-0.05), inconclusive. With G = 5 the df = 4; actual G = 1, so everything is NOT ESTIMABLE (V4R).
- v2 (PREREG_V2 section 9): scene-clustered bootstrap 10,000, seed 20261203; mixed-effects model; paired Wilcoxon with Holm over ALL reported comparisons; Friedman with Nemenyi; rank-biserial r and Cohen's d.
- Power: from rescored v3_2, `docs/final_eval_v4/code/power_v4.py`; `docs/final_eval_v4/data/power_composite.csv`; scene SD of paired worst-case composite differences: B1-comparators 0.078 (mean diff 0.104), B6-comparators 0.110 (mean diff 0.340); scenes needed at delta_sup 0.05, Holm-worst alpha 0.005: B1 arms 32 (80%) / 39 (90%); B6 arms 6 / 7; B1-B6 non-inferiority at 0.15: 25 / 31; power with 24 scenes 0.61 for B1 arms (PV4 section 5; V4R section 1).

## Exclusion rules (PREREG_V3 section 10)
1. A cell with `n_pairs == 0` is excluded from every R-based and J metric (counted per scene and observer); stays in constraint counts. 2. A capture that fails twice removes that cell for ALL conditions (listwise). 3. A condition that errors on a cell is recorded missing for that cell. 4. No outlier removal, no seed dropped or re-drawn, no re-run after seeing results except an identical re-run after an infrastructure crash (logged). 5. 5-minute rule (CLAUDE.md): a step exceeding 5 minutes is cut once, never re-engineered.

## Known weakness stated by the sources
Six clusters: cluster CIs are rough (CC); Wilcoxon p is anti-conservative because cells of a scene are correlated (PREREG_V3 section 7); rescored values are exploratory because the data had been seen (CN).


<!-- ===== 05_validation.md ===== -->

# 05 Validation (without human subjects)

All items are simulated-observer checks; none is validation against people. Criteria are those pre-registered in `docs/final_eval_v3/PREREG_V3_1.md` section 3 (V1-V5) and `PREREG_V3_2.md` sections 3 and 7 (V2 re-run, simulator validation, plate test). Source of numbers: PR = `docs/final_eval_v3/PAPER_RESULTS.md` section 3 and 6; RR = `docs/final_eval_v4/RESCORE_REPORT.md`; RV = `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md`; NC = `v3_3/NOVELTY_CLAIMS.md`. Labels: V1-V4 on v3 data = EXPLORATORY-V3.1 (NOT-RESCORED unless noted); V5 = CONFIRMATORY, UNAFFECTED-BY-ID-BUG.

## V1 Simulator validity (PR section 3; EXPLORATORY-V3.1; data `docs/final_eval_v3/v3_2/data/R5_sim_validation.csv`, `paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv`)
| check | criterion | value | n | result |
|---|---|---|---|---|
| (a) M1 vs colour-science `matrix_cvd_Machado2009` | max abs diff < 1e-9 | 0.0 | 3 kinds x 5 severities | pass, "near-tautological" (M1 is that call) |
| (b) S_VIE vs Viénot Table II DAC | mean dE2000 < 1.0 if table machine-readable | not testable (table not extracted) | | not testable |
| (c) S_BRE vs colour-science Brettel-style M3, 3000 seeded colours | mean dE2000 < 1.0 (protan, deutan) | 0.77 (protan), 0.70 (deutan); tritan 4.49 (reported only; S_BRE vs M1 7.0, vs M2 29.2) | 3000 | pass (protan, deutan) |
| (d) printed constants vs code | equal to printed digits where text readable | Machado matrices "not verifiable against the paper text" in v3; Viénot and Kuhn constants compared with constants as read (circular); Viénot constants UNVERIFIED | | partial |
| V3.2 R5(a) Machado matrices sev 1.0 and 0.5 vs authors' page table | max abs diff < 1e-4 | max abs diff 0 | | pass (RV R5) |
| V3.2 R5(b) Brettel anchors 575/475, 660/485 nm vs published abstract | constants equal | equal | | pass (RV R5; PV32 7.1b) |
| V3.2 R5(c) confusion-line test | change < 20% of random-direction change (median over 500 colours) | passes for S_BRE, S_VIE, M1, M2; tritan M1 0.16 | 500 | pass, internal consistency (not independent data) |
| Viénot 1999 constants and copunctal xy (Wyszecki and Stiles) | | could not be obtained | | UNVERIFIED (RV R5) |
Fit residual of the XYZ-to-LMS map used for S_BRE: 2.5% relative (PR section 3).

## V2 Metric validity (v3 data; R_all; EXPLORATORY-V3.1; `docs/final_eval_v3/data/V2_controls.csv`)
| criterion | value | n | result |
|---|---|---|---|
| (i) positive control above identity, R_all | 0.870 vs 0; Brettel R 0.957 vs 0.180; Holm p < 1e-4 | 156 cells | pass |
| (ii) right observer above wrong observer | R_all +0.044 [0.000, 0.088], Holm .35, d_z 0.14 | 156 | **FAIL** on R_all; Brettel R +0.073 [0.040, 0.116], Holm .0014, d_z 0.28: pass |
| (iii) composite J_all of random below identity | 0.613 vs 0.604 | | **FAIL** |
| (iv) Kendall of random below identity | 0.098 vs 0.819 | | pass |
Sensitivity |d_z| >= 0.5 (B1 vs random): R_all 0.30 (**not sensitive**), Brettel R 0.64, J_all 1.88, Kendall 1.03, SSIM 4.67. PR's conclusion (copied): "R alone cannot distinguish a correct correction from a random or wrong-observer one; the composite and the Tier-1/naturalness counters do the discriminating." Random recolouring scores R_all 0.776-0.816 (3 seeds); B1 beats it by +0.094 [0.035, 0.144] on R_all (PR section 1 caveat 2).

## V2 re-run on the V3.2 metric set (protan+deutan, held-out R_HO, g22-g27; criteria PV32 section 3)
| check | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87) | rescored est [CI] (EXPLORATORY-RESCORED; n 139) | passed old / new |
|---|---|---|---|
| V2a identity R_cc < 0 | -3.423 [-5.649, -2.168] | -4.228 [-4.944, -3.672] | True / True |
| V2b B1 R_cc > 0 | 0.954 [0.816, 1.000] | 0.676 [0.554, 0.794] | True / True |
| V2c B1 > wrong observer (R) | 0.011 [0.002, 0.024] | 0.034 [0.023, 0.044] | True / True |
| V2d composite B1 - random > 0, random <= 0.05 | 0.483 [0.260, 0.747]; random composite 0.0 | 0.259 [0.174, 0.346]; random 0.0 | True / True |
| V2e R_cc(B1) - R_cc(Enhanced) > 0 | 3.332 [2.309, 5.183] | 3.980 [3.743, 4.273] | True / True |
Source: RR "v3_2 V2 controls PD" (OLD and NEW blocks); `paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv`. Tritan: passes under S_BRE, FAILS under M2 (B1 R_cc -0.76 [-1.57, -0.17] old; wrong-observer margin n.s.; RV R1). The file label "CONFIRMATORY-V3.2" inside the rescored table is a leftover; values are EXPLORATORY-RESCORED. The wrong-observer margin (+0.034 R) is small. AUC of B1 vs wrong observer: 0.539 [0.514, 0.562] old; 0.583 [0.569, 0.597] rescored (NC N1; `paper/data/final_eval_v4__data__rescored__v33_analysis__n1_auc.csv`); B1 vs identity 0.979; B1 vs random 0.958 [0.934, 0.978] old, 0.924 [0.873, 0.972] rescored (FM 5c).

## V3 Observer-model robustness (PR section 3; EXPLORATORY-V3.1; `docs/final_eval_v3/data/V3_matched.csv`, `V3_mismatch.csv`, `V3_drop.csv`; NOT-RESCORED)
B1 solved at the true severity exceeds identity under Brettel at all 15 kind x severity cells (pass; Brettel R of B1: deutan 0.96-1.00, protan 0.99-1.00, tritan 0.76-1.00; under M1 the tritan R_all is only 0.50-0.78). Mismatched-observer drop (matched minus mismatched mean R_all): deutan 0.092, protan 0.102, tritan 0.022; solving for a lower severity than the viewer's is the costly direction (deutan solved at 0.2, true 1.0: R 0.63 vs 0.97 matched). Criterion "mismatched below matched" met for every kind.

## V4 Image-level objective metrics (PR section 3; EXPLORATORY-V3.1; v3 data; `docs/final_eval_v3/data/v3x_vs_B1.csv`, `conf_conditions.csv`)
dE2000 from the original over moved objects (mean): B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147). B1 Tier-1 changes 0, naturalness violations 0, cap violations 0 in 216 cells (V4-constraints: pass; rescored v3: naturalness B1 0.000, Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463, 216 cells, `paper/data/final_eval_v4__data__rescored__v3root__data__conf_conditions.csv`). Flicker: bench stability table (09).

## V5 Rendered vs predicted (real WebGL; PR section 6; CONFIRMATORY; UNAFFECTED-BY-ID-BUG)
Pass criterion: r >= 0.7 and mean abs difference <= 0.15 for B1: **PASS**. B1: Pearson r 0.986, MAD 0.030 (solver R_all 0.665 vs rendered 0.635, n = 60 cell-repeats with confusable pairs); Enhanced r 0.940, MAD 0.056; Standard r 0.965, MAD 0.025. Between-repeat SD of rendered R_all per cell: B1 0.001, Enhanced 0.007, Standard 0.000. Rendered pixels give a smaller number than solver predictions for every variant (mean -0.025 to -0.05). Scope: 8 scenes (road, city_street, g16-g21) x 3 observers x 3 repeats x 3 variants = 216 rows; built-in scenes not run (D10). Details in `10_results_system_rendering.md`.

## Plate test (model-observer, not clinical; PV32 7.2; V3.2; `paper/data/final_eval_v3__v3_2__data__conf32__R5_plate.csv`)
Sanity criteria: normal vision on original pass rate >= 0.95 AND CVD-on-original <= 0.5 x normal. Result (RV R5): normal 0.92, CVD-on-original 0.84: sensitivity criterion FAILS, test **uninformative** on all variants (D13: first debug run passed 94-100% for uncorrected CVD, a luminance cue; luminance-controlled variant added, EXPLORATORY; D18: both variants fail). B1 minus identity +0.16 [0.07, 0.28] shown but not interpretable.

## Power-based study protocol (R5; `docs/STUDY_PROTOCOL.md`; no participants run)
From measured paired d_z 1.99: n 5; with 50% shrink: 11; plan 14 CVD + 10 controls (RV R5). `docs/final_eval_v3/v3_2/data/R5_power.csv`.

## Summary of what validation does and does not establish
Established (simulator-internal): M1 equals its library source; S_BRE agrees with a Brettel-style model for protan/deutan; V5 rendered agreement. Not established: simulator accuracy against physiology; Viénot constants; tritan models; any human outcome; metric R as a stand-alone discriminator (V2 fails on R_all; random scores R_HO 0.835).


<!-- ===== 06_id_buffer_correction.md ===== -->

# 06 The id-buffer correction (D27): old vs rescored

Sources: `docs/final_eval_v4/CORRECTION_NOTICE.md` (CN), `docs/final_eval_v4/DEVIATIONS.md` D27 (D4), `docs/final_eval_v4/RESCORE_REPORT.md` (RR), `docs/final_eval_v4/diagnostics/flip_diagnostic.json` (copied: `paper/data/final_eval_v4__diagnostics__flip_diagnostic.json`). Labels: OLD = CONFIRMATORY-ON-MISALIGNED-MASKS; NEW = EXPLORATORY-RESCORED (same scoring code, scenes and seeds; data already seen). No frozen file, hash, baseline or old output was edited; the fix is a V4-side loader (`docs/final_eval_v4/code/fliploader.py`).

## 1. The bug
`eval/pwlib.read_levels` flips the `before`/`after` float images (`[::-1]`) to top-down but returns the id buffer untouched (`ids_flip=True` is set and never read); `viewer/src/panels.ts readLevels` reads all three buffers bottom-up. The saved `A.png`/`D.png` are top-down and `ids.npy` is bottom-up (CN section 1). Every offline consumer paired `ids` with `A`/`D` unflipped: `eval/objects.py` (`Cell`, `medians`), `eval/metrics.py`, `eval_v2/*` (View, pairs, recolour, Tier-1 check, SSIM masks) and all v3/v3.2/v3.3 runners. Effect: per-object median colours, confusable-pair lists, recolour mask, Tier-1 changed check and per-object fidelity used a vertically mirrored mask. Consumers of `ids.npy`: `eval/capture.py` (writer), `eval/objects.py`, `eval_v2/illum.py`, `eval_v2/b1_parity.py`, V4 code; in-browser code reads before/after/ids all in the same raw bottom-up order and is consistent.

## 2. How it was found and verified
Found while testing V4 task observers on a pilot render (legend-swatch medians returned sky colour). Checked independently on three old captures (v2 g01, v3_2 g22, v3_3 g28; cam0 deutan enhanced) by `docs/final_eval_v4/code/diag_flip.py`:
| capture | within-object colour std raw vs flipped | chromaticity error vs authored GLB base colour raw vs flipped |
|---|---|---|
| v2 g01 | 0.100 vs 0.044 | 0.358 vs 0.025 |
| v3_2 g22 | 0.105 vs 0.044 | 0.444 vs 0.028 |
| v3_3 g28 | 0.096 vs 0.040 | 0.256 vs 0.024 |
(Chromaticity error is the mean over objects with >= 200 px.) Overlays (synthetic scenes only): `figures/06_idbuffer_v2_g01_overlay_raw.png`, `..._flipped.png`, `06_idbuffer_v3_2_g22_overlay_*.png`, `06_idbuffer_v3_3_g28_overlay_*.png` (raw masks sit upside down against the objects). Number of cells with valid pairs rises: v3_2 87 -> 139, v3_3 168 -> 216 (CN section 3).

## 3. What is and is not affected (CN sections 2 and 4)
- Touches: v1 `eval/`, v2 (Track A/B, DEV/VAL/TEST, B1 tuning), v3 (g16-g21), v3.2, v3.3, v3.3-ext, V4 pilot.
- Does not touch (no `ids.npy` read): WebGL V5 rendered-vs-predicted, INTEGRITY_DE guard behaviour, PAGP. Downstream checks: pytest and vitest never load captures or `ids.npy` or build ids and images in one shared orientation; nothing edited.
- Bench x12 seeds and simulator-validation/plate test: "not examined; no capture-mask path found" (CN section 4). FM labels the bench CONFIRMATORY-VALID "not independently verified".

## 4. Old vs rescored: headline table (protan+deutan, held-out S_BRE/S_VIE, 95% scene-cluster CI; CN section 3)
| quantity | OLD (misaligned) | RESCORED |
|---|---|---|
| v3_2 B1 R_cc | 0.954 [0.816, 1.000] | 0.676 [0.554, 0.794] |
| v3_2 B1 R_HO | 0.991 | 0.946 |
| v3_2 B1 composite (old def.) | 0.483 | 0.259 |
| v3_2 B1 Kendall / SSIM | 0.552 / 0.972 | 0.439 / 0.967 |
| v3_2 B6 R_cc / composite / Kendall | 0.930 / 0.701 / 0.649 | 0.848 / 0.568 / 0.548 |
| v3_2 B3 R_cc | 0.872 | 0.820 |
| v3_2 random R_HO | 0.806 | 0.835 |
| v3_2 Enhanced composite | 0.161 | 0.086 |
| v3_2 Tier-1 changed (B1/B3/B6) | 0 | 0 |
| v3_2 B1 minus wrong-observer (R) | +0.011 [0.002, 0.024] | +0.034 [0.023, 0.044] |
| v3_2 PD transfer ratio | 0.908 [0.833, 0.946] | 0.974 [0.944, 1.025] |
| v3_2 tritan transfer ratio | 0.065 [-0.708, 0.442] | 0.125 [-0.167, 0.401] |
| v3_2 tritan B1 R_cc S_BRE / M2 | 0.501 [0.115, 0.821] / -0.756 | 0.405 [0.107, 0.621] / -0.832 |
| v3_3 B1 R_cc | 0.946 [0.846, 1.000] | 0.685 [0.618, 0.758] |
| v3_3 B1 composite / B6 composite | 0.518 / 0.607 | 0.255 / 0.394 |
| v3_3 B1 Kendall / SSIM | 0.541 / 0.984 | 0.424 / 0.965 |
| v3_3 B1 vs B1-wrong, R_cc | 0.946 vs 0.803 | 0.685 vs 0.546 |
| v3_3 N3 PD ratio vs tritan ratio (common sims) | 0.819 vs 0.163, diff 0.656 [0.524, 0.758] | 0.774 vs 0.022, diff 0.753 [0.580, 0.998] |
| v3 (g16-g21) H1 B1-Enhanced R_all | 0.870 vs 0.179, diff 0.692 [0.597, 0.750] | 0.835 vs 0.166, diff 0.669 [0.639, 0.700] |
| v3 H7 B1-Enhanced Kendall | -0.195 [-0.253, -0.121] | -0.220 [-0.258, -0.183] |

## 5. Old vs rescored: v3_2 R1 per-condition table (protan+deutan; n_old 87 -> n_new 139; RR section "v3_2 R1 stratum PD"; also `paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv`)
Columns: R = held-out R; Rcc = R_cc; comp = composite pass fraction; kend = Kendall; dE = mean dE00 from original over all visible objects; T1 = Tier-1 changed per cell. R_rand old 0.806, new 0.835 for every row.
| method | R old | R new | Rcc old | Rcc new | comp old | comp new | kend old | kend new | ssim old | ssim new | dE old | dE new | T1 old | T1 new |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 0.140 | 0.135 | -3.423 | -4.228 | 0.103 | 0.058 | 0.732 | 0.732 | 1.000 | 1.000 | 0.000 | 0.000 | 0.000 | 0.000 |
| random | 0.806 | 0.835 | 0.000 | 0.000 | 0.000 | 0.000 | 0.104 | 0.164 | 0.899 | 0.896 | 23.639 | 26.725 | 3.333 | 2.978 |
| hue_rot | 0.229 | 0.350 | -2.965 | -2.928 | 0.000 | 0.000 | 0.743 | 0.777 | 0.966 | 0.976 | 18.572 | 12.736 | 2.943 | 2.734 |
| Kuhn08 | 0.293 | 0.292 | -2.636 | -3.279 | 0.000 | 0.000 | 0.741 | 0.649 | 0.988 | 0.976 | 7.705 | 15.521 | 3.333 | 2.978 |
| M&O10 | 0.464 | 0.512 | -1.756 | -1.950 | 0.000 | 0.058 | 0.654 | 0.638 | 0.966 | 0.967 | 12.508 | 19.647 | 2.287 | 2.086 |
| err_shift | 0.347 | 0.344 | -2.360 | -2.963 | 0.011 | 0.022 | 0.698 | 0.716 | 0.979 | 0.983 | 4.461 | 6.050 | 2.023 | 1.986 |
| Enhanced | 0.343 | 0.288 | -2.379 | -3.304 | 0.161 | 0.086 | 0.652 | 0.671 | 0.982 | 0.986 | 2.496 | 2.352 | 0.345 | 0.468 |
| Standard | 0.318 | 0.266 | -2.509 | -3.437 | 0.138 | 0.094 | 0.657 | 0.675 | 0.987 | 0.989 | 1.899 | 1.651 | 0.368 | 0.511 |
| B1 | 0.991 | 0.946 | 0.954 | 0.676 | 0.483 | 0.259 | 0.552 | 0.439 | 0.972 | 0.967 | 4.867 | 8.131 | 0 | 0 |
| B3 | 0.975 | 0.970 | 0.872 | 0.820 | 0.471 | 0.460 | 0.532 | 0.532 | 0.963 | 0.960 | 6.520 | 8.682 | 0 | 0 |
| B6 | 0.986 | 0.975 | 0.930 | 0.848 | 0.701 | 0.568 | 0.649 | 0.548 | 0.981 | 0.971 | 3.959 | 7.495 | 0 | 0 |
| B1_wrong_observer | 0.980 | 0.913 | 0.896 | 0.472 | 0.460 | 0.338 | 0.551 | 0.446 | 0.972 | 0.967 | 4.829 | 8.134 | 0 | 0 |
| RS_tm (time-matched random search) | 0.934 | 0.925 | 0.661 | 0.546 | 0.149 | 0.137 | 0.365 | 0.339 | 0.957 | 0.950 | 7.476 | 11.133 | 0 | 0 |
| B1_no_cboost | 0.990 | 0.940 | 0.946 | 0.640 | 0.471 | 0.266 | 0.543 | 0.436 | 0.970 | 0.970 | 4.979 | 7.964 | 0 | 0 |
| B1_no_displacement_cost | 0.994 | 0.975 | 0.967 | 0.847 | 0.184 | 0.050 | 0.369 | 0.292 | 0.945 | 0.934 | 8.981 | 13.055 | 0 | 0 |
| B1_single_pass | 0.991 | 0.944 | 0.954 | 0.663 | 0.471 | 0.245 | 0.544 | 0.421 | 0.965 | 0.965 | 5.133 | 8.608 | 0 | 0 |
| B1_coarse_grid | 0.982 | 0.898 | 0.907 | 0.385 | 0.437 | 0.173 | 0.525 | 0.383 | 0.968 | 0.965 | 5.424 | 8.571 | 0 | 0 |
| B1_sim_S_BRE | 0.979 | 0.950 | 0.891 | 0.700 | 0.563 | 0.388 | 0.579 | 0.459 | 0.976 | 0.969 | 4.350 | 7.373 | 0 | 0 |
| B1_sim_S_VIE | 0.977 | 0.948 | 0.880 | 0.686 | 0.529 | 0.360 | 0.583 | 0.459 | 0.975 | 0.969 | 4.561 | 7.666 | 0 | 0 |
| B1_sim_S_MAC | 0.991 | 0.946 | 0.954 | 0.676 | 0.483 | 0.259 | 0.552 | 0.439 | 0.972 | 0.967 | 4.867 | 8.131 | 0 | 0 |
Sweep rows (KUHN08 alpha 0.25/0.5/0.75, tau 0/30/60; MO10 alpha 0.25/0.5/0.75 ...) are in the same CSV and in RR; not repeated here. Note: "n" is cells (87 old, 139 new, 6 scenes).
Rescored rows show an apparent increase in the cost of B1's own ablations: e.g. B1_coarse_grid R_cc 0.907 -> 0.385, i.e. under correct masks the fine grid matters for separation, which the old data hid (the old PAPER_RESULTS and CORE_CLAIM said coarse grid had no detectable effect; CN section 4 lists only the displacement-cost verdict as CHANGED, so whether the grid/boost verdicts changed was NOT CHECKED here).

## 6. Every earlier claim: UNCHANGED / CHANGED (CN section 4)
UNCHANGED (verdict same on rescored data; numbers may differ): H1-H5, H7, H8; V3.2 CORE direction (B1 separates above baselines; B1-Enhanced R_HO 0.648 -> 0.658); random separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]); B6 composite > B1 (0.70 vs 0.48 -> 0.57 vs 0.26); V2 controls all pass; PD transfer holds / tritan not (0.974 / 0.125); tritan S_BRE yes, M2 below random (0.405 / -0.832); B1 search beats time-matched random search (R_cc +0.293 -> +0.129 [0.035, 0.205]); N1 not supported as pre-registered; N2 prereg form not supported; N3 transfer failure supported (0.656 -> 0.753 [0.580, 0.998]); N3 explanation "partly" (+0.177 -> +0.141 [0.083, 0.245]); WebGL V5, INTEGRITY_DE, PAGP.
CHANGED: H6 SSIM non-inferiority supported -> not supported (diff -0.012 [-0.024, 0.001]); "B1 reaches R_cc 0.95 / is the best separator" (B3 0.82, B6 0.85 > B1 0.68); V3.2 contrasts B1-Enhanced / B1-Standard composite not supported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]); B1-Enhanced and B1-M&O10 Kendall not supported -> supported negative (-0.232, -0.199); B1-Kuhn08 SSIM -> supported negative (-0.009 [-0.017, 0.000]); B1-M&O10 composite supported -> not supported (0.201 [0.001, 0.402], LOSO fails); R6 "displacement cost buys preservation at no separation cost" (removing displacement raises R_cc 0.676 -> 0.847; B1 minus arm -0.172 [-0.264, -0.109]); N2 "plateau then cliff" (now graded: 0.85, 0.83, 0.79, 0.69 default, 0.26 at 2x, -2.34 at 4x); N3 secondary "supported without M2" (now fails, diff 0.187 [-0.003, 0.475]); v3_3 B1/B6 headline magnitudes.
NOT-RESCORED (UNTESTED-ON-CORRECT-MASKS): v1 Track A; v2 Track A/B, dev/val/test splits, B1 parameter tuning (`eval_v2/tune.py`, `load_best`); v3 extras (A1 diagnoses, ablation table, V3_matched/drop, sweep tag); v3.3 ext VirtualCity.

## 7. Consequences
V4 scenes use the corrected loader (`fliploader.install()`). V4 thresholds and power inputs come from rescored v3_2 (PV4 section 3, 5). B1 headline magnitudes in all documents written before D27 are superseded; this package uses rescored numbers as primary.


<!-- ===== 07_results_separation_constraints.md ===== -->

# 07 Results: separation and constraints

All data: simulated observers, synthetic scenes from one generator, no human data. Values printed with 3 decimals from the CSV named beside each table (full precision in the CSV; `paper/data/` copies). "OLD" = CONFIRMATORY-ON-MISALIGNED-MASKS (id bug D27); "RESCORED" = EXPLORATORY-RESCORED, primary. Methodology: `04_methodology/metrics.md`, `statistics.md`. Per-condition old-vs-rescored table: `06_id_buffer_correction.md` section 5.

## 7.1 Question A: do constrained searches separate confusable pairs more than shipped and published methods, under simulators they were not optimised on?
**Data.** Scenes g22-g27 (6 scenes, 6 cameras, protan and deutan, severities 0.4 and 1.0). Cells with at least one confusable movable pair: n = 87 OLD, n = 139 RESCORED. Random recolouring 10 seeds (31001-31010). Headline = R_HO (mean of S_BRE and S_VIE), R_cc with ceiling 1.0. Bootstrap: 10,000 scene-cluster resamples, rng 31337.
**Method.** `lib32.prep`, `rcc`; prereg `docs/final_eval_v3/v3_2/PREREG_V3_2.md` sections 2, 4, 6. Code: `docs/final_eval_v3/v3_2/code/analysis_v32.py`; rescoring `docs/final_eval_v4/code/rescore_flip.py`, `an_rescored.py`.
**Table 7.1a, RESCORED (EXPLORATORY-RESCORED; n = 139; source `docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv`).** Columns: method, n, R (held-out), R_rand, Rcc with 95% CI, R minus random with CI (d_lo, d_hi), composite pass with CI, Kendall, SSIM, dE from original, Tier-1 changed per cell.
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | R_minus_rand | d_lo | d_hi | composite | comp_lo | comp_hi | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 139 | 0.135 | 0.835 | -4.228 | -4.944 | -3.672 | -0.699 | -0.741 | -0.656 | 0.058 | 0.014 | 0.130 | 0.732 | 1.000 | 0.000 | 0.000 |
| random | 139 | 0.835 | 0.835 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.164 | 0.896 | 26.725 | 2.978 |
| hue_rot | 139 | 0.350 | 0.835 | -2.928 | -4.079 | -1.863 | -0.484 | -0.648 | -0.302 | 0.000 | 0.000 | 0.000 | 0.777 | 0.976 | 12.736 | 2.734 |
| Kuhn08 | 139 | 0.292 | 0.835 | -3.279 | -3.796 | -2.816 | -0.542 | -0.633 | -0.475 | 0.000 | 0.000 | 0.000 | 0.649 | 0.976 | 15.521 | 2.978 |
| M&O10 | 139 | 0.512 | 0.835 | -1.950 | -2.314 | -1.518 | -0.323 | -0.405 | -0.239 | 0.058 | 0.000 | 0.183 | 0.638 | 0.967 | 19.647 | 2.086 |
| err_shift | 139 | 0.344 | 0.835 | -2.963 | -3.512 | -2.492 | -0.490 | -0.560 | -0.418 | 0.022 | 0.000 | 0.069 | 0.716 | 0.983 | 6.050 | 1.986 |
| Enhanced | 139 | 0.288 | 0.835 | -3.304 | -3.621 | -2.987 | -0.547 | -0.580 | -0.518 | 0.086 | 0.014 | 0.177 | 0.671 | 0.986 | 2.352 | 0.468 |
| Standard | 139 | 0.266 | 0.835 | -3.437 | -3.888 | -3.036 | -0.568 | -0.615 | -0.526 | 0.094 | 0.028 | 0.168 | 0.675 | 0.989 | 1.651 | 0.511 |
| B1 | 139 | 0.946 | 0.835 | 0.676 | 0.554 | 0.794 | 0.112 | 0.085 | 0.145 | 0.259 | 0.174 | 0.346 | 0.439 | 0.967 | 8.131 | 0.000 |
| B3 | 139 | 0.970 | 0.835 | 0.820 | 0.735 | 0.891 | 0.136 | 0.109 | 0.164 | 0.460 | 0.279 | 0.679 | 0.532 | 0.960 | 8.682 | 0.000 |
| B6 | 139 | 0.975 | 0.835 | 0.848 | 0.763 | 0.916 | 0.140 | 0.114 | 0.164 | 0.568 | 0.453 | 0.683 | 0.548 | 0.971 | 7.495 | 0.000 |
| B1_wrong_observer | 139 | 0.913 | 0.835 | 0.472 | 0.295 | 0.666 | 0.078 | 0.045 | 0.121 | 0.338 | 0.245 | 0.428 | 0.446 | 0.967 | 8.134 | 0.000 |
| RS_tm | 139 | 0.925 | 0.835 | 0.546 | 0.448 | 0.614 | 0.090 | 0.071 | 0.112 | 0.137 | 0.064 | 0.212 | 0.339 | 0.950 | 11.133 | 0.000 |
**Table 7.1b, OLD (CONFIRMATORY-ON-MISALIGNED-MASKS; n = 87; source `docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv`).** Same columns. Superseded values, shown for comparison only.
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | R_minus_rand | d_lo | d_hi | composite | comp_lo | comp_hi | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 87 | 0.140 | 0.806 | -3.423 | -5.649 | -2.168 | -0.665 | -0.757 | -0.562 | 0.103 | 0.032 | 0.211 | 0.732 | 1.000 | 0.000 | 0.000 |
| random | 87 | 0.806 | 0.806 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.104 | 0.899 | 23.639 | 3.333 |
| hue_rot | 87 | 0.229 | 0.806 | -2.965 | -4.806 | -1.924 | -0.576 | -0.648 | -0.491 | 0.000 | 0.000 | 0.000 | 0.743 | 0.966 | 18.572 | 2.943 |
| Kuhn08 | 87 | 0.293 | 0.806 | -2.636 | -3.611 | -2.164 | -0.512 | -0.617 | -0.433 | 0.000 | 0.000 | 0.000 | 0.741 | 0.988 | 7.705 | 3.333 |
| M&O10 | 87 | 0.464 | 0.806 | -1.756 | -2.310 | -1.110 | -0.341 | -0.534 | -0.160 | 0.000 | 0.000 | 0.000 | 0.654 | 0.966 | 12.508 | 2.287 |
| err_shift | 87 | 0.347 | 0.806 | -2.360 | -3.663 | -1.673 | -0.459 | -0.552 | -0.361 | 0.011 | 0.000 | 0.034 | 0.698 | 0.979 | 4.461 | 2.023 |
| Enhanced | 87 | 0.343 | 0.806 | -2.379 | -4.291 | -1.329 | -0.462 | -0.587 | -0.351 | 0.161 | 0.069 | 0.278 | 0.652 | 0.982 | 2.496 | 0.345 |
| Standard | 87 | 0.318 | 0.806 | -2.509 | -4.506 | -1.344 | -0.488 | -0.602 | -0.351 | 0.138 | 0.069 | 0.241 | 0.657 | 0.987 | 1.899 | 0.368 |
| B1 | 87 | 0.991 | 0.806 | 0.954 | 0.816 | 1.000 | 0.185 | 0.116 | 0.256 | 0.483 | 0.260 | 0.747 | 0.552 | 0.972 | 4.867 | 0.000 |
| B3 | 87 | 0.975 | 0.806 | 0.872 | 0.682 | 0.958 | 0.169 | 0.093 | 0.249 | 0.471 | 0.350 | 0.625 | 0.532 | 0.963 | 6.520 | 0.000 |
| B6 | 87 | 0.986 | 0.806 | 0.930 | 0.819 | 0.984 | 0.181 | 0.112 | 0.255 | 0.701 | 0.580 | 0.833 | 0.649 | 0.981 | 3.959 | 0.000 |
| B1_wrong_observer | 87 | 0.980 | 0.806 | 0.896 | 0.723 | 0.980 | 0.174 | 0.099 | 0.251 | 0.460 | 0.250 | 0.710 | 0.551 | 0.972 | 4.829 | 0.000 |
| RS_tm | 87 | 0.934 | 0.806 | 0.661 | 0.478 | 0.849 | 0.129 | 0.083 | 0.191 | 0.149 | 0.041 | 0.262 | 0.365 | 0.957 | 7.476 | 0.000 |
**Reading (only what the numbers support).** B1, B3, B6 and the time-matched random search (RS_tm) are far above the shipped (Standard, Enhanced) and reproduced (Kuhn08, M&O10, err_shift, hue_rot) methods on R_cc (baselines negative: -1.95 to -4.23 rescored). B1's rescored R_cc 0.676 is below B3 (0.820) and B6 (0.848): B1 is not the best separator after correction. Random recolouring has R_HO 0.835 by itself, so R_HO alone has a high floor; B1's margin over random on R is +0.112 (CI in table). **What it does NOT show:** that the constrained search helps people; that B1 beats B6; any tritan result (see 08); generalisation beyond the g22-g27 generator.

## 7.2 Contrasts with mixed model, cluster-robust OLS and leave-one-scene-out (protan+deutan; R4)
Columns: diff = mean paired difference B1 minus comparator; mm_lo/hi = mixed-model Wald 95% CI; cr_lo/hi = cluster-robust (CR1) CI; loso_survives = same sign and CI excludes 0 in every leave-one-scene-out; scenes_same_sign = scenes (of 6) whose scene-mean has the overall sign; mm_p_holm = Holm-adjusted mixed-model p; supported = all conditions of PV32 section 6.2. Metrics: sep = R_HO, kend = Kendall, ssim = SSIM, (composite rows follow in the CSV).
**Table 7.2a RESCORED (n = 139 cells, 6 scenes; `rescored/v32root/data/conf32/R4_contrasts_PD.csv`).**
| contrast | metric | n | diff | mm_lo | mm_hi | cr_lo | cr_hi | loso_survives | scenes_same_sign | mm_p_holm | supported |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 139 | 0.658 | 0.601 | 0.714 | 0.583 | 0.733 | True | 6 | 0.000 | True |
| B1-Standard | sep | 139 | 0.680 | 0.619 | 0.738 | 0.603 | 0.758 | True | 6 | 0.000 | True |
| B1-Kuhn08 | sep | 139 | 0.654 | 0.548 | 0.756 | 0.515 | 0.794 | True | 6 | 0.000 | True |
| B1-M&O10 | sep | 139 | 0.434 | 0.316 | 0.548 | 0.279 | 0.590 | True | 6 | 0.000 | True |
| B1-err_shift | sep | 139 | 0.602 | 0.501 | 0.695 | 0.476 | 0.728 | True | 6 | 0.000 | True |
| B1-random | sep | 139 | 0.112 | 0.078 | 0.145 | 0.067 | 0.156 | True | 6 | 0.000 | True |
| B1-hue_rot | sep | 139 | 0.596 | 0.369 | 0.802 | 0.317 | 0.875 | True | 6 | 0.000 | True |
| B1-Enhanced | kend | 139 | -0.232 | -0.283 | -0.182 | -0.298 | -0.166 | True | 6 | 0.000 | True |
| B1-Standard | kend | 139 | -0.236 | -0.277 | -0.196 | -0.289 | -0.183 | True | 6 | 0.000 | True |
| B1-Kuhn08 | kend | 139 | -0.210 | -0.299 | -0.126 | -0.324 | -0.095 | True | 6 | 0.000 | True |
| B1-M&O10 | kend | 139 | -0.199 | -0.304 | -0.103 | -0.330 | -0.069 | True | 6 | 0.000 | True |
| B1-err_shift | kend | 139 | -0.277 | -0.300 | -0.253 | -0.308 | -0.245 | True | 6 | 0.000 | True |
| B1-random | kend | 139 | 0.275 | 0.215 | 0.330 | 0.205 | 0.345 | True | 6 | 0.000 | True |
| B1-hue_rot | kend | 139 | -0.338 | -0.380 | -0.297 | -0.392 | -0.283 | True | 6 | 0.000 | True |
| B1-Enhanced | ssim | 139 | -0.019 | -0.028 | -0.009 | -0.032 | -0.006 | True | 6 | 0.001 | True |
| B1-Standard | ssim | 139 | -0.022 | -0.035 | -0.008 | -0.039 | -0.004 | True | 6 | 0.006 | True |
| B1-Kuhn08 | ssim | 139 | -0.009 | -0.015 | -0.002 | -0.017 | -0.000 | True | 5 | 0.022 | True |
| B1-M&O10 | ssim | 139 | 0.000 | -0.006 | 0.007 | -0.009 | 0.009 | False | 2 | 0.953 | False |
| B1-err_shift | ssim | 139 | -0.015 | -0.021 | -0.009 | -0.023 | -0.008 | True | 6 | 0.000 | True |
| B1-random | ssim | 139 | 0.072 | 0.051 | 0.091 | 0.045 | 0.098 | True | 6 | 0.000 | True |
| B1-hue_rot | ssim | 139 | -0.009 | -0.025 | 0.007 | -0.030 | 0.012 | False | 5 | 0.512 | False |
| B1-Enhanced | comp | 139 | 0.173 | 0.045 | 0.296 | 0.012 | 0.334 | True | 5 | 0.024 | True |
| B1-Standard | comp | 139 | 0.165 | 0.039 | 0.289 | 0.003 | 0.328 | True | 5 | 0.024 | True |
| B1-Kuhn08 | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
| B1-M&O10 | comp | 139 | 0.201 | 0.034 | 0.357 | 0.001 | 0.402 | False | 5 | 0.024 | False |
| B1-err_shift | comp | 139 | 0.237 | 0.129 | 0.344 | 0.097 | 0.377 | True | 6 | 0.000 | True |
| B1-random | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
| B1-hue_rot | comp | 139 | 0.259 | 0.164 | 0.355 | 0.133 | 0.385 | True | 6 | 0.000 | True |
**Per-scene effects on R_HO, RESCORED (copied string from the CSV column `scene_effects`).**
| contrast | scene_effects |
|---|---|
| B1-Enhanced | g22:0.605;g23:0.606;g24:0.746;g25:0.747;g26:0.606;g27:0.630 |
| B1-Standard | g22:0.602;g23:0.760;g24:0.702;g25:0.762;g26:0.598;g27:0.643 |
| B1-Kuhn08 | g22:0.612;g23:0.513;g24:0.874;g25:0.731;g26:0.598;g27:0.585 |
| B1-M&O10 | g22:0.353;g23:0.262;g24:0.583;g25:0.625;g26:0.334;g27:0.432 |
| B1-err_shift | g22:0.658;g23:0.538;g24:0.756;g25:0.693;g26:0.469;g27:0.470 |
| B1-random | g22:0.095;g23:0.085;g24:0.126;g25:0.188;g26:0.101;g27:0.073 |
| B1-hue_rot | g22:0.847;g23:0.352;g24:0.824;g25:0.811;g26:0.254;g27:0.425 |
**Table 7.2b OLD (n = 87; `v3_2/data/conf32/R4_contrasts_PD.csv`).**
| contrast | metric | n | diff | mm_lo | mm_hi | cr_lo | cr_hi | loso_survives | scenes_same_sign | mm_p_holm | supported |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-Enhanced | sep | 87 | 0.648 | 0.562 | 0.727 | 0.538 | 0.758 | True | 6 | 0.000 | True |
| B1-Standard | sep | 87 | 0.673 | 0.594 | 0.748 | 0.580 | 0.767 | True | 6 | 0.000 | True |
| B1-Kuhn08 | sep | 87 | 0.698 | 0.581 | 0.875 | 0.492 | 0.904 | True | 6 | 0.000 | True |
| B1-M&O10 | sep | 87 | 0.527 | 0.229 | 0.775 | 0.171 | 0.883 | True | 6 | 0.000 | True |
| B1-err_shift | sep | 87 | 0.644 | 0.480 | 0.761 | 0.473 | 0.815 | True | 6 | 0.000 | True |
| B1-random | sep | 87 | 0.185 | 0.106 | 0.251 | 0.085 | 0.286 | True | 6 | 0.000 | True |
| B1-hue_rot | sep | 87 | 0.762 | 0.658 | 0.831 | 0.680 | 0.843 | True | 6 | 0.000 | True |
| B1-Enhanced | kend | 87 | -0.100 | -0.204 | -0.008 | -0.237 | 0.037 | False | 5 | 0.069 | False |
| B1-Standard | kend | 87 | -0.105 | -0.184 | -0.030 | -0.207 | -0.003 | True | 5 | 0.025 | True |
| B1-Kuhn08 | kend | 87 | -0.188 | -0.310 | -0.110 | -0.320 | -0.056 | True | 6 | 0.000 | True |
| B1-M&O10 | kend | 87 | -0.102 | -0.194 | 0.003 | -0.251 | 0.047 | False | 4 | 0.069 | False |
| B1-err_shift | kend | 87 | -0.146 | -0.263 | -0.043 | -0.302 | 0.010 | True | 5 | 0.025 | False |
| B1-random | kend | 87 | 0.448 | 0.290 | 0.572 | 0.234 | 0.662 | True | 6 | 0.000 | True |
| B1-hue_rot | kend | 87 | -0.191 | -0.317 | -0.087 | -0.359 | -0.023 | True | 5 | 0.003 | True |
| B1-Enhanced | ssim | 87 | -0.009 | -0.020 | 0.000 | -0.022 | 0.004 | False | 4 | 0.238 | False |
| B1-Standard | ssim | 87 | -0.014 | -0.022 | -0.006 | -0.024 | -0.004 | True | 5 | 0.003 | True |
| B1-Kuhn08 | ssim | 87 | -0.015 | -0.028 | -0.003 | -0.035 | 0.004 | True | 5 | 0.087 | False |
| B1-M&O10 | ssim | 87 | 0.006 | -0.014 | 0.024 | -0.025 | 0.037 | False | 4 | 1.000 | False |
| B1-err_shift | ssim | 87 | -0.007 | -0.025 | 0.011 | -0.036 | 0.022 | False | 3 | 1.000 | False |
| B1-random | ssim | 87 | 0.073 | 0.064 | 0.084 | 0.059 | 0.087 | True | 6 | 0.000 | True |
| B1-hue_rot | ssim | 87 | 0.006 | -0.008 | 0.021 | -0.015 | 0.028 | False | 5 | 1.000 | False |
| B1-Enhanced | comp | 87 | 0.322 | -0.024 | 0.592 | -0.154 | 0.797 | True | 4 | 0.070 | False |
| B1-Standard | comp | 87 | 0.345 | 0.062 | 0.570 | -0.041 | 0.730 | True | 6 | 0.030 | False |
| B1-Kuhn08 | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-M&O10 | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-err_shift | comp | 87 | 0.471 | 0.230 | 0.698 | 0.091 | 0.851 | True | 6 | 0.000 | True |
| B1-random | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
| B1-hue_rot | comp | 87 | 0.483 | 0.244 | 0.703 | 0.108 | 0.858 | True | 6 | 0.000 | True |
**Per-scene effects on R_HO, OLD.**
| contrast | scene_effects |
|---|---|
| B1-Enhanced | g22:0.800;g23:0.598;g24:0.594;g25:0.628;g26:0.568;g27:0.584 |
| B1-Standard | g22:0.712;g23:0.786;g24:0.601;g25:0.646;g26:0.426;g27:0.626 |
| B1-Kuhn08 | g22:0.499;g23:0.562;g24:0.845;g25:0.868;g26:0.970;g27:0.699 |
| B1-M&O10 | g22:0.300;g23:0.241;g24:0.948;g25:0.743;g26:0.060;g27:0.684 |
| B1-err_shift | g22:0.743;g23:0.484;g24:0.761;g25:0.750;g26:0.604;g27:0.332 |
| B1-random | g22:0.120;g23:0.129;g24:0.300;g25:0.267;g26:0.174;g27:0.074 |
| B1-hue_rot | g22:0.824;g23:0.757;g24:0.842;g25:0.759;g26:0.562;g27:0.564 |
**Reading.** The separation advantage over every comparator is supported by both models, Holm-adjusted, and survives every leave-one-scene-out, before and after rescoring. Verdict flips listed in `06` section 6: composite vs Enhanced/Standard, Kendall vs Enhanced and M&O10, SSIM vs Kuhn08 (now supported, negative), composite vs M&O10 (now not supported). **What it does NOT show:** a "benefit" on Kendall or SSIM: B1 is lower than most comparators on both (negative differences).

## 7.3 Constraints and preservation
- **Tier-1 changed (per cell).** B1, B3, B6: 0 before and after rescoring; Enhanced 0.345 -> 0.468, Standard 0.368 -> 0.511 (table 7.1, column tier1). Random 3.333 -> 2.978. Source RR. v3 g16-g21: B1 0 vs Enhanced 0.236 (OLD) -> 0 vs 0.347 (RESCORED, diff -0.347 [-0.398, -0.287], n = 216) (7.4).
- **Naturalness violations.** v3 g16-g21: B1 0 in 216 cells (OLD and RESCORED); RESCORED Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463 (`rescored/v3root/data/conf_conditions.csv`). v3_2 and v3_3 rescored aggregate naturalness: NOT FOUND (per-cell rows only in `docs/final_eval_v4/data/rescored/v32/rows`, `v33/rows`).
- **Kendall (relationship preservation).** B1 0.552 -> 0.439, B6 0.649 -> 0.548, B3 0.532 -> 0.532, Enhanced 0.652 -> 0.671 (v3_2). v3 H7: B1 minus Enhanced -0.195 [-0.253, -0.121] OLD -> -0.220 [-0.258, -0.183] RESCORED. V4 s01: B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306 (threshold 0.56 unmet; one scene, no CI; V4R section 2).
- **SSIM.** B1 0.972 -> 0.967, B6 0.981 -> 0.971, B3 0.963 -> 0.960 (v3_2); v3 H6 B1 vs Enhanced -0.0003 [-0.009, 0.009] supported (OLD) -> -0.012 [-0.024, 0.001] NOT supported (RESCORED).
- **Composite pass.** B1 0.483 -> 0.259, B6 0.701 -> 0.568, B3 0.471 -> 0.460, Enhanced 0.161 -> 0.086, Standard 0.138 -> 0.094; random 0.000. B6 > B1 in both. Composite thresholds (R_HO >= 0.5, Kendall >= 0.5, SSIM >= 0.95) were round numbers chosen after seeing g16-g21 means.
- **dE from original.** B1 4.867 -> 8.131 (v3_2); v3 `de_orig_moved`: B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147) (`docs/final_eval_v3/data/v3x_vs_B1.csv`; v3, OLD).
**What 7.3 does NOT show:** that B1 preserves relationships as well as Enhanced (it does not: Kendall lower in every table); that rank-order loss matters perceptually (not measured).

## 7.4 v3 Track S hypotheses H1-H8 (g16-g21; R_all legacy metric; EXPLORATORY-V3.1 caveat: R_all includes M1, which B1 optimises)
Question: does B1 exceed shipped and published methods on the pre-registered R_all, and what are its costs? Data: 6 scenes, 216 cells maximum; OLD n = 156 (R metrics, cells without pairs excluded; H5 102; H7 147; H6 and H8 216); RESCORED n = 216 (H5 144; H7 209; `rescored/v3root/data/conf_hypotheses.csv`). Holm over 8; supported only if Holm p < .05, CI excludes null, and sign agrees in >= 5 of 6 scenes.
**Table 7.4a OLD (`docs/final_eval_v3/data/conf_hypotheses.csv`; CONFIRMATORY-ON-MISALIGNED-MASKS).**
| id | cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | cliff | scenes_agree | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1 | B1 | C3 | R_all | 156 | 0.870 | 0.179 | 0.692 | 0.597 | 0.750 | 0.000 | 0.853 | 6 | SUPPORTED |
| H2 | B1 | C2 | R_all | 156 | 0.870 | 0.138 | 0.732 | 0.645 | 0.806 | 0.000 | 0.904 | 6 | SUPPORTED |
| H3 | B1 | KUHN08 | R_all | 156 | 0.870 | 0.430 | 0.440 | 0.333 | 0.540 | 0.000 | 0.654 | 5 | SUPPORTED |
| H4 | B1 | MO10 | R_all | 156 | 0.870 | 0.437 | 0.434 | 0.336 | 0.544 | 0.000 | 0.615 | 6 | SUPPORTED |
| H5 | B1 | DALT_ER | R_all | 102 | 0.977 | 0.287 | 0.690 | 0.624 | 0.766 | 0.000 | 0.882 | 6 | SUPPORTED |
| H6 | B1 | C3 | F | 216 | 0.987 | 0.987 | -0.000 | -0.009 | 0.009 | 0.000 | -0.102 | 2 | SUPPORTED |
| H7 | B1 | C3 | kendall_sub | 147 | 0.570 | 0.765 | -0.195 | -0.253 | -0.121 | 0.000 | -0.490 | 6 | SUPPORTED |
| H8 | B1 | C3 | tier1_changed | 216 | 0.000 | 0.236 | -0.236 | -0.361 | -0.120 | 0.000 | -0.199 | 6 | SUPPORTED |
**Table 7.4b RESCORED (`rescored/v3root/data/conf_hypotheses.csv`; EXPLORATORY-RESCORED).**
| id | cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | cliff | scenes_agree | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1 | B1 | C3 | R_all | 216 | 0.835 | 0.166 | 0.669 | 0.639 | 0.700 | 0.000 | 0.954 | 6 | SUPPORTED |
| H2 | B1 | C2 | R_all | 216 | 0.835 | 0.103 | 0.732 | 0.695 | 0.772 | 0.000 | 0.977 | 6 | SUPPORTED |
| H3 | B1 | KUHN08 | R_all | 216 | 0.835 | 0.335 | 0.500 | 0.384 | 0.617 | 0.000 | 0.796 | 6 | SUPPORTED |
| H4 | B1 | MO10 | R_all | 216 | 0.835 | 0.407 | 0.428 | 0.316 | 0.565 | 0.000 | 0.769 | 6 | SUPPORTED |
| H5 | B1 | DALT_ER | R_all | 144 | 0.912 | 0.325 | 0.587 | 0.553 | 0.626 | 0.000 | 0.986 | 6 | SUPPORTED |
| H6 | B1 | C3 | F | 216 | 0.975 | 0.987 | -0.012 | -0.024 | 0.001 | 0.000 | -0.407 | 5 | not supported |
| H7 | B1 | C3 | kendall_sub | 209 | 0.456 | 0.676 | -0.220 | -0.258 | -0.183 | 0.000 | -0.842 | 6 | SUPPORTED |
| H8 | B1 | C3 | tier1_changed | 216 | 0.000 | 0.347 | -0.347 | -0.398 | -0.287 | 0.000 | -0.259 | 6 | SUPPORTED |
Condition names in the CSV: C3 = Enhanced, C2 = Standard, KUHN08, MO10, DALT_ER = error-shift (copied from `PREREG_V3.md` section 1). Caveats from the source (PR section 1): (1) R_all averages M1, M2, M3, and B1 optimises under M1; scoring under held-out Brettel (R_S_BRE, OLD masks) gives B1 0.957 vs 0.333 / 0.314 / 0.447 / 0.448 / 0.366 (Enhanced, Standard, Kuhn, M&O, error-shift; H1-H5 rows, B1 0.979 on the 102 cells of H5) (EXPLORATORY, `docs/final_eval_v3/data/conf_heldout_H.csv`). (2) Random recolouring scores R_all 0.776-0.816 (3 seeds); B1 beats it by +0.094 [0.035, 0.144] on R_all (Holm p = 5e-4) and +0.149 under Brettel. (3) 60 of 216 cells have no confusable pair (OLD). (4) 13 of 14 B1 failure cells are tritan (`docs/final_eval_v3/logs/failure_analysis.log`; tritan R_all 0.4 is 0.56 under M1 but 0.99 under Brettel).
**Reading.** H1-H5 supported old and rescored (R_all, direction unchanged). H6 flips to not supported. H7 stays a negative finding (B1 worse than Enhanced on Kendall). H8 supported. **Not shown:** that R_all discriminates good from random correction: V2 criteria (ii) for R_all and (iii) FAIL (see 05).

## 7.5 Replication on new scenes g28-g33 (v3_3), B1 and B6 headline
protan+deutan, held-out; OLD n = 168 cells, RESCORED n = 216. B1 R_cc 0.946 [0.846, 1.000] -> 0.685 [0.618, 0.758]; composite B1 0.518 -> 0.255, B6 0.607 -> 0.394; Kendall B1 0.541 -> 0.424; SSIM B1 0.984 -> 0.965; random R_HO 0.845 [0.831, 0.857] on g28-g33 (RESCORED, `rescored/v33_analysis/n1_methods.csv`); the core table (g22-g27) has random 0.835, a different data set. Composite pass with CI (`n1_methods.csv`, PD held-out, all severities): B1 0.255 [0.148, 0.357] (RESCORED) vs 0.518 [0.400, 0.646] (OLD); B6 0.394 [0.255, 0.532] (RESCORED) vs 0.607 [0.500, 0.730] (OLD).

## 7.6 Pareto fronts and matched preservation (R2; v3_2, protan+deutan)
Method: PV32 section 4: 11 methods, three preservation axes (Kendall, SSIM, minus dE-from-original), CI by shared scene-cluster resample; P_dom = share of replicates in which the method is dominated; robustly dominated if >= 0.95, robustly non-dominated if <= 0.05. Matched preservation: strength sweeps alpha (own CIELab interpolation, not a published parameter), no extrapolation outside the sweep range.
**RESCORED Pareto (`rescored/v32root/data/conf32/R2_pareto_PD.csv`).**
| axis | method | x | y_Rcc | on_front | n_dominating | P_dominated | robustly_dominated | robustly_nondominated |
|---|---|---|---|---|---|---|---|---|
| kendall | identity | 0.732 | -4.228 | False | 1 | 0.986 | True | False |
| kendall | random | 0.164 | 0.000 | False | 3 | 1.000 | True | False |
| kendall | hue_rot | 0.777 | -2.928 | True | 0 | 0.000 | False | True |
| kendall | Kuhn08 | 0.649 | -3.279 | False | 2 | 0.989 | True | False |
| kendall | M&O10 | 0.638 | -1.950 | True | 0 | 0.041 | False | True |
| kendall | err_shift | 0.716 | -2.963 | False | 1 | 0.531 | False | False |
| kendall | Enhanced | 0.671 | -3.304 | False | 2 | 0.978 | True | False |
| kendall | Standard | 0.675 | -3.437 | False | 2 | 0.963 | True | False |
| kendall | B1 | 0.439 | 0.676 | False | 2 | 0.998 | True | False |
| kendall | B3 | 0.532 | 0.820 | False | 1 | 0.734 | False | False |
| kendall | B6 | 0.548 | 0.848 | True | 0 | 0.000 | False | True |
| ssim | identity | 1.000 | -4.228 | True | 0 | 0.000 | False | True |
| ssim | random | 0.896 | 0.000 | False | 3 | 1.000 | True | False |
| ssim | hue_rot | 0.976 | -2.928 | True | 0 | 0.522 | False | False |
| ssim | Kuhn08 | 0.976 | -3.279 | False | 2 | 0.969 | True | False |
| ssim | M&O10 | 0.967 | -1.950 | False | 2 | 0.977 | True | False |
| ssim | err_shift | 0.983 | -2.963 | True | 0 | 0.102 | False | False |
| ssim | Enhanced | 0.986 | -3.304 | True | 0 | 0.381 | False | False |
| ssim | Standard | 0.989 | -3.437 | True | 0 | 0.212 | False | False |
| ssim | B1 | 0.967 | 0.676 | False | 1 | 0.968 | True | False |
| ssim | B3 | 0.960 | 0.820 | False | 1 | 0.915 | False | False |
| ssim | B6 | 0.971 | 0.848 | True | 0 | 0.000 | False | True |
| negdE | identity | -0.000 | -4.228 | True | 0 | 0.000 | False | True |
| negdE | random | -26.725 | 0.000 | False | 3 | 1.000 | True | False |
| negdE | hue_rot | -12.736 | -2.928 | False | 3 | 1.000 | True | False |
| negdE | Kuhn08 | -15.521 | -3.279 | False | 5 | 1.000 | True | False |
| negdE | M&O10 | -19.647 | -1.950 | False | 3 | 1.000 | True | False |
| negdE | err_shift | -6.050 | -2.963 | True | 0 | 0.046 | False | True |
| negdE | Enhanced | -2.352 | -3.304 | True | 0 | 0.235 | False | False |
| negdE | Standard | -1.651 | -3.437 | True | 0 | 0.000 | False | True |
| negdE | B1 | -8.131 | 0.676 | False | 1 | 0.977 | True | False |
| negdE | B3 | -8.682 | 0.820 | False | 1 | 0.915 | False | False |
| negdE | B6 | -7.495 | 0.848 | True | 0 | 0.000 | False | True |
**OLD Pareto (`v3_2/data/conf32/R2_pareto_PD.csv`).**
| axis | method | x | y_Rcc | on_front | n_dominating | P_dominated | robustly_dominated | robustly_nondominated |
|---|---|---|---|---|---|---|---|---|
| kendall | identity | 0.732 | -3.423 | False | 2 | 0.972 | True | False |
| kendall | random | 0.104 | 0.000 | False | 3 | 1.000 | True | False |
| kendall | hue_rot | 0.743 | -2.965 | True | 0 | 0.410 | False | False |
| kendall | Kuhn08 | 0.741 | -2.636 | True | 0 | 0.227 | False | False |
| kendall | M&O10 | 0.654 | -1.756 | True | 0 | 0.603 | False | False |
| kendall | err_shift | 0.698 | -2.360 | True | 0 | 0.366 | False | False |
| kendall | Enhanced | 0.652 | -2.379 | False | 2 | 0.808 | False | False |
| kendall | Standard | 0.657 | -2.509 | False | 1 | 0.856 | False | False |
| kendall | B1 | 0.552 | 0.954 | True | 0 | 0.338 | False | False |
| kendall | B3 | 0.532 | 0.872 | False | 2 | 0.998 | True | False |
| kendall | B6 | 0.649 | 0.930 | True | 0 | 0.000 | False | True |
| ssim | identity | 1.000 | -3.423 | True | 0 | 0.000 | False | True |
| ssim | random | 0.899 | 0.000 | False | 3 | 1.000 | True | False |
| ssim | hue_rot | 0.966 | -2.965 | False | 7 | 1.000 | True | False |
| ssim | Kuhn08 | 0.988 | -2.636 | True | 0 | 0.236 | False | False |
| ssim | M&O10 | 0.966 | -1.756 | False | 2 | 0.999 | True | False |
| ssim | err_shift | 0.979 | -2.360 | False | 1 | 0.680 | False | False |
| ssim | Enhanced | 0.982 | -2.379 | True | 0 | 0.713 | False | False |
| ssim | Standard | 0.987 | -2.509 | True | 0 | 0.216 | False | False |
| ssim | B1 | 0.972 | 0.954 | True | 0 | 0.324 | False | False |
| ssim | B3 | 0.963 | 0.872 | False | 2 | 0.998 | True | False |
| ssim | B6 | 0.981 | 0.930 | True | 0 | 0.017 | False | True |
| negdE | identity | -0.000 | -3.423 | True | 0 | 0.000 | False | True |
| negdE | random | -23.639 | 0.000 | False | 3 | 1.000 | True | False |
| negdE | hue_rot | -18.572 | -2.965 | False | 8 | 1.000 | True | False |
| negdE | Kuhn08 | -7.705 | -2.636 | False | 6 | 1.000 | True | False |
| negdE | M&O10 | -12.508 | -1.756 | False | 3 | 1.000 | True | False |
| negdE | err_shift | -4.461 | -2.360 | False | 1 | 0.937 | False | False |
| negdE | Enhanced | -2.496 | -2.379 | True | 0 | 0.312 | False | False |
| negdE | Standard | -1.899 | -2.509 | True | 0 | 0.003 | False | True |
| negdE | B1 | -4.867 | 0.954 | True | 0 | 0.338 | False | False |
| negdE | B3 | -6.520 | 0.872 | False | 2 | 0.998 | True | False |
| negdE | B6 | -3.959 | 0.930 | True | 0 | 0.000 | False | True |
**RESCORED matched preservation (`R2_matched_PD.csv`).**
| sweep | axis | B1_x | B1_Rcc | curve_Rcc_at_B1x | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| Kuhn08_alpha | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| Kuhn08_alpha | dE_orig | -8.131 | 0.676 | -3.792 | 4.468 | 3.990 | 5.055 | True |
| Kuhn08_tau | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| Kuhn08_tau | dE_orig | -8.131 | 0.676 | nan | nan | nan | nan | False |
| M&O10_alpha | kendall | 0.439 | 0.676 | nan | nan | nan | nan | False |
| M&O10_alpha | dE_orig | -8.131 | 0.676 | -4.013 | 4.689 | 4.234 | 5.271 | True |
**OLD matched preservation.**
| sweep | axis | B1_x | B1_Rcc | curve_Rcc_at_B1x | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| Kuhn08_alpha | kendall | 0.552 | 0.954 | nan | nan | nan | nan | False |
| Kuhn08_alpha | dE_orig | -4.867 | 0.954 | -3.157 | 4.110 | 3.243 | 6.009 | True |
| Kuhn08_tau | kendall | 0.552 | 0.954 | nan | nan | nan | nan | False |
| Kuhn08_tau | dE_orig | -4.867 | 0.954 | nan | nan | 3.190 | 4.162 | False |
| M&O10_alpha | kendall | 0.552 | 0.954 | nan | nan | 2.553 | 6.789 | False |
| M&O10_alpha | dE_orig | -4.867 | 0.954 | -3.279 | 4.232 | 3.233 | 6.178 | True |
Source narrative (OLD, RV R2, CC): "B1 is on the front on all three axes but not robustly (P_dominated 0.34 on Kendall); B6 nearly dominates it; B3, Standard, Enhanced, random, identity dominated; at matched dE-from-original B1 beats both sweeps (+4.1 and +4.2 R_cc, CI > 0); matched Kendall NOT TESTABLE (B1's Kendall 0.55 lies below every sweep point)". Rescored narrative text: NOT FOUND in a document (tables above are the rescored data). **Not shown:** that B1 is uniquely Pareto-optimal.


**Figures (re-plotted from the rescored CSVs, EXPLORATORY-RESCORED; `14_figure_index.md`):** `figures/07_rescored_Rcc_composite_all_methods.png` (7.1), `figures/07_rescored_pareto_fronts.png` (7.6), `figures/07_old_vs_rescored_B1_B6.png` (06 and 7.1). Figures made on the pre-fix data are marked OLD in the index and are not used.


<!-- ===== 08_results_robustness_generalisation.md ===== -->

# 08 Results: robustness, simulator transfer, novelty claims, generalisation

Same conventions as 07 (simulated observers; OLD = CONFIRMATORY-ON-MISALIGNED-MASKS; RESCORED = EXPLORATORY-RESCORED, primary).

## 8.1 Question B: does a correction optimised under one simulator hold under others? (R3; v3_2, g22-g27)
**Method.** B1 optimised under simulator A in {M1 (= S_MAC), S_BRE, S_VIE (not tritan)} and scored under B in {M1, M2, M3, S_BRE, S_VIE (not tritan), S_MAC}; transfer ratio = mean off-diagonal R_cc / mean diagonal R_cc; transfer HOLDS iff ratio >= 0.8 with CI lower bound >= 0.6 (PV32 section 5).
**Table 8.1a RESCORED (`rescored/v32root/data/conf32/R3_transfer.csv`)**
| stratum | diag_Rcc | offdiag_Rcc | transfer_ratio | ratio_lo | ratio_hi | transfer_holds | n |
|---|---|---|---|---|---|---|---|
| PD | 0.692 | 0.674 | 0.974 | 0.944 | 1.025 | True | 144 |
| TRI | 0.946 | 0.118 | 0.125 | -0.167 | 0.401 | False | 70 |
**Table 8.1b OLD (`v3_2/data/conf32/R3_transfer.csv`)**
| stratum | diag_Rcc | offdiag_Rcc | transfer_ratio | ratio_lo | ratio_hi | transfer_holds | n |
|---|---|---|---|---|---|---|---|
| PD | 0.972 | 0.882 | 0.908 | 0.833 | 0.946 | True | 110 |
| TRI | 0.853 | 0.056 | 0.065 | -0.708 | 0.442 | False | 62 |
Reading: protan+deutan transfer holds (0.908 [0.833, 0.946] OLD -> 0.974 [0.944, 1.025] RESCORED); tritan does not (0.065 [-0.708, 0.442] -> 0.125 [-0.167, 0.401], CI includes 0, n = 62 -> 70). OLD narrative (RV R3): B1 optimised under S_BRE or S_VIE and scored under M1/S_MAC gives only 0.70-0.71 R_cc (M1 and S_MAC are the same family: duplicates in the matrix). Full matrix: `docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv`; no rescored plot of this matrix was made (MISSING in `14_figure_index.md`). **Not shown:** which simulator is correct.

## 8.2 Tritan: separate strata (never pooled with protan/deutan)
S_BRE and M2 are reported separately (PV32 section 2). M2 is the Viénot-style tritan approximation, not a published tritan model.
**RESCORED, tritan under S_BRE (n per CSV).**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 65 | 0.319 | 0.857 | -3.776 | -4.126 | -3.442 | 0.046 | 0.730 | 1.000 | 0.000 | 0.000 |
| random | 65 | 0.857 | 0.857 | 0.000 | 0.000 | 0.000 | 0.000 | 0.171 | 0.893 | 26.715 | 2.769 |
| Kuhn08 | 65 | 0.455 | 0.857 | -2.823 | -3.509 | -2.263 | 0.000 | 0.668 | 0.965 | 17.702 | 2.769 |
| M&O10 | 65 | 0.554 | 0.857 | -2.127 | -2.618 | -1.636 | 0.031 | 0.684 | 0.968 | 18.815 | 1.985 |
| Enhanced | 65 | 0.501 | 0.857 | -2.502 | -2.764 | -2.214 | 0.138 | 0.649 | 0.989 | 2.333 | 0.446 |
| Standard | 65 | 0.497 | 0.857 | -2.530 | -2.892 | -1.988 | 0.123 | 0.674 | 0.986 | 2.224 | 0.538 |
| B1 | 65 | 0.915 | 0.857 | 0.405 | 0.107 | 0.621 | 0.308 | 0.490 | 0.975 | 5.270 | 0.000 |
| B3 | 65 | 0.866 | 0.857 | 0.059 | -0.438 | 0.407 | 0.308 | 0.538 | 0.966 | 5.499 | 0.000 |
| B6 | 65 | 0.851 | 0.857 | -0.043 | -0.526 | 0.328 | 0.400 | 0.582 | 0.977 | 4.606 | 0.000 |
| B1_wrong_observer | 65 | 0.878 | 0.857 | 0.144 | -0.077 | 0.378 | 0.262 | 0.440 | 0.966 | 8.179 | 0.000 |
**RESCORED, tritan under M2.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 65 | 0.261 | 0.863 | -4.397 | -4.945 | -3.930 | 0.046 | 0.730 | 1.000 | 0.000 | 0.000 |
| random | 65 | 0.863 | 0.863 | 0.000 | 0.000 | 0.000 | 0.000 | 0.171 | 0.893 | 26.715 | 2.769 |
| Kuhn08 | 65 | 0.470 | 0.863 | -2.872 | -3.524 | -2.209 | 0.000 | 0.668 | 0.965 | 17.702 | 2.769 |
| M&O10 | 65 | 0.588 | 0.863 | -2.009 | -2.495 | -1.556 | 0.031 | 0.684 | 0.968 | 18.815 | 1.985 |
| Enhanced | 65 | 0.435 | 0.863 | -3.127 | -3.604 | -2.664 | 0.138 | 0.649 | 0.989 | 2.333 | 0.446 |
| Standard | 65 | 0.421 | 0.863 | -3.229 | -3.617 | -2.953 | 0.123 | 0.674 | 0.986 | 2.224 | 0.538 |
| B1 | 65 | 0.749 | 0.863 | -0.832 | -1.409 | -0.317 | 0.308 | 0.490 | 0.975 | 5.270 | 0.000 |
| B3 | 65 | 0.598 | 0.863 | -1.938 | -2.700 | -1.295 | 0.308 | 0.538 | 0.966 | 5.499 | 0.000 |
| B6 | 65 | 0.629 | 0.863 | -1.708 | -2.214 | -1.237 | 0.400 | 0.582 | 0.977 | 4.606 | 0.000 |
| B1_wrong_observer | 65 | 0.846 | 0.863 | -0.123 | -0.597 | 0.309 | 0.262 | 0.440 | 0.966 | 8.179 | 0.000 |
**OLD, tritan under S_BRE.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 59 | 0.256 | 0.850 | -3.949 | -5.189 | -3.205 | 0.017 | 0.797 | 1.000 | 0.000 | 0.000 |
| random | 59 | 0.850 | 0.850 | 0.000 | 0.000 | 0.000 | 0.000 | 0.093 | 0.901 | 23.198 | 2.898 |
| Kuhn08 | 59 | 0.608 | 0.850 | -1.605 | -2.275 | -0.975 | 0.000 | 0.787 | 0.980 | 12.740 | 2.898 |
| M&O10 | 59 | 0.583 | 0.850 | -1.775 | -3.036 | -1.059 | 0.000 | 0.746 | 0.967 | 12.522 | 1.864 |
| Enhanced | 59 | 0.424 | 0.850 | -2.832 | -4.297 | -1.719 | 0.102 | 0.726 | 0.988 | 2.133 | 0.407 |
| Standard | 59 | 0.454 | 0.850 | -2.634 | -3.627 | -1.757 | 0.119 | 0.722 | 0.986 | 2.341 | 0.271 |
| B1 | 59 | 0.925 | 0.850 | 0.501 | 0.115 | 0.821 | 0.492 | 0.612 | 0.980 | 3.282 | 0.000 |
| B3 | 59 | 0.859 | 0.850 | 0.061 | -0.314 | 0.390 | 0.322 | 0.572 | 0.967 | 5.128 | 0.000 |
| B6 | 59 | 0.871 | 0.850 | 0.143 | -0.200 | 0.494 | 0.356 | 0.636 | 0.984 | 2.948 | 0.000 |
| B1_wrong_observer | 59 | 0.741 | 0.850 | -0.725 | -2.124 | 0.069 | 0.390 | 0.577 | 0.980 | 3.752 | 0.000 |
**OLD, tritan under M2.**
| method | n | R | R_rand | Rcc | Rcc_lo | Rcc_hi | composite | kendall | ssim | dE_orig | tier1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 59 | 0.279 | 0.876 | -4.805 | -5.633 | -4.147 | 0.017 | 0.797 | 1.000 | 0.000 | 0.000 |
| random | 59 | 0.876 | 0.876 | 0.000 | 0.000 | 0.000 | 0.000 | 0.093 | 0.901 | 23.198 | 2.898 |
| Kuhn08 | 59 | 0.651 | 0.876 | -1.812 | -2.525 | -0.861 | 0.000 | 0.787 | 0.980 | 12.740 | 2.898 |
| M&O10 | 59 | 0.636 | 0.876 | -1.930 | -2.883 | -0.782 | 0.000 | 0.746 | 0.967 | 12.522 | 1.864 |
| Enhanced | 59 | 0.415 | 0.876 | -3.711 | -4.988 | -2.695 | 0.102 | 0.726 | 0.988 | 2.133 | 0.407 |
| Standard | 59 | 0.406 | 0.876 | -3.782 | -4.960 | -2.877 | 0.119 | 0.722 | 0.986 | 2.341 | 0.271 |
| B1 | 59 | 0.782 | 0.876 | -0.756 | -1.571 | -0.168 | 0.492 | 0.612 | 0.980 | 3.282 | 0.000 |
| B3 | 59 | 0.696 | 0.876 | -1.447 | -2.244 | -0.889 | 0.322 | 0.572 | 0.967 | 5.128 | 0.000 |
| B6 | 59 | 0.688 | 0.876 | -1.517 | -2.224 | -0.804 | 0.356 | 0.636 | 0.984 | 2.948 | 0.000 |
| B1_wrong_observer | 59 | 0.760 | 0.876 | -0.932 | -1.990 | -0.229 | 0.390 | 0.577 | 0.980 | 3.752 | 0.000 |
Reading: under S_BRE B1 R_cc 0.501 [0.115, 0.821] OLD -> 0.405 [0.107, 0.621] RESCORED; under M2 -0.756 [-1.57, -0.17] OLD -> -0.832 RESCORED (below random, unchanged verdict). So tritan results depend on which tritan model is trusted. Tritan wrong-observer margin is not significant (RV R1). **Not shown:** that tritan correction works for any real observer.

## 8.3 N1: random recolouring vs published methods on separation-only metrics (v3_3, g28-g33; PREREG_V3_3 section 4)
Claim text: "On separation-only metrics, random recolouring of a scene scores above the published methods we tested, while identity is correctly rejected; preservation-aware metrics rank random last." Published = Kuhn08, M&O10, Standard, Enhanced. Data: 6 scenes, 3 kinds x severities 0.4/0.7/1.0; headline protan+deutan held-out, severities pooled (all). OLD n = 168 cells, RESCORED n = 216.
**Table 8.3a RESCORED, PD held-out (`rescored/v33_analysis/n1_methods.csv`, regime HO, sev all).** Columns: R, mn = min pair dE00, me = mean pair dE00, rcc, comp = composite pass, kend, ssim, dE, t1 = Tier-1 changed (each with CI where printed).
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 216 | 6 | 0.169 | 0.147 | 0.187 | 5.360 | 9.309 | -4.373 | -4.761 | -3.931 | 0.065 | 0.014 | 0.125 | 0.722 | 1.000 | 0.000 | 0.000 |
| random | 216 | 6 | 0.845 | 0.831 | 0.857 | 9.597 | 26.889 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.174 | 0.895 | 26.555 | 2.917 |
| hue_rot | 216 | 6 | 0.401 | 0.289 | 0.499 | 5.465 | 12.451 | -2.874 | -3.451 | -2.410 | 0.005 | 0.000 | 0.014 | 0.783 | 0.975 | 14.655 | 2.537 |
| Kuhn08 | 216 | 6 | 0.270 | 0.138 | 0.421 | 4.089 | 12.714 | -3.724 | -4.497 | -2.883 | 0.000 | 0.000 | 0.000 | 0.584 | 0.956 | 16.046 | 2.917 |
| M&O10 | 216 | 6 | 0.391 | 0.288 | 0.482 | 3.950 | 12.298 | -2.937 | -3.715 | -2.251 | 0.042 | 0.000 | 0.125 | 0.688 | 0.974 | 15.557 | 2.028 |
| err_shift | 216 | 6 | 0.321 | 0.269 | 0.380 | 5.437 | 10.871 | -3.392 | -3.679 | -3.110 | 0.005 | 0.000 | 0.014 | 0.696 | 0.980 | 6.149 | 2.028 |
| Enhanced | 216 | 6 | 0.352 | 0.318 | 0.386 | 5.603 | 11.826 | -3.194 | -3.543 | -2.806 | 0.111 | 0.051 | 0.171 | 0.623 | 0.985 | 2.724 | 0.356 |
| Standard | 216 | 6 | 0.282 | 0.255 | 0.309 | 5.681 | 10.695 | -3.644 | -4.007 | -3.230 | 0.074 | 0.019 | 0.130 | 0.673 | 0.991 | 1.330 | 0.426 |
| B1 | 216 | 6 | 0.951 | 0.939 | 0.965 | 14.681 | 26.370 | 0.685 | 0.618 | 0.758 | 0.255 | 0.148 | 0.356 | 0.424 | 0.965 | 8.225 | 0.000 |
| B3 | 216 | 6 | 0.953 | 0.924 | 0.971 | 13.588 | 26.532 | 0.697 | 0.494 | 0.813 | 0.296 | 0.218 | 0.375 | 0.476 | 0.953 | 9.686 | 0.000 |
| B6 | 216 | 6 | 0.969 | 0.947 | 0.984 | 14.066 | 25.141 | 0.802 | 0.646 | 0.894 | 0.394 | 0.255 | 0.532 | 0.511 | 0.964 | 8.192 | 0.000 |
| B1_wrong | 216 | 6 | 0.930 | 0.914 | 0.947 | 13.509 | 25.660 | 0.546 | 0.452 | 0.651 | 0.245 | 0.144 | 0.338 | 0.428 | 0.965 | 8.225 | 0.000 |
**Table 8.3b OLD, PD held-out (`v3_3/data/analysis/n1_methods.csv`).**
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 168 | 6 | 0.119 | 0.075 | 0.172 | 7.079 | 9.109 | -4.352 | -5.995 | -3.085 | 0.030 | 0.005 | 0.069 | 0.648 | 1.000 | 0.000 | 0.000 |
| random | 168 | 6 | 0.835 | 0.787 | 0.875 | 14.885 | 26.623 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.042 | 0.900 | 24.343 | 3.095 |
| hue_rot | 168 | 6 | 0.227 | 0.126 | 0.350 | 7.551 | 9.877 | -3.696 | -5.761 | -2.310 | 0.006 | 0.000 | 0.018 | 0.687 | 0.973 | 15.046 | 2.750 |
| Kuhn08 | 168 | 6 | 0.297 | 0.179 | 0.437 | 9.991 | 17.089 | -3.266 | -4.519 | -2.407 | 0.000 | 0.000 | 0.000 | 0.612 | 0.986 | 8.721 | 3.095 |
| M&O10 | 168 | 6 | 0.314 | 0.285 | 0.341 | 7.076 | 11.091 | -3.164 | -4.498 | -2.285 | 0.018 | 0.000 | 0.073 | 0.653 | 0.971 | 9.841 | 2.006 |
| err_shift | 168 | 6 | 0.338 | 0.235 | 0.428 | 7.754 | 11.093 | -3.018 | -4.567 | -1.959 | 0.030 | 0.000 | 0.061 | 0.664 | 0.978 | 4.256 | 1.863 |
| Enhanced | 168 | 6 | 0.281 | 0.180 | 0.389 | 7.511 | 10.733 | -3.363 | -5.419 | -1.896 | 0.089 | 0.020 | 0.179 | 0.558 | 0.984 | 2.156 | 0.321 |
| Standard | 168 | 6 | 0.241 | 0.181 | 0.319 | 7.783 | 10.392 | -3.611 | -5.458 | -2.183 | 0.060 | 0.016 | 0.138 | 0.622 | 0.991 | 1.470 | 0.268 |
| B1 | 168 | 6 | 0.991 | 0.978 | 1.000 | 20.974 | 25.696 | 0.946 | 0.846 | 1.000 | 0.518 | 0.400 | 0.646 | 0.541 | 0.984 | 3.883 | 0.000 |
| B3 | 168 | 6 | 0.966 | 0.945 | 0.986 | 16.783 | 24.854 | 0.795 | 0.602 | 0.928 | 0.363 | 0.250 | 0.466 | 0.499 | 0.967 | 5.444 | 0.000 |
| B6 | 168 | 6 | 0.976 | 0.955 | 0.996 | 16.671 | 21.509 | 0.856 | 0.713 | 0.973 | 0.607 | 0.500 | 0.730 | 0.601 | 0.986 | 3.373 | 0.000 |
| B1_wrong | 168 | 6 | 0.968 | 0.943 | 0.989 | 19.439 | 24.764 | 0.803 | 0.604 | 0.940 | 0.476 | 0.350 | 0.617 | 0.561 | 0.984 | 3.878 | 0.000 |
**Criteria (pre-registered) and outcome.** (a) R_HO(random) minus best published > 0 with CI lower > 0: OLD +0.52 [0.39, 0.55] PASS; RESCORED R +0.454. (b) same on mean pair dE00: OLD +9.5 [3.5, 15.1] PASS; RESCORED +14.2. (c) composite pass rate random < minimum of four published: 0.000 vs 0.000 (Kuhn08 also 0): FAIL (tie, strict rule, not relaxed, D26) both. (d) AUC(B1 vs identity, R_HO) > 0.9 with lower CI > 0.5: OLD 0.979 [0.961, 0.994] PASS. VERDICT: N1 NOT SUPPORTED as pre-registered (criterion c), unchanged on rescore (CN section 4: TRI M2 criterion d now passes).
**Control discrimination, AUC (B1 vs control, matched cells, HO, PD; `n1_auc.csv`).** RESCORED:
| stratum | regime | sev | metric | control | auc | lo | hi |
|---|---|---|---|---|---|---|---|
| PD | HO | all | R | identity | 1.000 | 1.000 | 1.000 |
| PD | HO | all | R | random | 0.924 | 0.873 | 0.972 |
| PD | HO | all | R | B1_wrong | 0.583 | 0.569 | 0.597 |
| PD | HO | all | mn | identity | 0.995 | 0.986 | 1.000 |
| PD | HO | all | mn | random | 0.917 | 0.847 | 0.977 |
| PD | HO | all | mn | B1_wrong | 0.625 | 0.595 | 0.664 |
| PD | HO | all | me | identity | 1.000 | 1.000 | 1.000 |
| PD | HO | all | me | random | 0.431 | 0.250 | 0.611 |
| PD | HO | all | me | B1_wrong | 0.583 | 0.542 | 0.625 |
| PD | HO | all | comp | identity | 0.595 | 0.551 | 0.648 |
| PD | HO | all | comp | random | 0.627 | 0.574 | 0.678 |
| PD | HO | all | comp | B1_wrong | 0.505 | 0.479 | 0.525 |
| PD | HO | all | kend | identity | 0.019 | 0.002 | 0.051 |
| PD | HO | all | kend | random | 0.974 | 0.957 | 0.991 |
| PD | HO | all | kend | B1_wrong | 0.460 | 0.426 | 0.486 |
| PD | HO | all | ssim | identity | 0.000 | 0.000 | 0.000 |
| PD | HO | all | ssim | random | 0.995 | 0.986 | 1.000 |
| PD | HO | all | ssim | B1_wrong | 0.500 | 0.500 | 0.500 |
OLD (`v3_3/data/analysis/n1_auc.csv`):
| stratum | regime | sev | metric | control | auc | lo | hi |
|---|---|---|---|---|---|---|---|
| PD | HO | all | R | identity | 0.979 | 0.961 | 0.994 |
| PD | HO | all | R | random | 0.958 | 0.934 | 0.978 |
| PD | HO | all | R | B1_wrong | 0.539 | 0.514 | 0.562 |
| PD | HO | all | mn | identity | 0.994 | 0.984 | 1.000 |
| PD | HO | all | mn | random | 0.792 | 0.680 | 0.902 |
| PD | HO | all | mn | B1_wrong | 0.586 | 0.542 | 0.633 |
| PD | HO | all | me | identity | 0.994 | 0.984 | 1.000 |
| PD | HO | all | me | random | 0.452 | 0.189 | 0.750 |
| PD | HO | all | me | B1_wrong | 0.574 | 0.534 | 0.610 |
| PD | HO | all | comp | identity | 0.744 | 0.676 | 0.812 |
| PD | HO | all | comp | random | 0.759 | 0.700 | 0.823 |
| PD | HO | all | comp | B1_wrong | 0.521 | 0.509 | 0.530 |
| PD | HO | all | kend | identity | 0.330 | 0.117 | 0.540 |
| PD | HO | all | kend | random | 0.913 | 0.800 | 0.968 |
| PD | HO | all | kend | B1_wrong | 0.511 | 0.455 | 0.554 |
| PD | HO | all | ssim | identity | 0.006 | 0.000 | 0.016 |
| PD | HO | all | ssim | random | 1.000 | 1.000 | 1.000 |
| PD | HO | all | ssim | B1_wrong | 0.497 | 0.491 | 0.500 |
FM 5c: AUC R vs random 0.958 [0.934, 0.978] OLD, 0.924 [0.873, 0.972] RESCORED; vs wrong observer 0.539 [0.514, 0.562] OLD, 0.583 [0.569, 0.597] RESCORED. Ranks of random among all methods (`n1_ranks.csv`) and Kendall tau between method rankings (`n1_tau.csv`): in `paper/data/final_eval_v4__data__rescored__v33_analysis__n1_ranks.csv`, `..._n1_tau.csv`. OLD narrative (NC N1): random rank 1 on R, min, mean dE, R_cc among random + 4 published; rank 4-5 of 5 on composite, Kendall, SSIM; among all 11 methods R and R_cc rank 4 (below B1, B3, B6), mean pair dE rank 1, composite 10, Kendall 11, SSIM 11; tau R vs Kendall -0.38 [-0.75, -0.09], R vs SSIM -0.35 [-0.53, -0.05], mean dE vs Kendall -0.60 [-0.78, -0.27] (separation and preservation rank methods in opposite directions).
**Tritan rows.** OLD: a and b pass, c fails (0 vs 0), d passes for S_BRE (0.92) and fails for M2 (0.89 < 0.9). Tables:
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 108 | 6 | 0.381 | 0.360 | 0.402 | 5.500 | 11.566 | -4.033 | -4.672 | -3.599 | 0.009 | 0.000 | 0.028 | 0.744 | 1.000 | 0.000 | 0.000 |
| random | 108 | 6 | 0.877 | 0.866 | 0.891 | 10.427 | 28.359 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.156 | 0.895 | 26.555 | 2.917 |
| hue_rot | 108 | 6 | 0.513 | 0.443 | 0.561 | 6.343 | 13.528 | -2.957 | -3.566 | -2.476 | 0.000 | 0.000 | 0.000 | 0.737 | 0.976 | 15.904 | 2.565 |
| Kuhn08 | 108 | 6 | 0.402 | 0.331 | 0.472 | 4.904 | 12.615 | -3.857 | -4.576 | -3.162 | 0.000 | 0.000 | 0.000 | 0.647 | 0.932 | 21.658 | 2.917 |
| M&O10 | 108 | 6 | 0.542 | 0.450 | 0.640 | 4.889 | 15.351 | -2.723 | -3.297 | -2.188 | 0.028 | 0.000 | 0.083 | 0.610 | 0.972 | 18.067 | 2.028 |
| err_shift | 0 | 6 | nan | 0.000 | 0.000 | nan | nan | nan | -8.158 | -6.439 | nan | 0.000 | 0.000 | nan | nan | nan | nan |
| Enhanced | 108 | 6 | 0.554 | 0.511 | 0.589 | 6.031 | 13.863 | -2.623 | -3.061 | -2.248 | 0.093 | 0.019 | 0.194 | 0.663 | 0.984 | 2.452 | 0.491 |
| Standard | 108 | 6 | 0.519 | 0.460 | 0.579 | 5.818 | 13.129 | -2.912 | -3.142 | -2.686 | 0.074 | 0.019 | 0.148 | 0.687 | 0.989 | 1.660 | 0.389 |
| B1 | 108 | 6 | 0.882 | 0.835 | 0.923 | 12.337 | 21.673 | 0.045 | -0.509 | 0.420 | 0.361 | 0.241 | 0.481 | 0.462 | 0.978 | 4.844 | 0.000 |
| B3 | 108 | 6 | 0.815 | 0.780 | 0.850 | 9.788 | 19.349 | -0.504 | -0.955 | -0.148 | 0.278 | 0.194 | 0.380 | 0.522 | 0.977 | 4.878 | 0.000 |
| B6 | 108 | 6 | 0.801 | 0.758 | 0.840 | 10.166 | 18.254 | -0.618 | -1.187 | -0.222 | 0.389 | 0.306 | 0.481 | 0.573 | 0.983 | 3.705 | 0.000 |
| B1_wrong | 108 | 6 | 0.877 | 0.852 | 0.904 | 12.035 | 25.054 | -0.000 | -0.292 | 0.249 | 0.241 | 0.157 | 0.333 | 0.405 | 0.964 | 8.478 | 0.000 |
| method | n_cells | n_scenes | R | R_lo | R_hi | mn | me | rcc | rcc_lo | rcc_hi | comp | comp_lo | comp_hi | kend | ssim | dE | t1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| identity | 108 | 6 | 0.227 | 0.145 | 0.310 | 3.126 | 10.158 | -4.912 | -5.492 | -4.371 | 0.009 | 0.000 | 0.028 | 0.744 | 1.000 | 0.000 | 0.000 |
| random | 108 | 6 | 0.869 | 0.854 | 0.884 | 10.140 | 33.585 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.156 | 0.895 | 26.555 | 2.917 |
| hue_rot | 108 | 6 | 0.485 | 0.350 | 0.599 | 3.882 | 16.123 | -2.935 | -3.747 | -2.142 | 0.000 | 0.000 | 0.000 | 0.737 | 0.976 | 15.904 | 2.565 |
| Kuhn08 | 108 | 6 | 0.391 | 0.276 | 0.496 | 4.326 | 14.556 | -3.659 | -4.242 | -3.007 | 0.000 | 0.000 | 0.000 | 0.647 | 0.932 | 21.658 | 2.917 |
| M&O10 | 108 | 6 | 0.541 | 0.428 | 0.637 | 3.624 | 18.147 | -2.512 | -3.025 | -2.084 | 0.028 | 0.000 | 0.083 | 0.610 | 0.972 | 18.067 | 2.028 |
| err_shift | 0 | 6 | nan | 0.000 | 0.000 | nan | nan | nan | -7.644 | -5.845 | nan | 0.000 | 0.000 | nan | nan | nan | nan |
| Enhanced | 108 | 6 | 0.384 | 0.282 | 0.495 | 3.395 | 12.873 | -3.706 | -4.247 | -2.987 | 0.093 | 0.019 | 0.194 | 0.663 | 0.984 | 2.452 | 0.491 |
| Standard | 108 | 6 | 0.335 | 0.221 | 0.459 | 3.331 | 12.047 | -4.086 | -4.624 | -3.352 | 0.074 | 0.019 | 0.148 | 0.687 | 0.989 | 1.660 | 0.389 |
| B1 | 108 | 6 | 0.675 | 0.601 | 0.742 | 6.615 | 21.275 | -1.483 | -2.100 | -0.882 | 0.361 | 0.241 | 0.481 | 0.462 | 0.978 | 4.844 | 0.000 |
| B3 | 108 | 6 | 0.558 | 0.474 | 0.640 | 5.347 | 18.449 | -2.378 | -3.237 | -1.645 | 0.278 | 0.194 | 0.380 | 0.522 | 0.977 | 4.878 | 0.000 |
| B6 | 108 | 6 | 0.531 | 0.443 | 0.612 | 4.958 | 17.531 | -2.583 | -3.286 | -1.916 | 0.389 | 0.306 | 0.481 | 0.573 | 0.983 | 3.705 | 0.000 |
| B1_wrong | 108 | 6 | 0.819 | 0.767 | 0.859 | 9.622 | 26.384 | -0.387 | -0.932 | -0.053 | 0.241 | 0.157 | 0.333 | 0.405 | 0.964 | 8.478 | 0.000 |
**What N1 does NOT show:** that random beats B1, B3 or B6 (it does not on R); anything about the original full pipelines of Kuhn08/M&O10 (steps 1 and 3 of Kuhn08 replaced; Rasche, Huang, 2018+ methods not tested); that mean pair dE separates B1 from random (CI includes 0.5); human perception. Literature verdict: novel to our knowledge, with CVD-MET and the 2021 survey unread (LN).

## 8.4 N2: displacement-cost sweep and trade-off curve (v3_3; PREREG_V3_3 section 5)
Sweep: lam in {0, 6.53294, 13.06588, 26.13176 (default), 52.26353, 104.52706, 209.05412, 418.10824} (multiples 0, 0.25, 0.5, 1, 2, 4, 8, 16 of default); other B1 parameters fixed; optimised under M1; scored held-out. Hypervolume reference points R_cc = -4.0 and preservation 0.0 (Kendall), 0.80 (SSIM), -30 (minus dE_orig).
**Hypervolume, RESCORED (`rescored/v33_analysis/n2_hv.csv`; hv_sweep vs hv_published, diff with CI).**
| stratum | regime | axis | hv_sweep | hv_published | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | 2.686 | 0.731 | 1.955 | 1.518 | 2.307 | True |
| PD | HO | ssim | 0.878 | 0.196 | 0.682 | 0.587 | 0.750 | True |
| PD | HO | ndE | 122.059 | 26.189 | 95.870 | 87.128 | 102.159 | True |
| TRI | HO_BRE | kend | 2.424 | 0.939 | 1.486 | 0.945 | 1.719 | True |
| TRI | HO_BRE | ssim | 0.785 | 0.259 | 0.525 | 0.385 | 0.578 | True |
| TRI | HO_BRE | ndE | 112.855 | 38.785 | 74.069 | 62.437 | 80.829 | True |
| TRI | HO_M2 | kend | 1.592 | 0.925 | 0.667 | -0.007 | 1.218 | False |
| TRI | HO_M2 | ssim | 0.575 | 0.259 | 0.316 | 0.122 | 0.493 | True |
| TRI | HO_M2 | ndE | 81.582 | 22.338 | 59.244 | 39.046 | 74.478 | True |
**Hypervolume, OLD (`v3_3/data/analysis/n2_hv.csv`).**
| stratum | regime | axis | hv_sweep | hv_published | diff | lo | hi | supported |
|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | 2.906 | 0.546 | 2.360 | 1.579 | 3.033 | True |
| PD | HO | ssim | 0.944 | 0.156 | 0.788 | 0.539 | 0.944 | True |
| PD | HO | ndE | 137.680 | 22.114 | 115.566 | 78.084 | 138.160 | True |
| TRI | HO_BRE | kend | 2.736 | 1.459 | 1.277 | 0.501 | 1.958 | True |
| TRI | HO_BRE | ssim | 0.800 | 0.379 | 0.421 | 0.285 | 0.617 | True |
| TRI | HO_BRE | ndE | 118.470 | 50.422 | 68.048 | 52.033 | 91.605 | True |
| TRI | HO_M2 | kend | 2.076 | 1.503 | 0.573 | -0.223 | 1.136 | False |
| TRI | HO_M2 | ssim | 0.629 | 0.375 | 0.254 | 0.088 | 0.404 | True |
| TRI | HO_M2 | ndE | 92.892 | 40.269 | 52.622 | 32.770 | 68.333 | True |
**Matched preservation, RESCORED (`n2_matched.csv`; diff = curve minus published at the published method's x; testable only inside the sweep range).**
| stratum | regime | axis | published | testable | diff | lo | hi | frac_finite | supported |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | Kuhn08 | True | 2.769 | 0.691 | 4.252 | 1.000 | True |
| PD | HO | kend | M&O10 | True | -0.500 | -1.552 | 2.096 | 0.777 | False |
| PD | HO | kend | Standard | True | 0.626 | 0.299 | 1.306 | 1.000 | True |
| PD | HO | kend | Enhanced | True | 1.397 | 0.916 | 1.947 | 1.000 | True |
| PD | HO | ssim | Kuhn08 | True | 4.519 | 2.819 | 5.228 | 0.745 | True |
| PD | HO | ssim | M&O10 | True | 3.342 | 2.675 | 4.113 | 1.000 | True |
| PD | HO | ssim | Standard | True | 1.654 | 0.564 | 3.689 | 1.000 | True |
| PD | HO | ssim | Enhanced | True | 2.146 | 1.037 | 3.726 | 1.000 | True |
| PD | HO | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | Standard | True | 0.733 | 0.384 | 1.205 | 1.000 | True |
| PD | HO | ndE | Enhanced | True | 1.428 | 1.163 | 1.764 | 1.000 | True |
| TRI | HO_BRE | kend | Kuhn08 | True | 1.932 | 0.280 | 3.087 | 0.991 | True |
| TRI | HO_BRE | kend | M&O10 | True | 1.398 | -1.038 | 2.965 | 0.999 | False |
| TRI | HO_BRE | kend | Standard | True | 0.145 | -0.421 | 0.865 | 1.000 | False |
| TRI | HO_BRE | kend | Enhanced | True | 0.400 | -0.133 | 0.923 | 1.000 | False |
| TRI | HO_BRE | ssim | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ssim | M&O10 | True | 2.834 | 2.107 | 3.508 | 0.933 | True |
| TRI | HO_BRE | ssim | Standard | True | 2.216 | 1.051 | 2.904 | 0.998 | True |
| TRI | HO_BRE | ssim | Enhanced | True | 2.420 | 1.574 | 2.891 | 0.997 | True |
| TRI | HO_BRE | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | Standard | True | 1.018 | 0.413 | 2.007 | 1.000 | True |
| TRI | HO_BRE | ndE | Enhanced | True | 1.495 | 1.054 | 2.198 | 1.000 | True |
| TRI | HO_M2 | kend | Kuhn08 | True | 0.143 | -0.965 | 0.871 | 0.991 | False |
| TRI | HO_M2 | kend | M&O10 | True | -0.527 | -2.262 | 0.473 | 0.999 | False |
| TRI | HO_M2 | kend | Standard | True | 0.002 | -0.513 | 0.566 | 1.000 | False |
| TRI | HO_M2 | kend | Enhanced | True | -0.022 | -0.515 | 0.471 | 1.000 | False |
| TRI | HO_M2 | ssim | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ssim | M&O10 | True | 1.462 | 0.504 | 2.273 | 0.933 | True |
| TRI | HO_M2 | ssim | Standard | True | 1.545 | 0.622 | 2.495 | 0.998 | True |
| TRI | HO_M2 | ssim | Enhanced | True | 1.719 | 0.788 | 2.587 | 0.997 | True |
| TRI | HO_M2 | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | Standard | True | 0.593 | 0.057 | 1.313 | 1.000 | True |
| TRI | HO_M2 | ndE | Enhanced | True | 0.822 | 0.360 | 1.369 | 1.000 | True |
**Matched preservation, OLD.**
| stratum | regime | axis | published | testable | diff | lo | hi | frac_finite | supported |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | Kuhn08 | True | 2.049 | -0.550 | 4.948 | 0.744 | False |
| PD | HO | kend | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | kend | Standard | True | 2.066 | -0.649 | 5.329 | 0.928 | False |
| PD | HO | kend | Enhanced | True | 3.991 | 1.209 | 6.288 | 1.000 | True |
| PD | HO | ssim | Kuhn08 | True | 4.038 | 1.789 | 5.344 | 0.992 | True |
| PD | HO | ssim | M&O10 | True | 4.110 | 3.127 | 5.220 | 0.872 | True |
| PD | HO | ssim | Standard | True | 3.230 | 1.264 | 5.909 | 1.000 | True |
| PD | HO | ssim | Enhanced | True | 4.274 | 2.165 | 6.318 | 0.999 | True |
| PD | HO | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| PD | HO | ndE | Standard | True | 2.434 | 1.112 | 4.471 | 1.000 | True |
| PD | HO | ndE | Enhanced | True | 3.008 | 1.485 | 5.080 | 1.000 | True |
| TRI | HO_BRE | kend | Kuhn08 | True | -0.588 | -1.853 | 2.320 | 0.817 | False |
| TRI | HO_BRE | kend | M&O10 | True | 1.741 | -1.218 | 2.821 | 0.973 | False |
| TRI | HO_BRE | kend | Standard | True | 1.742 | -0.439 | 3.264 | 0.999 | False |
| TRI | HO_BRE | kend | Enhanced | True | 2.150 | -0.263 | 3.258 | 1.000 | False |
| TRI | HO_BRE | ssim | Kuhn08 | True | 2.424 | 1.694 | 3.225 | 1.000 | True |
| TRI | HO_BRE | ssim | M&O10 | True | 2.124 | 1.349 | 3.530 | 0.964 | True |
| TRI | HO_BRE | ssim | Standard | True | 2.006 | 1.226 | 3.181 | 1.000 | True |
| TRI | HO_BRE | ssim | Enhanced | True | 2.656 | 1.487 | 3.423 | 1.000 | True |
| TRI | HO_BRE | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_BRE | ndE | Standard | True | 1.788 | 0.968 | 2.888 | 1.000 | True |
| TRI | HO_BRE | ndE | Enhanced | True | 2.105 | 1.015 | 3.152 | 1.000 | True |
| TRI | HO_M2 | kend | Kuhn08 | True | -1.736 | -2.969 | 0.601 | 0.817 | False |
| TRI | HO_M2 | kend | M&O10 | True | 0.631 | -2.163 | 1.363 | 0.973 | False |
| TRI | HO_M2 | kend | Standard | True | 1.404 | -0.504 | 2.593 | 0.999 | False |
| TRI | HO_M2 | kend | Enhanced | True | 1.922 | -0.148 | 2.782 | 1.000 | False |
| TRI | HO_M2 | ssim | Kuhn08 | True | 1.103 | 0.208 | 1.853 | 1.000 | True |
| TRI | HO_M2 | ssim | M&O10 | True | 1.222 | 0.192 | 2.125 | 0.964 | True |
| TRI | HO_M2 | ssim | Standard | True | 1.645 | 0.949 | 2.696 | 1.000 | True |
| TRI | HO_M2 | ssim | Enhanced | True | 2.330 | 1.536 | 3.208 | 1.000 | True |
| TRI | HO_M2 | ndE | Kuhn08 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | M&O10 | False | nan | nan | nan | 0.000 | False |
| TRI | HO_M2 | ndE | Standard | True | 1.446 | 0.682 | 2.328 | 1.000 | True |
| TRI | HO_M2 | ndE | Enhanced | True | 1.881 | 0.770 | 2.883 | 1.000 | True |
**R_cc vs lambda (PD, HO), numbers quoted from sources.** OLD (NC N2): lam 0, 0.25x, 0.5x, default: R_cc 0.946 each (Kendall 0.39, 0.49, 0.50, 0.54); 2x 0.76 (0.55); 4x -1.68 (0.63); 8x -4.33 (0.646); 16x -4.35 (0.648) = identity: a plateau then a cliff. RESCORED (CN section 4): 0.85, 0.83, 0.79, 0.69 (default), 0.26 (2x), -2.34 (4x): a graded trade-off, no plateau. Sweep points: `rescored/v33_analysis/n2_points.csv` (PD/HO subset):
| stratum | regime | axis | method | x | x_lo | x_hi | rcc | rcc_lo | rcc_hi |
|---|---|---|---|---|---|---|---|---|---|
| PD | HO | kend | identity | 0.722 | 0.673 | 0.767 | -4.373 | -4.761 | -3.931 |
| PD | HO | kend | random | 0.174 | 0.138 | 0.214 | 0.000 | 0.000 | 0.000 |
| PD | HO | kend | hue_rot | 0.783 | 0.752 | 0.815 | -2.874 | -3.451 | -2.410 |
| PD | HO | kend | Kuhn08 | 0.584 | 0.519 | 0.657 | -3.724 | -4.497 | -2.883 |
| PD | HO | kend | M&O10 | 0.688 | 0.622 | 0.744 | -2.937 | -3.715 | -2.251 |
| PD | HO | kend | err_shift | 0.696 | 0.662 | 0.737 | -3.392 | -3.679 | -3.110 |
| PD | HO | kend | Enhanced | 0.623 | 0.565 | 0.668 | -3.194 | -3.543 | -2.806 |
| PD | HO | kend | Standard | 0.673 | 0.616 | 0.718 | -3.644 | -4.007 | -3.230 |
| PD | HO | kend | B3 | 0.476 | 0.414 | 0.540 | 0.697 | 0.494 | 0.813 |
| PD | HO | kend | B6 | 0.511 | 0.438 | 0.578 | 0.802 | 0.646 | 0.894 |
| PD | HO | kend | lam0 | 0.283 | 0.234 | 0.332 | 0.846 | 0.752 | 0.930 |
| PD | HO | kend | lam0.25 | 0.359 | 0.312 | 0.408 | 0.828 | 0.729 | 0.912 |
| PD | HO | kend | lam0.5 | 0.379 | 0.331 | 0.422 | 0.787 | 0.681 | 0.889 |
| PD | HO | kend | lam1 | 0.424 | 0.367 | 0.473 | 0.685 | 0.618 | 0.758 |
| PD | HO | kend | lam2 | 0.527 | 0.453 | 0.594 | 0.261 | 0.180 | 0.345 |
| PD | HO | kend | lam4 | 0.649 | 0.586 | 0.708 | -2.338 | -2.706 | -1.989 |
| PD | HO | kend | lam8 | 0.722 | 0.673 | 0.767 | -4.371 | -4.761 | -3.930 |
| PD | HO | kend | lam16 | 0.722 | 0.673 | 0.767 | -4.373 | -4.761 | -3.931 |
| PD | HO | ssim | identity | 1.000 | 1.000 | 1.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ssim | random | 0.895 | 0.870 | 0.920 | 0.000 | 0.000 | 0.000 |
| PD | HO | ssim | hue_rot | 0.975 | 0.955 | 0.992 | -2.874 | -3.451 | -2.410 |
| PD | HO | ssim | Kuhn08 | 0.956 | 0.905 | 0.985 | -3.724 | -4.497 | -2.883 |
| PD | HO | ssim | M&O10 | 0.974 | 0.965 | 0.982 | -2.937 | -3.715 | -2.251 |
| PD | HO | ssim | err_shift | 0.980 | 0.971 | 0.989 | -3.392 | -3.679 | -3.110 |
| PD | HO | ssim | Enhanced | 0.985 | 0.981 | 0.989 | -3.194 | -3.543 | -2.806 |
| PD | HO | ssim | Standard | 0.991 | 0.987 | 0.994 | -3.644 | -4.007 | -3.230 |
| PD | HO | ssim | B3 | 0.953 | 0.936 | 0.971 | 0.697 | 0.494 | 0.813 |
| PD | HO | ssim | B6 | 0.964 | 0.951 | 0.975 | 0.802 | 0.646 | 0.894 |
| PD | HO | ssim | lam0 | 0.935 | 0.914 | 0.959 | 0.846 | 0.752 | 0.930 |
| PD | HO | ssim | lam0.25 | 0.951 | 0.937 | 0.966 | 0.828 | 0.729 | 0.912 |
| PD | HO | ssim | lam0.5 | 0.958 | 0.946 | 0.971 | 0.787 | 0.681 | 0.889 |
| PD | HO | ssim | lam1 | 0.965 | 0.955 | 0.976 | 0.685 | 0.618 | 0.758 |
| PD | HO | ssim | lam2 | 0.978 | 0.968 | 0.987 | 0.261 | 0.180 | 0.345 |
| PD | HO | ssim | lam4 | 0.992 | 0.987 | 0.997 | -2.338 | -2.706 | -1.989 |
| PD | HO | ssim | lam8 | 1.000 | 1.000 | 1.000 | -4.371 | -4.761 | -3.930 |
| PD | HO | ssim | lam16 | 1.000 | 1.000 | 1.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ndE | identity | -0.000 | -0.000 | 0.000 | -4.373 | -4.761 | -3.931 |
| PD | HO | ndE | random | -26.555 | -27.752 | -25.188 | 0.000 | 0.000 | 0.000 |
| PD | HO | ndE | hue_rot | -14.655 | -21.823 | -7.906 | -2.874 | -3.451 | -2.410 |
| PD | HO | ndE | Kuhn08 | -16.046 | -21.507 | -11.968 | -3.724 | -4.497 | -2.883 |
| PD | HO | ndE | M&O10 | -15.557 | -18.262 | -13.178 | -2.937 | -3.715 | -2.251 |
| PD | HO | ndE | err_shift | -6.149 | -6.673 | -5.608 | -3.392 | -3.679 | -3.110 |
| PD | HO | ndE | Enhanced | -2.724 | -3.280 | -2.214 | -3.194 | -3.543 | -2.806 |
| PD | HO | ndE | Standard | -1.330 | -1.657 | -1.023 | -3.644 | -4.007 | -3.230 |
| PD | HO | ndE | B3 | -9.686 | -11.408 | -8.190 | 0.697 | 0.494 | 0.813 |
| PD | HO | ndE | B6 | -8.192 | -9.357 | -7.164 | 0.802 | 0.646 | 0.894 |
| PD | HO | ndE | lam0 | -12.772 | -14.537 | -10.996 | 0.846 | 0.752 | 0.930 |
| PD | HO | ndE | lam0.25 | -10.159 | -11.632 | -8.869 | 0.828 | 0.729 | 0.912 |
| PD | HO | ndE | lam0.5 | -9.558 | -10.983 | -8.313 | 0.787 | 0.681 | 0.889 |
| PD | HO | ndE | lam1 | -8.225 | -9.551 | -7.011 | 0.685 | 0.618 | 0.758 |
| PD | HO | ndE | lam2 | -5.821 | -7.034 | -4.671 | 0.261 | 0.180 | 0.345 |
| PD | HO | ndE | lam4 | -1.851 | -2.378 | -1.337 | -2.338 | -2.706 | -1.989 |
| PD | HO | ndE | lam8 | -0.003 | -0.009 | 0.000 | -4.371 | -4.761 | -3.930 |
| PD | HO | ndE | lam16 | -0.000 | -0.000 | 0.000 | -4.373 | -4.761 | -3.931 |
**Criteria and outcome.** (i) Kendall(16x) - Kendall(0) > 0 and R_cc(0) - R_cc(16x) > 0, CI > 0: OLD +0.26 [0.13, 0.43] and +5.3 [4.1, 6.9] met. (ii) hypervolume curve minus published > 0 on all three axes: met on PD (OLD Kendall +2.36 [1.58, 3.03], SSIM +0.79 [0.54, 0.94], -dE +115.6 [78.1, 138.2]). (iii) matched-preservation diff > 0 with CI lower bound > 0 for every testable pair, at least 6 of 12 testable: OLD 9 of 12 testable, 7 of 9 pass (Kuhn08 and Standard on Kendall fail); not met. VERDICT: N2 NOT SUPPORTED as pre-registered, UNCHANGED on rescore; RESCORED Kendall axis Kuhn08 +2.77 [0.69, 4.25] and Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails. Tritan: S_BRE met on all axes; M2 fails the Kendall axis (OLD +0.57 [-0.22, 1.14]; RESCORED +0.667 [-0.007, 1.218], see table). Pareto: B1 default and 4x on the front on all three axes; B6 also on the front (OLD, NC). **What N2 does NOT show:** baselines have R_cc about -3 to -4, so "above them at matched preservation" is an easy bar; B6 sits on the front too; no extrapolation beyond the sweep.

## 8.5 N3: simulator dependence, tritan vs protan/deutan (v3_3; PREREG_V3_3 section 6)
Matrix: B1 optimised under A and scored under B; R_cc_B = (R_B(B1_A) - R_B(random))/(1 - R_B(random)). Transfer ratio = sum of off-diagonal R_cc / sum of diagonal R_cc over the COMMON simulators (M1, M2, M3, S_BRE; S_MAC merged into M1, S_VIE excluded) (D25(a)). Disagreement = mean dE2000 between simulated object colours.
**Ratios by kind and severity, RESCORED (`n3_ratios.csv`).**
| kind | sev | set | ratio | lo | hi | diag_rcc | off_rcc |
|---|---|---|---|---|---|---|---|
| protan | 0.400 | common | 0.536 | 0.174 | 0.809 | 0.880 | 0.472 |
| protan | 0.400 | all_available | 0.600 | 0.303 | 0.834 | 0.886 | 0.532 |
| protan | 0.700 | common | 0.861 | 0.765 | 0.936 | 0.701 | 0.603 |
| protan | 0.700 | all_available | 0.873 | 0.770 | 0.947 | 0.670 | 0.585 |
| protan | 1.000 | common | 0.962 | 0.917 | 0.985 | 0.720 | 0.693 |
| protan | 1.000 | all_available | 0.973 | 0.923 | 0.995 | 0.708 | 0.689 |
| deutan | 0.400 | common | 0.570 | 0.203 | 0.826 | 0.867 | 0.494 |
| deutan | 0.400 | all_available | 0.597 | 0.276 | 0.842 | 0.820 | 0.490 |
| deutan | 0.700 | common | 0.849 | 0.775 | 0.936 | 0.771 | 0.655 |
| deutan | 0.700 | all_available | 0.840 | 0.764 | 0.916 | 0.737 | 0.619 |
| deutan | 1.000 | common | 0.951 | 0.866 | 0.999 | 0.760 | 0.723 |
| deutan | 1.000 | all_available | 0.953 | 0.875 | 0.995 | 0.738 | 0.704 |
| tritan | 0.400 | common | -0.022 | -0.496 | 0.316 | 0.868 | -0.019 |
| tritan | 0.400 | all_available | -0.022 | -0.496 | 0.316 | 0.868 | -0.019 |
| tritan | 0.700 | common | -0.149 | -0.554 | 0.168 | 0.934 | -0.139 |
| tritan | 0.700 | all_available | -0.149 | -0.554 | 0.168 | 0.934 | -0.139 |
| tritan | 1.000 | common | 0.245 | 0.148 | 0.318 | 0.881 | 0.216 |
| tritan | 1.000 | all_available | 0.245 | 0.148 | 0.318 | 0.881 | 0.216 |
**OLD.**
| kind | sev | set | ratio | lo | hi | diag_rcc | off_rcc |
|---|---|---|---|---|---|---|---|
| protan | 0.400 | common | 0.645 | 0.266 | 0.824 | 1.000 | 0.645 |
| protan | 0.400 | all_available | 0.664 | 0.257 | 0.843 | 1.000 | 0.664 |
| protan | 0.700 | common | 0.827 | 0.656 | 0.931 | 1.000 | 0.827 |
| protan | 0.700 | all_available | 0.845 | 0.703 | 0.938 | 1.000 | 0.845 |
| protan | 1.000 | common | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| protan | 1.000 | all_available | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |
| deutan | 0.400 | common | 0.609 | 0.232 | 0.839 | 1.000 | 0.609 |
| deutan | 0.400 | all_available | 0.643 | 0.252 | 0.841 | 1.000 | 0.643 |
| deutan | 0.700 | common | 0.905 | 0.825 | 0.969 | 1.000 | 0.905 |
| deutan | 0.700 | all_available | 0.920 | 0.851 | 0.974 | 1.000 | 0.920 |
| deutan | 1.000 | common | 0.929 | 0.785 | 1.000 | 1.000 | 0.929 |
| deutan | 1.000 | all_available | 0.933 | 0.797 | 1.000 | 1.000 | 0.933 |
| tritan | 0.400 | common | 0.068 | -0.471 | 0.475 | 1.000 | 0.068 |
| tritan | 0.400 | all_available | 0.068 | -0.471 | 0.475 | 1.000 | 0.068 |
| tritan | 0.700 | common | -0.012 | -0.244 | 0.249 | 1.000 | -0.012 |
| tritan | 0.700 | all_available | -0.012 | -0.244 | 0.249 | 1.000 | -0.012 |
| tritan | 1.000 | common | 0.434 | 0.120 | 0.612 | 1.000 | 0.434 |
| tritan | 1.000 | all_available | 0.434 | 0.120 | 0.612 | 1.000 | 0.434 |
**Outcome.** H3a (PD ratio - tritan ratio > 0, CI > 0): OLD 0.819 vs 0.163, diff 0.656 [0.524, 0.758] PASS; RESCORED 0.774 vs 0.022, diff 0.753 [0.580, 0.998]. H3b Spearman(drop, disagreement) > 0: OLD 0.41 [0.29, 0.48] (108 points) PASS; RESCORED 0.487 [0.397, 0.540]. H3c: tritan disagreement 8.06 vs PD 2.27 (+5.79 [5.21, 6.52]) but tritan residual after regressing drop on disagreement +0.18 [0.12, 0.23] (OLD) / +0.141 [0.083, 0.245] (RESCORED) excludes 0: tritan fails more than disagreement predicts. VERDICT: transfer failure SUPPORTED; explanation "partly". Secondary without M2: OLD "supported" (diff +0.18 [0.06, 0.39], residual CI includes 0); RESCORED NOT supported (diff 0.187 [-0.003, 0.475]). Most of tritan's 8 dE disagreement and transfer failure is M2 (unvalidated approximation); B1 optimised under S_BRE/M3 transfers to M1/M3/S_BRE (0.77-1.00) while M1-to-M2 is 0.27 and M2-optimised to others negative (NC N3; OLD). **Not shown:** which simulator is correct; that M2 is wrong; causal direction.
Verdict files: `docs/final_eval_v4/data/rescored/v33_analysis/verdicts.json`, `docs/final_eval_v3/v3_3/data/analysis/verdicts.json` (copies in `paper/data/`).

## 8.6 Observer-model robustness and severity (V3; v3 data; EXPLORATORY-V3.1; NOT-RESCORED)
See 05 V3: B1 solved at the true severity exceeds identity under Brettel at all 15 kind x severity cells; mismatched-observer drop deutan 0.092, protan 0.102, tritan 0.022; solving for a lower severity than the viewer's is the costly direction. Data `docs/final_eval_v3/data/V3_mismatch.csv` (the plot `figures/08_v3_severity_mismatch.png` is marked OLD in the index). The severity sweep with v3_3 severities 0.4/0.7/1.0 is in `n3_ratios.csv` above (protan 0.54 / 0.86 / 0.96 at 0.4 / 0.7 / 1.0 RESCORED common set). Severity sweep in V4: NOT DONE.

## 8.7 Per-scene and leave-one-scene-out
v3_2: per-scene R_HO effects of B1 minus each comparator are in table 7.2 (column `scene_effects`, strings copied); LOSO survives for all separation contrasts. Per-scene tables for B6/B3: NOT FOUND as a table (R1 is aggregated). v3: scenes agree 6/6 except H3 5/6 (PR section 1); per-scene values in the `scene_means` column of `conf_hypotheses.csv`. v4: only s01 (`paper/data/final_eval_v4__data__analysis__per_scene_worstcase_pass.csv`). LOSO re-tuning of B1 parameters (PREREG_V3 section 9): NOT DONE.

## 8.8 External scene (VirtualCity; PREREG_V3_3_EXT; EXPLORATORY-EXTERNAL; n = 1; NOT-RESCORED)
Named only; no imagery is included in this package (licence-unclear model; D23). Camera 0 has 49-112 confusable pairs per observer cell; cameras 60-300 have 0 pairs (R undefined). All meshes labelled uncertain/neutral so Tier-1 is not evaluated. Standard/Enhanced = identity (dE 0). Point estimates (camera 0, protan+deutan, 4 PD cells, 1 scene; `docs/final_eval_v3/v3_3_ext/data/ext_vs_g22_27.csv`): B1 R / R_cc 1.0 / 1.0; B6 0.987 / 0.968; B3 0.995 / 0.988 (FM 5a). No CI is defined with one scene. B1/B6 direction agrees with g22-g27 on R and composite. Unexplained: SSIM < 1 with dE 0 in zero-pair cameras. These numbers are OLD-mask values. **Not shown:** anything about generalisation beyond one single-view scene.

## 8.9 Replication on richer scenes (V4)
Planned 5 scenes; only s01 complete; primary claim NOT ESTIMABLE (G = 1) = NOT SUPPORTED. Details in `09_results_other_components.md` section 9.8 and V4R.


**Figures (re-plotted from the rescored CSVs, EXPLORATORY-RESCORED; `14_figure_index.md`):** `figures/08_rescored_displacement_sweep.png` (8.4), `figures/08_rescored_transfer_matrix.png` (8.5; transfer ratios printed in the panel titles).


<!-- ===== 09_results_other_components.md ===== -->

# 09 Results: other components, ablations, V4 tasks

Conventions as in 07. Bench experiments (`python -m bench run`, seeds 31001-31012) read no `ids.npy` (CN section 4: "not examined; bench code reads no ids.npy"); FM labels them CONFIRMATORY-VALID (v3) and they are not independently verified against the id bug. final_eval runs are EXPLORATORY (no prereg).

## 9.1 Lighting model (K3)
Question: does the SH-L2 + shadows + CAT16 lighting model improve the lighting-aware F1 over albedo-only colour? Data: v3 bench 12 seeds (31001-31012). Method: ladder rungs `albedo`, `sh2`, `sh2_shadow`, `sh2_cat16`, `sh2_full` (`03_components/lighting.md`); paired Wilcoxon, Holm within experiment.
**v3 bench contrasts, all experiments (CONFIRMATORY-VALID; `docs/final_eval_v3/data/bench_contrasts.csv`; experiment, metric, arm_a vs arm_b, component; mean_a/mean_b; diff with 95% CI; Holm p). Lighting rows are `experiment = k3_ablation`.**
| experiment | metric | arm_a | arm_b | component | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm |
|---|---|---|---|---|---|---|---|---|---|---|---|
| k3_ablation | f1 | sh2 | albedo | SH-L2 (vs albedo only) | 12 | 0.736 | 0.631 | 0.105 | 0.057 | 0.156 | 0.007 |
| k3_ablation | f1 | sh2_shadow | sh2 | shadows (added to SH-L2) | 12 | 0.735 | 0.736 | -0.000 | -0.042 | 0.030 | 0.679 |
| k3_ablation | f1 | sh2_cat16 | sh2 | CAT16 (added to SH-L2) | 12 | 0.811 | 0.736 | 0.075 | 0.055 | 0.099 | 0.003 |
| k3_ablation | f1 | sh2_full | sh2_cat16 | shadows (marginal, with CAT16) | 12 | 0.800 | 0.811 | -0.010 | -0.082 | 0.036 | 0.679 |
| k3_ablation | f1 | sh2_full | sh2_shadow | CAT16 (marginal, with shadows) | 12 | 0.800 | 0.735 | 0.065 | 0.043 | 0.092 | 0.004 |
| k3_ablation | f1 | sh2_full | albedo | whole lighting model | 12 | 0.800 | 0.631 | 0.169 | 0.137 | 0.206 | 0.003 |
| solver_compare | min_de00 | cd | global_dalt | coordinate descent vs global_dalt | 10 | 8.953 | 4.338 | 4.615 | 2.500 | 6.429 | 0.049 |
| solver_compare | success_rate | cd | global_dalt | coordinate descent vs global_dalt | 10 | 0.906 | 0.324 | 0.581 | 0.296 | 0.815 | 0.049 |
| solver_compare | min_de00 | cd | local_dalt | coordinate descent vs local_dalt | 10 | 8.953 | 4.346 | 4.608 | 2.672 | 6.220 | 0.035 |
| solver_compare | success_rate | cd | local_dalt | coordinate descent vs local_dalt | 10 | 0.906 | 0.323 | 0.583 | 0.301 | 0.812 | 0.049 |
| solver_compare | min_de00 | cd | kuhn2008 | coordinate descent vs kuhn2008 | 10 | 8.953 | 4.559 | 4.395 | 3.064 | 5.595 | 0.020 |
| solver_compare | success_rate | cd | kuhn2008 | coordinate descent vs kuhn2008 | 10 | 0.906 | 0.399 | 0.506 | 0.287 | 0.720 | 0.027 |
| solver_compare | min_de00 | cd | none | coordinate descent vs none | 10 | 8.953 | 3.191 | 5.763 | 4.816 | 6.632 | 0.020 |
| solver_compare | success_rate | cd | none | coordinate descent vs none | 10 | 0.906 | 0.000 | 0.906 | 0.800 | 0.984 | 0.020 |
| solver_compare | min_de00 | cd | de | coordinate descent vs de | 10 | 8.953 | 10.022 | -1.068 | -2.305 | -0.154 | 0.098 |
| solver_compare | success_rate | cd | de | coordinate descent vs de | 10 | 0.906 | 0.928 | -0.022 | -0.071 | 0.011 | 0.625 |
| allocator_quality | wsuccess | dp/f0.15 | greedy/f0.15 | dp vs greedy at f0.15 | 12 | 0.946 | 0.943 | 0.003 | -0.001 | 0.009 | 1.000 |
| allocator_quality | wsuccess | dp/f0.15 | uniform/f0.15 | dp vs uniform at f0.15 | 12 | 0.946 | 0.114 | 0.832 | 0.756 | 0.904 | 0.007 |
| allocator_quality | wsuccess | dp/f0.15 | round_robin/f0.15 | dp vs round_robin at f0.15 | 12 | 0.946 | 0.491 | 0.455 | 0.336 | 0.579 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.15 | greedy/f0.15 | lagrangian vs greedy at f0.15 | 12 | 0.943 | 0.943 | 0.000 | 0.000 | 0.000 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.15 | uniform/f0.15 | greedy vs uniform at f0.15 | 12 | 0.943 | 0.114 | 0.829 | 0.752 | 0.902 | 0.007 |
| allocator_quality | wsuccess | dp/f0.3 | greedy/f0.3 | dp vs greedy at f0.3 | 12 | 0.988 | 0.990 | -0.002 | -0.014 | 0.009 | 1.000 |
| allocator_quality | wsuccess | dp/f0.3 | uniform/f0.3 | dp vs uniform at f0.3 | 12 | 0.988 | 0.991 | -0.003 | -0.015 | 0.006 | 1.000 |
| allocator_quality | wsuccess | dp/f0.3 | round_robin/f0.3 | dp vs round_robin at f0.3 | 12 | 0.988 | 0.672 | 0.316 | 0.211 | 0.425 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.3 | greedy/f0.3 | lagrangian vs greedy at f0.3 | 12 | 0.984 | 0.990 | -0.006 | -0.027 | 0.008 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.3 | uniform/f0.3 | greedy vs uniform at f0.3 | 12 | 0.990 | 0.991 | -0.001 | -0.004 | 0.001 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | greedy/f0.6 | dp vs greedy at f0.6 | 12 | 0.994 | 0.990 | 0.004 | -0.001 | 0.011 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | uniform/f0.6 | dp vs uniform at f0.6 | 12 | 0.994 | 0.996 | -0.002 | -0.004 | 0.000 | 1.000 |
| allocator_quality | wsuccess | dp/f0.6 | round_robin/f0.6 | dp vs round_robin at f0.6 | 12 | 0.994 | 0.918 | 0.076 | 0.042 | 0.116 | 0.007 |
| allocator_quality | wsuccess | lagrangian/f0.6 | greedy/f0.6 | lagrangian vs greedy at f0.6 | 12 | 0.994 | 0.990 | 0.004 | -0.001 | 0.011 | 1.000 |
| allocator_quality | wsuccess | greedy/f0.6 | uniform/f0.6 | greedy vs uniform at f0.6 | 12 | 0.990 | 0.996 | -0.006 | -0.012 | -0.001 | 0.625 |
| stability_ablation | flicker | combined | none | stabiliser combined vs none | 12 | 50.346 | 96.923 | -46.577 | -59.521 | -33.954 | 0.010 |
| stability_ablation | flicker | ema | none | stabiliser ema vs none | 12 | 58.770 | 96.923 | -38.154 | -50.441 | -26.862 | 0.010 |
| stability_ablation | flicker | event_driven | none | stabiliser event_driven vs none | 12 | 59.156 | 96.923 | -37.768 | -48.684 | -26.971 | 0.010 |
| stability_ablation | flicker | hysteresis | none | stabiliser hysteresis vs none | 12 | 73.655 | 96.923 | -23.268 | -31.048 | -15.479 | 0.010 |
| stability_ablation | flicker | no_ema | none | stabiliser no_ema vs none | 12 | 52.179 | 96.923 | -44.744 | -57.405 | -32.364 | 0.010 |
| stability_ablation | flicker | slew | none | stabiliser slew vs none | 12 | 73.893 | 96.923 | -23.030 | -33.712 | -13.247 | 0.010 |
| stability_ablation | flicker | uncorrected | none | stabiliser uncorrected vs none | 12 | 46.991 | 96.923 | -49.933 | -63.382 | -36.945 | 0.010 |
| stability_ablation | crit_success_final | combined | none | stabiliser combined vs none | 12 | 0.848 | 0.945 | -0.096 | -0.168 | -0.034 | 0.188 |
| stability_ablation | crit_success_final | ema | none | stabiliser ema vs none | 12 | 0.813 | 0.945 | -0.132 | -0.244 | -0.033 | 0.234 |
| stability_ablation | crit_success_final | event_driven | none | stabiliser event_driven vs none | 12 | 0.947 | 0.945 | 0.003 | -0.015 | 0.022 | 0.844 |
| stability_ablation | crit_success_final | hysteresis | none | stabiliser hysteresis vs none | 12 | 0.925 | 0.945 | -0.020 | -0.061 | 0.014 | 0.594 |
| stability_ablation | crit_success_final | no_ema | none | stabiliser no_ema vs none | 12 | 0.889 | 0.945 | -0.056 | -0.112 | -0.002 | 0.328 |
| stability_ablation | crit_success_final | slew | none | stabiliser slew vs none | 12 | 0.847 | 0.945 | -0.098 | -0.199 | -0.012 | 0.312 |
| stability_ablation | crit_success_final | uncorrected | none | stabiliser uncorrected vs none | 12 | 0.018 | 0.945 | -0.927 | -0.971 | -0.878 | 0.010 |
| stability_ablation | latency_ms | combined | none | stabiliser combined vs none | 12 | 188.772 | 19.098 | 169.674 | 114.625 | 222.974 | 0.012 |
| stability_ablation | latency_ms | ema | none | stabiliser ema vs none | 12 | 192.704 | 19.098 | 173.606 | 120.876 | 226.115 | 0.012 |
| stability_ablation | latency_ms | event_driven | none | stabiliser event_driven vs none | 12 | 38.205 | 19.098 | 19.107 | 9.265 | 28.280 | 0.082 |
| stability_ablation | latency_ms | hysteresis | none | stabiliser hysteresis vs none | 12 | 55.679 | 19.098 | 36.581 | 16.270 | 62.660 | 0.031 |
| stability_ablation | latency_ms | no_ema | none | stabiliser no_ema vs none | 12 | 99.302 | 19.098 | 80.204 | 51.039 | 110.751 | 0.012 |
| stability_ablation | latency_ms | slew | none | stabiliser slew vs none | 12 | 92.754 | 19.098 | 73.656 | 37.344 | 120.951 | 0.012 |
| stability_ablation | latency_ms | uncorrected | none | stabiliser uncorrected vs none | 12 | 629.167 | 19.098 | 610.069 | 549.978 | 651.667 | 0.010 |
| calibration_recovery | pred_err | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.044 | 0.051 | -0.007 | -0.014 | -0.001 | 0.386 |
| calibration_recovery | pred_err | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.057 | 0.066 | -0.009 | -0.016 | -0.003 | 0.097 |
| calibration_recovery | width | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.473 | 0.593 | -0.120 | -0.132 | -0.107 | 0.004 |
| calibration_recovery | width | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.527 | 0.634 | -0.107 | -0.129 | -0.087 | 0.004 |
| calibration_recovery | kind_acc | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.458 | 0.431 | 0.028 | -0.069 | 0.139 | 0.918 |
| calibration_recovery | kind_acc | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.444 | 0.431 | 0.014 | -0.125 | 0.139 | 0.918 |
| calibration_recovery | logk_err | eig@40 | random@40 | calibration EIG vs random (eig@40) | 12 | 0.120 | 0.139 | -0.019 | -0.053 | 0.012 | 0.611 |
| calibration_recovery | logk_err | eig@20 | random@20 | calibration EIG vs random (eig@20) | 12 | 0.162 | 0.194 | -0.032 | -0.059 | -0.004 | 0.386 |
| profile_error | min_de00 | correct/point | narrow_wrong/point | correct profile vs narrow_wrong (point) | 10 | 9.411 | 9.007 | 0.404 | 0.016 | 0.827 | 1.000 |
| profile_error | min_de00 | correct/point | sev_over/point | correct profile vs sev_over (point) | 10 | 9.411 | 8.920 | 0.491 | 0.162 | 0.860 | 0.520 |
| profile_error | min_de00 | correct/cvar | narrow_wrong/cvar | correct profile vs narrow_wrong (cvar) | 10 | 8.428 | 8.729 | -0.301 | -0.842 | 0.230 | 1.000 |
| profile_error | min_de00 | correct/cvar | sev_over/cvar | correct profile vs sev_over (cvar) | 10 | 8.428 | 7.967 | 0.461 | 0.072 | 0.875 | 1.000 |
| profile_error | min_de00 | correct/worst | narrow_wrong/worst | correct profile vs narrow_wrong (worst) | 10 | 8.019 | 8.515 | -0.496 | -0.966 | -0.046 | 1.000 |
| profile_error | min_de00 | correct/worst | sev_over/worst | correct profile vs sev_over (worst) | 10 | 8.019 | 7.364 | 0.655 | 0.146 | 1.140 | 0.520 |
| profile_error | min_de00 | correct/cvar | correct/point | correct/cvar vs correct/point | 10 | 8.428 | 9.411 | -0.983 | -1.360 | -0.641 | 0.031 |
| profile_error | min_de00 | correct/worst | correct/point | correct/worst vs correct/point | 10 | 8.019 | 9.411 | -1.392 | -1.898 | -0.928 | 0.031 |
| profile_error | success_rate | correct/point | narrow_wrong/point | correct profile vs narrow_wrong (point) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/point | sev_over/point | correct profile vs sev_over (point) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/cvar | narrow_wrong/cvar | correct profile vs narrow_wrong (cvar) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/cvar | sev_over/cvar | correct profile vs sev_over (cvar) | 10 | 0.996 | 0.988 | 0.008 | 0.000 | 0.025 | 1.000 |
| profile_error | success_rate | correct/worst | narrow_wrong/worst | correct profile vs narrow_wrong (worst) | 10 | 0.996 | 0.992 | 0.004 | 0.000 | 0.013 | 1.000 |
| profile_error | success_rate | correct/worst | sev_over/worst | correct profile vs sev_over (worst) | 10 | 0.996 | 0.976 | 0.019 | 0.000 | 0.047 | 1.000 |
| profile_error | success_rate | correct/cvar | correct/point | correct/cvar vs correct/point | 10 | 0.996 | 0.996 | 0.000 | 0.000 | 0.000 | 1.000 |
| profile_error | success_rate | correct/worst | correct/point | correct/worst vs correct/point | 10 | 0.996 | 0.996 | 0.000 | 0.000 | 0.000 | 1.000 |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | emissive | nan | nan | 12 | 0.004 | nan | nan | 0.002 | 0.006 | nan |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | mixed | nan | nan | 12 | 0.000 | nan | nan | 0.000 | 0.000 | nan |
| metric_disagreement | disagree_rate (CAM16-UCS vs dE2000) | reflective | nan | nan | 12 | 0.005 | nan | nan | 0.003 | 0.007 | nan |
Reading (PR section 2; v3 bench, CONFIRMATORY-VALID, canonical): SH-L2 vs albedo +0.105 F1 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099] .003; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] .003. **Not shown:** real-illuminant behaviour (re-render NOT DONE); benefit for people. Figure: `figures/09_v3_lighting_ablation_F1.png`. final_eval values for the same effects are in `15_appendices/consistency_items.md` item 6.

## 9.2 Perception: CIEDE2000 vs CAM16-UCS
Disagreement between CIEDE2000 and CAM16-UCS pair decisions: 0.4% (v3 bench, CONFIRMATORY-VALID, PR section 2; canonical). Held-out observers have a lower confusable rate than train (0.030 vs 0.056, p = 0.057, 5 seeds; final_eval, EXPLORATORY; only source). Other final_eval disagreement rates: `15_appendices/consistency_items.md` item 18.
The SPEC concern that CIEDE2000 misjudges emissive small fields "is not borne out in this synthetic set" (FE).

## 9.3 Solver
Question: does the coordinate-descent solver beat daltonisation and Kuhn 2008 on min dE00 and success rate? final_eval (16 held-out seeds, EXPLORATORY, `paired_holm_solver_compare.csv`):
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| none | global_dalt | min_de00 | 16 | -1.270 | 0.003 | 0.003 | -0.880 | 0.040 | True |
| none | global_dalt | mean_de00 | 16 | -1.343 | 0.003 | 0.003 | -0.896 | 0.040 | True |
| none | global_dalt | success_rate | 16 | -0.266 | 0.001 | 0.003 | -1.098 | 0.040 | True |
| none | global_dalt | infeasible | 16 | 0.323 | 0.001 | 0.003 | 1.052 | 0.040 | True |
| none | global_dalt | deviation | 16 | -19.603 | 0.000 | 0.000 | -6.281 | 0.001 | True |
| none | global_dalt | naturalness | 16 | -10.997 | 0.000 | 0.000 | -6.243 | 0.001 | True |
| none | global_dalt | mem_drift | 16 | -8.867 | 0.000 | 0.000 | -3.082 | 0.001 | True |
| none | global_dalt | solver_ms | 16 | -0.037 | 0.000 | 0.000 | -3.733 | 0.001 | True |
| local_dalt | global_dalt | min_de00 | 16 | 0.376 | 0.280 | 0.272 | 0.280 | 1.000 | False |
| local_dalt | global_dalt | mean_de00 | 16 | 0.382 | 0.274 | 0.279 | 0.284 | 1.000 | False |
| local_dalt | global_dalt | success_rate | 16 | 0.039 | 0.349 | 0.374 | 0.242 | 1.000 | False |
| local_dalt | global_dalt | infeasible | 16 | -0.027 | 0.586 | 0.441 | -0.139 | 1.000 | False |
| local_dalt | global_dalt | deviation | 16 | -6.133 | 0.000 | 0.000 | -1.440 | 0.001 | True |
| local_dalt | global_dalt | naturalness | 16 | -7.862 | 0.000 | 0.000 | -5.109 | 0.001 | True |
| local_dalt | global_dalt | mem_drift | 16 | -7.784 | 0.000 | 0.000 | -2.799 | 0.001 | True |
| local_dalt | global_dalt | solver_ms | 16 | 0.215 | 0.000 | 0.000 | 6.157 | 0.001 | True |
| kuhn2008 | global_dalt | min_de00 | 16 | -0.433 | 0.320 | 0.117 | -0.257 | 0.933 | False |
| kuhn2008 | global_dalt | mean_de00 | 16 | -0.363 | 0.420 | 0.144 | -0.207 | 1.000 | False |
| kuhn2008 | global_dalt | success_rate | 16 | -0.024 | 0.741 | 0.799 | -0.084 | 1.000 | False |
| kuhn2008 | global_dalt | infeasible | 16 | -0.004 | 0.971 | 0.722 | -0.009 | 1.000 | False |
| kuhn2008 | global_dalt | deviation | 16 | 9.818 | 0.000 | 0.000 | 1.985 | 0.001 | True |
| kuhn2008 | global_dalt | naturalness | 16 | 5.314 | 0.000 | 0.000 | 1.959 | 0.001 | True |
| kuhn2008 | global_dalt | mem_drift | 16 | 7.574 | 0.000 | 0.000 | 1.404 | 0.005 | True |
| kuhn2008 | global_dalt | solver_ms | 16 | 313.017 | 0.000 | 0.000 | 3.602 | 0.001 | True |
| cd | global_dalt | min_de00 | 16 | 5.004 | 0.000 | 0.000 | 2.410 | 0.001 | True |
| cd | global_dalt | mean_de00 | 16 | 4.979 | 0.000 | 0.000 | 2.357 | 0.001 | True |
| cd | global_dalt | success_rate | 16 | 0.716 | 0.000 | 0.000 | 2.990 | 0.007 | True |
| cd | global_dalt | infeasible | 16 | -0.949 | 0.000 | 0.000 | -2.254 | 0.007 | True |
| cd | global_dalt | deviation | 16 | -12.681 | 0.000 | 0.000 | -3.876 | 0.001 | True |
| cd | global_dalt | naturalness | 16 | -9.465 | 0.000 | 0.000 | -5.281 | 0.001 | True |
| cd | global_dalt | mem_drift | 16 | -8.519 | 0.000 | 0.000 | -2.960 | 0.001 | True |
| cd | global_dalt | solver_ms | 16 | 309.574 | 0.000 | 0.000 | 3.636 | 0.001 | True |
| de | global_dalt | min_de00 | 16 | 5.417 | 0.000 | 0.000 | 2.634 | 0.001 | True |
| de | global_dalt | mean_de00 | 16 | 5.508 | 0.000 | 0.000 | 2.632 | 0.001 | True |
| de | global_dalt | success_rate | 16 | 0.717 | 0.000 | 0.000 | 2.925 | 0.007 | True |
| de | global_dalt | infeasible | 16 | -0.952 | 0.000 | 0.000 | -2.192 | 0.007 | True |
| de | global_dalt | deviation | 16 | -13.181 | 0.000 | 0.000 | -3.708 | 0.001 | True |
| de | global_dalt | naturalness | 16 | -8.661 | 0.000 | 0.000 | -5.062 | 0.001 | True |
| de | global_dalt | mem_drift | 16 | -7.841 | 0.000 | 0.000 | -2.688 | 0.001 | True |
| de | global_dalt | solver_ms | 16 | 1265.257 | 0.000 | 0.000 | 4.484 | 0.001 | True |
Values from `solver_compare_summary.csv` (n = 16): CD min dE00 9.165 [8.591, 9.739], success 0.982, solver_ms 309.612; DE 9.577 [9.023, 10.131], success 0.983, solver_ms 1265.295; global daltonisation 4.160, success 0.266. Paired Holm (table above): CD minus global daltonisation +5.004, Holm 0.0012; DE minus global daltonisation +5.417, Holm 0.0012; local daltonisation and Kuhn 2008 vs global: Holm 1.000 and 0.933 (not significant). v3 bench (CONFIRMATORY-VALID, 10 seeds): CD beats none/Kuhn/daltonise +4.4 to +5.8 (Holm .02-.05); DE vs CD -1.07 [-2.30, -0.15] Holm .098 (not significant) (rows `experiment = solver_compare` in the bench table). NSGA-II/CSP at object level: UNTESTED. Cue/CSP: `cue_unresolved = 0` (FE).

## 9.4 Allocator and learned tier
final_eval (8 seeds, EXPLORATORY, `k4_equal_budget_holm.csv`):
| budget | metric | solver | vs | n | mean_solver | mean_vs | diff | wilcoxon_p | holm_p |
|---|---|---|---|---|---|---|---|---|---|
| f0.15 | wsuccess | dp | greedy | 8 | 0.904 | 0.911 | -0.007 | 0.500 | 1.000 |
| f0.15 | wsuccess | dp | uniform | 8 | 0.904 | 0.051 | 0.852 | 0.008 | 0.281 |
| f0.15 | wsuccess | dp | round_robin | 8 | 0.904 | 0.418 | 0.485 | 0.008 | 0.281 |
| f0.15 | wsuccess | lagrangian | greedy | 8 | 0.907 | 0.911 | -0.004 | 1.000 | 1.000 |
| f0.15 | wsuccess | lagrangian | uniform | 8 | 0.907 | 0.051 | 0.856 | 0.008 | 0.281 |
| f0.15 | wsuccess | lagrangian | round_robin | 8 | 0.907 | 0.418 | 0.489 | 0.008 | 0.281 |
| f0.15 | min_de00 | dp | greedy | 8 | 6.446 | 6.690 | -0.243 | 0.625 | 1.000 |
| f0.15 | min_de00 | dp | uniform | 8 | 6.446 | 1.072 | 5.374 | 0.008 | 0.281 |
| f0.15 | min_de00 | dp | round_robin | 8 | 6.446 | 2.107 | 4.339 | 0.008 | 0.281 |
| f0.15 | min_de00 | lagrangian | greedy | 8 | 6.686 | 6.690 | -0.004 | 1.000 | 1.000 |
| f0.15 | min_de00 | lagrangian | uniform | 8 | 6.686 | 1.072 | 5.614 | 0.008 | 0.281 |
| f0.15 | min_de00 | lagrangian | round_robin | 8 | 6.686 | 2.107 | 4.579 | 0.008 | 0.281 |
| f0.3 | wsuccess | dp | greedy | 8 | 0.933 | 0.952 | -0.019 | 0.125 | 1.000 |
| f0.3 | wsuccess | dp | uniform | 8 | 0.933 | 0.954 | -0.021 | 0.094 | 1.000 |
| f0.3 | wsuccess | dp | round_robin | 8 | 0.933 | 0.571 | 0.362 | 0.016 | 0.375 |
| f0.3 | wsuccess | lagrangian | greedy | 8 | 0.934 | 0.952 | -0.019 | 0.125 | 1.000 |
| f0.3 | wsuccess | lagrangian | uniform | 8 | 0.934 | 0.954 | -0.020 | 0.094 | 1.000 |
| f0.3 | wsuccess | lagrangian | round_robin | 8 | 0.934 | 0.571 | 0.362 | 0.016 | 0.375 |
| f0.3 | min_de00 | dp | greedy | 8 | 7.602 | 7.847 | -0.245 | 0.109 | 1.000 |
| f0.3 | min_de00 | dp | uniform | 8 | 7.602 | 7.866 | -0.264 | 0.055 | 0.984 |
| f0.3 | min_de00 | dp | round_robin | 8 | 7.602 | 2.439 | 5.163 | 0.008 | 0.281 |
| f0.3 | min_de00 | lagrangian | greedy | 8 | 7.611 | 7.847 | -0.236 | 0.109 | 1.000 |
| f0.3 | min_de00 | lagrangian | uniform | 8 | 7.611 | 7.866 | -0.255 | 0.055 | 0.984 |
| f0.3 | min_de00 | lagrangian | round_robin | 8 | 7.611 | 2.439 | 5.172 | 0.008 | 0.281 |
| f0.6 | wsuccess | dp | greedy | 8 | 0.942 | 0.952 | -0.011 | 0.125 | 1.000 |
| f0.6 | wsuccess | dp | uniform | 8 | 0.942 | 0.964 | -0.022 | 0.031 | 0.688 |
| f0.6 | wsuccess | dp | round_robin | 8 | 0.942 | 0.835 | 0.106 | 0.031 | 0.688 |
| f0.6 | wsuccess | lagrangian | greedy | 8 | 0.942 | 0.952 | -0.011 | 0.125 | 1.000 |
| f0.6 | wsuccess | lagrangian | uniform | 8 | 0.942 | 0.964 | -0.022 | 0.031 | 0.688 |
| f0.6 | wsuccess | lagrangian | round_robin | 8 | 0.942 | 0.835 | 0.106 | 0.031 | 0.688 |
| f0.6 | min_de00 | dp | greedy | 8 | 7.669 | 7.852 | -0.183 | 0.156 | 1.000 |
| f0.6 | min_de00 | dp | uniform | 8 | 7.669 | 7.501 | 0.168 | 0.945 | 1.000 |
| f0.6 | min_de00 | dp | round_robin | 8 | 7.669 | 4.427 | 3.242 | 0.008 | 0.281 |
| f0.6 | min_de00 | lagrangian | greedy | 8 | 7.669 | 7.852 | -0.183 | 0.156 | 1.000 |
| f0.6 | min_de00 | lagrangian | uniform | 8 | 7.669 | 7.501 | 0.168 | 0.945 | 1.000 |
| f0.6 | min_de00 | lagrangian | round_robin | 8 | 7.669 | 4.427 | 3.242 | 0.008 | 0.281 |
Weighted success at f0.15 (`bench/allocator_quality/allocator_quality_summary.csv`): uniform 0.0510, round-robin 0.4180, greedy 0.9109, DP 0.9035, Lagrangian 0.9073, full 0.9612; MCKP does not beat greedy at any budget; at f0.3 and f0.6 uniform equals or slightly exceeds MCKP; with n = 8 nothing passes Holm over 36 tests (min Wilcoxon p 0.0078 = 0.0078125). Bandit +0.131 under distribution shift (Holm significant): `paired_holm_allocator_bandit.csv`:
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| static/noshift | static/shift | late | 16 | 0.170 | 0.000 | 0.000 | 57.138 | 0.000 | True |
| static/noshift | static/shift | early | 16 | 0.171 | 0.000 | 0.000 | 30.869 | 0.000 | True |
| static/noshift | static/shift | overall | 16 | 0.170 | 0.000 | 0.000 | 64.337 | 0.000 | True |
| bandit/noshift | static/shift | late | 16 | 0.169 | 0.000 | 0.000 | 48.518 | 0.000 | True |
| bandit/noshift | static/shift | early | 16 | 0.163 | 0.000 | 0.000 | 29.471 | 0.000 | True |
| bandit/noshift | static/shift | overall | 16 | 0.167 | 0.000 | 0.000 | 57.654 | 0.000 | True |
| bandit/shift | static/shift | late | 16 | 0.138 | 0.000 | 0.000 | 33.150 | 0.000 | True |
| bandit/shift | static/shift | early | 16 | 0.119 | 0.000 | 0.000 | 24.854 | 0.000 | True |
| bandit/shift | static/shift | overall | 16 | 0.131 | 0.000 | 0.000 | 43.506 | 0.000 | True |
Kalman predictor recall 0.89 vs 0. Learned ONNX tier (`bench.learned_report`, scale small, 80 samples per split): relative gap 0.155 (train), 0.097 (held-out observers), 0.054 (held-out scenes); ORT 2.4-2.7 ms vs about 1017 ms exact (about 400x); fallback 0.00-0.06; violations 0; 1.19 MB; 163k parameters (FE rows 4a-4b). v3 bench (CONFIRMATORY-VALID, 12 seeds): DP vs greedy and Lagrangian indistinguishable at all budgets; both above uniform at 15% (+0.83 weighted success, Holm .007).

## 9.5 Stabiliser
final_eval (14 seeds, EXPLORATORY; `bench/stability_ablation/stability_ablation_summary.csv`): flicker none 85.273, EMA 56.574, hysteresis 70.700, slew 70.080, event-driven 59.453, combined 51.300; paired contrasts with Holm are in the table below (rows `flicker`, `latency_ms`, `final_critical_success`). v3 bench (CONFIRMATORY-VALID): all stabilisers cut flicker (-23 to -50, Holm .010); event-driven final critical success +0.003 at +19 ms; combined/EMA lose 0.10-0.13 critical success (p_holm .19-.23). final_eval Holm table (`paired_holm_stability_ablation.csv`, 79 rows):
| arm | baseline | metric | n | mean_diff | t_p | wilcoxon_p | dz | holm_p | sig_holm_0.05 |
|---|---|---|---|---|---|---|---|---|---|
| uncorrected | none | flicker | 14 | -38.021 | 0.000 | 0.000 | -1.819 | 0.010 | True |
| uncorrected | none | flicker_excess | 14 | -38.021 | 0.000 | 0.000 | -1.819 | 0.010 | True |
| uncorrected | none | flicker_quiet | 14 | -13.797 | 0.000 | 0.000 | -1.524 | 0.010 | True |
| uncorrected | none | flicker_quiet_excess | 14 | -13.797 | 0.000 | 0.000 | -1.524 | 0.010 | True |
| uncorrected | none | latency_frames | 14 | 19.049 | 0.000 | 0.001 | 14.802 | 0.030 | True |
| uncorrected | none | latency_ms | 14 | 634.971 | 0.000 | 0.001 | 14.802 | 0.030 | True |
| uncorrected | none | unresolved | 14 | 0.955 | 0.000 | 0.001 | 11.768 | 0.025 | True |
| uncorrected | none | crit_min_de00 | 14 | -5.071 | 0.000 | 0.000 | -4.241 | 0.010 | True |
| uncorrected | none | crit_success | 14 | -0.950 | 0.000 | 0.001 | -16.371 | 0.031 | True |
| uncorrected | none | crit_success_final | 14 | -0.938 | 0.000 | 0.001 | -11.893 | 0.031 | True |
| uncorrected | none | solves_per_frame | 14 | -1.000 | 0.000 | 0.000 | nan | 0.010 | True |
| uncorrected | none | cue_changes | 14 | -1.929 | 0.220 | 0.102 | -0.345 | 1.000 | False |
| ema | none | flicker | 14 | -28.699 | 0.000 | 0.000 | -1.522 | 0.010 | True |
| ema | none | flicker_excess | 14 | -28.699 | 0.000 | 0.000 | -1.522 | 0.010 | True |
| ema | none | flicker_quiet | 14 | -11.246 | 0.000 | 0.000 | -1.461 | 0.010 | True |
| ema | none | flicker_quiet_excess | 14 | -11.246 | 0.000 | 0.000 | -1.461 | 0.010 | True |
| ema | none | latency_frames | 14 | 6.458 | 0.000 | 0.000 | 2.511 | 0.010 | True |
| ema | none | latency_ms | 14 | 215.269 | 0.000 | 0.000 | 2.511 | 0.010 | True |
| ema | none | unresolved | 14 | 0.039 | 0.048 | 0.066 | 0.583 | 0.787 | False |
| ema | none | crit_min_de00 | 14 | -2.728 | 0.000 | 0.000 | -3.039 | 0.010 | True |
| ema | none | crit_success | 14 | -0.319 | 0.000 | 0.001 | -2.490 | 0.032 | True |
| ema | none | crit_success_final | 14 | -0.077 | 0.017 | 0.018 | -0.727 | 0.341 | False |
| hysteresis | none | flicker | 14 | -14.573 | 0.000 | 0.000 | -1.459 | 0.016 | True |
| hysteresis | none | flicker_excess | 14 | -14.573 | 0.000 | 0.000 | -1.459 | 0.016 | True |
| hysteresis | none | flicker_quiet | 14 | -6.168 | 0.000 | 0.001 | -1.549 | 0.025 | True |
| hysteresis | none | flicker_quiet_excess | 14 | -6.168 | 0.000 | 0.001 | -1.549 | 0.025 | True |
| hysteresis | none | latency_frames | 14 | 0.721 | 0.001 | 0.017 | 1.126 | 0.332 | False |
| hysteresis | none | latency_ms | 14 | 24.049 | 0.001 | 0.018 | 1.126 | 0.341 | False |
| hysteresis | none | crit_min_de00 | 14 | 0.184 | 0.429 | 0.761 | 0.218 | 1.000 | False |
| hysteresis | none | crit_success | 14 | -0.036 | 0.001 | 0.023 | -1.126 | 0.341 | False |
| hysteresis | none | crit_success_final | 14 | 0.010 | 0.336 | 0.317 | 0.267 | 1.000 | False |
| hysteresis | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| slew | none | flicker | 14 | -15.193 | 0.002 | 0.001 | -1.002 | 0.032 | True |
| slew | none | flicker_excess | 14 | -15.193 | 0.002 | 0.001 | -1.002 | 0.032 | True |
| slew | none | flicker_quiet | 14 | -6.848 | 0.001 | 0.000 | -1.160 | 0.011 | True |
| slew | none | flicker_quiet_excess | 14 | -6.848 | 0.001 | 0.000 | -1.160 | 0.011 | True |
| slew | none | latency_frames | 14 | 2.860 | 0.000 | 0.001 | 2.295 | 0.032 | True |
| slew | none | latency_ms | 14 | 95.318 | 0.000 | 0.001 | 2.295 | 0.032 | True |
| slew | none | unresolved | 14 | 0.010 | 0.336 | 0.317 | 0.267 | 1.000 | False |
| slew | none | crit_min_de00 | 14 | -1.184 | 0.000 | 0.000 | -1.999 | 0.010 | True |
| slew | none | crit_success | 14 | -0.152 | 0.000 | 0.000 | -2.908 | 0.010 | True |
| slew | none | crit_success_final | 14 | -0.007 | 0.189 | 0.180 | -0.370 | 1.000 | False |
| slew | none | clamped_per_frame | 14 | 1.066 | 0.000 | 0.001 | 2.296 | 0.032 | True |
| event_driven | none | flicker | 14 | -25.820 | 0.000 | 0.000 | -1.473 | 0.010 | True |
| event_driven | none | flicker_excess | 14 | -25.820 | 0.000 | 0.000 | -1.473 | 0.010 | True |
| event_driven | none | flicker_quiet | 14 | -11.931 | 0.000 | 0.000 | -1.381 | 0.010 | True |
| event_driven | none | flicker_quiet_excess | 14 | -11.931 | 0.000 | 0.000 | -1.381 | 0.010 | True |
| event_driven | none | latency_frames | 14 | 0.681 | 0.002 | 0.018 | 1.064 | 0.341 | False |
| event_driven | none | latency_ms | 14 | 22.689 | 0.002 | 0.018 | 1.064 | 0.341 | False |
| event_driven | none | crit_min_de00 | 14 | -0.276 | 0.000 | 0.000 | -1.597 | 0.016 | True |
| event_driven | none | crit_success | 14 | -0.044 | 0.000 | 0.001 | -2.832 | 0.032 | True |
| event_driven | none | crit_success_final | 14 | -0.001 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| event_driven | none | solves_per_frame | 14 | -0.705 | 0.000 | 0.001 | -15.452 | 0.032 | True |
| event_driven | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| combined | none | flicker | 14 | -33.973 | 0.000 | 0.000 | -1.666 | 0.010 | True |
| combined | none | flicker_excess | 14 | -33.973 | 0.000 | 0.000 | -1.666 | 0.010 | True |
| combined | none | flicker_quiet | 14 | -13.544 | 0.000 | 0.000 | -1.504 | 0.010 | True |
| combined | none | flicker_quiet_excess | 14 | -13.544 | 0.000 | 0.000 | -1.504 | 0.010 | True |
| combined | none | latency_frames | 14 | 5.743 | 0.000 | 0.000 | 1.968 | 0.010 | True |
| combined | none | latency_ms | 14 | 191.435 | 0.000 | 0.000 | 1.968 | 0.010 | True |
| combined | none | unresolved | 14 | 0.057 | 0.028 | 0.042 | 0.661 | 0.548 | False |
| combined | none | crit_min_de00 | 14 | -2.604 | 0.000 | 0.000 | -2.646 | 0.010 | True |
| combined | none | crit_success | 14 | -0.284 | 0.000 | 0.000 | -1.997 | 0.010 | True |
| combined | none | crit_success_final | 14 | -0.064 | 0.036 | 0.028 | -0.625 | 0.388 | False |
| combined | none | solves_per_frame | 14 | -0.905 | 0.000 | 0.001 | -129.045 | 0.031 | True |
| combined | none | clamped_per_frame | 14 | 0.026 | 0.049 | 0.011 | 0.580 | 0.238 | False |
| combined | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |
| no_ema | none | flicker | 14 | -32.173 | 0.000 | 0.000 | -1.615 | 0.010 | True |
| no_ema | none | flicker_excess | 14 | -32.173 | 0.000 | 0.000 | -1.615 | 0.010 | True |
| no_ema | none | flicker_quiet | 14 | -13.629 | 0.000 | 0.000 | -1.502 | 0.010 | True |
| no_ema | none | flicker_quiet_excess | 14 | -13.629 | 0.000 | 0.000 | -1.502 | 0.010 | True |
| no_ema | none | latency_frames | 14 | 2.571 | 0.000 | 0.001 | 2.045 | 0.032 | True |
| no_ema | none | latency_ms | 14 | 85.683 | 0.000 | 0.001 | 2.045 | 0.032 | True |
| no_ema | none | crit_min_de00 | 14 | -1.040 | 0.000 | 0.000 | -1.578 | 0.010 | True |
| no_ema | none | crit_success | 14 | -0.131 | 0.000 | 0.001 | -2.060 | 0.032 | True |
| no_ema | none | crit_success_final | 14 | 0.007 | 0.487 | 0.655 | 0.191 | 1.000 | False |
| no_ema | none | solves_per_frame | 14 | -0.905 | 0.000 | 0.001 | -129.045 | 0.031 | True |
| no_ema | none | clamped_per_frame | 14 | 0.422 | 0.000 | 0.001 | 2.465 | 0.032 | True |
| no_ema | none | cue_changes | 14 | -1.143 | 0.336 | 0.317 | -0.267 | 1.000 | False |

## 9.6 Calibration and profile error
Source: v3 bench, CONFIRMATORY-VALID (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`, rows `experiment = calibration_recovery` and `profile_error` in the table of 9.1). Canonical.
**Calibration (12 seeds; `bench_contrasts.csv`, EIG vs random at 40 / 20 labels).** Posterior width: -0.120 [-0.132, -0.107] / -0.107 [-0.129, -0.087], Holm .0039 each. Observer-kind accuracy: +0.028 [-0.069, 0.139] / +0.014 [-0.125, 0.139], Holm .918 (not improved; PR section 2 reports means 0.46 vs 0.43). Prediction error: -0.0067 [-0.0136, -0.0008] Holm .386 / -0.0089 [-0.0159, -0.0029] Holm .097.
**Profile error (10 seeds).** min dE00, CVaR vs point -0.983 [-1.360, -0.641], worst-case vs point -1.392 [-1.898, -0.928], Holm .03125 each (rows `profile_error`, `bench_contrasts.csv`): the robust modes lower min dE; PR section 2 calls this "a robustness trade-off". Success rate, correct profile vs narrow_wrong or sev_over (point): 0.996 vs 0.992, Holm 1.000.
**Not shown:** that robust modes help; that calibration identifies the observer type. Other final_eval values: `15_appendices/consistency_items.md` items 5 and 18.

## 9.7 B1 components and cross-family arms (ablations)
**R6 ablation, RESCORED (v3_2, protan+deutan; `rescored/v32root/data/conf32/R6_ablation_PD.csv`; B1_minus_* = B1 minus arm, with CI).**
| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.676 | 0.439 | 0.967 | 0.000 | 0.259 | nan | nan | nan | nan | nan | nan |
| B1_no_cboost | 0.640 | 0.436 | 0.970 | 0.000 | 0.266 | 0.036 | 0.001 | 0.089 | -0.007 | -0.042 | 0.021 |
| B1_no_displacement_cost | 0.847 | 0.292 | 0.934 | 0.000 | 0.050 | -0.172 | -0.264 | -0.109 | 0.209 | 0.139 | 0.291 |
| B1_single_pass | 0.663 | 0.421 | 0.965 | 0.000 | 0.245 | 0.013 | -0.022 | 0.047 | 0.014 | -0.031 | 0.050 |
| B1_coarse_grid | 0.385 | 0.383 | 0.965 | 0.000 | 0.173 | 0.290 | 0.220 | 0.357 | 0.086 | 0.035 | 0.147 |
| RS_tm | 0.546 | 0.339 | 0.950 | 0.000 | 0.137 | 0.129 | 0.035 | 0.205 | 0.122 | 0.057 | 0.183 |
| B3 | 0.820 | 0.532 | 0.960 | 0.000 | 0.460 | -0.144 | -0.259 | -0.036 | -0.201 | -0.393 | 0.015 |
| B6 | 0.848 | 0.548 | 0.971 | 0.000 | 0.568 | -0.173 | -0.319 | -0.037 | -0.309 | -0.393 | -0.225 |
**R6 ablation, OLD (`v3_2/data/conf32/R6_ablation_PD.csv`).**
| arm | Rcc | kendall | ssim | tier1 | composite | B1_minus_Rcc | Rcc_lo | Rcc_hi | B1_minus_composite | composite_lo | composite_hi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 | 0.954 | 0.552 | 0.972 | 0.000 | 0.483 | nan | nan | nan | nan | nan | nan |
| B1_no_cboost | 0.946 | 0.543 | 0.970 | 0.000 | 0.471 | 0.007 | 0.000 | 0.033 | 0.011 | -0.056 | 0.062 |
| B1_no_displacement_cost | 0.967 | 0.369 | 0.945 | 0.000 | 0.184 | -0.014 | -0.062 | 0.000 | 0.299 | 0.083 | 0.548 |
| B1_single_pass | 0.954 | 0.544 | 0.965 | 0.000 | 0.471 | 0.000 | 0.000 | 0.000 | 0.011 | -0.083 | 0.065 |
| B1_coarse_grid | 0.907 | 0.525 | 0.968 | 0.000 | 0.437 | 0.046 | 0.000 | 0.176 | 0.046 | -0.118 | 0.190 |
| RS_tm | 0.661 | 0.365 | 0.957 | 0.000 | 0.149 | 0.293 | 0.104 | 0.485 | 0.333 | 0.146 | 0.525 |
| B3 | 0.872 | 0.532 | 0.963 | 0.000 | 0.471 | 0.082 | -0.068 | 0.254 | 0.011 | -0.250 | 0.373 |
| B6 | 0.930 | 0.649 | 0.981 | 0.000 | 0.701 | 0.023 | -0.118 | 0.124 | -0.218 | -0.368 | -0.067 |
Reading: removing the displacement cost raises R_cc 0.676 -> 0.847 (B1 minus arm -0.172 [-0.264, -0.109]) but composite 0.259 -> 0.050 and Kendall 0.439 -> 0.292: displacement cost trades separation for preservation. Time-matched random search (RS_tm) R_cc 0.546 vs B1 0.676: B1 minus RS_tm +0.129 [0.035, 0.205] (CN; OLD +0.293 [0.10, 0.49]). Coarse grid R_cc 0.385 vs B1 0.676 rescored. B1 minus-component rows with CIs are in the CSV columns above.
**v3 B1 component arms, F2 (g16-g21; CONFIRMATORY-ON-MISALIGNED-MASKS; Holm over 7 arms; `docs/final_eval_v3/data/conf_ablation_B1.csv`; effect_arm_minus_full: positive = removing the component helps).**
| cond_a | cond_b | metric | n | n_scenes | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | scenes_agree | effect_arm_minus_full |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1_no_cboost | B1 | R_all | 156 | 6 | 0.876 | 0.870 | 0.005 | 0.001 | 0.009 | 1.000 | 3 | 0.005 |
| B1_no_displacement_cost | B1 | R_all | 156 | 6 | 0.895 | 0.870 | 0.025 | 0.012 | 0.054 | 0.036 | 6 | 0.025 |
| B1_single_pass | B1 | R_all | 156 | 6 | 0.871 | 0.870 | 0.001 | -0.004 | 0.006 | 1.000 | 4 | 0.001 |
| B1_coarse_grid | B1 | R_all | 156 | 6 | 0.883 | 0.870 | 0.013 | -0.006 | 0.046 | 1.000 | 4 | 0.013 |
| B1_generic_kind | B1 | R_all | 156 | 6 | 0.905 | 0.870 | 0.035 | 0.017 | 0.049 | 0.310 | 5 | 0.035 |
| B1_generic_blind | B1 | R_all | 156 | 6 | 0.886 | 0.870 | 0.015 | -0.054 | 0.090 | 1.000 | 4 | 0.015 |
| B1_preset | B1 | R_all | 156 | 6 | 0.860 | 0.870 | -0.010 | -0.024 | -0.002 | 0.781 | 4 | -0.010 |
| B1_no_cboost | B1 | R_S_BRE | 156 | 6 | 0.957 | 0.957 | 0.000 | 0.000 | 0.000 | 1.000 | 6 | 0.000 |
| B1_no_displacement_cost | B1 | R_S_BRE | 156 | 6 | 0.964 | 0.957 | 0.008 | 0.002 | 0.013 | 1.000 | 3 | 0.008 |
| B1_single_pass | B1 | R_S_BRE | 156 | 6 | 0.955 | 0.957 | -0.002 | -0.005 | 0.001 | 1.000 | 2 | -0.002 |
| B1_coarse_grid | B1 | R_S_BRE | 156 | 6 | 0.955 | 0.957 | -0.001 | -0.019 | 0.018 | 1.000 | 3 | -0.001 |
| B1_generic_kind | B1 | R_S_BRE | 156 | 6 | 0.951 | 0.957 | -0.006 | -0.011 | 0.001 | 1.000 | 3 | -0.006 |
| B1_generic_blind | B1 | R_S_BRE | 156 | 6 | 0.914 | 0.957 | -0.043 | -0.080 | 0.001 | 0.027 | 4 | -0.043 |
| B1_preset | B1 | R_S_BRE | 156 | 6 | 0.954 | 0.957 | -0.003 | -0.009 | 0.001 | 1.000 | 2 | -0.003 |
| B1_no_cboost | B1 | J_all | 156 | 6 | 0.862 | 0.861 | 0.000 | -0.003 | 0.006 | 0.693 | 3 | 0.000 |
| B1_no_displacement_cost | B1 | J_all | 156 | 6 | 0.838 | 0.861 | -0.023 | -0.036 | -0.005 | 0.000 | 5 | -0.023 |
| B1_single_pass | B1 | J_all | 156 | 6 | 0.855 | 0.861 | -0.007 | -0.010 | -0.004 | 0.000 | 5 | -0.007 |
| B1_coarse_grid | B1 | J_all | 156 | 6 | 0.855 | 0.861 | -0.007 | -0.018 | 0.010 | 0.006 | 3 | -0.007 |
| B1_generic_kind | B1 | J_all | 156 | 6 | 0.872 | 0.861 | 0.010 | -0.002 | 0.020 | 0.564 | 4 | 0.010 |
| B1_generic_blind | B1 | J_all | 156 | 6 | 0.860 | 0.861 | -0.001 | -0.029 | 0.029 | 0.564 | 2 | -0.001 |
| B1_preset | B1 | J_all | 156 | 6 | 0.858 | 0.861 | -0.003 | -0.006 | -0.001 | 0.261 | 4 | -0.003 |
| B1_no_cboost | B1 | kendall_sub | 147 | 6 | 0.563 | 0.570 | -0.007 | -0.026 | 0.019 | 1.000 | 3 | -0.007 |
| B1_no_displacement_cost | B1 | kendall_sub | 147 | 6 | 0.433 | 0.570 | -0.137 | -0.202 | -0.064 | 0.000 | 6 | -0.137 |
| B1_single_pass | B1 | kendall_sub | 147 | 6 | 0.537 | 0.570 | -0.033 | -0.043 | -0.022 | 0.000 | 5 | -0.033 |
| B1_coarse_grid | B1 | kendall_sub | 147 | 6 | 0.521 | 0.570 | -0.049 | -0.107 | 0.038 | 0.002 | 5 | -0.049 |
| B1_generic_kind | B1 | kendall_sub | 147 | 6 | 0.567 | 0.570 | -0.003 | -0.047 | 0.040 | 1.000 | 2 | -0.003 |
| B1_generic_blind | B1 | kendall_sub | 147 | 6 | 0.549 | 0.570 | -0.021 | -0.065 | 0.037 | 0.228 | 4 | -0.021 |
| B1_preset | B1 | kendall_sub | 147 | 6 | 0.572 | 0.570 | 0.002 | -0.009 | 0.017 | 0.911 | 2 | 0.002 |
| B1_no_cboost | B1 | F | 156 | 6 | 0.982 | 0.982 | -0.000 | -0.001 | 0.000 | 1.000 | 1 | -0.000 |
| B1_no_displacement_cost | B1 | F | 156 | 6 | 0.964 | 0.982 | -0.019 | -0.025 | -0.012 | 0.000 | 6 | -0.019 |
| B1_single_pass | B1 | F | 156 | 6 | 0.978 | 0.982 | -0.004 | -0.007 | -0.000 | 0.000 | 5 | -0.004 |
| B1_coarse_grid | B1 | F | 156 | 6 | 0.977 | 0.982 | -0.005 | -0.009 | -0.001 | 0.000 | 6 | -0.005 |
| B1_generic_kind | B1 | F | 156 | 6 | 0.979 | 0.982 | -0.003 | -0.003 | -0.002 | 0.000 | 6 | -0.003 |
| B1_generic_blind | B1 | F | 156 | 6 | 0.978 | 0.982 | -0.004 | -0.006 | -0.001 | 0.000 | 6 | -0.004 |
| B1_preset | B1 | F | 156 | 6 | 0.981 | 0.982 | -0.001 | -0.002 | -0.000 | 1.000 | 5 | -0.001 |
**v3 cross-family arms (EXPLORATORY-V3.1, NOT-RESCORED; `v3x_vs_B1.csv`; arm minus B1).**
| cond_a | cond_b | metric | n | mean_a | mean_b | diff | ci_lo | ci_hi | p_holm | scenes_agree |
|---|---|---|---|---|---|---|---|---|---|---|
| RS | B1 | R_all | 156 | 0.891 | 0.870 | 0.021 | 0.002 | 0.055 | 0.119 | 5 |
| B3 | B1 | R_all | 156 | 0.806 | 0.870 | -0.064 | -0.098 | -0.032 | 0.000 | 6 |
| B6 | B1 | R_all | 156 | 0.839 | 0.870 | -0.031 | -0.064 | 0.003 | 0.096 | 5 |
| B1_dist_cam16 | B1 | R_all | 156 | 0.544 | 0.870 | -0.326 | -0.410 | -0.233 | 0.000 | 5 |
| B1_dist_de76 | B1 | R_all | 156 | 0.471 | 0.870 | -0.399 | -0.583 | -0.251 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | R_all | 156 | 0.856 | 0.870 | -0.015 | -0.039 | 0.018 | 0.866 | 4 |
| B1_sim_S_VIE | B1 | R_all | 102 | 0.902 | 0.977 | -0.075 | -0.163 | 0.007 | 0.025 | 3 |
| B1_wrong_observer | B1 | R_all | 156 | 0.827 | 0.870 | -0.044 | -0.088 | 0.000 | 0.177 | 5 |
| HUEROT | B1 | R_all | 156 | 0.356 | 0.870 | -0.515 | -0.675 | -0.418 | 0.000 | 6 |
| MO10 | B1 | R_all | 156 | 0.437 | 0.870 | -0.434 | -0.544 | -0.336 | 0.000 | 6 |
| MO10_nocont | B1 | R_all | 156 | 0.437 | 0.870 | -0.433 | -0.540 | -0.338 | 0.000 | 6 |
| RS | B1 | R_S_BRE | 156 | 0.965 | 0.957 | 0.008 | -0.002 | 0.028 | 0.564 | 3 |
| B3 | B1 | R_S_BRE | 156 | 0.913 | 0.957 | -0.044 | -0.084 | -0.006 | 0.002 | 5 |
| B6 | B1 | R_S_BRE | 156 | 0.944 | 0.957 | -0.013 | -0.040 | 0.011 | 0.564 | 4 |
| B1_dist_cam16 | B1 | R_S_BRE | 156 | 0.723 | 0.957 | -0.234 | -0.324 | -0.140 | 0.000 | 5 |
| B1_dist_de76 | B1 | R_S_BRE | 156 | 0.614 | 0.957 | -0.343 | -0.510 | -0.216 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | R_S_BRE | 156 | 0.993 | 0.957 | 0.036 | 0.029 | 0.047 | 0.001 | 6 |
| B1_sim_S_VIE | B1 | R_S_BRE | 102 | 0.954 | 0.979 | -0.025 | -0.095 | 0.023 | 0.564 | 2 |
| B1_wrong_observer | B1 | R_S_BRE | 156 | 0.884 | 0.957 | -0.073 | -0.115 | -0.040 | 0.001 | 5 |
| HUEROT | B1 | R_S_BRE | 156 | 0.407 | 0.957 | -0.550 | -0.713 | -0.455 | 0.000 | 6 |
| MO10 | B1 | R_S_BRE | 156 | 0.448 | 0.957 | -0.509 | -0.606 | -0.433 | 0.000 | 6 |
| MO10_nocont | B1 | R_S_BRE | 156 | 0.448 | 0.957 | -0.509 | -0.602 | -0.436 | 0.000 | 6 |
| RS | B1 | J_all | 156 | 0.839 | 0.861 | -0.022 | -0.031 | -0.008 | 0.000 | 5 |
| B3 | B1 | J_all | 156 | 0.830 | 0.861 | -0.032 | -0.041 | -0.019 | 0.000 | 6 |
| B6 | B1 | J_all | 156 | 0.863 | 0.861 | 0.002 | -0.018 | 0.014 | 0.324 | 5 |
| B1_dist_cam16 | B1 | J_all | 156 | 0.759 | 0.861 | -0.102 | -0.138 | -0.068 | 0.000 | 6 |
| B1_dist_de76 | B1 | J_all | 156 | 0.742 | 0.861 | -0.119 | -0.181 | -0.068 | 0.000 | 6 |
| B1_sim_S_BRE | B1 | J_all | 156 | 0.854 | 0.861 | -0.008 | -0.017 | 0.005 | 0.978 | 3 |
| B1_sim_S_VIE | B1 | J_all | 102 | 0.877 | 0.899 | -0.022 | -0.047 | 0.004 | 0.368 | 4 |
| B1_wrong_observer | B1 | J_all | 156 | 0.845 | 0.861 | -0.017 | -0.029 | -0.005 | 0.298 | 5 |
| HUEROT | B1 | J_all | 156 | 0.614 | 0.861 | -0.247 | -0.300 | -0.219 | 0.000 | 6 |
| MO10 | B1 | J_all | 156 | 0.646 | 0.861 | -0.216 | -0.248 | -0.188 | 0.000 | 6 |
| MO10_nocont | B1 | J_all | 156 | 0.649 | 0.861 | -0.212 | -0.243 | -0.185 | 0.000 | 6 |
| RS | B1 | de_orig_moved | 150 | 17.593 | 15.848 | 1.745 | 1.240 | 2.404 | 0.000 | 6 |
| B3 | B1 | de_orig_moved | 150 | 13.442 | 15.848 | -2.405 | -4.715 | -0.096 | 0.005 | 5 |
| B6 | B1 | de_orig_moved | 150 | 9.393 | 15.848 | -6.455 | -7.578 | -5.351 | 0.000 | 6 |
| B1_dist_cam16 | B1 | de_orig_moved | 118 | 15.216 | 15.930 | -0.714 | -1.565 | 0.225 | 1.000 | 3 |
| B1_dist_de76 | B1 | de_orig_moved | 115 | 15.033 | 16.122 | -1.088 | -2.567 | 0.404 | 1.000 | 3 |
| B1_sim_S_BRE | B1 | de_orig_moved | 146 | 15.562 | 15.724 | -0.163 | -0.627 | 0.175 | 1.000 | 4 |
| B1_sim_S_VIE | B1 | de_orig_moved | 97 | 16.110 | 15.853 | 0.257 | -0.311 | 1.143 | 1.000 | 4 |
| B1_wrong_observer | B1 | de_orig_moved | 145 | 15.823 | 15.796 | 0.027 | -0.873 | 0.762 | 1.000 | 3 |
| HUEROT | B1 | de_orig_moved | 147 | 19.132 | 15.948 | 3.184 | 0.274 | 5.431 | 0.001 | 4 |
| MO10 | B1 | de_orig_moved | 150 | 11.478 | 15.848 | -4.370 | -5.930 | -2.325 | 0.000 | 6 |
| MO10_nocont | B1 | de_orig_moved | 150 | 11.261 | 15.848 | -4.587 | -6.469 | -2.282 | 0.000 | 6 |
PR section 2 reading (v3, OLD): "on the confirmatory metric no component of B1 improves R_all"; "budget-matched random search +0.021 [+0.002, +0.055], not worse than B1 (Holm .12)"; distance dE76 inside B1 -0.399 [-0.583, -0.251]; hue rotation -0.515 [-0.675, -0.418]; M&O 2010 -0.434 [-0.544, -0.336]; CAM16-UCS inside B1 -0.326 [-0.410, -0.233]; CMA-ES B3 -0.064 [-0.098, -0.032]; B6 (B1 + L-BFGS-B) -0.031 [-0.064, +0.003]; wrong observer -0.044 [-0.088, 0.000]; Viénot inside B1 -0.075 [-0.163, +0.007]; Brettel inside B1 -0.015 [-0.039, +0.018]. Distance-metric swaps keep B1's dE2000-scaled parameters (D8). (the plot `figures/09_v3_ablation_arms_vs_B1.png` is marked OLD in the index).

## 9.8 V4: richer-scene replication (INCOMPLETE; EXPLORATORY descriptive; one scene)
Scope actually run: s01 only (plaza, day lighting), protan+deutan, severity 1.0, 3 cameras, 3 random seeds; 6 cells; 2 of 6 views low-information. Primary claim: NOT ESTIMABLE (G = 1) = NOT SUPPORTED (V4R section 2).
**Primary table (`docs/final_eval_v4/data/analysis/primary.csv`).**
| family | a | b | mean_a | mean_b | diff | se | G | n_cells | p_one_sided | ci95_lo | ci95_hi | ci90_lo | ci90_hi | mm_lo | mm_hi | loso_min | loso_max | p_holm | reject | verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| primary | B1 | Enhanced | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | Kuhn08 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | M&O10 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | random | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B1 | identity | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | Enhanced | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | Kuhn08 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | M&O10 | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | random | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
| primary | B6 | identity | 0.000 | 0.000 | 0.000 | nan | 1 | 6 | 1.000 | nan | nan | nan | nan | nan | nan | nan | nan | 1.000 | False | NOT ESTIMABLE (1 scene) |
**Per-method summary (worst-case and ensemble composite pass, R_cc, Kendall, SSIM, Tier-1 changed).**
| Unnamed: 0 | worst_case_pass | ensemble_pass | rcc_mean | kendall | ssim | tier1_changed |
|---|---|---|---|---|---|---|
| identity | 0.000 | 0.000 | -4.057 | 0.306 | 1.000 | 0.000 |
| random | 0.000 | 0.000 | 0.000 | 0.111 | 0.873 | 24.667 |
| hue_rot | 0.000 | 0.000 | -0.936 | 0.661 | 0.941 | 24.667 |
| Kuhn08 | 0.000 | 0.000 | -3.557 | 0.319 | 0.985 | 4.333 |
| M&O10 | 0.000 | 0.000 | -1.120 | 0.717 | 0.943 | 18.667 |
| err_shift | 0.000 | 0.000 | -0.649 | 0.458 | 0.945 | 18.667 |
| Enhanced | 0.000 | 0.000 | -2.755 | 0.249 | 0.982 | 0.667 |
| Standard | 0.000 | 0.000 | -3.205 | 0.246 | 0.989 | 1.167 |
| B1 | 0.000 | 0.000 | 0.136 | 0.198 | 0.956 | 0.000 |
| B3 | 0.000 | 0.000 | 0.408 | 0.154 | 0.965 | 0.000 |
| B6 | 0.000 | 0.000 | 0.536 | 0.179 | 0.958 | 0.000 |
| B1_wrong | 0.000 | 0.000 | -0.462 | 0.206 | 0.956 | 0.000 |
**Task A / Task B (simulated observer, not human; worst of S_BRE and S_VIE; `tasks_summary.csv`; A_psep = pair separation, A_ari = adjusted Rand index, B_acc = legend-matching accuracy; Pareto flag).**
| Unnamed: 0 | A_psep | A_ari | B_acc | n_cells | pareto |
|---|---|---|---|---|---|
| identity | 0.669 | 0.756 | 0.823 | 6.000 | False |
| random | 0.739 | 0.700 | 0.369 | 6.000 | False |
| hue_rot | 0.770 | 0.737 | 0.879 | 6.000 | True |
| Kuhn08 | 0.669 | 0.737 | 0.823 | 6.000 | False |
| M&O10 | 0.778 | 0.654 | 0.728 | 6.000 | False |
| err_shift | 0.669 | 0.496 | 0.733 | 6.000 | False |
| Enhanced | 0.760 | 0.685 | 0.879 | 6.000 | False |
| Standard | 0.842 | 0.749 | 0.851 | 6.000 | True |
| B1 | 0.757 | 0.832 | 0.823 | 6.000 | False |
| B3 | 0.709 | 0.711 | 0.823 | 6.000 | False |
| B6 | 0.759 | 0.837 | 0.823 | 6.000 | False |
| B1_wrong | 0.760 | 0.798 | 0.823 | 6.000 | False |
| original (normal vision) | 0.847 | 0.821 | 1.000 | 6.000 | False |
**Pairs per view (`pairs_per_view.csv`).**
| scene | cam | kind | sev | n_pairs | low_info |
|---|---|---|---|---|---|
| s01 | 0 | deutan | 1.000 | 112.000 | False |
| s01 | 0 | protan | 1.000 | 172.000 | False |
| s01 | 1 | deutan | 1.000 | 46.000 | False |
| s01 | 1 | protan | 1.000 | 82.000 | False |
| s01 | 2 | deutan | 1.000 | 1.000 | True |
| s01 | 2 | protan | 1.000 | 3.000 | True |
V4R section 2-3 text: worst-case composite pass 0.00 for every method including B1 and B6; reasons: Kendall threshold 0.56 not met by any constrained-search method (B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306) and mean held-out R_cc B6 0.54, B3 0.41, B1 0.14; Tier-1 changed 0 for B1/B3/B6, 0.7-1.2 Enhanced/Standard, 4-25 for Kuhn08/hue/M&O/random; SSIM 0.956-0.965 for B1/B3/B6. Task B expectation "random recolouring fails" point estimate -0.454 (random 0.369 vs uncorrected 0.823) without CI: "expectation confirmed" is NOT claimed. Figures: `figures/10_v4_primary_claim_s01.png` (listed under 10 for the V4 file prefix), `09_v4_taskA_vs_taskB_s01.png`. Power (`power_composite.csv`): B1 arms 32 / 39 scenes (80% / 90%), B6 6 / 7, B1-B6 non-inferiority 25 / 31. **What V4 does NOT show:** anything about the rescored v3 findings on richer scenes (needs >= 6 scenes for B6 arms, about 32 for B1 arms); not independent or external (scenes authored by us).

## 9.9 Test suites (FE section a, rows 1.1-1.5; EXPLORATORY run record)
pytest 756 tests: 752 pass, 1 fail, 2 skip, 1 xfail (321 s); the failure `tests/test_clip_compat.py::test_projected_normalised_and_old_path_fails` is a negative-stride numpy view vs transformers 5.25.0 (test-input defect; later fixed per D1 in `docs/final_eval_v3/DEVIATIONS.md`). eval_v2/tests 20/20. vitest 714 pass, 8 skip, 0 fail (88 files). `tsc --noEmit` exit 2 on `look.test.ts(9,71)` (later fixed per D1: "tsc silent, look.test 5 pass"). B1 parity: TS vs committed fixtures pass (104/106, 2 skipped), vs freshly regenerated Python reference 4 of 53 fail; committed fixtures differ from the regenerated reference in 19 of 20 files.


<!-- ===== 10_results_system_rendering.md ===== -->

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


<!-- ===== 11_results_pagp.md ===== -->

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


<!-- ===== 12_novelty_claims_reviewer_matrix.md ===== -->

# 12 Novelty claims, claims ledger and reviewer-concern matrix

Source: `docs/final_eval_v4/FINAL_MASTER.md` sections 7, 9, 10 (FM), `docs/final_eval_v3/v3_3/NOVELTY_CLAIMS.md` (NC), `docs/final_eval_v4/RESCORE_REPORT.md` / CORRECTED_NUMBERS (CN), `docs/final_eval_v3/v3_3/LITERATURE_NOVELTY.md` (LN), `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` (RV). Literature search was shallow (2026-12-06); absence of a hit is not proof of absence. No verdict below is reworded from fail to pass.

## 12.1 Novelty claims
| claim | pre-registered verdict (PV) | rescored verdict (RS) | literature (LIT) | what it does NOT show |
|---|---|---|---|---|
| N1 random recolouring beats published methods on separation-only metrics | NOT SUPPORTED as pre-registered (criterion c: composite tie 0.000 vs 0.000); a, b, d pass (+0.52 [0.39, 0.55]; +9.5 [3.5, 15.1]; AUC 0.979 [0.961, 0.994]) | UNCHANGED not supported; R +0.454, mean dE +14.2, c still 0 vs 0; TRI M2 criterion d now passes | novel to our knowledge; CVD-MET and 2021 survey unread | random is below B1/B3/B6 on R; claim concerns four palette/image-level reproductions, not original pipelines; not human perception |
| N2 sweep traces a trade-off above published at matched preservation | NOT SUPPORTED as pre-registered (7 of 9 testable; Kuhn08 and Standard fail on Kendall); plateau then cliff | UNCHANGED in pre-registered form; Kendall axis Kuhn08 +2.77 [0.69, 4.25], Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails; plateau CHANGED to graded trade-off | partly anticipated (trade-off is the standard framing; only the object-level Tier-1-protected sweep/front is ours) | baselines barely separate (R_cc -3 to -4) so "above them" is an easy bar; B6 also on the front; no extrapolation |
| N3 simulator dependence (tritan) | transfer failure SUPPORTED (0.82 vs 0.16); explanation "partly" (residual +0.18 [0.12, 0.23]); secondary supported only without M2 | UNCHANGED transfer failure (0.774 vs 0.022); explanation partly (+0.141 [0.083, 0.245]); secondary CHANGED to not supported | partly anticipated (model differences known; transfer failure not quantified in sources read) | which simulator is correct; that M2 is wrong; causal direction |
| (a) object-level correction | n/a | n/a | not claimed novel as an idea (Hue4U verified per-pixel; patents unverified) | only our evaluation protocol |
| (b) safety-priority (Tier-1) tier | n/a | n/a | patent snippets only, unverified | |
| (e) rendering-in-the-loop WebGL validation | n/a | UNAFFECTED | not found by shallow search | not a novelty verdict |

Literature sources UNVERIFIED (to be read by hand, LN): L4 CVD-MET (Optics Express 2022; handle 10481/77737; title, authors, DOI unverified); L5 survey of CVD recolouring evaluation (Springer s00371-021-02240-0, 2021); L6 Vision-Transformer CVD adaptation (WACV 2025); L7 Luque et al. 2013 and DaltonLens notebook; L8 Unity VisionUtility / Unreal forum; L9 Capilla et al. 2004; L10 behavioural daltonization evaluation; patents US 9398844, 10565872, 12430816, 11657545 (claims unread); R7: Rasche 2005, Huang 2007, Fidaner 2005 (full text unreadable), Flatla and Gutwin CHI 2012 (DOI found was a different paper), 2018+ methods. VERIFIED: L1 Hue4U (arXiv:2509.06776), L2 Machado 2009 (project page), L3 CVDLoss (arXiv:2603.09832).

## 12.2 Claims ledger, corrected for the id bug (FM section 10)
**SUPPORTED** (label)
- B1, B3, B6 separate confusable pairs far above Enhanced, Standard, Kuhn08, M&O10, error-shift, hue rotation under held-out simulators, protan+deutan [EXPLORATORY-RESCORED; CONFIRMATORY-ON-MISALIGNED-MASKS originally]. Numbers: 07 Table 7.1.
- B1, B3, B6 change no Tier-1 object (0 before and after) [same].
- Rendered separation tracks solver predictions (r 0.986) [UNAFFECTED-BY-ID-BUG]: 10.1.
- Guard: no false refusal in 72 cell-repeats; swap faults caught 8 of 9 [UNAFFECTED]: 10.3.
- Protan/deutan cross-simulator transfer 0.974; tritan 0.125, CI includes 0 [EXPLORATORY-RESCORED]: 8.1.
- B1 search beats time-matched random search, +0.129 [0.035, 0.205] [EXPLORATORY-RESCORED]: 09 section 9.7.
- Lighting model (SH-L2, CAT16) improves F1; shadows do not [CONFIRMATORY-VALID, bench]: 09 section 9.1.
- PAGP correct; speedups with load caveat [UNAFFECTED]: 11.
**NOT SUPPORTED**
- B1 is the best separator or reaches R_cc 0.95 [CHANGED by D27; now 0.676, B3 0.820, B6 0.848].
- B1 preserves relationships as well as Enhanced (H7, Kendall -0.220); B1 SSIM non-inferior to Enhanced (H6 now fails).
- N1 and N2 as pre-registered [unchanged on rescore]; N3 secondary without M2 [CHANGED].
- V4 primary claim (not estimable, G = 1) [NOT SUPPORTED by rule].
- Each B1 component improves R_all; calibration recovers observer kind; EIG helps kind accuracy; MCKP beats greedy; guard catches missing corrections (0 of 9); R discriminates the wrong observer (AUC 0.54).
**UNTESTED**
- Human legibility or preference; real colour-vision measurements; v1/v2 and B1 tuning on correct masks; external scenes beyond one single view; tritan with a validated simulator; severity sweep; CLIP/pretrained-model observers; richer-scene replication (needs >= 6 scenes for B6 arms, about 32 for B1 arms); NSGA-II/CSP; LOSO re-tuning; time-budget sweep; other GPUs/machines; built-in WebGL scenes.

## 12.3 Reviewer-concern matrix (RV; "after D27" from CN)
| concern | status (RV) | after D27 | evidence |
|---|---|---|---|
| R1 metric (random floor, held-out, chance-corrected) | partly resolved | R_cc 0.68; random 0.835; V2 controls still pass | RV; CN; 05, 07 |
| R2 Pareto / matched preservation | partly resolved | matched-sweep part moved to N2: Kendall axis partly supported; B6 on front | RV; NC; 07.6, 08.4 |
| R3 circularity (held-out, cross-simulator) | partly resolved | PD small circularity (0.974), tritan large (0.125) | RV; 08.1 |
| R4 scenes and inference | unresolved beyond our generator; inference part resolved | external n = 1 single view, NOT-RESCORED; built-in WebGL 44/45 unsettled | RV; D3 D17, D22; 08.8 |
| R5 beyond model observers | partly resolved (no human evidence) | plate test uninformative; simulator validation unaffected | RV R5; D18; 05 |
| R6 components | resolved (claim narrowed) | CHANGED: displacement cost now costs separation | RV; 09.7 |
| R7 baselines | resolved for severity-format bug; baselines unresolved | unchanged | R7; RV; 04 baselines |
| R8 kernel (baselines, weak scaling, compute-bound) | partly resolved | unaffected; idle criterion NOT met | RV R8; 11 |

## 12.4 Baseline fidelity (summary; full text `04_methodology/baselines.md`)
Reproduced: Machado 2009 (matrices max abs diff 0), Brettel 1997 (partial: abstract only, anchors confirmed), Viénot 1999 (constants UNVERIFIED). Approximated: Kuhn 2008 (steps 1 and 3 replaced), M&O 2010, error-shift (not from the report), hue rotation (NOT Huang 2007). Not reproduced: Rasche 2005, Huang 2007, Flatla and Gutwin, Swin 2023, InnoColor/DALT-NET, Hue4U 2025, DaltonGAN, 2018+ methods. Legacy X1-X6: approximations from memory, exploratory.


<!-- ===== 13_limitations_threats_not_done.md ===== -->

# 13 Limitations, threats to validity, not done

Source: `docs/final_eval_v4/FINAL_MASTER.md` sections 6, 11, 12 (FM). Weak results sit beside the claims they qualify (also in 07-11).

## 13.1 Weak results (kept beside the claims they qualify)
- Random recolouring reaches R_HO 0.835: separation alone has a high floor (07 7.1).
- B1 is not the best separator (B3 0.820, B6 0.848 > B1 0.676) and pays in Kendall 0.439 and composite 0.259.
- Tritan: transfer ratio 0.125, CI [-0.167, 0.401] includes 0; M2 below random (-0.832) (08.1-08.2).
- Displacement cost now costs separation (R_cc 0.676 -> 0.847 without it) (09.7).
- Wrong-observer margin small: +0.034 R; AUC vs wrong observer 0.539 (old), 0.583 (rescored).
- Authored-fault catch 0 of 9: the guard does not detect a missing correction (10.3).
- No B1 component helps R_all; calibration does not recover observer kind; shadows no effect; allocator MCKP no gain over greedy (09).
- 6 scenes, one generator: wide CIs; most pre-V4 magnitudes were measured on misaligned masks (06).
- v1/v2 and B1 tuning not rescored. V4: 1 scene, nothing estimable.
- Kernel timings disagree across runs and were not on an idle machine (11.1).

## 13.2 Threats to validity
- Simulated observers only; simulators share lineage (Machado, Viénot, Brettel); no human study (`docs/STUDY_PROTOCOL.md` is a power-based protocol; no participants).
- Synthetic scenes from one generator (g16-g33); V4 scenes also ours ("NOT independent, NOT external", PV4 header); 6-scene CIs rough; one external scene, single view with pairs only in camera 0, all objects labelled uncertain, Tier-1 not evaluated (D22).
- Tritan: simulators disagree (inter-simulator dE00 8.06 vs 2.27, NC); M2 unvalidated.
- Composite thresholds (Kendall >= 0.5, SSIM >= 0.95, R >= 0.5) were round numbers chosen after seeing g16-g21 means; V4 thresholds derived from rescored v3_2.
- Misaligned masks affected every pre-V4 offline number; rescored values are exploratory (data already seen).
- One machine (M1 MacBook Air, fanless); PAGP load not idle (v3 run 1.9-5.5, v3_2 re-run 2.69-4.27); V4 capture under load 70-330 (D31, D33).
- V4 incomplete: s02-s05 not captured; G = 1.
- Held-out simulators share lineage with M1; matched-preservation sweeps use our own alpha interpolation.
- Baselines are re-implementations; Rasche, Huang, 2018+ not reproduced; Viénot constants unverified.
- R can be satisfied by random colouring; B1 optimises under M1, which is in the headline R_all (held-out added post hoc, D5).
- WebGL path is one engine (headless Chromium, ANGLE Metal); built-in scenes not run.
- Authorship not recorded; no LICENSE file at the repo root; VirtualCity licence LicenseRef-3DRT-Testing text not in repo, renders licence-unclear and not published (D23); Sponza licence unclear (D19).

## 13.3 Not done and why
- Five built-in WebGL scenes (industrial, railway, hospital, airport, supermarket): cells never settle in the harness window (industrial 429 s/cell); 44 of 45 unsettled; no re-engineering allowed (D10, D17).
- Sponza: no object names, interior camera path unsupported, licence unclear (D19). Other external scenes: none supplied.
- Rasche, Huang, Flatla/Gutwin, 2018+ methods, Swin, InnoColor, Hue4U, DaltonGAN: not reproducible.
- Viénot constants and copunctal verification.
- UNRESOLVED (the only unresolved consistency item, `15_appendices/consistency_items.md` item 16): the repository files contradict each other on whether Brettel 1997 was read in full or only as an abstract; only the anchor constants are confirmed (against the abstract).
- Weak scaling in the v3 harness (reported only in v3_2); idle-machine PAGP; PAGP in V4 (load 8.49/50.40/84.26, D33).
- Time-budget sweep; LOSO re-tuning; NSGA-II/CSP at object level; Lamp-state task 2; K5 black-box/self-labelling; illuminant re-render; supplied01 baseline; B5, B8; cue augmentation.
- Plate test: uninformative (D18). Human study: NOT DONE.
- V4: s02-s05 capture; tritan; severity sweep; Task B CLIP/pretrained detector; threshold-based discriminability; PAGP re-run (D30-D33).
- Rescoring of v1, v2 (incl. B1 tuning), v3 extras, v3.3 ext.
- TEST-split re-score (needs a user decision).
- Tests for ext scripts (gen_ext_labels, capture_ext, run_ext, analysis_ext).
- VirtualCity results are not in PAPER_RESULTS.md, tables or figures.


<!-- ===== 14_figure_index.md ===== -->

# 14 Figure index

## 14.1 Re-plotted figures (EXPLORATORY-RESCORED, canonical for the paper)
Re-plotted by `Python` matplotlib from existing rescored CSVs only; no recomputation (values are plotted exactly as in the CSV columns). Colour-blind-safe Okabe-Ito palette; PDF and PNG. Script not kept in the repository (scratch).

| figure (png and pdf) | caption | source CSV | label | section |
|---|---|---|---|---|
| figures/07_rescored_Rcc_composite_all_methods.png / .pdf | re-plotted from docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv, EXPLORATORY-RESCORED. B1/B3/B6 blue, baselines light blue, controls grey. | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv | EXPLORATORY-RESCORED | 07 |
| figures/07_rescored_pareto_fronts.png / .pdf | re-plotted from docs/final_eval_v4/data/rescored/v32root/data/conf32/R2_pareto_PD.csv, EXPLORATORY-RESCORED. Front marked with orange diamonds and dashed line; CI bars from the CSV. | docs/final_eval_v4/data/rescored/v32root/data/conf32/R2_pareto_PD.csv | EXPLORATORY-RESCORED | 07 |
| figures/08_rescored_displacement_sweep.png / .pdf | re-plotted from docs/final_eval_v4/data/rescored/v33_analysis/n2_points.csv, EXPLORATORY-RESCORED. Sweep points lam0 to lam16 as multiples of the default; published methods and B3/B6 as squares. | docs/final_eval_v4/data/rescored/v33_analysis/n2_points.csv | EXPLORATORY-RESCORED | 08 |
| figures/08_rescored_transfer_matrix.png / .pdf | re-plotted from docs/final_eval_v4/data/rescored/v33_analysis/n3_matrix.csv and n3_ratios.csv, EXPLORATORY-RESCORED. Cells show R_cc of B1 optimised under the row simulator and scored under the column simulator; S_VIE has no tritan cells (blank). | docs/final_eval_v4/data/rescored/v33_analysis/n3_matrix.csv and n3_ratios.csv | EXPLORATORY-RESCORED | 08 |
| figures/07_old_vs_rescored_B1_B6.png / .pdf | re-plotted from docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv (RESCORED) and docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv (OLD), EXPLORATORY-RESCORED. OLD bars are the superseded misaligned-mask values, shown only for comparison. | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv (RESCORED) and docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv (OLD) | EXPLORATORY-RESCORED | 07 |

## 14.2 Copied figures from the repository (66 files: 38 PNG, 28 PDF)
"Use" column: figures made on pre-fix data are marked OLD (misaligned masks), do not use in the paper; the non-canonical final_eval plots are SUPERSEDED. Source = repo path; data file = CSV recorded in `figures/_manifest.json` ("in paper/data" = a copy exists; raw rows were not copied).

| paper path | source | data file | in paper/data? | label | use | section |
|---|---|---|---|---|---|---|
| figures/09_k3_lighting_f1_final_eval.png | docs/final_eval/figures/k3_f1.png | final_eval/data/bench/k3_ablation/k3_ablation_raw.csv | no | EXPLORATORY | SUPERSEDED (non-canonical final_eval run, see Appendix D), do not use in the paper | 09 lighting |
| figures/10_webgl_rendered_Rall_final_eval.png | docs/final_eval/figures/webgl_rall.png | final_eval/data/webgl_final/cells_final.csv | yes | EXPLORATORY (n=1 per bar) | SUPERSEDED (non-canonical final_eval run, see Appendix D), do not use in the paper | 10 system rendering |
| figures/10_server_correct_latency_final_eval.png | docs/final_eval/figures/server_latency.png | final_eval/data/server_latency.csv | yes | EXPLORATORY | SUPERSEDED (non-canonical final_eval run, see Appendix D), do not use in the paper | 10 server |
| figures/11_pagp_cpu_speedup_final_eval_older_run.png | docs/final_eval/figures/pagp_cpu_speedup.png | final_eval/data/pagp_cpu_fresh/summary.csv | yes | EXPLORATORY (older run; NOT the cited run, see 11) | SUPERSEDED (non-canonical final_eval run, see Appendix D), do not use in the paper | 11 PAGP |
| figures/07_v3_conditions_R_resolved.png | docs/final_eval_v3/figures/fig1_conditions.png | final_eval_v3/data/conf_conditions.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) | OLD (misaligned masks), do not use in the paper | 07 separation |
| figures/07_v3_conditions_R_resolved.pdf | docs/final_eval_v3/figures/fig1_conditions.pdf | final_eval_v3/data/conf_conditions.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) | OLD (misaligned masks), do not use in the paper | 07 separation |
| figures/09_v3_ablation_arms_vs_B1.png | docs/final_eval_v3/figures/fig2_arms_vs_B1.png | final_eval_v3/data/v3x_vs_B1.csv | yes | EXPLORATORY-V3.1 (NOT-RESCORED) | OLD (misaligned masks), do not use in the paper | 09 B1 components |
| figures/09_v3_ablation_arms_vs_B1.pdf | docs/final_eval_v3/figures/fig2_arms_vs_B1.pdf | final_eval_v3/data/v3x_vs_B1.csv | yes | EXPLORATORY-V3.1 (NOT-RESCORED) | OLD (misaligned masks), do not use in the paper | 09 B1 components |
| figures/08_v3_severity_mismatch.png | docs/final_eval_v3/figures/fig3_mismatch.png | final_eval_v3/data/V3_mismatch.csv | yes | EXPLORATORY-V3.1 (NOT-RESCORED) | OLD (misaligned masks), do not use in the paper | 08 robustness |
| figures/08_v3_severity_mismatch.pdf | docs/final_eval_v3/figures/fig3_mismatch.pdf | final_eval_v3/data/V3_mismatch.csv | yes | EXPLORATORY-V3.1 (NOT-RESCORED) | OLD (misaligned masks), do not use in the paper | 08 robustness |
| figures/11_pagp_cpu_scaling_v3.png | docs/final_eval_v3/figures/fig4_pagp_scaling.png | final_eval_v3/data/pagp_cpu_v3_analysis.csv | yes | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (load not idle) | usable | 11 PAGP |
| figures/11_pagp_cpu_scaling_v3.pdf | docs/final_eval_v3/figures/fig4_pagp_scaling.pdf | final_eval_v3/data/pagp_cpu_v3_analysis.csv | yes | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (load not idle) | usable | 11 PAGP |
| figures/09_v3_lighting_ablation_F1.png | docs/final_eval_v3/figures/fig5_lighting_ablation.png | final_eval_v3/data/bench_contrasts.csv | yes | CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e) | usable | 09 lighting |
| figures/09_v3_lighting_ablation_F1.pdf | docs/final_eval_v3/figures/fig5_lighting_ablation.pdf | final_eval_v3/data/bench_contrasts.csv | yes | CONFIRMATORY-VALID (bench; per FINAL_MASTER 5e) | usable | 09 lighting |
| figures/10_v4_primary_claim_s01.png | docs/final_eval_v4/figures/fig_primary.png | final_eval_v4/data/analysis/primary.csv | yes | V4 INCOMPLETE; NOT ESTIMABLE (G=1); EXPLORATORY | usable | 07 / 13 V4 |
| figures/10_v4_primary_claim_s01.pdf | docs/final_eval_v4/figures/fig_primary.pdf | final_eval_v4/data/analysis/primary.csv | yes | V4 INCOMPLETE; NOT ESTIMABLE (G=1); EXPLORATORY | usable | 07 / 13 V4 |
| figures/09_v4_taskA_vs_taskB_s01.png | docs/final_eval_v4/figures/fig_taskA_vs_taskB.png | final_eval_v4/data/analysis/tasks_summary.csv | yes | EXPLORATORY (descriptive, one scene) | usable | 09 / appendix |
| figures/09_v4_taskA_vs_taskB_s01.pdf | docs/final_eval_v4/figures/fig_taskA_vs_taskB.pdf | final_eval_v4/data/analysis/tasks_summary.csv | yes | EXPLORATORY (descriptive, one scene) | usable | 09 / appendix |
| figures/07_v3_2_r1_metric_conf32.png | docs/final_eval_v3/v3_2/figures/fig_r1_metric_conf32.png | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r1_metric_conf32.pdf | docs/final_eval_v3/v3_2/figures/fig_r1_metric_conf32.pdf | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r1_metric_expl.png | docs/final_eval_v3/v3_2/figures/fig_r1_metric_expl.png | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r1_metric_expl.pdf | docs/final_eval_v3/v3_2/figures/fig_r1_metric_expl.pdf | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r1_metric_pool.png | docs/final_eval_v3/v3_2/figures/fig_r1_metric_pool.png | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r1_metric_pool.pdf | docs/final_eval_v3/v3_2/figures/fig_r1_metric_pool.pdf | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_conf32.png | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_conf32.png | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_conf32.pdf | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_conf32.pdf | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_expl.png | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_expl.png | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_expl.pdf | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_expl.pdf | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_pool.png | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_pool.png | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r2_pareto_pool.pdf | docs/final_eval_v3/v3_2/figures/fig_r2_pareto_pool.pdf | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/08_v3_2_r3_cross_sim_conf32.png | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_conf32.png | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/08_v3_2_r3_cross_sim_conf32.pdf | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_conf32.pdf | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/08_v3_2_r3_cross_sim_expl.png | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_expl.png | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/08_v3_2_r3_cross_sim_expl.pdf | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_expl.pdf | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/08_v3_2_r3_cross_sim_pool.png | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_pool.png | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/08_v3_2_r3_cross_sim_pool.pdf | docs/final_eval_v3/v3_2/figures/fig_r3_cross_sim_pool.pdf | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 08 |
| figures/07_v3_2_r4_contrasts_conf32.png | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_conf32.png | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r4_contrasts_conf32.pdf | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_conf32.pdf | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r4_contrasts_expl.png | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_expl.png | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r4_contrasts_expl.pdf | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_expl.pdf | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r4_contrasts_pool.png | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_pool.png | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/07_v3_2_r4_contrasts_pool.pdf | docs/final_eval_v3/v3_2/figures/fig_r4_contrasts_pool.pdf | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 07 |
| figures/09_v3_2_r6_ablation_conf32.png | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_conf32.png | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/09_v3_2_r6_ablation_conf32.pdf | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_conf32.pdf | final_eval_v3/v3_2/data/conf32/ (R-tables; PD/TRI CSVs) | no | CONFIRMATORY-ON-MISALIGNED-MASKS (g22-g27 confirmatory scenes; old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/09_v3_2_r6_ablation_expl.png | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_expl.png | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/09_v3_2_r6_ablation_expl.pdf | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_expl.pdf | final_eval_v3/v3_2/data/expl/ (R-tables; PD/TRI CSVs) | no | EXPLORATORY (old masks) ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/09_v3_2_r6_ablation_pool.png | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_pool.png | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/09_v3_2_r6_ablation_pool.pdf | docs/final_eval_v3/v3_2/figures/fig_r6_ablation_pool.pdf | final_eval_v3/v3_2/data/pool/ (R-tables; PD/TRI CSVs) | no | pooled g16-g27 (old masks), EXPLORATORY ; NOTE rescored CSVs in final_eval_v4/data/rescored/ but no rescored figure | OLD (misaligned masks), do not use in the paper | 09 |
| figures/08_v3_3_n1_methods.png | docs/final_eval_v3/v3_3/figures/fig_n1_methods.png | final_eval_v3/v3_3/data/analysis/n1_methods.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n1_methods.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n1_methods.pdf | docs/final_eval_v3/v3_3/figures/fig_n1_methods.pdf | final_eval_v3/v3_3/data/analysis/n1_methods.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n1_methods.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_PD_HO.png | docs/final_eval_v3/v3_3/figures/fig_n2_PD_HO.png | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_PD_HO.pdf | docs/final_eval_v3/v3_3/figures/fig_n2_PD_HO.pdf | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_TRI_HO_BRE.png | docs/final_eval_v3/v3_3/figures/fig_n2_TRI_HO_BRE.png | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_TRI_HO_BRE.pdf | docs/final_eval_v3/v3_3/figures/fig_n2_TRI_HO_BRE.pdf | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_TRI_HO_M2.png | docs/final_eval_v3/v3_3/figures/fig_n2_TRI_HO_M2.png | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n2_TRI_HO_M2.pdf | docs/final_eval_v3/v3_3/figures/fig_n2_TRI_HO_M2.pdf | final_eval_v3/v3_3/data/analysis/n2_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n2_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n3_matrix.png | docs/final_eval_v3/v3_3/figures/fig_n3_matrix.png | final_eval_v3/v3_3/data/analysis/n3_matrix.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n3_matrix.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n3_matrix.pdf | docs/final_eval_v3/v3_3/figures/fig_n3_matrix.pdf | final_eval_v3/v3_3/data/analysis/n3_matrix.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n3_matrix.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n3_disagreement.png | docs/final_eval_v3/v3_3/figures/fig_n3_disagreement.png | final_eval_v3/v3_3/data/analysis/n3_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n3_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/08_v3_3_n3_disagreement.pdf | docs/final_eval_v3/v3_3/figures/fig_n3_disagreement.pdf | final_eval_v3/v3_3/data/analysis/n3_points.csv | yes | CONFIRMATORY-ON-MISALIGNED-MASKS (old; id-flip bug D27; no rescored version of this figure exists) ; rescored CSV: final_eval_v4/data/rescored/v33_analysis/n3_points.csv | OLD (misaligned masks), do not use in the paper | 08 novelty N1-N3 |
| figures/06_idbuffer_v2_g01_overlay_raw.png | docs/final_eval_v4/diagnostics/v2_g01_overlay_raw.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |
| figures/06_idbuffer_v2_g01_overlay_flipped.png | docs/final_eval_v4/diagnostics/v2_g01_overlay_flipped.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |
| figures/06_idbuffer_v3_2_g22_overlay_raw.png | docs/final_eval_v4/diagnostics/v3_2_g22_overlay_raw.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |
| figures/06_idbuffer_v3_2_g22_overlay_flipped.png | docs/final_eval_v4/diagnostics/v3_2_g22_overlay_flipped.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |
| figures/06_idbuffer_v3_3_g28_overlay_raw.png | docs/final_eval_v4/diagnostics/v3_3_g28_overlay_raw.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |
| figures/06_idbuffer_v3_3_g28_overlay_flipped.png | docs/final_eval_v4/diagnostics/v3_3_g28_overlay_flipped.png | final_eval_v4/diagnostics/flip_diagnostic.json | yes | D27 diagnostic (synthetic scenes g01/g22/g28; no VirtualCity) | D27 diagnostic (shows the bug; fine for 06 only) | 06 id-buffer correction |

## 14.3 MISSING
- Per-scene effect plots, leave-one-scene-out plots and a PAGP weak-scaling plot: no figure and no plot-ready CSV in a form that needs no computation (per-scene effects are text strings in `R4_contrasts_PD.csv`; weak scaling has a CSV `weak_scaling.csv` but was not re-plotted here: NOT DONE).
- Rescored plots for tritan (R1 TRI) and for v3_3 N1 (`n1_methods.csv`): not made in this build; the tables in 08 carry the numbers.
- V4 figures beyond scene s01: none exist.

## 14.4 WITHHELD (licence)
- VirtualCity renders, captures, screenshots and any figure containing them: WITHHELD (licence unclear). None of the figures above contains VirtualCity or glTF-Sample-Assets imagery. Sponza imagery: none.

<!-- ===== 15_appendices/master_numbers_table.md ===== -->

# Appendix A: master numbers table
Format: feature | metric | value | CI | n | status | source. **Part A (this file)**: rows from `docs/final_eval_v4/FINAL_MASTER.md` section 5 (5a-5h; source keys as in `paper/README.md`), corrected where a CSV disagreed (`corrections_log.md`) and with non-canonical campaigns removed (`consistency_items.md`). Corrected (rescored) numbers are primary; old numbers appear only in rows labelled CONFIRMATORY-ON-MISALIGNED-MASKS or in the old-vs-rescored tables of 06-08. **Part B**: every row of every table in 05-11 in `master_numbers_table_B1_05_06.md`, `_B2_07.md`, `_B3_08.md`, `_B4_09.md`, `_B5_10_11.md` (same columns), and one number per line in `tables/master_numbers_long.csv`. The 55 tables in `tables/` are verbatim copies of earlier tables (pre-fix runs are OLD).

Columns: feature | metric | value | CI | n | status | source. "R_cc" = chance-corrected separation. "n" is cells unless stated. Rescored CIs/n that the docs do not give are NOT FOUND.

### 5a. Separation (B1, B3, B6 vs baselines)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| H1 B1 vs Enhanced | R_all diff (g16-g21) | +0.692 (0.870 vs 0.179) | [0.597, 0.750] | 156 cells, 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS | final_eval_v3/PAPER_RESULTS.md §1 |
| same, rescored | R_all diff | +0.669 (0.835 vs 0.166) | [0.639, 0.700] | 216 cells, 6 scenes (final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv) | EXPLORATORY-RESCORED | final_eval_v4/CORRECTION_NOTICE.md §3 |
| H2 B1 vs Standard | R_all diff | +0.732 -> rescored +0.732 | [0.645, 0.806] -> [0.695, 0.772] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv |
| H3 vs Kuhn08 | R_all diff | +0.440 -> rescored 0.500 | old [0.333, 0.540]; rescored [0.384, 0.617] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §4 |
| H4 vs M&O10 | R_all diff | +0.434 -> rescored +0.428 | [0.336, 0.544] -> [0.316, 0.565] | 156 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv |
| H5 vs error-shift | R_all diff | +0.690 -> rescored 0.587 | old [0.624, 0.766]; rescored [0.553, 0.626] | 102 -> 144 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §4 |
| B1 held-out R_HO (v3_2) | R_HO | 0.991 | NOT FOUND (no R_HO CI in any file; old and new) | 87 cells, 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS | CC |
| same, rescored | R_HO (B1 minus random: 0.112) | 0.946 | R_HO CI NOT FOUND; R_HO minus random [0.085, 0.145] | 139 | EXPLORATORY-RESCORED | RR; CN §3; final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B3 / B6 R_HO rescored | R_HO | 0.970 / 0.975 | NOT FOUND; minus random [0.109, 0.164] / [0.114, 0.164] | 139 | EXPLORATORY-RESCORED | final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B1 R_cc | R_cc | 0.954 | [0.816, 1.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS | CC; CN §3 |
| same, rescored | R_cc | 0.676 | [0.554, 0.794] | 139 | EXPLORATORY-RESCORED | CN §3 |
| B3 R_cc | R_cc | 0.872 (CC CI [0.68, 0.96]) -> 0.820 | rescored [0.735, 0.891] (composite 0.460 [0.279, 0.679]) | 87 / 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §3; final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| B6 R_cc | R_cc | 0.930 (CC CI [0.82, 0.98]) -> 0.848 | rescored [0.763, 0.916] (composite 0.568 [0.453, 0.684]) | 87 / 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §3 |
| B1 - Enhanced (R_HO) | diff | 0.648 -> 0.658 | old mixed [0.562, 0.727]; rescored mixed [0.601, 0.714], cluster-robust [0.583, 0.733] (final_eval_v4/data/rescored/v32root/data/conf32/R4_contrasts_PD.csv) | 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §4 |
| B1 - random (R_HO) | diff | 0.185 -> 0.112 | old mixed [0.106, 0.251]; rescored [0.067, 0.156] | 6 scenes | as above | CC; CN §3-4 |
| v3_3 replication B1 R_cc | R_cc | 0.946 -> 0.685 | [0.846, 1.000] -> [0.618, 0.758] | 168 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC (CC addendum); CN §3 |
| v3_3 composite B1 / B6 | composite | 0.518 / 0.607 (OLD) -> 0.255 / 0.394 (RESCORED) | OLD B1 [0.400, 0.646], B6 [0.500, 0.730]; RESCORED B1 [0.148, 0.357], B6 [0.255, 0.532] | 168 -> 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v33_analysis/n1_methods.csv; docs/final_eval_v3/v3_3/data/analysis/n1_methods.csv |
| B1 rendered vs random baselines in WebGL | see 5g | | | | | |
| VirtualCity external, camera 0 | B1 R / R_cc (protan+deutan) | 1.0 / 1.0 (B6 0.987 / 0.968; B3 0.995 / 0.988) | none (n=1) | 4 PD cells, 1 scene | EXPLORATORY-EXTERNAL per source; NOT-RESCORED | final_eval_v3/v3_3_ext/data/ext_vs_g22_27.csv |

### 5b. Constraints (Tier-1, naturalness, Kendall, SSIM)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| Tier-1 changed, B1 (v3) | per cell, B1 vs Enhanced | 0 vs 0.236 (diff -0.236); rescored 0 vs 0.347 (diff -0.347) | [-0.361, -0.120] old; rescored [-0.398, -0.287] | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1 (H8); CN §4 |
| Tier-1 changed, B1/B3/B6 (v3_2) | per cell | 0 -> 0 (Enhanced 0.345 -> 0.468; Standard 0.368 -> 0.511) | NOT FOUND | 87 -> 139 | as above | RR |
| Naturalness violations B1 | per cell | 0 in 216 cells; rescored 0.000 in 216 cells (Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463) | n/a | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED (v3 g16-g21 only) | PR §3 V4; final_eval_v4/data/rescored/v3root/data/conf_conditions.csv. v3_2/v3_3 rescored aggregate naturalness: NOT FOUND (only per-cell rows in data/rescored/v32/rows) |
| Kendall B1 (v3_2) | Kendall | 0.552 -> 0.439; B6 0.649 -> 0.548; B3 0.532 -> 0.532; Enhanced 0.652 -> 0.671 | NOT FOUND | 87 -> 139 | as above | RR |
| H7 B1 - Enhanced Kendall | diff | -0.195 -> -0.220 (B1 worse) | [-0.253, -0.121] -> [-0.258, -0.183] | 147 (old) | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | PR §1; CN §3 |
| SSIM B1 (v3_2) | SSIM | 0.972 -> 0.967; B6 0.981 -> 0.971; B3 0.963 -> 0.960 | NOT FOUND | 87 -> 139 | as above | RR |
| H6 B1 vs Enhanced SSIM | diff | -0.0003 (supported) -> -0.012 (NOT supported) | [-0.009, 0.009] -> [-0.024, 0.001] | 216 | as above | PR §1; CN §4 |
| Composite pass (v3_2) | composite | B1 0.483 -> 0.259; B6 0.701 -> 0.568; B3 0.471 -> 0.460; Enhanced 0.161 -> 0.086; Standard 0.138 -> 0.094 (OLD -> RESCORED) | RESCORED B1 [0.174, 0.346], B6 [0.453, 0.684], B3 [0.279, 0.679], Enhanced [0.014, 0.177], Standard [0.028, 0.168]; OLD B1 [0.260, 0.748], B6 [0.580, 0.833], B3 [0.350, 0.625], Enhanced [0.069, 0.278], Standard [0.069, 0.241] | 87 -> 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv; docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| dE00 moved from original, B1 | mean | 4.867 -> 8.131 (v3_2); v3: B1 15.8 | NOT FOUND | | as above / EXPLORATORY-V3.1 (v3) | RR; PR §3 V4 |

### 5c. Controls
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| random recolouring | R_HO | 0.806 -> 0.835 (v3_3 rescored in-model/HO "all": 0.836 / 0.845) | NOT FOUND | 87 -> 139 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | RR; final_eval_v4/data/rescored/v33_analysis/n1_methods.csv |
| random recolouring (v3) | R_all | 0.776-0.816 (B1 beats it by +0.094 [0.035, 0.144]) | as given | 3 seeds | CONFIRMATORY-ON-MISALIGNED-MASKS | PR §1 caveat 2 |
| identity | R_cc | -3.423 [-5.649, -2.168] -> -4.228 [-4.944, -3.672] | | 87 -> 139 | as above | RR "V2 controls PD" |
| B1 minus wrong observer (R) | diff | +0.011 [0.002, 0.024] -> +0.034 [0.023, 0.044] | | | as above | CN §3; RR |
| V2a-V2e controls (PD) | pass/fail | all pass old and rescored | | | as above | RR (V2 controls PD) |
| V2 on v3 R_all | (ii) right vs wrong observer, (iii) random composite below identity | FAIL (+0.044 [0.000, 0.088]; 0.613 vs 0.604) | | 156 | EXPLORATORY-V3.1 (NOT-RESCORED) | PR §3 |
| B1 vs time-matched random search | R_cc diff | +0.293 -> +0.129 | [0.10, 0.49] (CC) -> [0.035, 0.205] | 6 scenes | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | CC; CN §4 |
| v3 budget-matched random search | R_all diff vs B1 | +0.021 ("not worse than B1", Holm .12) | [+0.002, +0.055] | 156 | EXPLORATORY-V3.1 (NOT-RESCORED) | PR §2 |
| B1 vs random AUC (v3_3) | AUC (R, HO) | old 0.958 [0.934, 0.978]; vs wrong observer 0.539 [0.514, 0.562]. Rescored 0.924 [0.873, 0.972]; vs wrong observer 0.583 [0.569, 0.597] | as given | matched cells | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N1; final_eval_v4/data/rescored/v33_analysis/n1_auc.csv |

### 5d. Simulator transfer (PD vs tritan)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| v3_2 transfer ratio PD | ratio | 0.908 -> 0.974 | [0.833, 0.946] -> [0.944, 1.025] | 110 -> 144 | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | RR R3; CN §3 |
| v3_2 transfer ratio tritan | ratio | 0.065 -> 0.125 | [-0.708, 0.442] -> [-0.167, 0.401] | 62 -> 70 | as above | RR R3; CN §3 |
| tritan B1 R_cc S_BRE / M2 | R_cc | 0.501 -> 0.405 / -0.756 -> -0.832 | S_BRE [0.115, 0.821] -> [0.107, 0.621] | | as above | CN §3 |
| N3 PD vs tritan ratio (v3_3) | ratio | 0.819 vs 0.163 (diff 0.656) -> 0.774 vs 0.022 (diff 0.753) | [0.524, 0.758] -> [0.580, 0.998] | | as above | CN §3; NC |
| N3 Spearman(drop, disagreement) | rho | 0.41 -> rescored 0.487 | [0.29, 0.48] -> [0.397, 0.540] | 108 pts | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N3; final_eval_v4/data/rescored/v33_analysis/verdicts.json |
| M2 tritan | note | M2 is a Vienot-style approximation, not a published tritan model; unvalidated | | | n/a | NC N3 |

### 5e. Displacement-cost sweep, lighting, solver, allocator, calibration, stabiliser
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| displacement-cost sweep (N2) | R_cc by lambda | old: 0.946 flat up to default, 0.76 (2x), -1.68 (4x), -4.33 (8x), -4.35 (16x); rescored: 0.85, 0.83, 0.79, 0.69 (default), 0.26 (2x), -2.34 (4x) | NOT FOUND | 216 cells (rescored) | CONFIRMATORY-ON-MISALIGNED-MASKS / EXPLORATORY-RESCORED | NC N2; CN §4 |
| remove displacement cost | R_cc / composite | R_cc 0.676 -> 0.847 (minus arm -0.172 [-0.264, -0.109]); composite 0.184 -> 0.050 | as given | 139 | EXPLORATORY-RESCORED | CN §4; RR |
| v3 ablation no displacement | R_all diff | +0.025 [+0.012, +0.054] Holm .036; Kendall -0.14, SSIM -0.019 | | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (F2) | PR §2 |
| lighting: SH-L2 vs albedo | F1 diff | +0.105 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099]; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] | | bench 12 seeds | CONFIRMATORY-VALID (bench; no ids.npy read per CN, not independently verified) | PR §2 |
| solver | min dE00 / success | CD 9.16 [8.59, 9.74] / 0.98; DE 9.58 / 0.98; global daltonisation 4.16 / 0.27; Holm .0012, .0068 | as given | 16 seeds | EXPLORATORY | FE §3 |
| optimiser (v3 bench) | min dE00 vs none/Kuhn/daltonise | +4.4 to +5.8 Holm .02-.05; DE better than CD -1.07 [-2.30, -0.15] Holm .098 (n.s.) | as given | 10 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| NSGA-II / CSP object level | | UNTESTED | | | NOT DONE | PR §2; FE row 3b |
| allocator | weighted success at f0.15 | greedy 0.911, DP 0.904, Lagrangian 0.907, uniform 0.051, round-robin 0.418, full 0.961; all Holm p > 0.28 vs greedy | NOT FOUND | 8 seeds | EXPLORATORY | FE §4 |
| allocator (v3 bench) | DP vs greedy/Lagrangian | indistinguishable; both above uniform at 15% (+0.83 wsuccess, Holm .007) | | NOT FOUND (bench run, 12 seeds) | CONFIRMATORY-VALID (bench) | PR §2 |
| calibration | posterior width EIG vs random | -0.12 [-0.13, -0.11] Holm .004; kind accuracy 0.46 vs 0.43 Holm .92 (not improved) | as given | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| stabiliser (v3 bench) | flicker vs none | -23 to -50 Holm .010; event-driven final critical success +0.003 at +19 ms; combined/EMA lose 0.10-0.13 critical success (p_holm .19-.23) | | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| stabiliser (final_eval) | flicker | none 85.3, combined 51.3 (-34, Holm .0096), latency +191 ms | | 14 seeds | EXPLORATORY | FE §a 5a |
| profile error (K2) | min dE00 | CVaR / worst-case lower than point (-0.983 / -1.392, Holm .03125) | [-1.360, -0.641] / [-1.898, -0.928] | 10 seeds | CONFIRMATORY-VALID (bench) | PR §2; docs/final_eval_v3/data/bench_contrasts.csv |

### 5f. WebGL rendered-vs-predicted, guard, server
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| V5 rendered vs predicted B1 | Pearson r / MAD | 0.986 / 0.030 (solver R_all 0.665 vs rendered 0.635); Enhanced 0.940 / 0.056; Standard 0.965 / 0.025 | | 60 cell-repeats | UNAFFECTED-BY-ID-BUG (CONFIRMATORY per PR §6) | PR §6; CN §2 |
| rendered B1 - Enhanced | diff | +0.339 (one-sided p .0037, Cliff 0.40) | [0.181, 0.541] | 20 cells, 8 scenes | UNAFFECTED-BY-ID-BUG | PR §6 |
| rendered B1 - Standard | diff | +0.377 (p .0015) | [0.224, 0.567] | | UNAFFECTED-BY-ID-BUG | PR §6 |
| guard false refusals | refusals | 0 of 72 | Wilson [0.000, 0.051] | 72 cell-repeats | UNAFFECTED-BY-ID-BUG | PR §6 |
| guard false refusals, B1 overriding | refusals | 0 of 48 | [0.000, 0.074] | 48 | UNAFFECTED-BY-ID-BUG | PR §6 |
| swap faults caught | cells / victims | 8 of 9 / 17 of 18 | [0.565, 0.980] / [0.742, 0.990] | 9 cells | UNAFFECTED-BY-ID-BUG | PR §6 |
| authored faults caught | cells | 0 of 9 (18 of 18 victims remained drawn) | [0.000, 0.299] | 9 | UNAFFECTED-BY-ID-BUG | PR §6 |
| built-in WebGL scenes | | 44 of 45 cells unsettled; not used | | 45 | NOT DONE | D3 D17; RV R4 |
| server /correct latency, 4 / 100 objects | p50/p95 ms | 4 objects cold 7.594/9.443, warm 3.997/4.816; 100 objects cold 79.015/114.435, warm 60.100/96.324 | | | EXPLORATORY | docs/final_eval/data/server_latency.csv |
| server concurrency, 100 objects | req/s; p95 ms | cold sequential 12.655; warm sequential 14.935; 4 clients 13.193; 8 clients 13.103 (p95 903.025) | | | EXPLORATORY | docs/final_eval/data/server_latency.csv |

### 5g. PAGP (M1 MacBook Air; load/idle caveat on every row: criterion load < 1.5 NOT met, D9/D16 in D3)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| CPU NEON, night_all (3.83 M distances; seq p50 580928.084 us) | speedup vs seq C++ | 1.31x | [1.30, 1.32] | >= 35 samples | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 | PR §5 |
| OpenMP 2 / 4 / 8 / 10-guided threads | speedup | 1.91x / 3.26x / 4.18x / 4.54x | [1.89,1.93] / [3.23,3.29] / [4.14,4.37] / [4.51,4.66] | | same | PR §5 |
| parallel efficiency 2/4/6/8/10 | efficiency | 0.97 / 0.82 / 0.62 / 0.53 / 0.42 | | | same | PR §5 |
| Metal / hybrid-75 (night_all) | speedup | 10.3x / 14.2x (OpenMP-10-guided 4.379x in the same GPU run, own sequential baseline p50 586988.333 us); syn_large 10.3x / 15.0x; fog_all 3.3x / 4.1x (hybrid not better than OpenMP) | | | same | PR §5 |
| small batches (day_b6) | speedup vs seq | omp4-static 2.821 [2.807, 2.837]; omp10-static 1.926 [1.908, 1.940]; omp10-forced 1.980 [1.962, 1.998]; 642-distance batch (GPU run): omp4-static 0.991, metal 0.217 | as shown | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv; pagp_gpu_v3/20261205-183839/summary.csv |
| speedup vs Python reference, night_all (v3_2 re-run) | speedup | omp4 5.010, omp8 6.645, omp10-guided 7.038, NEON 1.760, seq C++ 1.338 | omp4 [4.910, 5.602]; omp8 [6.498, 7.570]; omp10-guided [6.855, 7.875]; NEON [1.726, 1.969]; seq [1.314, 1.496] | 3 Python reps | UNAFFECTED-BY-ID-BUG; v3_2 run under load 2.69-4.27 | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| weak scaling | efficiency | 0.98 (2), 0.95 (4), 0.64 [0.61, 0.66] (8) | as given | 20 samples | same | RV R8; WS |
| compute-bound probe | slope / traffic | 0.97 / 4% of 5.6 GB/s copy bandwidth; "consistent with compute-bound", no hardware counters | | | same | RV R8 |
| correctness | max abs dE00 vs seq | CPU bit-identical; worst GPU 9.7e-12 | | 294 verify runs | UNAFFECTED-BY-ID-BUG | PR §5 |

### 5h. Power and V4 (incomplete)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| V4 primary claim | B1 and B6 vs 5 comparators, worst-case composite | NOT ESTIMABLE (G = 1); worst-case composite 0.00 for every method in s01 | infinite / not estimable | 6 cells, 1 scene | NOT SUPPORTED (per rule); CONFIRMATORY-VALID design, test not runnable | final_eval_v4/V4_RESULTS.md §2 |
| V4 s01 Kendall | Kendall | B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306 (threshold 0.56 unmet) | none | 6 cells | EXPLORATORY (descriptive, one scene) | V4R §2 |
| V4 s01 held-out R_cc | mean R_cc | B6 0.54, B3 0.41, B1 0.14 | none | 6 cells | EXPLORATORY | V4R §2 |
| Task A (s01, descriptive, simulated observer) | pair separation | original 0.847, identity 0.669, random 0.739, B1 0.757, B6 0.759, B3 0.709, Standard 0.842, Enhanced 0.760 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| Task B (s01, descriptive) | legend-matching accuracy | original 1.000, identity 0.823, random 0.369, B1/B3/B6 0.823 each, Standard 0.851, Enhanced 0.879, hue rotation 0.879 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| power (from rescored v3_2) | scenes needed 80% / 90% | B1 vs comparators 32 / 39; B6 6 / 7; B1 vs B6 non-inferiority (margin 0.15) 25 / 31; power with 24 scenes 0.61 (B1 arms) | | | EXPLORATORY-RESCORED | V4R §1 |



---

<!-- ===== 15_appendices/master_numbers_table_B1_05_06.md ===== -->

# Appendix A-B1_05_06: master numbers table, part B1_05_06
Format: feature | metric | value | CI | n | status label | source file. Generated from the tables of 05_validation.md, 06_id_buffer_correction.md (every row of every table; values copied as printed in the table, which itself is copied from the CSV named in the source column). Pairs of columns named lo/hi (or *_lo/*_hi, ci_lo/ci_hi, d_lo/d_hi) are merged into the CI column. NOT FOUND = column absent in the table. A full long-format version with one number per line is `tables/master_numbers_long.csv`.

| feature | metric | value | CI | n | status label | source file |
|---|---|---|---|---|---|---|
| 05 t1: (a) M1 vs colour-science `matrix_cvd_Machado2009` / max abs diff < 1e-9 | criterion; value; n ... | value=0.0; n=3 kinds x 5 severities; result=pass, "near-tautological" (M1 is that call) | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: (b) S_VIE vs Viénot Table II DAC / mean dE2000 < 1.0 if table machine-readable / not testable (table not extracted) | criterion; value; n ... | n=; result=not testable | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: (c) S_BRE vs colour-science Brettel-style M3, 3000 seeded colours / mean dE2000 < 1.0 (protan, deutan) / 0.77 (protan), 0.70 (deutan); tritan 4.49 (reported only; S_BRE vs M1 7.0, vs M2 29.2) | criterion; value; n ... | result=pass (protan, deutan) | NOT FOUND | 3000 | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: (d) printed constants vs code / equal to printed digits where text readable / Machado matrices "not verifiable against the paper text" in v3; Viénot and Kuhn constants compared with constants as read (circular); Viénot constants UNVERIFIED | criterion; value; n ... | n=; result=partial | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: V3.2 R5(a) Machado matrices sev 1.0 and 0.5 vs authors' page table / max abs diff < 1e-4 / max abs diff 0 | criterion; value; n ... | n=; result=pass (RV R5) | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: V3.2 R5(b) Brettel anchors 575/475, 660/485 nm vs published abstract / constants equal / equal | criterion; value; n ... | n=; result=pass (RV R5; PV32 7.1b) | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: V3.2 R5(c) confusion-line test / change < 20% of random-direction change (median over 500 colours) / passes for S_BRE, S_VIE, M1, M2; tritan M1 0.16 | criterion; value; n ... | result=pass, internal consistency (not independent data) | NOT FOUND | 500 | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t1: Viénot 1999 constants and copunctal xy (Wyszecki and Stiles) /  / could not be obtained | criterion; value; n ... | n=; result=UNVERIFIED (RV R5) | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv |
| 05 t2: (i) positive control above identity, R_all / 0.870 vs 0; Brettel R 0.957 vs 0.180; Holm p < 1e-4 / 156 cells | value; n; result ... | result=pass | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | docs/final_eval_v3/data/V2_controls.csv |
| 05 t2: (ii) right observer above wrong observer / R_all +0.044 [0.000, 0.088], Holm .35, d_z 0.14 | value; n; result ... | result=**FAIL** on R_all; Brettel R +0.073 [0.040, 0.116], Holm .0014, d_z 0.28: pass | NOT FOUND | 156 | EXPLORATORY-V3.1 | docs/final_eval_v3/data/V2_controls.csv |
| 05 t2: (iii) composite J_all of random below identity / 0.613 vs 0.604 /  | value; n; result ... | result=**FAIL** | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | docs/final_eval_v3/data/V2_controls.csv |
| 05 t2: (iv) Kendall of random below identity / 0.098 vs 0.819 /  | value; n; result ... | result=pass | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 | docs/final_eval_v3/data/V2_controls.csv |
| 05 t3: V2a identity R_cc < 0 / -3.423 [-5.649, -2.168] / -4.228 [-4.944, -3.672] | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87); rescored est [CI] (EXPLORATORY-RESCORED; n 139); passed old / new ... | passed old / new=True / True | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 (V5: CONFIRMATORY, UNAFFECTED-BY-ID-BUG) | docs/final_eval_v3/data/V2_controls.csv |
| 05 t3: V2b B1 R_cc > 0 / 0.954 [0.816, 1.000] / 0.676 [0.554, 0.794] | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87); rescored est [CI] (EXPLORATORY-RESCORED; n 139); passed old / new ... | passed old / new=True / True | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 (V5: CONFIRMATORY, UNAFFECTED-BY-ID-BUG) | docs/final_eval_v3/data/V2_controls.csv |
| 05 t3: V2c B1 > wrong observer (R) / 0.011 [0.002, 0.024] / 0.034 [0.023, 0.044] | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87); rescored est [CI] (EXPLORATORY-RESCORED; n 139); passed old / new ... | passed old / new=True / True | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 (V5: CONFIRMATORY, UNAFFECTED-BY-ID-BUG) | docs/final_eval_v3/data/V2_controls.csv |
| 05 t3: V2d composite B1 - random > 0, random <= 0.05 / 0.483 [0.260, 0.747]; random composite 0.0 / 0.259 [0.174, 0.346]; random 0.0 | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87); rescored est [CI] (EXPLORATORY-RESCORED; n 139); passed old / new ... | passed old / new=True / True | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 (V5: CONFIRMATORY, UNAFFECTED-BY-ID-BUG) | docs/final_eval_v3/data/V2_controls.csv |
| 05 t3: V2e R_cc(B1) - R_cc(Enhanced) > 0 / 3.332 [2.309, 5.183] / 3.980 [3.743, 4.273] | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87); rescored est [CI] (EXPLORATORY-RESCORED; n 139); passed old / new ... | passed old / new=True / True | NOT FOUND | NOT FOUND | EXPLORATORY-V3.1 (V5: CONFIRMATORY, UNAFFECTED-BY-ID-BUG) | docs/final_eval_v3/data/V2_controls.csv |
| 06 t1: v2 g01 / 0.100 vs 0.044 / 0.358 vs 0.025 | within-object colour std raw vs flipped; chromaticity error vs authored GLB base colour raw vs flipped ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t1: v3_2 g22 / 0.105 vs 0.044 / 0.444 vs 0.028 | within-object colour std raw vs flipped; chromaticity error vs authored GLB base colour raw vs flipped ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t1: v3_3 g28 / 0.096 vs 0.040 / 0.256 vs 0.024 | within-object colour std raw vs flipped; chromaticity error vs authored GLB base colour raw vs flipped ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B1 R_cc / 0.954 [0.816, 1.000] / 0.676 [0.554, 0.794] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B1 R_HO | OLD (misaligned); RESCORED ... | OLD (misaligned)=0.991; RESCORED=0.946 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B1 composite (old def.) | OLD (misaligned); RESCORED ... | OLD (misaligned)=0.483; RESCORED=0.259 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B1 Kendall / SSIM / 0.552 / 0.972 / 0.439 / 0.967 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B6 R_cc / composite / Kendall / 0.930 / 0.701 / 0.649 / 0.848 / 0.568 / 0.548 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B3 R_cc | OLD (misaligned); RESCORED ... | OLD (misaligned)=0.872; RESCORED=0.820 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 random R_HO | OLD (misaligned); RESCORED ... | OLD (misaligned)=0.806; RESCORED=0.835 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 Enhanced composite | OLD (misaligned); RESCORED ... | OLD (misaligned)=0.161; RESCORED=0.086 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 Tier-1 changed (B1/B3/B6) | OLD (misaligned); RESCORED ... | OLD (misaligned)=0; RESCORED=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 B1 minus wrong-observer (R) / +0.011 [0.002, 0.024] / +0.034 [0.023, 0.044] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 PD transfer ratio / 0.908 [0.833, 0.946] / 0.974 [0.944, 1.025] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 tritan transfer ratio / 0.065 [-0.708, 0.442] / 0.125 [-0.167, 0.401] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_2 tritan B1 R_cc S_BRE / M2 / 0.501 [0.115, 0.821] / -0.756 / 0.405 [0.107, 0.621] / -0.832 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_3 B1 R_cc / 0.946 [0.846, 1.000] / 0.685 [0.618, 0.758] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_3 B1 composite / B6 composite / 0.518 / 0.607 / 0.255 / 0.394 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_3 B1 Kendall / SSIM / 0.541 / 0.984 / 0.424 / 0.965 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_3 B1 vs B1-wrong, R_cc / 0.946 vs 0.803 / 0.685 vs 0.546 | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3_3 N3 PD ratio vs tritan ratio (common sims) / 0.819 vs 0.163, diff 0.656 [0.524, 0.758] / 0.774 vs 0.022, diff 0.753 [0.580, 0.998] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3 (g16-g21) H1 B1-Enhanced R_all / 0.870 vs 0.179, diff 0.692 [0.597, 0.750] / 0.835 vs 0.166, diff 0.669 [0.639, 0.700] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t2: v3 H7 B1-Enhanced Kendall / -0.195 [-0.253, -0.121] / -0.220 [-0.258, -0.183] | OLD (misaligned); RESCORED ... |  | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__diagnostics__flip_diagnostic.json |
| 06 t3: identity | R old; R new; Rcc old ... | R old=0.140; R new=0.135; Rcc old=-3.423; Rcc new=-4.228; comp old=0.103; comp new=0.058; kend old=0.732; kend new=0.732; ssim old=1.000; ssim new=1.000; dE old=0.000; dE new=0.000; T1 old=0.000; T1 new=0.000 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: random | R old; R new; Rcc old ... | R old=0.806; R new=0.835; Rcc old=0.000; Rcc new=0.000; comp old=0.000; comp new=0.000; kend old=0.104; kend new=0.164; ssim old=0.899; ssim new=0.896; dE old=23.639; dE new=26.725; T1 old=3.333; T1 new=2.978 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: hue_rot | R old; R new; Rcc old ... | R old=0.229; R new=0.350; Rcc old=-2.965; Rcc new=-2.928; comp old=0.000; comp new=0.000; kend old=0.743; kend new=0.777; ssim old=0.966; ssim new=0.976; dE old=18.572; dE new=12.736; T1 old=2.943; T1 new=2.734 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: Kuhn08 | R old; R new; Rcc old ... | R old=0.293; R new=0.292; Rcc old=-2.636; Rcc new=-3.279; comp old=0.000; comp new=0.000; kend old=0.741; kend new=0.649; ssim old=0.988; ssim new=0.976; dE old=7.705; dE new=15.521; T1 old=3.333; T1 new=2.978 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: M&O10 | R old; R new; Rcc old ... | R old=0.464; R new=0.512; Rcc old=-1.756; Rcc new=-1.950; comp old=0.000; comp new=0.058; kend old=0.654; kend new=0.638; ssim old=0.966; ssim new=0.967; dE old=12.508; dE new=19.647; T1 old=2.287; T1 new=2.086 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: err_shift | R old; R new; Rcc old ... | R old=0.347; R new=0.344; Rcc old=-2.360; Rcc new=-2.963; comp old=0.011; comp new=0.022; kend old=0.698; kend new=0.716; ssim old=0.979; ssim new=0.983; dE old=4.461; dE new=6.050; T1 old=2.023; T1 new=1.986 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: Enhanced | R old; R new; Rcc old ... | R old=0.343; R new=0.288; Rcc old=-2.379; Rcc new=-3.304; comp old=0.161; comp new=0.086; kend old=0.652; kend new=0.671; ssim old=0.982; ssim new=0.986; dE old=2.496; dE new=2.352; T1 old=0.345; T1 new=0.468 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: Standard | R old; R new; Rcc old ... | R old=0.318; R new=0.266; Rcc old=-2.509; Rcc new=-3.437; comp old=0.138; comp new=0.094; kend old=0.657; kend new=0.675; ssim old=0.987; ssim new=0.989; dE old=1.899; dE new=1.651; T1 old=0.368; T1 new=0.511 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1 | R old; R new; Rcc old ... | R old=0.991; R new=0.946; Rcc old=0.954; Rcc new=0.676; comp old=0.483; comp new=0.259; kend old=0.552; kend new=0.439; ssim old=0.972; ssim new=0.967; dE old=4.867; dE new=8.131; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B3 | R old; R new; Rcc old ... | R old=0.975; R new=0.970; Rcc old=0.872; Rcc new=0.820; comp old=0.471; comp new=0.460; kend old=0.532; kend new=0.532; ssim old=0.963; ssim new=0.960; dE old=6.520; dE new=8.682; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B6 | R old; R new; Rcc old ... | R old=0.986; R new=0.975; Rcc old=0.930; Rcc new=0.848; comp old=0.701; comp new=0.568; kend old=0.649; kend new=0.548; ssim old=0.981; ssim new=0.971; dE old=3.959; dE new=7.495; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_wrong_observer | R old; R new; Rcc old ... | R old=0.980; R new=0.913; Rcc old=0.896; Rcc new=0.472; comp old=0.460; comp new=0.338; kend old=0.551; kend new=0.446; ssim old=0.972; ssim new=0.967; dE old=4.829; dE new=8.134; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: RS_tm (time-matched random search) | R old; R new; Rcc old ... | R old=0.934; R new=0.925; Rcc old=0.661; Rcc new=0.546; comp old=0.149; comp new=0.137; kend old=0.365; kend new=0.339; ssim old=0.957; ssim new=0.950; dE old=7.476; dE new=11.133; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_no_cboost | R old; R new; Rcc old ... | R old=0.990; R new=0.940; Rcc old=0.946; Rcc new=0.640; comp old=0.471; comp new=0.266; kend old=0.543; kend new=0.436; ssim old=0.970; ssim new=0.970; dE old=4.979; dE new=7.964; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_no_displacement_cost | R old; R new; Rcc old ... | R old=0.994; R new=0.975; Rcc old=0.967; Rcc new=0.847; comp old=0.184; comp new=0.050; kend old=0.369; kend new=0.292; ssim old=0.945; ssim new=0.934; dE old=8.981; dE new=13.055; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_single_pass | R old; R new; Rcc old ... | R old=0.991; R new=0.944; Rcc old=0.954; Rcc new=0.663; comp old=0.471; comp new=0.245; kend old=0.544; kend new=0.421; ssim old=0.965; ssim new=0.965; dE old=5.133; dE new=8.608; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_coarse_grid | R old; R new; Rcc old ... | R old=0.982; R new=0.898; Rcc old=0.907; Rcc new=0.385; comp old=0.437; comp new=0.173; kend old=0.525; kend new=0.383; ssim old=0.968; ssim new=0.965; dE old=5.424; dE new=8.571; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_sim_S_BRE | R old; R new; Rcc old ... | R old=0.979; R new=0.950; Rcc old=0.891; Rcc new=0.700; comp old=0.563; comp new=0.388; kend old=0.579; kend new=0.459; ssim old=0.976; ssim new=0.969; dE old=4.350; dE new=7.373; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_sim_S_VIE | R old; R new; Rcc old ... | R old=0.977; R new=0.948; Rcc old=0.880; Rcc new=0.686; comp old=0.529; comp new=0.360; kend old=0.583; kend new=0.459; ssim old=0.975; ssim new=0.969; dE old=4.561; dE new=7.666; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |
| 06 t3: B1_sim_S_MAC | R old; R new; Rcc old ... | R old=0.991; R new=0.946; Rcc old=0.954; Rcc new=0.676; comp old=0.483; comp new=0.259; kend old=0.552; kend new=0.439; ssim old=0.972; ssim new=0.967; dE old=4.867; dE new=8.131; T1 old=0; T1 new=0 | NOT FOUND | NOT FOUND | OLD = CONFIRMATORY-ON-MISALIGNED-MASKS vs NEW = EXPLORATORY-RESCORED (per column) | paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv |

<!-- ===== 15_appendices/master_numbers_table_B2_07.md ===== -->

# Appendix A-B2_07: master numbers table, part B2_07
Format: feature | metric | value | CI | n | status label | source file. Generated from the tables of 07_results_separation_constraints.md (every row of every table; values copied as printed in the table, which itself is copied from the CSV named in the source column). Pairs of columns named lo/hi (or *_lo/*_hi, ci_lo/ci_hi, d_lo/d_hi) are merged into the CI column. NOT FOUND = column absent in the table. A full long-format version with one number per line is `tables/master_numbers_long.csv`.

| feature | metric | value | CI | n | status label | source file |
|---|---|---|---|---|---|---|
| 07 t1: identity | n; R; R_rand ... | R=0.135; R_rand=0.835; Rcc=-4.228; R_minus_rand=-0.699; composite=0.058; kendall=0.732; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-4.944, -3.672]; d: [-0.741, -0.656]; comp: [0.014, 0.130] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: random | n; R; R_rand ... | R=0.835; R_rand=0.835; Rcc=0.000; R_minus_rand=0.000; composite=0.000; kendall=0.164; ssim=0.896; dE_orig=26.725; tier1=2.978 | Rcc: [0.000, 0.000]; d: [0.000, 0.000]; comp: [0.000, 0.000] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: hue_rot | n; R; R_rand ... | R=0.350; R_rand=0.835; Rcc=-2.928; R_minus_rand=-0.484; composite=0.000; kendall=0.777; ssim=0.976; dE_orig=12.736; tier1=2.734 | Rcc: [-4.079, -1.863]; d: [-0.648, -0.302]; comp: [0.000, 0.000] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: Kuhn08 | n; R; R_rand ... | R=0.292; R_rand=0.835; Rcc=-3.279; R_minus_rand=-0.542; composite=0.000; kendall=0.649; ssim=0.976; dE_orig=15.521; tier1=2.978 | Rcc: [-3.796, -2.816]; d: [-0.633, -0.475]; comp: [0.000, 0.000] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: M&O10 | n; R; R_rand ... | R=0.512; R_rand=0.835; Rcc=-1.950; R_minus_rand=-0.323; composite=0.058; kendall=0.638; ssim=0.967; dE_orig=19.647; tier1=2.086 | Rcc: [-2.314, -1.518]; d: [-0.405, -0.239]; comp: [0.000, 0.183] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: err_shift | n; R; R_rand ... | R=0.344; R_rand=0.835; Rcc=-2.963; R_minus_rand=-0.490; composite=0.022; kendall=0.716; ssim=0.983; dE_orig=6.050; tier1=1.986 | Rcc: [-3.512, -2.492]; d: [-0.560, -0.418]; comp: [0.000, 0.069] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: Enhanced | n; R; R_rand ... | R=0.288; R_rand=0.835; Rcc=-3.304; R_minus_rand=-0.547; composite=0.086; kendall=0.671; ssim=0.986; dE_orig=2.352; tier1=0.468 | Rcc: [-3.621, -2.987]; d: [-0.580, -0.518]; comp: [0.014, 0.177] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: Standard | n; R; R_rand ... | R=0.266; R_rand=0.835; Rcc=-3.437; R_minus_rand=-0.568; composite=0.094; kendall=0.675; ssim=0.989; dE_orig=1.651; tier1=0.511 | Rcc: [-3.888, -3.036]; d: [-0.615, -0.526]; comp: [0.028, 0.168] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: B1 | n; R; R_rand ... | R=0.946; R_rand=0.835; Rcc=0.676; R_minus_rand=0.112; composite=0.259; kendall=0.439; ssim=0.967; dE_orig=8.131; tier1=0.000 | Rcc: [0.554, 0.794]; d: [0.085, 0.145]; comp: [0.174, 0.346] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: B3 | n; R; R_rand ... | R=0.970; R_rand=0.835; Rcc=0.820; R_minus_rand=0.136; composite=0.460; kendall=0.532; ssim=0.960; dE_orig=8.682; tier1=0.000 | Rcc: [0.735, 0.891]; d: [0.109, 0.164]; comp: [0.279, 0.679] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: B6 | n; R; R_rand ... | R=0.975; R_rand=0.835; Rcc=0.848; R_minus_rand=0.140; composite=0.568; kendall=0.548; ssim=0.971; dE_orig=7.495; tier1=0.000 | Rcc: [0.763, 0.916]; d: [0.114, 0.164]; comp: [0.453, 0.683] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: B1_wrong_observer | n; R; R_rand ... | R=0.913; R_rand=0.835; Rcc=0.472; R_minus_rand=0.078; composite=0.338; kendall=0.446; ssim=0.967; dE_orig=8.134; tier1=0.000 | Rcc: [0.295, 0.666]; d: [0.045, 0.121]; comp: [0.245, 0.428] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t1: RS_tm | n; R; R_rand ... | R=0.925; R_rand=0.835; Rcc=0.546; R_minus_rand=0.090; composite=0.137; kendall=0.339; ssim=0.950; dE_orig=11.133; tier1=0.000 | Rcc: [0.448, 0.614]; d: [0.071, 0.112]; comp: [0.064, 0.212] | 139 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R1_PD.csv |
| 07 t2: identity | n; R; R_rand ... | R=0.140; R_rand=0.806; Rcc=-3.423; R_minus_rand=-0.665; composite=0.103; kendall=0.732; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-5.649, -2.168]; d: [-0.757, -0.562]; comp: [0.032, 0.211] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: random | n; R; R_rand ... | R=0.806; R_rand=0.806; Rcc=0.000; R_minus_rand=0.000; composite=0.000; kendall=0.104; ssim=0.899; dE_orig=23.639; tier1=3.333 | Rcc: [0.000, 0.000]; d: [0.000, 0.000]; comp: [0.000, 0.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: hue_rot | n; R; R_rand ... | R=0.229; R_rand=0.806; Rcc=-2.965; R_minus_rand=-0.576; composite=0.000; kendall=0.743; ssim=0.966; dE_orig=18.572; tier1=2.943 | Rcc: [-4.806, -1.924]; d: [-0.648, -0.491]; comp: [0.000, 0.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: Kuhn08 | n; R; R_rand ... | R=0.293; R_rand=0.806; Rcc=-2.636; R_minus_rand=-0.512; composite=0.000; kendall=0.741; ssim=0.988; dE_orig=7.705; tier1=3.333 | Rcc: [-3.611, -2.164]; d: [-0.617, -0.433]; comp: [0.000, 0.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: M&O10 | n; R; R_rand ... | R=0.464; R_rand=0.806; Rcc=-1.756; R_minus_rand=-0.341; composite=0.000; kendall=0.654; ssim=0.966; dE_orig=12.508; tier1=2.287 | Rcc: [-2.310, -1.110]; d: [-0.534, -0.160]; comp: [0.000, 0.000] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: err_shift | n; R; R_rand ... | R=0.347; R_rand=0.806; Rcc=-2.360; R_minus_rand=-0.459; composite=0.011; kendall=0.698; ssim=0.979; dE_orig=4.461; tier1=2.023 | Rcc: [-3.663, -1.673]; d: [-0.552, -0.361]; comp: [0.000, 0.034] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: Enhanced | n; R; R_rand ... | R=0.343; R_rand=0.806; Rcc=-2.379; R_minus_rand=-0.462; composite=0.161; kendall=0.652; ssim=0.982; dE_orig=2.496; tier1=0.345 | Rcc: [-4.291, -1.329]; d: [-0.587, -0.351]; comp: [0.069, 0.278] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: Standard | n; R; R_rand ... | R=0.318; R_rand=0.806; Rcc=-2.509; R_minus_rand=-0.488; composite=0.138; kendall=0.657; ssim=0.987; dE_orig=1.899; tier1=0.368 | Rcc: [-4.506, -1.344]; d: [-0.602, -0.351]; comp: [0.069, 0.241] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: B1 | n; R; R_rand ... | R=0.991; R_rand=0.806; Rcc=0.954; R_minus_rand=0.185; composite=0.483; kendall=0.552; ssim=0.972; dE_orig=4.867; tier1=0.000 | Rcc: [0.816, 1.000]; d: [0.116, 0.256]; comp: [0.260, 0.747] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: B3 | n; R; R_rand ... | R=0.975; R_rand=0.806; Rcc=0.872; R_minus_rand=0.169; composite=0.471; kendall=0.532; ssim=0.963; dE_orig=6.520; tier1=0.000 | Rcc: [0.682, 0.958]; d: [0.093, 0.249]; comp: [0.350, 0.625] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: B6 | n; R; R_rand ... | R=0.986; R_rand=0.806; Rcc=0.930; R_minus_rand=0.181; composite=0.701; kendall=0.649; ssim=0.981; dE_orig=3.959; tier1=0.000 | Rcc: [0.819, 0.984]; d: [0.112, 0.255]; comp: [0.580, 0.833] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: B1_wrong_observer | n; R; R_rand ... | R=0.980; R_rand=0.806; Rcc=0.896; R_minus_rand=0.174; composite=0.460; kendall=0.551; ssim=0.972; dE_orig=4.829; tier1=0.000 | Rcc: [0.723, 0.980]; d: [0.099, 0.251]; comp: [0.250, 0.710] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t2: RS_tm | n; R; R_rand ... | R=0.934; R_rand=0.806; Rcc=0.661; R_minus_rand=0.129; composite=0.149; kendall=0.365; ssim=0.957; dE_orig=7.476; tier1=0.000 | Rcc: [0.478, 0.849]; d: [0.083, 0.191]; comp: [0.041, 0.262] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/v3_2/data/conf32/R1_PD.csv |
| 07 t3: B1-Enhanced / sep | metric; n; diff ... | diff=0.658; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.601, 0.714]; cr: [0.583, 0.733] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Standard / sep | metric; n; diff ... | diff=0.680; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.619, 0.738]; cr: [0.603, 0.758] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Kuhn08 / sep | metric; n; diff ... | diff=0.654; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.548, 0.756]; cr: [0.515, 0.794] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-M&O10 / sep | metric; n; diff ... | diff=0.434; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.316, 0.548]; cr: [0.279, 0.590] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-err_shift / sep | metric; n; diff ... | diff=0.602; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.501, 0.695]; cr: [0.476, 0.728] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-random / sep | metric; n; diff ... | diff=0.112; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.078, 0.145]; cr: [0.067, 0.156] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-hue_rot / sep | metric; n; diff ... | diff=0.596; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.369, 0.802]; cr: [0.317, 0.875] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Enhanced / kend | metric; n; diff ... | diff=-0.232; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.283, -0.182]; cr: [-0.298, -0.166] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Standard / kend | metric; n; diff ... | diff=-0.236; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.277, -0.196]; cr: [-0.289, -0.183] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Kuhn08 / kend | metric; n; diff ... | diff=-0.210; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.299, -0.126]; cr: [-0.324, -0.095] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-M&O10 / kend | metric; n; diff ... | diff=-0.199; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.304, -0.103]; cr: [-0.330, -0.069] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-err_shift / kend | metric; n; diff ... | diff=-0.277; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.300, -0.253]; cr: [-0.308, -0.245] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-random / kend | metric; n; diff ... | diff=0.275; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.215, 0.330]; cr: [0.205, 0.345] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-hue_rot / kend | metric; n; diff ... | diff=-0.338; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.380, -0.297]; cr: [-0.392, -0.283] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Enhanced / ssim | metric; n; diff ... | diff=-0.019; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.001; supported=True | mm: [-0.028, -0.009]; cr: [-0.032, -0.006] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Standard / ssim | metric; n; diff ... | diff=-0.022; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.006; supported=True | mm: [-0.035, -0.008]; cr: [-0.039, -0.004] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Kuhn08 / ssim | metric; n; diff ... | diff=-0.009; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.022; supported=True | mm: [-0.015, -0.002]; cr: [-0.017, -0.000] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-M&O10 / ssim | metric; n; diff ... | diff=0.000; loso_survives=False; scenes_same_sign=2; mm_p_holm=0.953; supported=False | mm: [-0.006, 0.007]; cr: [-0.009, 0.009] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-err_shift / ssim | metric; n; diff ... | diff=-0.015; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.021, -0.009]; cr: [-0.023, -0.008] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-random / ssim | metric; n; diff ... | diff=0.072; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.051, 0.091]; cr: [0.045, 0.098] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-hue_rot / ssim | metric; n; diff ... | diff=-0.009; loso_survives=False; scenes_same_sign=5; mm_p_holm=0.512; supported=False | mm: [-0.025, 0.007]; cr: [-0.030, 0.012] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Enhanced / comp | metric; n; diff ... | diff=0.173; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.024; supported=True | mm: [0.045, 0.296]; cr: [0.012, 0.334] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Standard / comp | metric; n; diff ... | diff=0.165; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.024; supported=True | mm: [0.039, 0.289]; cr: [0.003, 0.328] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-Kuhn08 / comp | metric; n; diff ... | diff=0.259; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.164, 0.355]; cr: [0.133, 0.385] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-M&O10 / comp | metric; n; diff ... | diff=0.201; loso_survives=False; scenes_same_sign=5; mm_p_holm=0.024; supported=False | mm: [0.034, 0.357]; cr: [0.001, 0.402] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-err_shift / comp | metric; n; diff ... | diff=0.237; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.129, 0.344]; cr: [0.097, 0.377] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-random / comp | metric; n; diff ... | diff=0.259; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.164, 0.355]; cr: [0.133, 0.385] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t3: B1-hue_rot / comp | metric; n; diff ... | diff=0.259; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.164, 0.355]; cr: [0.133, 0.385] | 139 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-Enhanced | scene_effects ... | scene_effects=g22:0.605;g23:0.606;g24:0.746;g25:0.747;g26:0.606;g27:0.630 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-Standard | scene_effects ... | scene_effects=g22:0.602;g23:0.760;g24:0.702;g25:0.762;g26:0.598;g27:0.643 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-Kuhn08 | scene_effects ... | scene_effects=g22:0.612;g23:0.513;g24:0.874;g25:0.731;g26:0.598;g27:0.585 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-M&O10 | scene_effects ... | scene_effects=g22:0.353;g23:0.262;g24:0.583;g25:0.625;g26:0.334;g27:0.432 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-err_shift | scene_effects ... | scene_effects=g22:0.658;g23:0.538;g24:0.756;g25:0.693;g26:0.469;g27:0.470 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-random | scene_effects ... | scene_effects=g22:0.095;g23:0.085;g24:0.126;g25:0.188;g26:0.101;g27:0.073 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t4: B1-hue_rot | scene_effects ... | scene_effects=g22:0.847;g23:0.352;g24:0.824;g25:0.811;g26:0.254;g27:0.425 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Enhanced / sep | metric; n; diff ... | diff=0.648; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.562, 0.727]; cr: [0.538, 0.758] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Standard / sep | metric; n; diff ... | diff=0.673; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.594, 0.748]; cr: [0.580, 0.767] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Kuhn08 / sep | metric; n; diff ... | diff=0.698; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.581, 0.875]; cr: [0.492, 0.904] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-M&O10 / sep | metric; n; diff ... | diff=0.527; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.229, 0.775]; cr: [0.171, 0.883] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-err_shift / sep | metric; n; diff ... | diff=0.644; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.480, 0.761]; cr: [0.473, 0.815] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-random / sep | metric; n; diff ... | diff=0.185; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.106, 0.251]; cr: [0.085, 0.286] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-hue_rot / sep | metric; n; diff ... | diff=0.762; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.658, 0.831]; cr: [0.680, 0.843] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Enhanced / kend | metric; n; diff ... | diff=-0.100; loso_survives=False; scenes_same_sign=5; mm_p_holm=0.069; supported=False | mm: [-0.204, -0.008]; cr: [-0.237, 0.037] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Standard / kend | metric; n; diff ... | diff=-0.105; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.025; supported=True | mm: [-0.184, -0.030]; cr: [-0.207, -0.003] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Kuhn08 / kend | metric; n; diff ... | diff=-0.188; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [-0.310, -0.110]; cr: [-0.320, -0.056] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-M&O10 / kend | metric; n; diff ... | diff=-0.102; loso_survives=False; scenes_same_sign=4; mm_p_holm=0.069; supported=False | mm: [-0.194, 0.003]; cr: [-0.251, 0.047] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-err_shift / kend | metric; n; diff ... | diff=-0.146; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.025; supported=False | mm: [-0.263, -0.043]; cr: [-0.302, 0.010] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-random / kend | metric; n; diff ... | diff=0.448; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.290, 0.572]; cr: [0.234, 0.662] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-hue_rot / kend | metric; n; diff ... | diff=-0.191; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.003; supported=True | mm: [-0.317, -0.087]; cr: [-0.359, -0.023] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Enhanced / ssim | metric; n; diff ... | diff=-0.009; loso_survives=False; scenes_same_sign=4; mm_p_holm=0.238; supported=False | mm: [-0.020, 0.000]; cr: [-0.022, 0.004] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Standard / ssim | metric; n; diff ... | diff=-0.014; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.003; supported=True | mm: [-0.022, -0.006]; cr: [-0.024, -0.004] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Kuhn08 / ssim | metric; n; diff ... | diff=-0.015; loso_survives=True; scenes_same_sign=5; mm_p_holm=0.087; supported=False | mm: [-0.028, -0.003]; cr: [-0.035, 0.004] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-M&O10 / ssim | metric; n; diff ... | diff=0.006; loso_survives=False; scenes_same_sign=4; mm_p_holm=1.000; supported=False | mm: [-0.014, 0.024]; cr: [-0.025, 0.037] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-err_shift / ssim | metric; n; diff ... | diff=-0.007; loso_survives=False; scenes_same_sign=3; mm_p_holm=1.000; supported=False | mm: [-0.025, 0.011]; cr: [-0.036, 0.022] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-random / ssim | metric; n; diff ... | diff=0.073; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.064, 0.084]; cr: [0.059, 0.087] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-hue_rot / ssim | metric; n; diff ... | diff=0.006; loso_survives=False; scenes_same_sign=5; mm_p_holm=1.000; supported=False | mm: [-0.008, 0.021]; cr: [-0.015, 0.028] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Enhanced / comp | metric; n; diff ... | diff=0.322; loso_survives=True; scenes_same_sign=4; mm_p_holm=0.070; supported=False | mm: [-0.024, 0.592]; cr: [-0.154, 0.797] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Standard / comp | metric; n; diff ... | diff=0.345; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.030; supported=False | mm: [0.062, 0.570]; cr: [-0.041, 0.730] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-Kuhn08 / comp | metric; n; diff ... | diff=0.483; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.244, 0.703]; cr: [0.108, 0.858] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-M&O10 / comp | metric; n; diff ... | diff=0.483; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.244, 0.703]; cr: [0.108, 0.858] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-err_shift / comp | metric; n; diff ... | diff=0.471; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.230, 0.698]; cr: [0.091, 0.851] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-random / comp | metric; n; diff ... | diff=0.483; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.244, 0.703]; cr: [0.108, 0.858] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t5: B1-hue_rot / comp | metric; n; diff ... | diff=0.483; loso_survives=True; scenes_same_sign=6; mm_p_holm=0.000; supported=True | mm: [0.244, 0.703]; cr: [0.108, 0.858] | 87 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-Enhanced | scene_effects ... | scene_effects=g22:0.800;g23:0.598;g24:0.594;g25:0.628;g26:0.568;g27:0.584 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-Standard | scene_effects ... | scene_effects=g22:0.712;g23:0.786;g24:0.601;g25:0.646;g26:0.426;g27:0.626 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-Kuhn08 | scene_effects ... | scene_effects=g22:0.499;g23:0.562;g24:0.845;g25:0.868;g26:0.970;g27:0.699 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-M&O10 | scene_effects ... | scene_effects=g22:0.300;g23:0.241;g24:0.948;g25:0.743;g26:0.060;g27:0.684 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-err_shift | scene_effects ... | scene_effects=g22:0.743;g23:0.484;g24:0.761;g25:0.750;g26:0.604;g27:0.332 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-random | scene_effects ... | scene_effects=g22:0.120;g23:0.129;g24:0.300;g25:0.267;g26:0.174;g27:0.074 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t6: B1-hue_rot | scene_effects ... | scene_effects=g22:0.824;g23:0.757;g24:0.842;g25:0.759;g26:0.562;g27:0.564 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R4_contrasts_PD.csv |
| 07 t7: H1 / B1 / C3 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.870; mean_b=0.179; diff=0.692; p_holm=0.000; cliff=0.853; scenes_agree=6; verdict=SUPPORTED | ci: [0.597, 0.750] | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H2 / B1 / C2 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.870; mean_b=0.138; diff=0.732; p_holm=0.000; cliff=0.904; scenes_agree=6; verdict=SUPPORTED | ci: [0.645, 0.806] | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H3 / B1 / KUHN08 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.870; mean_b=0.430; diff=0.440; p_holm=0.000; cliff=0.654; scenes_agree=5; verdict=SUPPORTED | ci: [0.333, 0.540] | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H4 / B1 / MO10 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.870; mean_b=0.437; diff=0.434; p_holm=0.000; cliff=0.615; scenes_agree=6; verdict=SUPPORTED | ci: [0.336, 0.544] | 156 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H5 / B1 / DALT_ER | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.977; mean_b=0.287; diff=0.690; p_holm=0.000; cliff=0.882; scenes_agree=6; verdict=SUPPORTED | ci: [0.624, 0.766] | 102 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H6 / B1 / C3 | cond_a; cond_b; metric ... | metric=F; mean_a=0.987; mean_b=0.987; diff=-0.000; p_holm=0.000; cliff=-0.102; scenes_agree=2; verdict=SUPPORTED | ci: [-0.009, 0.009] | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H7 / B1 / C3 | cond_a; cond_b; metric ... | metric=kendall_sub; mean_a=0.570; mean_b=0.765; diff=-0.195; p_holm=0.000; cliff=-0.490; scenes_agree=6; verdict=SUPPORTED | ci: [-0.253, -0.121] | 147 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t7: H8 / B1 / C3 | cond_a; cond_b; metric ... | metric=tier1_changed; mean_a=0.000; mean_b=0.236; diff=-0.236; p_holm=0.000; cliff=-0.199; scenes_agree=6; verdict=SUPPORTED | ci: [-0.361, -0.120] | 216 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v3/data/conf_hypotheses.csv |
| 07 t8: H1 / B1 / C3 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.835; mean_b=0.166; diff=0.669; p_holm=0.000; cliff=0.954; scenes_agree=6; verdict=SUPPORTED | ci: [0.639, 0.700] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H2 / B1 / C2 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.835; mean_b=0.103; diff=0.732; p_holm=0.000; cliff=0.977; scenes_agree=6; verdict=SUPPORTED | ci: [0.695, 0.772] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H3 / B1 / KUHN08 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.835; mean_b=0.335; diff=0.500; p_holm=0.000; cliff=0.796; scenes_agree=6; verdict=SUPPORTED | ci: [0.384, 0.617] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H4 / B1 / MO10 | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.835; mean_b=0.407; diff=0.428; p_holm=0.000; cliff=0.769; scenes_agree=6; verdict=SUPPORTED | ci: [0.316, 0.565] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H5 / B1 / DALT_ER | cond_a; cond_b; metric ... | metric=R_all; mean_a=0.912; mean_b=0.325; diff=0.587; p_holm=0.000; cliff=0.986; scenes_agree=6; verdict=SUPPORTED | ci: [0.553, 0.626] | 144 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H6 / B1 / C3 | cond_a; cond_b; metric ... | metric=F; mean_a=0.975; mean_b=0.987; diff=-0.012; p_holm=0.000; cliff=-0.407; scenes_agree=5; verdict=not supported | ci: [-0.024, 0.001] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H7 / B1 / C3 | cond_a; cond_b; metric ... | metric=kendall_sub; mean_a=0.456; mean_b=0.676; diff=-0.220; p_holm=0.000; cliff=-0.842; scenes_agree=6; verdict=SUPPORTED | ci: [-0.258, -0.183] | 209 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t8: H8 / B1 / C3 | cond_a; cond_b; metric ... | metric=tier1_changed; mean_a=0.000; mean_b=0.347; diff=-0.347; p_holm=0.000; cliff=-0.259; scenes_agree=6; verdict=SUPPORTED | ci: [-0.398, -0.287] | 216 | EXPLORATORY-RESCORED | rescored/v3root/data/conf_hypotheses.csv |
| 07 t9: kendall / identity | method; x; y_Rcc ... | x=0.732; y_Rcc=-4.228; on_front=False; n_dominating=1; P_dominated=0.986; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / random | method; x; y_Rcc ... | x=0.164; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / hue_rot | method; x; y_Rcc ... | x=0.777; y_Rcc=-2.928; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / Kuhn08 | method; x; y_Rcc ... | x=0.649; y_Rcc=-3.279; on_front=False; n_dominating=2; P_dominated=0.989; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / M&O10 | method; x; y_Rcc ... | x=0.638; y_Rcc=-1.950; on_front=True; n_dominating=0; P_dominated=0.041; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / err_shift | method; x; y_Rcc ... | x=0.716; y_Rcc=-2.963; on_front=False; n_dominating=1; P_dominated=0.531; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / Enhanced | method; x; y_Rcc ... | x=0.671; y_Rcc=-3.304; on_front=False; n_dominating=2; P_dominated=0.978; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / Standard | method; x; y_Rcc ... | x=0.675; y_Rcc=-3.437; on_front=False; n_dominating=2; P_dominated=0.963; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / B1 | method; x; y_Rcc ... | x=0.439; y_Rcc=0.676; on_front=False; n_dominating=2; P_dominated=0.998; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / B3 | method; x; y_Rcc ... | x=0.532; y_Rcc=0.820; on_front=False; n_dominating=1; P_dominated=0.734; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: kendall / B6 | method; x; y_Rcc ... | x=0.548; y_Rcc=0.848; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / identity | method; x; y_Rcc ... | x=1.000; y_Rcc=-4.228; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / random | method; x; y_Rcc ... | x=0.896; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / hue_rot | method; x; y_Rcc ... | x=0.976; y_Rcc=-2.928; on_front=True; n_dominating=0; P_dominated=0.522; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / Kuhn08 | method; x; y_Rcc ... | x=0.976; y_Rcc=-3.279; on_front=False; n_dominating=2; P_dominated=0.969; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / M&O10 | method; x; y_Rcc ... | x=0.967; y_Rcc=-1.950; on_front=False; n_dominating=2; P_dominated=0.977; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / err_shift | method; x; y_Rcc ... | x=0.983; y_Rcc=-2.963; on_front=True; n_dominating=0; P_dominated=0.102; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / Enhanced | method; x; y_Rcc ... | x=0.986; y_Rcc=-3.304; on_front=True; n_dominating=0; P_dominated=0.381; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / Standard | method; x; y_Rcc ... | x=0.989; y_Rcc=-3.437; on_front=True; n_dominating=0; P_dominated=0.212; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / B1 | method; x; y_Rcc ... | x=0.967; y_Rcc=0.676; on_front=False; n_dominating=1; P_dominated=0.968; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / B3 | method; x; y_Rcc ... | x=0.960; y_Rcc=0.820; on_front=False; n_dominating=1; P_dominated=0.915; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: ssim / B6 | method; x; y_Rcc ... | x=0.971; y_Rcc=0.848; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / identity | method; x; y_Rcc ... | x=-0.000; y_Rcc=-4.228; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / random | method; x; y_Rcc ... | x=-26.725; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / hue_rot | method; x; y_Rcc ... | x=-12.736; y_Rcc=-2.928; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / Kuhn08 | method; x; y_Rcc ... | x=-15.521; y_Rcc=-3.279; on_front=False; n_dominating=5; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / M&O10 | method; x; y_Rcc ... | x=-19.647; y_Rcc=-1.950; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / err_shift | method; x; y_Rcc ... | x=-6.050; y_Rcc=-2.963; on_front=True; n_dominating=0; P_dominated=0.046; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / Enhanced | method; x; y_Rcc ... | x=-2.352; y_Rcc=-3.304; on_front=True; n_dominating=0; P_dominated=0.235; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / Standard | method; x; y_Rcc ... | x=-1.651; y_Rcc=-3.437; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / B1 | method; x; y_Rcc ... | x=-8.131; y_Rcc=0.676; on_front=False; n_dominating=1; P_dominated=0.977; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / B3 | method; x; y_Rcc ... | x=-8.682; y_Rcc=0.820; on_front=False; n_dominating=1; P_dominated=0.915; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t9: negdE / B6 | method; x; y_Rcc ... | x=-7.495; y_Rcc=0.848; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / identity | method; x; y_Rcc ... | x=0.732; y_Rcc=-3.423; on_front=False; n_dominating=2; P_dominated=0.972; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / random | method; x; y_Rcc ... | x=0.104; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / hue_rot | method; x; y_Rcc ... | x=0.743; y_Rcc=-2.965; on_front=True; n_dominating=0; P_dominated=0.410; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / Kuhn08 | method; x; y_Rcc ... | x=0.741; y_Rcc=-2.636; on_front=True; n_dominating=0; P_dominated=0.227; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / M&O10 | method; x; y_Rcc ... | x=0.654; y_Rcc=-1.756; on_front=True; n_dominating=0; P_dominated=0.603; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / err_shift | method; x; y_Rcc ... | x=0.698; y_Rcc=-2.360; on_front=True; n_dominating=0; P_dominated=0.366; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / Enhanced | method; x; y_Rcc ... | x=0.652; y_Rcc=-2.379; on_front=False; n_dominating=2; P_dominated=0.808; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / Standard | method; x; y_Rcc ... | x=0.657; y_Rcc=-2.509; on_front=False; n_dominating=1; P_dominated=0.856; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / B1 | method; x; y_Rcc ... | x=0.552; y_Rcc=0.954; on_front=True; n_dominating=0; P_dominated=0.338; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / B3 | method; x; y_Rcc ... | x=0.532; y_Rcc=0.872; on_front=False; n_dominating=2; P_dominated=0.998; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: kendall / B6 | method; x; y_Rcc ... | x=0.649; y_Rcc=0.930; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / identity | method; x; y_Rcc ... | x=1.000; y_Rcc=-3.423; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / random | method; x; y_Rcc ... | x=0.899; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / hue_rot | method; x; y_Rcc ... | x=0.966; y_Rcc=-2.965; on_front=False; n_dominating=7; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / Kuhn08 | method; x; y_Rcc ... | x=0.988; y_Rcc=-2.636; on_front=True; n_dominating=0; P_dominated=0.236; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / M&O10 | method; x; y_Rcc ... | x=0.966; y_Rcc=-1.756; on_front=False; n_dominating=2; P_dominated=0.999; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / err_shift | method; x; y_Rcc ... | x=0.979; y_Rcc=-2.360; on_front=False; n_dominating=1; P_dominated=0.680; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / Enhanced | method; x; y_Rcc ... | x=0.982; y_Rcc=-2.379; on_front=True; n_dominating=0; P_dominated=0.713; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / Standard | method; x; y_Rcc ... | x=0.987; y_Rcc=-2.509; on_front=True; n_dominating=0; P_dominated=0.216; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / B1 | method; x; y_Rcc ... | x=0.972; y_Rcc=0.954; on_front=True; n_dominating=0; P_dominated=0.324; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / B3 | method; x; y_Rcc ... | x=0.963; y_Rcc=0.872; on_front=False; n_dominating=2; P_dominated=0.998; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: ssim / B6 | method; x; y_Rcc ... | x=0.981; y_Rcc=0.930; on_front=True; n_dominating=0; P_dominated=0.017; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / identity | method; x; y_Rcc ... | x=-0.000; y_Rcc=-3.423; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / random | method; x; y_Rcc ... | x=-23.639; y_Rcc=0.000; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / hue_rot | method; x; y_Rcc ... | x=-18.572; y_Rcc=-2.965; on_front=False; n_dominating=8; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / Kuhn08 | method; x; y_Rcc ... | x=-7.705; y_Rcc=-2.636; on_front=False; n_dominating=6; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / M&O10 | method; x; y_Rcc ... | x=-12.508; y_Rcc=-1.756; on_front=False; n_dominating=3; P_dominated=1.000; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / err_shift | method; x; y_Rcc ... | x=-4.461; y_Rcc=-2.360; on_front=False; n_dominating=1; P_dominated=0.937; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / Enhanced | method; x; y_Rcc ... | x=-2.496; y_Rcc=-2.379; on_front=True; n_dominating=0; P_dominated=0.312; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / Standard | method; x; y_Rcc ... | x=-1.899; y_Rcc=-2.509; on_front=True; n_dominating=0; P_dominated=0.003; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / B1 | method; x; y_Rcc ... | x=-4.867; y_Rcc=0.954; on_front=True; n_dominating=0; P_dominated=0.338; robustly_dominated=False; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / B3 | method; x; y_Rcc ... | x=-6.520; y_Rcc=0.872; on_front=False; n_dominating=2; P_dominated=0.998; robustly_dominated=True; robustly_nondominated=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t10: negdE / B6 | method; x; y_Rcc ... | x=-3.959; y_Rcc=0.930; on_front=True; n_dominating=0; P_dominated=0.000; robustly_dominated=False; robustly_nondominated=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R2_pareto_PD.csv |
| 07 t11: Kuhn08_alpha / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.439; B1_Rcc=0.676; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t11: Kuhn08_alpha / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-8.131; B1_Rcc=0.676; curve_Rcc_at_B1x=-3.792; diff=4.468; lo=3.990; hi=5.055; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t11: Kuhn08_tau / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.439; B1_Rcc=0.676; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t11: Kuhn08_tau / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-8.131; B1_Rcc=0.676; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t11: M&O10_alpha / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.439; B1_Rcc=0.676; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t11: M&O10_alpha / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-8.131; B1_Rcc=0.676; curve_Rcc_at_B1x=-4.013; diff=4.689; lo=4.234; hi=5.271; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | R2_matched_PD.csv |
| 07 t12: Kuhn08_alpha / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.552; B1_Rcc=0.954; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |
| 07 t12: Kuhn08_alpha / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-4.867; B1_Rcc=0.954; curve_Rcc_at_B1x=-3.157; diff=4.110; lo=3.243; hi=6.009; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |
| 07 t12: Kuhn08_tau / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.552; B1_Rcc=0.954; curve_Rcc_at_B1x=nan; diff=nan; lo=nan; hi=nan; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |
| 07 t12: Kuhn08_tau / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-4.867; B1_Rcc=0.954; curve_Rcc_at_B1x=nan; diff=nan; lo=3.190; hi=4.162; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |
| 07 t12: M&O10_alpha / kendall | axis; B1_x; B1_Rcc ... | B1_x=0.552; B1_Rcc=0.954; curve_Rcc_at_B1x=nan; diff=nan; lo=2.553; hi=6.789; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |
| 07 t12: M&O10_alpha / dE_orig | axis; B1_x; B1_Rcc ... | B1_x=-4.867; B1_Rcc=0.954; curve_Rcc_at_B1x=-3.279; diff=4.232; lo=3.233; hi=6.178; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | R2_matched_PD.csv |

<!-- ===== 15_appendices/master_numbers_table_B3_08.md ===== -->

# Appendix A-B3_08: master numbers table, part B3_08
Format: feature | metric | value | CI | n | status label | source file. Generated from the tables of 08_results_robustness_generalisation.md (every row of every table; values copied as printed in the table, which itself is copied from the CSV named in the source column). Pairs of columns named lo/hi (or *_lo/*_hi, ci_lo/ci_hi, d_lo/d_hi) are merged into the CI column. NOT FOUND = column absent in the table. A full long-format version with one number per line is `tables/master_numbers_long.csv`.

| feature | metric | value | CI | n | status label | source file |
|---|---|---|---|---|---|---|
| 08 t1: PD | diag_Rcc; offdiag_Rcc; transfer_ratio ... | diag_Rcc=0.692; offdiag_Rcc=0.674; transfer_ratio=0.974; transfer_holds=True | ratio: [0.944, 1.025] | 144 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R3_transfer.csv |
| 08 t1: TRI | diag_Rcc; offdiag_Rcc; transfer_ratio ... | diag_Rcc=0.946; offdiag_Rcc=0.118; transfer_ratio=0.125; transfer_holds=False | ratio: [-0.167, 0.401] | 70 | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R3_transfer.csv |
| 08 t2: PD | diag_Rcc; offdiag_Rcc; transfer_ratio ... | diag_Rcc=0.972; offdiag_Rcc=0.882; transfer_ratio=0.908; transfer_holds=True | ratio: [0.833, 0.946] | 110 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R3_transfer.csv |
| 08 t2: TRI | diag_Rcc; offdiag_Rcc; transfer_ratio ... | diag_Rcc=0.853; offdiag_Rcc=0.056; transfer_ratio=0.065; transfer_holds=False | ratio: [-0.708, 0.442] | 62 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R3_transfer.csv |
| 08 t3: identity | n; R; R_rand ... | R=0.319; R_rand=0.857; Rcc=-3.776; composite=0.046; kendall=0.730; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-4.126, -3.442] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: random | n; R; R_rand ... | R=0.857; R_rand=0.857; Rcc=0.000; composite=0.000; kendall=0.171; ssim=0.893; dE_orig=26.715; tier1=2.769 | Rcc: [0.000, 0.000] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: Kuhn08 | n; R; R_rand ... | R=0.455; R_rand=0.857; Rcc=-2.823; composite=0.000; kendall=0.668; ssim=0.965; dE_orig=17.702; tier1=2.769 | Rcc: [-3.509, -2.263] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: M&O10 | n; R; R_rand ... | R=0.554; R_rand=0.857; Rcc=-2.127; composite=0.031; kendall=0.684; ssim=0.968; dE_orig=18.815; tier1=1.985 | Rcc: [-2.618, -1.636] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: Enhanced | n; R; R_rand ... | R=0.501; R_rand=0.857; Rcc=-2.502; composite=0.138; kendall=0.649; ssim=0.989; dE_orig=2.333; tier1=0.446 | Rcc: [-2.764, -2.214] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: Standard | n; R; R_rand ... | R=0.497; R_rand=0.857; Rcc=-2.530; composite=0.123; kendall=0.674; ssim=0.986; dE_orig=2.224; tier1=0.538 | Rcc: [-2.892, -1.988] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: B1 | n; R; R_rand ... | R=0.915; R_rand=0.857; Rcc=0.405; composite=0.308; kendall=0.490; ssim=0.975; dE_orig=5.270; tier1=0.000 | Rcc: [0.107, 0.621] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: B3 | n; R; R_rand ... | R=0.866; R_rand=0.857; Rcc=0.059; composite=0.308; kendall=0.538; ssim=0.966; dE_orig=5.499; tier1=0.000 | Rcc: [-0.438, 0.407] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: B6 | n; R; R_rand ... | R=0.851; R_rand=0.857; Rcc=-0.043; composite=0.400; kendall=0.582; ssim=0.977; dE_orig=4.606; tier1=0.000 | Rcc: [-0.526, 0.328] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t3: B1_wrong_observer | n; R; R_rand ... | R=0.878; R_rand=0.857; Rcc=0.144; composite=0.262; kendall=0.440; ssim=0.966; dE_orig=8.179; tier1=0.000 | Rcc: [-0.077, 0.378] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: identity | n; R; R_rand ... | R=0.261; R_rand=0.863; Rcc=-4.397; composite=0.046; kendall=0.730; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-4.945, -3.930] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: random | n; R; R_rand ... | R=0.863; R_rand=0.863; Rcc=0.000; composite=0.000; kendall=0.171; ssim=0.893; dE_orig=26.715; tier1=2.769 | Rcc: [0.000, 0.000] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: Kuhn08 | n; R; R_rand ... | R=0.470; R_rand=0.863; Rcc=-2.872; composite=0.000; kendall=0.668; ssim=0.965; dE_orig=17.702; tier1=2.769 | Rcc: [-3.524, -2.209] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: M&O10 | n; R; R_rand ... | R=0.588; R_rand=0.863; Rcc=-2.009; composite=0.031; kendall=0.684; ssim=0.968; dE_orig=18.815; tier1=1.985 | Rcc: [-2.495, -1.556] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: Enhanced | n; R; R_rand ... | R=0.435; R_rand=0.863; Rcc=-3.127; composite=0.138; kendall=0.649; ssim=0.989; dE_orig=2.333; tier1=0.446 | Rcc: [-3.604, -2.664] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: Standard | n; R; R_rand ... | R=0.421; R_rand=0.863; Rcc=-3.229; composite=0.123; kendall=0.674; ssim=0.986; dE_orig=2.224; tier1=0.538 | Rcc: [-3.617, -2.953] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: B1 | n; R; R_rand ... | R=0.749; R_rand=0.863; Rcc=-0.832; composite=0.308; kendall=0.490; ssim=0.975; dE_orig=5.270; tier1=0.000 | Rcc: [-1.409, -0.317] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: B3 | n; R; R_rand ... | R=0.598; R_rand=0.863; Rcc=-1.938; composite=0.308; kendall=0.538; ssim=0.966; dE_orig=5.499; tier1=0.000 | Rcc: [-2.700, -1.295] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: B6 | n; R; R_rand ... | R=0.629; R_rand=0.863; Rcc=-1.708; composite=0.400; kendall=0.582; ssim=0.977; dE_orig=4.606; tier1=0.000 | Rcc: [-2.214, -1.237] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t4: B1_wrong_observer | n; R; R_rand ... | R=0.846; R_rand=0.863; Rcc=-0.123; composite=0.262; kendall=0.440; ssim=0.966; dE_orig=8.179; tier1=0.000 | Rcc: [-0.597, 0.309] | 65 | EXPLORATORY-RESCORED | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: identity | n; R; R_rand ... | R=0.256; R_rand=0.850; Rcc=-3.949; composite=0.017; kendall=0.797; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-5.189, -3.205] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: random | n; R; R_rand ... | R=0.850; R_rand=0.850; Rcc=0.000; composite=0.000; kendall=0.093; ssim=0.901; dE_orig=23.198; tier1=2.898 | Rcc: [0.000, 0.000] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: Kuhn08 | n; R; R_rand ... | R=0.608; R_rand=0.850; Rcc=-1.605; composite=0.000; kendall=0.787; ssim=0.980; dE_orig=12.740; tier1=2.898 | Rcc: [-2.275, -0.975] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: M&O10 | n; R; R_rand ... | R=0.583; R_rand=0.850; Rcc=-1.775; composite=0.000; kendall=0.746; ssim=0.967; dE_orig=12.522; tier1=1.864 | Rcc: [-3.036, -1.059] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: Enhanced | n; R; R_rand ... | R=0.424; R_rand=0.850; Rcc=-2.832; composite=0.102; kendall=0.726; ssim=0.988; dE_orig=2.133; tier1=0.407 | Rcc: [-4.297, -1.719] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: Standard | n; R; R_rand ... | R=0.454; R_rand=0.850; Rcc=-2.634; composite=0.119; kendall=0.722; ssim=0.986; dE_orig=2.341; tier1=0.271 | Rcc: [-3.627, -1.757] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: B1 | n; R; R_rand ... | R=0.925; R_rand=0.850; Rcc=0.501; composite=0.492; kendall=0.612; ssim=0.980; dE_orig=3.282; tier1=0.000 | Rcc: [0.115, 0.821] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: B3 | n; R; R_rand ... | R=0.859; R_rand=0.850; Rcc=0.061; composite=0.322; kendall=0.572; ssim=0.967; dE_orig=5.128; tier1=0.000 | Rcc: [-0.314, 0.390] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: B6 | n; R; R_rand ... | R=0.871; R_rand=0.850; Rcc=0.143; composite=0.356; kendall=0.636; ssim=0.984; dE_orig=2.948; tier1=0.000 | Rcc: [-0.200, 0.494] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t5: B1_wrong_observer | n; R; R_rand ... | R=0.741; R_rand=0.850; Rcc=-0.725; composite=0.390; kendall=0.577; ssim=0.980; dE_orig=3.752; tier1=0.000 | Rcc: [-2.124, 0.069] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: identity | n; R; R_rand ... | R=0.279; R_rand=0.876; Rcc=-4.805; composite=0.017; kendall=0.797; ssim=1.000; dE_orig=0.000; tier1=0.000 | Rcc: [-5.633, -4.147] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: random | n; R; R_rand ... | R=0.876; R_rand=0.876; Rcc=0.000; composite=0.000; kendall=0.093; ssim=0.901; dE_orig=23.198; tier1=2.898 | Rcc: [0.000, 0.000] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: Kuhn08 | n; R; R_rand ... | R=0.651; R_rand=0.876; Rcc=-1.812; composite=0.000; kendall=0.787; ssim=0.980; dE_orig=12.740; tier1=2.898 | Rcc: [-2.525, -0.861] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: M&O10 | n; R; R_rand ... | R=0.636; R_rand=0.876; Rcc=-1.930; composite=0.000; kendall=0.746; ssim=0.967; dE_orig=12.522; tier1=1.864 | Rcc: [-2.883, -0.782] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: Enhanced | n; R; R_rand ... | R=0.415; R_rand=0.876; Rcc=-3.711; composite=0.102; kendall=0.726; ssim=0.988; dE_orig=2.133; tier1=0.407 | Rcc: [-4.988, -2.695] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: Standard | n; R; R_rand ... | R=0.406; R_rand=0.876; Rcc=-3.782; composite=0.119; kendall=0.722; ssim=0.986; dE_orig=2.341; tier1=0.271 | Rcc: [-4.960, -2.877] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: B1 | n; R; R_rand ... | R=0.782; R_rand=0.876; Rcc=-0.756; composite=0.492; kendall=0.612; ssim=0.980; dE_orig=3.282; tier1=0.000 | Rcc: [-1.571, -0.168] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: B3 | n; R; R_rand ... | R=0.696; R_rand=0.876; Rcc=-1.447; composite=0.322; kendall=0.572; ssim=0.967; dE_orig=5.128; tier1=0.000 | Rcc: [-2.244, -0.889] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: B6 | n; R; R_rand ... | R=0.688; R_rand=0.876; Rcc=-1.517; composite=0.356; kendall=0.636; ssim=0.984; dE_orig=2.948; tier1=0.000 | Rcc: [-2.224, -0.804] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t6: B1_wrong_observer | n; R; R_rand ... | R=0.760; R_rand=0.876; Rcc=-0.932; composite=0.390; kendall=0.577; ssim=0.980; dE_orig=3.752; tier1=0.000 | Rcc: [-1.990, -0.229] | 59 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | docs/final_eval_v4/data/rescored/v32root/data/conf32/R3_matrix.csv |
| 08 t7: identity | n_cells; n_scenes; R ... | n_scenes=6; R=0.169; mn=5.360; me=9.309; rcc=-4.373; comp=0.065; kend=0.722; ssim=1.000; dE=0.000; t1=0.000 | R: [0.147, 0.187]; rcc: [-4.761, -3.931]; comp: [0.014, 0.125] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: random | n_cells; n_scenes; R ... | n_scenes=6; R=0.845; mn=9.597; me=26.889; rcc=0.000; comp=0.000; kend=0.174; ssim=0.895; dE=26.555; t1=2.917 | R: [0.831, 0.857]; rcc: [0.000, 0.000]; comp: [0.000, 0.000] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: hue_rot | n_cells; n_scenes; R ... | n_scenes=6; R=0.401; mn=5.465; me=12.451; rcc=-2.874; comp=0.005; kend=0.783; ssim=0.975; dE=14.655; t1=2.537 | R: [0.289, 0.499]; rcc: [-3.451, -2.410]; comp: [0.000, 0.014] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: Kuhn08 | n_cells; n_scenes; R ... | n_scenes=6; R=0.270; mn=4.089; me=12.714; rcc=-3.724; comp=0.000; kend=0.584; ssim=0.956; dE=16.046; t1=2.917 | R: [0.138, 0.421]; rcc: [-4.497, -2.883]; comp: [0.000, 0.000] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: M&O10 | n_cells; n_scenes; R ... | n_scenes=6; R=0.391; mn=3.950; me=12.298; rcc=-2.937; comp=0.042; kend=0.688; ssim=0.974; dE=15.557; t1=2.028 | R: [0.288, 0.482]; rcc: [-3.715, -2.251]; comp: [0.000, 0.125] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: err_shift | n_cells; n_scenes; R ... | n_scenes=6; R=0.321; mn=5.437; me=10.871; rcc=-3.392; comp=0.005; kend=0.696; ssim=0.980; dE=6.149; t1=2.028 | R: [0.269, 0.380]; rcc: [-3.679, -3.110]; comp: [0.000, 0.014] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: Enhanced | n_cells; n_scenes; R ... | n_scenes=6; R=0.352; mn=5.603; me=11.826; rcc=-3.194; comp=0.111; kend=0.623; ssim=0.985; dE=2.724; t1=0.356 | R: [0.318, 0.386]; rcc: [-3.543, -2.806]; comp: [0.051, 0.171] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: Standard | n_cells; n_scenes; R ... | n_scenes=6; R=0.282; mn=5.681; me=10.695; rcc=-3.644; comp=0.074; kend=0.673; ssim=0.991; dE=1.330; t1=0.426 | R: [0.255, 0.309]; rcc: [-4.007, -3.230]; comp: [0.019, 0.130] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: B1 | n_cells; n_scenes; R ... | n_scenes=6; R=0.951; mn=14.681; me=26.370; rcc=0.685; comp=0.255; kend=0.424; ssim=0.965; dE=8.225; t1=0.000 | R: [0.939, 0.965]; rcc: [0.618, 0.758]; comp: [0.148, 0.356] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: B3 | n_cells; n_scenes; R ... | n_scenes=6; R=0.953; mn=13.588; me=26.532; rcc=0.697; comp=0.296; kend=0.476; ssim=0.953; dE=9.686; t1=0.000 | R: [0.924, 0.971]; rcc: [0.494, 0.813]; comp: [0.218, 0.375] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: B6 | n_cells; n_scenes; R ... | n_scenes=6; R=0.969; mn=14.066; me=25.141; rcc=0.802; comp=0.394; kend=0.511; ssim=0.964; dE=8.192; t1=0.000 | R: [0.947, 0.984]; rcc: [0.646, 0.894]; comp: [0.255, 0.532] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t7: B1_wrong | n_cells; n_scenes; R ... | n_scenes=6; R=0.930; mn=13.509; me=25.660; rcc=0.546; comp=0.245; kend=0.428; ssim=0.965; dE=8.225; t1=0.000 | R: [0.914, 0.947]; rcc: [0.452, 0.651]; comp: [0.144, 0.338] | 216 | EXPLORATORY-RESCORED | rescored/v33_analysis/n1_methods.csv |
| 08 t8: identity | n_cells; n_scenes; R ... | n_scenes=6; R=0.119; mn=7.079; me=9.109; rcc=-4.352; comp=0.030; kend=0.648; ssim=1.000; dE=0.000; t1=0.000 | R: [0.075, 0.172]; rcc: [-5.995, -3.085]; comp: [0.005, 0.069] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: random | n_cells; n_scenes; R ... | n_scenes=6; R=0.835; mn=14.885; me=26.623; rcc=0.000; comp=0.000; kend=0.042; ssim=0.900; dE=24.343; t1=3.095 | R: [0.787, 0.875]; rcc: [0.000, 0.000]; comp: [0.000, 0.000] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: hue_rot | n_cells; n_scenes; R ... | n_scenes=6; R=0.227; mn=7.551; me=9.877; rcc=-3.696; comp=0.006; kend=0.687; ssim=0.973; dE=15.046; t1=2.750 | R: [0.126, 0.350]; rcc: [-5.761, -2.310]; comp: [0.000, 0.018] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: Kuhn08 | n_cells; n_scenes; R ... | n_scenes=6; R=0.297; mn=9.991; me=17.089; rcc=-3.266; comp=0.000; kend=0.612; ssim=0.986; dE=8.721; t1=3.095 | R: [0.179, 0.437]; rcc: [-4.519, -2.407]; comp: [0.000, 0.000] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: M&O10 | n_cells; n_scenes; R ... | n_scenes=6; R=0.314; mn=7.076; me=11.091; rcc=-3.164; comp=0.018; kend=0.653; ssim=0.971; dE=9.841; t1=2.006 | R: [0.285, 0.341]; rcc: [-4.498, -2.285]; comp: [0.000, 0.073] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: err_shift | n_cells; n_scenes; R ... | n_scenes=6; R=0.338; mn=7.754; me=11.093; rcc=-3.018; comp=0.030; kend=0.664; ssim=0.978; dE=4.256; t1=1.863 | R: [0.235, 0.428]; rcc: [-4.567, -1.959]; comp: [0.000, 0.061] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: Enhanced | n_cells; n_scenes; R ... | n_scenes=6; R=0.281; mn=7.511; me=10.733; rcc=-3.363; comp=0.089; kend=0.558; ssim=0.984; dE=2.156; t1=0.321 | R: [0.180, 0.389]; rcc: [-5.419, -1.896]; comp: [0.020, 0.179] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: Standard | n_cells; n_scenes; R ... | n_scenes=6; R=0.241; mn=7.783; me=10.392; rcc=-3.611; comp=0.060; kend=0.622; ssim=0.991; dE=1.470; t1=0.268 | R: [0.181, 0.319]; rcc: [-5.458, -2.183]; comp: [0.016, 0.138] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: B1 | n_cells; n_scenes; R ... | n_scenes=6; R=0.991; mn=20.974; me=25.696; rcc=0.946; comp=0.518; kend=0.541; ssim=0.984; dE=3.883; t1=0.000 | R: [0.978, 1.000]; rcc: [0.846, 1.000]; comp: [0.400, 0.646] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: B3 | n_cells; n_scenes; R ... | n_scenes=6; R=0.966; mn=16.783; me=24.854; rcc=0.795; comp=0.363; kend=0.499; ssim=0.967; dE=5.444; t1=0.000 | R: [0.945, 0.986]; rcc: [0.602, 0.928]; comp: [0.250, 0.466] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: B6 | n_cells; n_scenes; R ... | n_scenes=6; R=0.976; mn=16.671; me=21.509; rcc=0.856; comp=0.607; kend=0.601; ssim=0.986; dE=3.373; t1=0.000 | R: [0.955, 0.996]; rcc: [0.713, 0.973]; comp: [0.500, 0.730] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t8: B1_wrong | n_cells; n_scenes; R ... | n_scenes=6; R=0.968; mn=19.439; me=24.764; rcc=0.803; comp=0.476; kend=0.561; ssim=0.984; dE=3.878; t1=0.000 | R: [0.943, 0.989]; rcc: [0.604, 0.940]; comp: [0.350, 0.617] | 168 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_methods.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=R; control=identity; auc=1.000; lo=1.000; hi=1.000 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=R; control=random; auc=0.924; lo=0.873; hi=0.972 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=R; control=B1_wrong; auc=0.583; lo=0.569; hi=0.597 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=mn; control=identity; auc=0.995; lo=0.986; hi=1.000 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=mn; control=random; auc=0.917; lo=0.847; hi=0.977 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=mn; control=B1_wrong; auc=0.625; lo=0.595; hi=0.664 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=me; control=identity; auc=1.000; lo=1.000; hi=1.000 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=me; control=random; auc=0.431; lo=0.250; hi=0.611 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=me; control=B1_wrong; auc=0.583; lo=0.542; hi=0.625 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=comp; control=identity; auc=0.595; lo=0.551; hi=0.648 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=comp; control=random; auc=0.627; lo=0.574; hi=0.678 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=comp; control=B1_wrong; auc=0.505; lo=0.479; hi=0.525 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=kend; control=identity; auc=0.019; lo=0.002; hi=0.051 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=kend; control=random; auc=0.974; lo=0.957; hi=0.991 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=kend; control=B1_wrong; auc=0.460; lo=0.426; hi=0.486 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=ssim; control=identity; auc=0.000; lo=0.000; hi=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=ssim; control=random; auc=0.995; lo=0.986; hi=1.000 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t9: PD / HO / all | regime; sev; metric ... | metric=ssim; control=B1_wrong; auc=0.500; lo=0.500; hi=0.500 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=R; control=identity; auc=0.979; lo=0.961; hi=0.994 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=R; control=random; auc=0.958; lo=0.934; hi=0.978 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=R; control=B1_wrong; auc=0.539; lo=0.514; hi=0.562 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=mn; control=identity; auc=0.994; lo=0.984; hi=1.000 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=mn; control=random; auc=0.792; lo=0.680; hi=0.902 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=mn; control=B1_wrong; auc=0.586; lo=0.542; hi=0.633 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=me; control=identity; auc=0.994; lo=0.984; hi=1.000 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=me; control=random; auc=0.452; lo=0.189; hi=0.750 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=me; control=B1_wrong; auc=0.574; lo=0.534; hi=0.610 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=comp; control=identity; auc=0.744; lo=0.676; hi=0.812 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=comp; control=random; auc=0.759; lo=0.700; hi=0.823 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=comp; control=B1_wrong; auc=0.521; lo=0.509; hi=0.530 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=kend; control=identity; auc=0.330; lo=0.117; hi=0.540 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=kend; control=random; auc=0.913; lo=0.800; hi=0.968 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=kend; control=B1_wrong; auc=0.511; lo=0.455; hi=0.554 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=ssim; control=identity; auc=0.006; lo=0.000; hi=0.016 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=ssim; control=random; auc=1.000; lo=1.000; hi=1.000 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t10: PD / HO / all | regime; sev; metric ... | metric=ssim; control=B1_wrong; auc=0.497; lo=0.491; hi=0.500 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n1_auc.csv |
| 08 t11: identity | n_cells; n_scenes; R ... | n_scenes=6; R=0.381; mn=5.500; me=11.566; rcc=-4.033; comp=0.009; kend=0.744; ssim=1.000; dE=0.000; t1=0.000 | R: [0.360, 0.402]; rcc: [-4.672, -3.599]; comp: [0.000, 0.028] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: random | n_cells; n_scenes; R ... | n_scenes=6; R=0.877; mn=10.427; me=28.359; rcc=0.000; comp=0.000; kend=0.156; ssim=0.895; dE=26.555; t1=2.917 | R: [0.866, 0.891]; rcc: [0.000, 0.000]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: hue_rot | n_cells; n_scenes; R ... | n_scenes=6; R=0.513; mn=6.343; me=13.528; rcc=-2.957; comp=0.000; kend=0.737; ssim=0.976; dE=15.904; t1=2.565 | R: [0.443, 0.561]; rcc: [-3.566, -2.476]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Kuhn08 | n_cells; n_scenes; R ... | n_scenes=6; R=0.402; mn=4.904; me=12.615; rcc=-3.857; comp=0.000; kend=0.647; ssim=0.932; dE=21.658; t1=2.917 | R: [0.331, 0.472]; rcc: [-4.576, -3.162]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: M&O10 | n_cells; n_scenes; R ... | n_scenes=6; R=0.542; mn=4.889; me=15.351; rcc=-2.723; comp=0.028; kend=0.610; ssim=0.972; dE=18.067; t1=2.028 | R: [0.450, 0.640]; rcc: [-3.297, -2.188]; comp: [0.000, 0.083] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: err_shift | n_cells; n_scenes; R ... | n_scenes=6; R=nan; mn=nan; me=nan; rcc=nan; comp=nan; kend=nan; ssim=nan; dE=nan; t1=nan | R: [0.000, 0.000]; rcc: [-8.158, -6.439]; comp: [0.000, 0.000] | 0 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Enhanced | n_cells; n_scenes; R ... | n_scenes=6; R=0.554; mn=6.031; me=13.863; rcc=-2.623; comp=0.093; kend=0.663; ssim=0.984; dE=2.452; t1=0.491 | R: [0.511, 0.589]; rcc: [-3.061, -2.248]; comp: [0.019, 0.194] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Standard | n_cells; n_scenes; R ... | n_scenes=6; R=0.519; mn=5.818; me=13.129; rcc=-2.912; comp=0.074; kend=0.687; ssim=0.989; dE=1.660; t1=0.389 | R: [0.460, 0.579]; rcc: [-3.142, -2.686]; comp: [0.019, 0.148] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B1 | n_cells; n_scenes; R ... | n_scenes=6; R=0.882; mn=12.337; me=21.673; rcc=0.045; comp=0.361; kend=0.462; ssim=0.978; dE=4.844; t1=0.000 | R: [0.835, 0.923]; rcc: [-0.509, 0.420]; comp: [0.241, 0.481] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B3 | n_cells; n_scenes; R ... | n_scenes=6; R=0.815; mn=9.788; me=19.349; rcc=-0.504; comp=0.278; kend=0.522; ssim=0.977; dE=4.878; t1=0.000 | R: [0.780, 0.850]; rcc: [-0.955, -0.148]; comp: [0.194, 0.380] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B6 | n_cells; n_scenes; R ... | n_scenes=6; R=0.801; mn=10.166; me=18.254; rcc=-0.618; comp=0.389; kend=0.573; ssim=0.983; dE=3.705; t1=0.000 | R: [0.758, 0.840]; rcc: [-1.187, -0.222]; comp: [0.306, 0.481] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B1_wrong | n_cells; n_scenes; R ... | n_scenes=6; R=0.877; mn=12.035; me=25.054; rcc=-0.000; comp=0.241; kend=0.405; ssim=0.964; dE=8.478; t1=0.000 | R: [0.852, 0.904]; rcc: [-0.292, 0.249]; comp: [0.157, 0.333] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: method / n_cells / n_scenes | n_cells; n_scenes; R ... | R=R; mn=mn; me=me; rcc=rcc; comp=comp; kend=kend; ssim=ssim; dE=dE; t1=t1 | R: [R_lo, R_hi]; rcc: [rcc_lo, rcc_hi]; comp: [comp_lo, comp_hi] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: identity | n_cells; n_scenes; R ... | n_scenes=6; R=0.227; mn=3.126; me=10.158; rcc=-4.912; comp=0.009; kend=0.744; ssim=1.000; dE=0.000; t1=0.000 | R: [0.145, 0.310]; rcc: [-5.492, -4.371]; comp: [0.000, 0.028] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: random | n_cells; n_scenes; R ... | n_scenes=6; R=0.869; mn=10.140; me=33.585; rcc=0.000; comp=0.000; kend=0.156; ssim=0.895; dE=26.555; t1=2.917 | R: [0.854, 0.884]; rcc: [0.000, 0.000]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: hue_rot | n_cells; n_scenes; R ... | n_scenes=6; R=0.485; mn=3.882; me=16.123; rcc=-2.935; comp=0.000; kend=0.737; ssim=0.976; dE=15.904; t1=2.565 | R: [0.350, 0.599]; rcc: [-3.747, -2.142]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Kuhn08 | n_cells; n_scenes; R ... | n_scenes=6; R=0.391; mn=4.326; me=14.556; rcc=-3.659; comp=0.000; kend=0.647; ssim=0.932; dE=21.658; t1=2.917 | R: [0.276, 0.496]; rcc: [-4.242, -3.007]; comp: [0.000, 0.000] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: M&O10 | n_cells; n_scenes; R ... | n_scenes=6; R=0.541; mn=3.624; me=18.147; rcc=-2.512; comp=0.028; kend=0.610; ssim=0.972; dE=18.067; t1=2.028 | R: [0.428, 0.637]; rcc: [-3.025, -2.084]; comp: [0.000, 0.083] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: err_shift | n_cells; n_scenes; R ... | n_scenes=6; R=nan; mn=nan; me=nan; rcc=nan; comp=nan; kend=nan; ssim=nan; dE=nan; t1=nan | R: [0.000, 0.000]; rcc: [-7.644, -5.845]; comp: [0.000, 0.000] | 0 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Enhanced | n_cells; n_scenes; R ... | n_scenes=6; R=0.384; mn=3.395; me=12.873; rcc=-3.706; comp=0.093; kend=0.663; ssim=0.984; dE=2.452; t1=0.491 | R: [0.282, 0.495]; rcc: [-4.247, -2.987]; comp: [0.019, 0.194] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: Standard | n_cells; n_scenes; R ... | n_scenes=6; R=0.335; mn=3.331; me=12.047; rcc=-4.086; comp=0.074; kend=0.687; ssim=0.989; dE=1.660; t1=0.389 | R: [0.221, 0.459]; rcc: [-4.624, -3.352]; comp: [0.019, 0.148] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B1 | n_cells; n_scenes; R ... | n_scenes=6; R=0.675; mn=6.615; me=21.275; rcc=-1.483; comp=0.361; kend=0.462; ssim=0.978; dE=4.844; t1=0.000 | R: [0.601, 0.742]; rcc: [-2.100, -0.882]; comp: [0.241, 0.481] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B3 | n_cells; n_scenes; R ... | n_scenes=6; R=0.558; mn=5.347; me=18.449; rcc=-2.378; comp=0.278; kend=0.522; ssim=0.977; dE=4.878; t1=0.000 | R: [0.474, 0.640]; rcc: [-3.237, -1.645]; comp: [0.194, 0.380] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B6 | n_cells; n_scenes; R ... | n_scenes=6; R=0.531; mn=4.958; me=17.531; rcc=-2.583; comp=0.389; kend=0.573; ssim=0.983; dE=3.705; t1=0.000 | R: [0.443, 0.612]; rcc: [-3.286, -1.916]; comp: [0.306, 0.481] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t11: B1_wrong | n_cells; n_scenes; R ... | n_scenes=6; R=0.819; mn=9.622; me=26.384; rcc=-0.387; comp=0.241; kend=0.405; ssim=0.964; dE=8.478; t1=0.000 | R: [0.767, 0.859]; rcc: [-0.932, -0.053]; comp: [0.157, 0.333] | 108 | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | ..._n1_tau.csv |
| 08 t12: PD / HO / kend | regime; axis; hv_sweep ... | hv_sweep=2.686; hv_published=0.731; diff=1.955; lo=1.518; hi=2.307; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: PD / HO / ssim | regime; axis; hv_sweep ... | hv_sweep=0.878; hv_published=0.196; diff=0.682; lo=0.587; hi=0.750; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: PD / HO / ndE | regime; axis; hv_sweep ... | hv_sweep=122.059; hv_published=26.189; diff=95.870; lo=87.128; hi=102.159; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_BRE / kend | regime; axis; hv_sweep ... | hv_sweep=2.424; hv_published=0.939; diff=1.486; lo=0.945; hi=1.719; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_BRE / ssim | regime; axis; hv_sweep ... | hv_sweep=0.785; hv_published=0.259; diff=0.525; lo=0.385; hi=0.578; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_BRE / ndE | regime; axis; hv_sweep ... | hv_sweep=112.855; hv_published=38.785; diff=74.069; lo=62.437; hi=80.829; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_M2 / kend | regime; axis; hv_sweep ... | hv_sweep=1.592; hv_published=0.925; diff=0.667; lo=-0.007; hi=1.218; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_M2 / ssim | regime; axis; hv_sweep ... | hv_sweep=0.575; hv_published=0.259; diff=0.316; lo=0.122; hi=0.493; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t12: TRI / HO_M2 / ndE | regime; axis; hv_sweep ... | hv_sweep=81.582; hv_published=22.338; diff=59.244; lo=39.046; hi=74.478; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | rescored/v33_analysis/n2_hv.csv |
| 08 t13: PD / HO / kend | regime; axis; hv_sweep ... | hv_sweep=2.906; hv_published=0.546; diff=2.360; lo=1.579; hi=3.033; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: PD / HO / ssim | regime; axis; hv_sweep ... | hv_sweep=0.944; hv_published=0.156; diff=0.788; lo=0.539; hi=0.944; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: PD / HO / ndE | regime; axis; hv_sweep ... | hv_sweep=137.680; hv_published=22.114; diff=115.566; lo=78.084; hi=138.160; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_BRE / kend | regime; axis; hv_sweep ... | hv_sweep=2.736; hv_published=1.459; diff=1.277; lo=0.501; hi=1.958; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_BRE / ssim | regime; axis; hv_sweep ... | hv_sweep=0.800; hv_published=0.379; diff=0.421; lo=0.285; hi=0.617; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_BRE / ndE | regime; axis; hv_sweep ... | hv_sweep=118.470; hv_published=50.422; diff=68.048; lo=52.033; hi=91.605; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_M2 / kend | regime; axis; hv_sweep ... | hv_sweep=2.076; hv_published=1.503; diff=0.573; lo=-0.223; hi=1.136; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_M2 / ssim | regime; axis; hv_sweep ... | hv_sweep=0.629; hv_published=0.375; diff=0.254; lo=0.088; hi=0.404; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t13: TRI / HO_M2 / ndE | regime; axis; hv_sweep ... | hv_sweep=92.892; hv_published=40.269; diff=52.622; lo=32.770; hi=68.333; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_3/data/analysis/n2_hv.csv |
| 08 t14: PD / HO / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=2.769; lo=0.691; hi=4.252; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / kend | regime; axis; published ... | published=M&O10; testable=True; diff=-0.500; lo=-1.552; hi=2.096; frac_finite=0.777; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / kend | regime; axis; published ... | published=Standard; testable=True; diff=0.626; lo=0.299; hi=1.306; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=1.397; lo=0.916; hi=1.947; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ssim | regime; axis; published ... | published=Kuhn08; testable=True; diff=4.519; lo=2.819; hi=5.228; frac_finite=0.745; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=3.342; lo=2.675; hi=4.113; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ssim | regime; axis; published ... | published=Standard; testable=True; diff=1.654; lo=0.564; hi=3.689; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=2.146; lo=1.037; hi=3.726; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ndE | regime; axis; published ... | published=Standard; testable=True; diff=0.733; lo=0.384; hi=1.205; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: PD / HO / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=1.428; lo=1.163; hi=1.764; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=1.932; lo=0.280; hi=3.087; frac_finite=0.991; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / kend | regime; axis; published ... | published=M&O10; testable=True; diff=1.398; lo=-1.038; hi=2.965; frac_finite=0.999; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / kend | regime; axis; published ... | published=Standard; testable=True; diff=0.145; lo=-0.421; hi=0.865; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=0.400; lo=-0.133; hi=0.923; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ssim | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=2.834; lo=2.107; hi=3.508; frac_finite=0.933; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ssim | regime; axis; published ... | published=Standard; testable=True; diff=2.216; lo=1.051; hi=2.904; frac_finite=0.998; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=2.420; lo=1.574; hi=2.891; frac_finite=0.997; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ndE | regime; axis; published ... | published=Standard; testable=True; diff=1.018; lo=0.413; hi=2.007; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_BRE / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=1.495; lo=1.054; hi=2.198; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=0.143; lo=-0.965; hi=0.871; frac_finite=0.991; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / kend | regime; axis; published ... | published=M&O10; testable=True; diff=-0.527; lo=-2.262; hi=0.473; frac_finite=0.999; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / kend | regime; axis; published ... | published=Standard; testable=True; diff=0.002; lo=-0.513; hi=0.566; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=-0.022; lo=-0.515; hi=0.471; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ssim | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=1.462; lo=0.504; hi=2.273; frac_finite=0.933; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ssim | regime; axis; published ... | published=Standard; testable=True; diff=1.545; lo=0.622; hi=2.495; frac_finite=0.998; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=1.719; lo=0.788; hi=2.587; frac_finite=0.997; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ndE | regime; axis; published ... | published=Standard; testable=True; diff=0.593; lo=0.057; hi=1.313; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t14: TRI / HO_M2 / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=0.822; lo=0.360; hi=1.369; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n2_matched.csv |
| 08 t15: PD / HO / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=2.049; lo=-0.550; hi=4.948; frac_finite=0.744; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / kend | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / kend | regime; axis; published ... | published=Standard; testable=True; diff=2.066; lo=-0.649; hi=5.329; frac_finite=0.928; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=3.991; lo=1.209; hi=6.288; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ssim | regime; axis; published ... | published=Kuhn08; testable=True; diff=4.038; lo=1.789; hi=5.344; frac_finite=0.992; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=4.110; lo=3.127; hi=5.220; frac_finite=0.872; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ssim | regime; axis; published ... | published=Standard; testable=True; diff=3.230; lo=1.264; hi=5.909; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=4.274; lo=2.165; hi=6.318; frac_finite=0.999; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ndE | regime; axis; published ... | published=Standard; testable=True; diff=2.434; lo=1.112; hi=4.471; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: PD / HO / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=3.008; lo=1.485; hi=5.080; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=-0.588; lo=-1.853; hi=2.320; frac_finite=0.817; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / kend | regime; axis; published ... | published=M&O10; testable=True; diff=1.741; lo=-1.218; hi=2.821; frac_finite=0.973; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / kend | regime; axis; published ... | published=Standard; testable=True; diff=1.742; lo=-0.439; hi=3.264; frac_finite=0.999; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=2.150; lo=-0.263; hi=3.258; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ssim | regime; axis; published ... | published=Kuhn08; testable=True; diff=2.424; lo=1.694; hi=3.225; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=2.124; lo=1.349; hi=3.530; frac_finite=0.964; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ssim | regime; axis; published ... | published=Standard; testable=True; diff=2.006; lo=1.226; hi=3.181; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=2.656; lo=1.487; hi=3.423; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ndE | regime; axis; published ... | published=Standard; testable=True; diff=1.788; lo=0.968; hi=2.888; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_BRE / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=2.105; lo=1.015; hi=3.152; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / kend | regime; axis; published ... | published=Kuhn08; testable=True; diff=-1.736; lo=-2.969; hi=0.601; frac_finite=0.817; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / kend | regime; axis; published ... | published=M&O10; testable=True; diff=0.631; lo=-2.163; hi=1.363; frac_finite=0.973; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / kend | regime; axis; published ... | published=Standard; testable=True; diff=1.404; lo=-0.504; hi=2.593; frac_finite=0.999; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / kend | regime; axis; published ... | published=Enhanced; testable=True; diff=1.922; lo=-0.148; hi=2.782; frac_finite=1.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ssim | regime; axis; published ... | published=Kuhn08; testable=True; diff=1.103; lo=0.208; hi=1.853; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ssim | regime; axis; published ... | published=M&O10; testable=True; diff=1.222; lo=0.192; hi=2.125; frac_finite=0.964; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ssim | regime; axis; published ... | published=Standard; testable=True; diff=1.645; lo=0.949; hi=2.696; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ssim | regime; axis; published ... | published=Enhanced; testable=True; diff=2.330; lo=1.536; hi=3.208; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ndE | regime; axis; published ... | published=Kuhn08; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ndE | regime; axis; published ... | published=M&O10; testable=False; diff=nan; lo=nan; hi=nan; frac_finite=0.000; supported=False | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ndE | regime; axis; published ... | published=Standard; testable=True; diff=1.446; lo=0.682; hi=2.328; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t15: TRI / HO_M2 / ndE | regime; axis; published ... | published=Enhanced; testable=True; diff=1.881; lo=0.770; hi=2.883; frac_finite=1.000; supported=True | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n2_matched.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=identity; x=0.722; rcc=-4.373 | x: [0.673, 0.767]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=random; x=0.174; rcc=0.000 | x: [0.138, 0.214]; rcc: [0.000, 0.000] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=hue_rot; x=0.783; rcc=-2.874 | x: [0.752, 0.815]; rcc: [-3.451, -2.410] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=Kuhn08; x=0.584; rcc=-3.724 | x: [0.519, 0.657]; rcc: [-4.497, -2.883] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=M&O10; x=0.688; rcc=-2.937 | x: [0.622, 0.744]; rcc: [-3.715, -2.251] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=err_shift; x=0.696; rcc=-3.392 | x: [0.662, 0.737]; rcc: [-3.679, -3.110] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=Enhanced; x=0.623; rcc=-3.194 | x: [0.565, 0.668]; rcc: [-3.543, -2.806] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=Standard; x=0.673; rcc=-3.644 | x: [0.616, 0.718]; rcc: [-4.007, -3.230] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=B3; x=0.476; rcc=0.697 | x: [0.414, 0.540]; rcc: [0.494, 0.813] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=B6; x=0.511; rcc=0.802 | x: [0.438, 0.578]; rcc: [0.646, 0.894] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam0; x=0.283; rcc=0.846 | x: [0.234, 0.332]; rcc: [0.752, 0.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam0.25; x=0.359; rcc=0.828 | x: [0.312, 0.408]; rcc: [0.729, 0.912] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam0.5; x=0.379; rcc=0.787 | x: [0.331, 0.422]; rcc: [0.681, 0.889] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam1; x=0.424; rcc=0.685 | x: [0.367, 0.473]; rcc: [0.618, 0.758] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam2; x=0.527; rcc=0.261 | x: [0.453, 0.594]; rcc: [0.180, 0.345] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam4; x=0.649; rcc=-2.338 | x: [0.586, 0.708]; rcc: [-2.706, -1.989] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam8; x=0.722; rcc=-4.371 | x: [0.673, 0.767]; rcc: [-4.761, -3.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / kend | regime; axis; method ... | method=lam16; x=0.722; rcc=-4.373 | x: [0.673, 0.767]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=identity; x=1.000; rcc=-4.373 | x: [1.000, 1.000]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=random; x=0.895; rcc=0.000 | x: [0.870, 0.920]; rcc: [0.000, 0.000] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=hue_rot; x=0.975; rcc=-2.874 | x: [0.955, 0.992]; rcc: [-3.451, -2.410] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=Kuhn08; x=0.956; rcc=-3.724 | x: [0.905, 0.985]; rcc: [-4.497, -2.883] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=M&O10; x=0.974; rcc=-2.937 | x: [0.965, 0.982]; rcc: [-3.715, -2.251] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=err_shift; x=0.980; rcc=-3.392 | x: [0.971, 0.989]; rcc: [-3.679, -3.110] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=Enhanced; x=0.985; rcc=-3.194 | x: [0.981, 0.989]; rcc: [-3.543, -2.806] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=Standard; x=0.991; rcc=-3.644 | x: [0.987, 0.994]; rcc: [-4.007, -3.230] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=B3; x=0.953; rcc=0.697 | x: [0.936, 0.971]; rcc: [0.494, 0.813] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=B6; x=0.964; rcc=0.802 | x: [0.951, 0.975]; rcc: [0.646, 0.894] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam0; x=0.935; rcc=0.846 | x: [0.914, 0.959]; rcc: [0.752, 0.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam0.25; x=0.951; rcc=0.828 | x: [0.937, 0.966]; rcc: [0.729, 0.912] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam0.5; x=0.958; rcc=0.787 | x: [0.946, 0.971]; rcc: [0.681, 0.889] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam1; x=0.965; rcc=0.685 | x: [0.955, 0.976]; rcc: [0.618, 0.758] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam2; x=0.978; rcc=0.261 | x: [0.968, 0.987]; rcc: [0.180, 0.345] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam4; x=0.992; rcc=-2.338 | x: [0.987, 0.997]; rcc: [-2.706, -1.989] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam8; x=1.000; rcc=-4.371 | x: [1.000, 1.000]; rcc: [-4.761, -3.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ssim | regime; axis; method ... | method=lam16; x=1.000; rcc=-4.373 | x: [1.000, 1.000]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=identity; x=-0.000; rcc=-4.373 | x: [-0.000, 0.000]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=random; x=-26.555; rcc=0.000 | x: [-27.752, -25.188]; rcc: [0.000, 0.000] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=hue_rot; x=-14.655; rcc=-2.874 | x: [-21.823, -7.906]; rcc: [-3.451, -2.410] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=Kuhn08; x=-16.046; rcc=-3.724 | x: [-21.507, -11.968]; rcc: [-4.497, -2.883] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=M&O10; x=-15.557; rcc=-2.937 | x: [-18.262, -13.178]; rcc: [-3.715, -2.251] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=err_shift; x=-6.149; rcc=-3.392 | x: [-6.673, -5.608]; rcc: [-3.679, -3.110] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=Enhanced; x=-2.724; rcc=-3.194 | x: [-3.280, -2.214]; rcc: [-3.543, -2.806] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=Standard; x=-1.330; rcc=-3.644 | x: [-1.657, -1.023]; rcc: [-4.007, -3.230] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=B3; x=-9.686; rcc=0.697 | x: [-11.408, -8.190]; rcc: [0.494, 0.813] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=B6; x=-8.192; rcc=0.802 | x: [-9.357, -7.164]; rcc: [0.646, 0.894] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam0; x=-12.772; rcc=0.846 | x: [-14.537, -10.996]; rcc: [0.752, 0.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam0.25; x=-10.159; rcc=0.828 | x: [-11.632, -8.869]; rcc: [0.729, 0.912] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam0.5; x=-9.558; rcc=0.787 | x: [-10.983, -8.313]; rcc: [0.681, 0.889] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam1; x=-8.225; rcc=0.685 | x: [-9.551, -7.011]; rcc: [0.618, 0.758] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam2; x=-5.821; rcc=0.261 | x: [-7.034, -4.671]; rcc: [0.180, 0.345] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam4; x=-1.851; rcc=-2.338 | x: [-2.378, -1.337]; rcc: [-2.706, -1.989] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam8; x=-0.003; rcc=-4.371 | x: [-0.009, 0.000]; rcc: [-4.761, -3.930] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t16: PD / HO / ndE | regime; axis; method ... | method=lam16; x=-0.000; rcc=-4.373 | x: [-0.000, 0.000]; rcc: [-4.761, -3.931] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | rescored/v33_analysis/n2_points.csv |
| 08 t17: protan / common | sev; set; ratio ... | sev=0.400; ratio=0.536; lo=0.174; hi=0.809; diag_rcc=0.880; off_rcc=0.472 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: protan / all_available | sev; set; ratio ... | sev=0.400; ratio=0.600; lo=0.303; hi=0.834; diag_rcc=0.886; off_rcc=0.532 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: protan / common | sev; set; ratio ... | sev=0.700; ratio=0.861; lo=0.765; hi=0.936; diag_rcc=0.701; off_rcc=0.603 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: protan / all_available | sev; set; ratio ... | sev=0.700; ratio=0.873; lo=0.770; hi=0.947; diag_rcc=0.670; off_rcc=0.585 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: protan / common | sev; set; ratio ... | sev=1.000; ratio=0.962; lo=0.917; hi=0.985; diag_rcc=0.720; off_rcc=0.693 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: protan / all_available | sev; set; ratio ... | sev=1.000; ratio=0.973; lo=0.923; hi=0.995; diag_rcc=0.708; off_rcc=0.689 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / common | sev; set; ratio ... | sev=0.400; ratio=0.570; lo=0.203; hi=0.826; diag_rcc=0.867; off_rcc=0.494 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / all_available | sev; set; ratio ... | sev=0.400; ratio=0.597; lo=0.276; hi=0.842; diag_rcc=0.820; off_rcc=0.490 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / common | sev; set; ratio ... | sev=0.700; ratio=0.849; lo=0.775; hi=0.936; diag_rcc=0.771; off_rcc=0.655 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / all_available | sev; set; ratio ... | sev=0.700; ratio=0.840; lo=0.764; hi=0.916; diag_rcc=0.737; off_rcc=0.619 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / common | sev; set; ratio ... | sev=1.000; ratio=0.951; lo=0.866; hi=0.999; diag_rcc=0.760; off_rcc=0.723 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: deutan / all_available | sev; set; ratio ... | sev=1.000; ratio=0.953; lo=0.875; hi=0.995; diag_rcc=0.738; off_rcc=0.704 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / common | sev; set; ratio ... | sev=0.400; ratio=-0.022; lo=-0.496; hi=0.316; diag_rcc=0.868; off_rcc=-0.019 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / all_available | sev; set; ratio ... | sev=0.400; ratio=-0.022; lo=-0.496; hi=0.316; diag_rcc=0.868; off_rcc=-0.019 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / common | sev; set; ratio ... | sev=0.700; ratio=-0.149; lo=-0.554; hi=0.168; diag_rcc=0.934; off_rcc=-0.139 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / all_available | sev; set; ratio ... | sev=0.700; ratio=-0.149; lo=-0.554; hi=0.168; diag_rcc=0.934; off_rcc=-0.139 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / common | sev; set; ratio ... | sev=1.000; ratio=0.245; lo=0.148; hi=0.318; diag_rcc=0.881; off_rcc=0.216 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t17: tritan / all_available | sev; set; ratio ... | sev=1.000; ratio=0.245; lo=0.148; hi=0.318; diag_rcc=0.881; off_rcc=0.216 | NOT FOUND | NOT FOUND | EXPLORATORY-RESCORED | n3_ratios.csv |
| 08 t18: protan / common | sev; set; ratio ... | sev=0.400; ratio=0.645; lo=0.266; hi=0.824; diag_rcc=1.000; off_rcc=0.645 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: protan / all_available | sev; set; ratio ... | sev=0.400; ratio=0.664; lo=0.257; hi=0.843; diag_rcc=1.000; off_rcc=0.664 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: protan / common | sev; set; ratio ... | sev=0.700; ratio=0.827; lo=0.656; hi=0.931; diag_rcc=1.000; off_rcc=0.827 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: protan / all_available | sev; set; ratio ... | sev=0.700; ratio=0.845; lo=0.703; hi=0.938; diag_rcc=1.000; off_rcc=0.845 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: protan / common | sev; set; ratio ... | sev=1.000; ratio=1.000; lo=1.000; hi=1.000; diag_rcc=1.000; off_rcc=1.000 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: protan / all_available | sev; set; ratio ... | sev=1.000; ratio=1.000; lo=1.000; hi=1.000; diag_rcc=1.000; off_rcc=1.000 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / common | sev; set; ratio ... | sev=0.400; ratio=0.609; lo=0.232; hi=0.839; diag_rcc=1.000; off_rcc=0.609 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / all_available | sev; set; ratio ... | sev=0.400; ratio=0.643; lo=0.252; hi=0.841; diag_rcc=1.000; off_rcc=0.643 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / common | sev; set; ratio ... | sev=0.700; ratio=0.905; lo=0.825; hi=0.969; diag_rcc=1.000; off_rcc=0.905 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / all_available | sev; set; ratio ... | sev=0.700; ratio=0.920; lo=0.851; hi=0.974; diag_rcc=1.000; off_rcc=0.920 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / common | sev; set; ratio ... | sev=1.000; ratio=0.929; lo=0.785; hi=1.000; diag_rcc=1.000; off_rcc=0.929 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: deutan / all_available | sev; set; ratio ... | sev=1.000; ratio=0.933; lo=0.797; hi=1.000; diag_rcc=1.000; off_rcc=0.933 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / common | sev; set; ratio ... | sev=0.400; ratio=0.068; lo=-0.471; hi=0.475; diag_rcc=1.000; off_rcc=0.068 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / all_available | sev; set; ratio ... | sev=0.400; ratio=0.068; lo=-0.471; hi=0.475; diag_rcc=1.000; off_rcc=0.068 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / common | sev; set; ratio ... | sev=0.700; ratio=-0.012; lo=-0.244; hi=0.249; diag_rcc=1.000; off_rcc=-0.012 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / all_available | sev; set; ratio ... | sev=0.700; ratio=-0.012; lo=-0.244; hi=0.249; diag_rcc=1.000; off_rcc=-0.012 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / common | sev; set; ratio ... | sev=1.000; ratio=0.434; lo=0.120; hi=0.612; diag_rcc=1.000; off_rcc=0.434 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |
| 08 t18: tritan / all_available | sev; set; ratio ... | sev=1.000; ratio=0.434; lo=0.120; hi=0.612; diag_rcc=1.000; off_rcc=0.434 | NOT FOUND | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | n3_ratios.csv |

<!-- ===== 15_appendices/master_numbers_table_B4_09.md ===== -->

# Appendix A-B4_09: master numbers table, part B4_09
Format: feature | metric | value | CI | n | status label | source file. Generated from the tables of 09_results_other_components.md (every row of every table; values copied as printed in the table, which itself is copied from the CSV named in the source column). Pairs of columns named lo/hi (or *_lo/*_hi, ci_lo/ci_hi, d_lo/d_hi) are merged into the CI column. NOT FOUND = column absent in the table. A full long-format version with one number per line is `tables/master_numbers_long.csv`.

| feature | metric | value | CI | n | status label | source file |
|---|---|---|---|---|---|---|
| 09 t1: k3_ablation / f1 / sh2 | metric; arm_a; arm_b ... | arm_b=albedo; component=SH-L2 (vs albedo only); mean_a=0.736; mean_b=0.631; diff=0.105; p_holm=0.007 | ci: [0.057, 0.156] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: k3_ablation / f1 / sh2_shadow | metric; arm_a; arm_b ... | arm_b=sh2; component=shadows (added to SH-L2); mean_a=0.735; mean_b=0.736; diff=-0.000; p_holm=0.679 | ci: [-0.042, 0.030] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: k3_ablation / f1 / sh2_cat16 | metric; arm_a; arm_b ... | arm_b=sh2; component=CAT16 (added to SH-L2); mean_a=0.811; mean_b=0.736; diff=0.075; p_holm=0.003 | ci: [0.055, 0.099] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: k3_ablation / f1 / sh2_full | metric; arm_a; arm_b ... | arm_b=sh2_cat16; component=shadows (marginal, with CAT16); mean_a=0.800; mean_b=0.811; diff=-0.010; p_holm=0.679 | ci: [-0.082, 0.036] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: k3_ablation / f1 / sh2_full | metric; arm_a; arm_b ... | arm_b=sh2_shadow; component=CAT16 (marginal, with shadows); mean_a=0.800; mean_b=0.735; diff=0.065; p_holm=0.004 | ci: [0.043, 0.092] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: k3_ablation / f1 / sh2_full | metric; arm_a; arm_b ... | arm_b=albedo; component=whole lighting model; mean_a=0.800; mean_b=0.631; diff=0.169; p_holm=0.003 | ci: [0.137, 0.206] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / min_de00 / cd | metric; arm_a; arm_b ... | arm_b=global_dalt; component=coordinate descent vs global_dalt; mean_a=8.953; mean_b=4.338; diff=4.615; p_holm=0.049 | ci: [2.500, 6.429] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / success_rate / cd | metric; arm_a; arm_b ... | arm_b=global_dalt; component=coordinate descent vs global_dalt; mean_a=0.906; mean_b=0.324; diff=0.581; p_holm=0.049 | ci: [0.296, 0.815] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / min_de00 / cd | metric; arm_a; arm_b ... | arm_b=local_dalt; component=coordinate descent vs local_dalt; mean_a=8.953; mean_b=4.346; diff=4.608; p_holm=0.035 | ci: [2.672, 6.220] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / success_rate / cd | metric; arm_a; arm_b ... | arm_b=local_dalt; component=coordinate descent vs local_dalt; mean_a=0.906; mean_b=0.323; diff=0.583; p_holm=0.049 | ci: [0.301, 0.812] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / min_de00 / cd | metric; arm_a; arm_b ... | arm_b=kuhn2008; component=coordinate descent vs kuhn2008; mean_a=8.953; mean_b=4.559; diff=4.395; p_holm=0.020 | ci: [3.064, 5.595] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / success_rate / cd | metric; arm_a; arm_b ... | arm_b=kuhn2008; component=coordinate descent vs kuhn2008; mean_a=0.906; mean_b=0.399; diff=0.506; p_holm=0.027 | ci: [0.287, 0.720] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / min_de00 / cd | metric; arm_a; arm_b ... | arm_b=none; component=coordinate descent vs none; mean_a=8.953; mean_b=3.191; diff=5.763; p_holm=0.020 | ci: [4.816, 6.632] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / success_rate / cd | metric; arm_a; arm_b ... | arm_b=none; component=coordinate descent vs none; mean_a=0.906; mean_b=0.000; diff=0.906; p_holm=0.020 | ci: [0.800, 0.984] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / min_de00 / cd | metric; arm_a; arm_b ... | arm_b=de; component=coordinate descent vs de; mean_a=8.953; mean_b=10.022; diff=-1.068; p_holm=0.098 | ci: [-2.305, -0.154] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: solver_compare / success_rate / cd | metric; arm_a; arm_b ... | arm_b=de; component=coordinate descent vs de; mean_a=0.906; mean_b=0.928; diff=-0.022; p_holm=0.625 | ci: [-0.071, 0.011] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.15 | metric; arm_a; arm_b ... | arm_b=greedy/f0.15; component=dp vs greedy at f0.15; mean_a=0.946; mean_b=0.943; diff=0.003; p_holm=1.000 | ci: [-0.001, 0.009] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.15 | metric; arm_a; arm_b ... | arm_b=uniform/f0.15; component=dp vs uniform at f0.15; mean_a=0.946; mean_b=0.114; diff=0.832; p_holm=0.007 | ci: [0.756, 0.904] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.15 | metric; arm_a; arm_b ... | arm_b=round_robin/f0.15; component=dp vs round_robin at f0.15; mean_a=0.946; mean_b=0.491; diff=0.455; p_holm=0.007 | ci: [0.336, 0.579] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / lagrangian/f0.15 | metric; arm_a; arm_b ... | arm_b=greedy/f0.15; component=lagrangian vs greedy at f0.15; mean_a=0.943; mean_b=0.943; diff=0.000; p_holm=1.000 | ci: [0.000, 0.000] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / greedy/f0.15 | metric; arm_a; arm_b ... | arm_b=uniform/f0.15; component=greedy vs uniform at f0.15; mean_a=0.943; mean_b=0.114; diff=0.829; p_holm=0.007 | ci: [0.752, 0.902] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.3 | metric; arm_a; arm_b ... | arm_b=greedy/f0.3; component=dp vs greedy at f0.3; mean_a=0.988; mean_b=0.990; diff=-0.002; p_holm=1.000 | ci: [-0.014, 0.009] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.3 | metric; arm_a; arm_b ... | arm_b=uniform/f0.3; component=dp vs uniform at f0.3; mean_a=0.988; mean_b=0.991; diff=-0.003; p_holm=1.000 | ci: [-0.015, 0.006] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.3 | metric; arm_a; arm_b ... | arm_b=round_robin/f0.3; component=dp vs round_robin at f0.3; mean_a=0.988; mean_b=0.672; diff=0.316; p_holm=0.007 | ci: [0.211, 0.425] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / lagrangian/f0.3 | metric; arm_a; arm_b ... | arm_b=greedy/f0.3; component=lagrangian vs greedy at f0.3; mean_a=0.984; mean_b=0.990; diff=-0.006; p_holm=1.000 | ci: [-0.027, 0.008] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / greedy/f0.3 | metric; arm_a; arm_b ... | arm_b=uniform/f0.3; component=greedy vs uniform at f0.3; mean_a=0.990; mean_b=0.991; diff=-0.001; p_holm=1.000 | ci: [-0.004, 0.001] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.6 | metric; arm_a; arm_b ... | arm_b=greedy/f0.6; component=dp vs greedy at f0.6; mean_a=0.994; mean_b=0.990; diff=0.004; p_holm=1.000 | ci: [-0.001, 0.011] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.6 | metric; arm_a; arm_b ... | arm_b=uniform/f0.6; component=dp vs uniform at f0.6; mean_a=0.994; mean_b=0.996; diff=-0.002; p_holm=1.000 | ci: [-0.004, 0.000] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / dp/f0.6 | metric; arm_a; arm_b ... | arm_b=round_robin/f0.6; component=dp vs round_robin at f0.6; mean_a=0.994; mean_b=0.918; diff=0.076; p_holm=0.007 | ci: [0.042, 0.116] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / lagrangian/f0.6 | metric; arm_a; arm_b ... | arm_b=greedy/f0.6; component=lagrangian vs greedy at f0.6; mean_a=0.994; mean_b=0.990; diff=0.004; p_holm=1.000 | ci: [-0.001, 0.011] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: allocator_quality / wsuccess / greedy/f0.6 | metric; arm_a; arm_b ... | arm_b=uniform/f0.6; component=greedy vs uniform at f0.6; mean_a=0.990; mean_b=0.996; diff=-0.006; p_holm=0.625 | ci: [-0.012, -0.001] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / combined | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser combined vs none; mean_a=50.346; mean_b=96.923; diff=-46.577; p_holm=0.010 | ci: [-59.521, -33.954] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser ema vs none; mean_a=58.770; mean_b=96.923; diff=-38.154; p_holm=0.010 | ci: [-50.441, -26.862] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / event_driven | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser event_driven vs none; mean_a=59.156; mean_b=96.923; diff=-37.768; p_holm=0.010 | ci: [-48.684, -26.971] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / hysteresis | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser hysteresis vs none; mean_a=73.655; mean_b=96.923; diff=-23.268; p_holm=0.010 | ci: [-31.048, -15.479] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / no_ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser no_ema vs none; mean_a=52.179; mean_b=96.923; diff=-44.744; p_holm=0.010 | ci: [-57.405, -32.364] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / slew | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser slew vs none; mean_a=73.893; mean_b=96.923; diff=-23.030; p_holm=0.010 | ci: [-33.712, -13.247] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / flicker / uncorrected | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser uncorrected vs none; mean_a=46.991; mean_b=96.923; diff=-49.933; p_holm=0.010 | ci: [-63.382, -36.945] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / combined | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser combined vs none; mean_a=0.848; mean_b=0.945; diff=-0.096; p_holm=0.188 | ci: [-0.168, -0.034] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser ema vs none; mean_a=0.813; mean_b=0.945; diff=-0.132; p_holm=0.234 | ci: [-0.244, -0.033] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / event_driven | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser event_driven vs none; mean_a=0.947; mean_b=0.945; diff=0.003; p_holm=0.844 | ci: [-0.015, 0.022] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / hysteresis | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser hysteresis vs none; mean_a=0.925; mean_b=0.945; diff=-0.020; p_holm=0.594 | ci: [-0.061, 0.014] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / no_ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser no_ema vs none; mean_a=0.889; mean_b=0.945; diff=-0.056; p_holm=0.328 | ci: [-0.112, -0.002] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / slew | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser slew vs none; mean_a=0.847; mean_b=0.945; diff=-0.098; p_holm=0.312 | ci: [-0.199, -0.012] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / crit_success_final / uncorrected | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser uncorrected vs none; mean_a=0.018; mean_b=0.945; diff=-0.927; p_holm=0.010 | ci: [-0.971, -0.878] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / combined | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser combined vs none; mean_a=188.772; mean_b=19.098; diff=169.674; p_holm=0.012 | ci: [114.625, 222.974] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser ema vs none; mean_a=192.704; mean_b=19.098; diff=173.606; p_holm=0.012 | ci: [120.876, 226.115] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / event_driven | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser event_driven vs none; mean_a=38.205; mean_b=19.098; diff=19.107; p_holm=0.082 | ci: [9.265, 28.280] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / hysteresis | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser hysteresis vs none; mean_a=55.679; mean_b=19.098; diff=36.581; p_holm=0.031 | ci: [16.270, 62.660] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / no_ema | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser no_ema vs none; mean_a=99.302; mean_b=19.098; diff=80.204; p_holm=0.012 | ci: [51.039, 110.751] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / slew | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser slew vs none; mean_a=92.754; mean_b=19.098; diff=73.656; p_holm=0.012 | ci: [37.344, 120.951] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: stability_ablation / latency_ms / uncorrected | metric; arm_a; arm_b ... | arm_b=none; component=stabiliser uncorrected vs none; mean_a=629.167; mean_b=19.098; diff=610.069; p_holm=0.010 | ci: [549.978, 651.667] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / pred_err / eig@40 | metric; arm_a; arm_b ... | arm_b=random@40; component=calibration EIG vs random (eig@40); mean_a=0.044; mean_b=0.051; diff=-0.007; p_holm=0.386 | ci: [-0.014, -0.001] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / pred_err / eig@20 | metric; arm_a; arm_b ... | arm_b=random@20; component=calibration EIG vs random (eig@20); mean_a=0.057; mean_b=0.066; diff=-0.009; p_holm=0.097 | ci: [-0.016, -0.003] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / width / eig@40 | metric; arm_a; arm_b ... | arm_b=random@40; component=calibration EIG vs random (eig@40); mean_a=0.473; mean_b=0.593; diff=-0.120; p_holm=0.004 | ci: [-0.132, -0.107] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / width / eig@20 | metric; arm_a; arm_b ... | arm_b=random@20; component=calibration EIG vs random (eig@20); mean_a=0.527; mean_b=0.634; diff=-0.107; p_holm=0.004 | ci: [-0.129, -0.087] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / kind_acc / eig@40 | metric; arm_a; arm_b ... | arm_b=random@40; component=calibration EIG vs random (eig@40); mean_a=0.458; mean_b=0.431; diff=0.028; p_holm=0.918 | ci: [-0.069, 0.139] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / kind_acc / eig@20 | metric; arm_a; arm_b ... | arm_b=random@20; component=calibration EIG vs random (eig@20); mean_a=0.444; mean_b=0.431; diff=0.014; p_holm=0.918 | ci: [-0.125, 0.139] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / logk_err / eig@40 | metric; arm_a; arm_b ... | arm_b=random@40; component=calibration EIG vs random (eig@40); mean_a=0.120; mean_b=0.139; diff=-0.019; p_holm=0.611 | ci: [-0.053, 0.012] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: calibration_recovery / logk_err / eig@20 | metric; arm_a; arm_b ... | arm_b=random@20; component=calibration EIG vs random (eig@20); mean_a=0.162; mean_b=0.194; diff=-0.032; p_holm=0.386 | ci: [-0.059, -0.004] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/point | metric; arm_a; arm_b ... | arm_b=narrow_wrong/point; component=correct profile vs narrow_wrong (point); mean_a=9.411; mean_b=9.007; diff=0.404; p_holm=1.000 | ci: [0.016, 0.827] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/point | metric; arm_a; arm_b ... | arm_b=sev_over/point; component=correct profile vs sev_over (point); mean_a=9.411; mean_b=8.920; diff=0.491; p_holm=0.520 | ci: [0.162, 0.860] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/cvar | metric; arm_a; arm_b ... | arm_b=narrow_wrong/cvar; component=correct profile vs narrow_wrong (cvar); mean_a=8.428; mean_b=8.729; diff=-0.301; p_holm=1.000 | ci: [-0.842, 0.230] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/cvar | metric; arm_a; arm_b ... | arm_b=sev_over/cvar; component=correct profile vs sev_over (cvar); mean_a=8.428; mean_b=7.967; diff=0.461; p_holm=1.000 | ci: [0.072, 0.875] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/worst | metric; arm_a; arm_b ... | arm_b=narrow_wrong/worst; component=correct profile vs narrow_wrong (worst); mean_a=8.019; mean_b=8.515; diff=-0.496; p_holm=1.000 | ci: [-0.966, -0.046] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/worst | metric; arm_a; arm_b ... | arm_b=sev_over/worst; component=correct profile vs sev_over (worst); mean_a=8.019; mean_b=7.364; diff=0.655; p_holm=0.520 | ci: [0.146, 1.140] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/cvar | metric; arm_a; arm_b ... | arm_b=correct/point; component=correct/cvar vs correct/point; mean_a=8.428; mean_b=9.411; diff=-0.983; p_holm=0.031 | ci: [-1.360, -0.641] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / min_de00 / correct/worst | metric; arm_a; arm_b ... | arm_b=correct/point; component=correct/worst vs correct/point; mean_a=8.019; mean_b=9.411; diff=-1.392; p_holm=0.031 | ci: [-1.898, -0.928] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/point | metric; arm_a; arm_b ... | arm_b=narrow_wrong/point; component=correct profile vs narrow_wrong (point); mean_a=0.996; mean_b=0.992; diff=0.004; p_holm=1.000 | ci: [0.000, 0.013] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/point | metric; arm_a; arm_b ... | arm_b=sev_over/point; component=correct profile vs sev_over (point); mean_a=0.996; mean_b=0.992; diff=0.004; p_holm=1.000 | ci: [0.000, 0.013] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/cvar | metric; arm_a; arm_b ... | arm_b=narrow_wrong/cvar; component=correct profile vs narrow_wrong (cvar); mean_a=0.996; mean_b=0.992; diff=0.004; p_holm=1.000 | ci: [0.000, 0.013] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/cvar | metric; arm_a; arm_b ... | arm_b=sev_over/cvar; component=correct profile vs sev_over (cvar); mean_a=0.996; mean_b=0.988; diff=0.008; p_holm=1.000 | ci: [0.000, 0.025] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/worst | metric; arm_a; arm_b ... | arm_b=narrow_wrong/worst; component=correct profile vs narrow_wrong (worst); mean_a=0.996; mean_b=0.992; diff=0.004; p_holm=1.000 | ci: [0.000, 0.013] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/worst | metric; arm_a; arm_b ... | arm_b=sev_over/worst; component=correct profile vs sev_over (worst); mean_a=0.996; mean_b=0.976; diff=0.019; p_holm=1.000 | ci: [0.000, 0.047] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/cvar | metric; arm_a; arm_b ... | arm_b=correct/point; component=correct/cvar vs correct/point; mean_a=0.996; mean_b=0.996; diff=0.000; p_holm=1.000 | ci: [0.000, 0.000] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: profile_error / success_rate / correct/worst | metric; arm_a; arm_b ... | arm_b=correct/point; component=correct/worst vs correct/point; mean_a=0.996; mean_b=0.996; diff=0.000; p_holm=1.000 | ci: [0.000, 0.000] | 10 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: metric_disagreement / disagree_rate (CAM16-UCS vs dE2000) / emissive | metric; arm_a; arm_b ... | arm_b=nan; component=nan; mean_a=0.004; mean_b=nan; diff=nan; p_holm=nan | ci: [0.002, 0.006] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: metric_disagreement / disagree_rate (CAM16-UCS vs dE2000) / mixed | metric; arm_a; arm_b ... | arm_b=nan; component=nan; mean_a=0.000; mean_b=nan; diff=nan; p_holm=nan | ci: [0.000, 0.000] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t1: metric_disagreement / disagree_rate (CAM16-UCS vs dE2000) / reflective | metric; arm_a; arm_b ... | arm_b=nan; component=nan; mean_a=0.005; mean_b=nan; diff=nan; p_holm=nan | ci: [0.003, 0.007] | 12 | CONFIRMATORY-VALID | docs/final_eval_v3/data/bench_contrasts.csv |
| 09 t2: none / global_dalt / min_de00 | baseline; metric; n ... | mean_diff=-1.270; t_p=0.003; wilcoxon_p=0.003; dz=-0.880; holm_p=0.040; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / mean_de00 | baseline; metric; n ... | mean_diff=-1.343; t_p=0.003; wilcoxon_p=0.003; dz=-0.896; holm_p=0.040; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / success_rate | baseline; metric; n ... | mean_diff=-0.266; t_p=0.001; wilcoxon_p=0.003; dz=-1.098; holm_p=0.040; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / infeasible | baseline; metric; n ... | mean_diff=0.323; t_p=0.001; wilcoxon_p=0.003; dz=1.052; holm_p=0.040; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / deviation | baseline; metric; n ... | mean_diff=-19.603; t_p=0.000; wilcoxon_p=0.000; dz=-6.281; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / naturalness | baseline; metric; n ... | mean_diff=-10.997; t_p=0.000; wilcoxon_p=0.000; dz=-6.243; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / mem_drift | baseline; metric; n ... | mean_diff=-8.867; t_p=0.000; wilcoxon_p=0.000; dz=-3.082; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: none / global_dalt / solver_ms | baseline; metric; n ... | mean_diff=-0.037; t_p=0.000; wilcoxon_p=0.000; dz=-3.733; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / min_de00 | baseline; metric; n ... | mean_diff=0.376; t_p=0.280; wilcoxon_p=0.272; dz=0.280; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / mean_de00 | baseline; metric; n ... | mean_diff=0.382; t_p=0.274; wilcoxon_p=0.279; dz=0.284; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / success_rate | baseline; metric; n ... | mean_diff=0.039; t_p=0.349; wilcoxon_p=0.374; dz=0.242; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / infeasible | baseline; metric; n ... | mean_diff=-0.027; t_p=0.586; wilcoxon_p=0.441; dz=-0.139; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / deviation | baseline; metric; n ... | mean_diff=-6.133; t_p=0.000; wilcoxon_p=0.000; dz=-1.440; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / naturalness | baseline; metric; n ... | mean_diff=-7.862; t_p=0.000; wilcoxon_p=0.000; dz=-5.109; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / mem_drift | baseline; metric; n ... | mean_diff=-7.784; t_p=0.000; wilcoxon_p=0.000; dz=-2.799; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: local_dalt / global_dalt / solver_ms | baseline; metric; n ... | mean_diff=0.215; t_p=0.000; wilcoxon_p=0.000; dz=6.157; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / min_de00 | baseline; metric; n ... | mean_diff=-0.433; t_p=0.320; wilcoxon_p=0.117; dz=-0.257; holm_p=0.933; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / mean_de00 | baseline; metric; n ... | mean_diff=-0.363; t_p=0.420; wilcoxon_p=0.144; dz=-0.207; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / success_rate | baseline; metric; n ... | mean_diff=-0.024; t_p=0.741; wilcoxon_p=0.799; dz=-0.084; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / infeasible | baseline; metric; n ... | mean_diff=-0.004; t_p=0.971; wilcoxon_p=0.722; dz=-0.009; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / deviation | baseline; metric; n ... | mean_diff=9.818; t_p=0.000; wilcoxon_p=0.000; dz=1.985; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / naturalness | baseline; metric; n ... | mean_diff=5.314; t_p=0.000; wilcoxon_p=0.000; dz=1.959; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / mem_drift | baseline; metric; n ... | mean_diff=7.574; t_p=0.000; wilcoxon_p=0.000; dz=1.404; holm_p=0.005; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: kuhn2008 / global_dalt / solver_ms | baseline; metric; n ... | mean_diff=313.017; t_p=0.000; wilcoxon_p=0.000; dz=3.602; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / min_de00 | baseline; metric; n ... | mean_diff=5.004; t_p=0.000; wilcoxon_p=0.000; dz=2.410; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / mean_de00 | baseline; metric; n ... | mean_diff=4.979; t_p=0.000; wilcoxon_p=0.000; dz=2.357; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / success_rate | baseline; metric; n ... | mean_diff=0.716; t_p=0.000; wilcoxon_p=0.000; dz=2.990; holm_p=0.007; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / infeasible | baseline; metric; n ... | mean_diff=-0.949; t_p=0.000; wilcoxon_p=0.000; dz=-2.254; holm_p=0.007; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / deviation | baseline; metric; n ... | mean_diff=-12.681; t_p=0.000; wilcoxon_p=0.000; dz=-3.876; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / naturalness | baseline; metric; n ... | mean_diff=-9.465; t_p=0.000; wilcoxon_p=0.000; dz=-5.281; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / mem_drift | baseline; metric; n ... | mean_diff=-8.519; t_p=0.000; wilcoxon_p=0.000; dz=-2.960; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: cd / global_dalt / solver_ms | baseline; metric; n ... | mean_diff=309.574; t_p=0.000; wilcoxon_p=0.000; dz=3.636; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / min_de00 | baseline; metric; n ... | mean_diff=5.417; t_p=0.000; wilcoxon_p=0.000; dz=2.634; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / mean_de00 | baseline; metric; n ... | mean_diff=5.508; t_p=0.000; wilcoxon_p=0.000; dz=2.632; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / success_rate | baseline; metric; n ... | mean_diff=0.717; t_p=0.000; wilcoxon_p=0.000; dz=2.925; holm_p=0.007; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / infeasible | baseline; metric; n ... | mean_diff=-0.952; t_p=0.000; wilcoxon_p=0.000; dz=-2.192; holm_p=0.007; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / deviation | baseline; metric; n ... | mean_diff=-13.181; t_p=0.000; wilcoxon_p=0.000; dz=-3.708; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / naturalness | baseline; metric; n ... | mean_diff=-8.661; t_p=0.000; wilcoxon_p=0.000; dz=-5.062; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / mem_drift | baseline; metric; n ... | mean_diff=-7.841; t_p=0.000; wilcoxon_p=0.000; dz=-2.688; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t2: de / global_dalt / solver_ms | baseline; metric; n ... | mean_diff=1265.257; t_p=0.000; wilcoxon_p=0.000; dz=4.484; holm_p=0.001; sig_holm_0.05=True | NOT FOUND | 16 | EXPLORATORY | paired_holm_solver_compare.csv |
| 09 t3: f0.15 / wsuccess / dp | metric; solver; vs ... | vs=greedy; mean_solver=0.904; mean_vs=0.911; diff=-0.007; wilcoxon_p=0.500; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / wsuccess / dp | metric; solver; vs ... | vs=uniform; mean_solver=0.904; mean_vs=0.051; diff=0.852; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / wsuccess / dp | metric; solver; vs ... | vs=round_robin; mean_solver=0.904; mean_vs=0.418; diff=0.485; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / wsuccess / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=0.907; mean_vs=0.911; diff=-0.004; wilcoxon_p=1.000; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / wsuccess / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=0.907; mean_vs=0.051; diff=0.856; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / wsuccess / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=0.907; mean_vs=0.418; diff=0.489; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / dp | metric; solver; vs ... | vs=greedy; mean_solver=6.446; mean_vs=6.690; diff=-0.243; wilcoxon_p=0.625; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / dp | metric; solver; vs ... | vs=uniform; mean_solver=6.446; mean_vs=1.072; diff=5.374; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / dp | metric; solver; vs ... | vs=round_robin; mean_solver=6.446; mean_vs=2.107; diff=4.339; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=6.686; mean_vs=6.690; diff=-0.004; wilcoxon_p=1.000; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=6.686; mean_vs=1.072; diff=5.614; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.15 / min_de00 / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=6.686; mean_vs=2.107; diff=4.579; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / dp | metric; solver; vs ... | vs=greedy; mean_solver=0.933; mean_vs=0.952; diff=-0.019; wilcoxon_p=0.125; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / dp | metric; solver; vs ... | vs=uniform; mean_solver=0.933; mean_vs=0.954; diff=-0.021; wilcoxon_p=0.094; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / dp | metric; solver; vs ... | vs=round_robin; mean_solver=0.933; mean_vs=0.571; diff=0.362; wilcoxon_p=0.016; holm_p=0.375 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=0.934; mean_vs=0.952; diff=-0.019; wilcoxon_p=0.125; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=0.934; mean_vs=0.954; diff=-0.020; wilcoxon_p=0.094; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / wsuccess / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=0.934; mean_vs=0.571; diff=0.362; wilcoxon_p=0.016; holm_p=0.375 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / dp | metric; solver; vs ... | vs=greedy; mean_solver=7.602; mean_vs=7.847; diff=-0.245; wilcoxon_p=0.109; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / dp | metric; solver; vs ... | vs=uniform; mean_solver=7.602; mean_vs=7.866; diff=-0.264; wilcoxon_p=0.055; holm_p=0.984 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / dp | metric; solver; vs ... | vs=round_robin; mean_solver=7.602; mean_vs=2.439; diff=5.163; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=7.611; mean_vs=7.847; diff=-0.236; wilcoxon_p=0.109; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=7.611; mean_vs=7.866; diff=-0.255; wilcoxon_p=0.055; holm_p=0.984 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.3 / min_de00 / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=7.611; mean_vs=2.439; diff=5.172; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / dp | metric; solver; vs ... | vs=greedy; mean_solver=0.942; mean_vs=0.952; diff=-0.011; wilcoxon_p=0.125; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / dp | metric; solver; vs ... | vs=uniform; mean_solver=0.942; mean_vs=0.964; diff=-0.022; wilcoxon_p=0.031; holm_p=0.688 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / dp | metric; solver; vs ... | vs=round_robin; mean_solver=0.942; mean_vs=0.835; diff=0.106; wilcoxon_p=0.031; holm_p=0.688 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=0.942; mean_vs=0.952; diff=-0.011; wilcoxon_p=0.125; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=0.942; mean_vs=0.964; diff=-0.022; wilcoxon_p=0.031; holm_p=0.688 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / wsuccess / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=0.942; mean_vs=0.835; diff=0.106; wilcoxon_p=0.031; holm_p=0.688 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / dp | metric; solver; vs ... | vs=greedy; mean_solver=7.669; mean_vs=7.852; diff=-0.183; wilcoxon_p=0.156; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / dp | metric; solver; vs ... | vs=uniform; mean_solver=7.669; mean_vs=7.501; diff=0.168; wilcoxon_p=0.945; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / dp | metric; solver; vs ... | vs=round_robin; mean_solver=7.669; mean_vs=4.427; diff=3.242; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / lagrangian | metric; solver; vs ... | vs=greedy; mean_solver=7.669; mean_vs=7.852; diff=-0.183; wilcoxon_p=0.156; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / lagrangian | metric; solver; vs ... | vs=uniform; mean_solver=7.669; mean_vs=7.501; diff=0.168; wilcoxon_p=0.945; holm_p=1.000 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t3: f0.6 / min_de00 / lagrangian | metric; solver; vs ... | vs=round_robin; mean_solver=7.669; mean_vs=4.427; diff=3.242; wilcoxon_p=0.008; holm_p=0.281 | NOT FOUND | 8 | EXPLORATORY | k4_equal_budget_holm.csv |
| 09 t4: static/noshift / static/shift / late | baseline; metric; n ... | mean_diff=0.170; t_p=0.000; wilcoxon_p=0.000; dz=57.138; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: static/noshift / static/shift / early | baseline; metric; n ... | mean_diff=0.171; t_p=0.000; wilcoxon_p=0.000; dz=30.869; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: static/noshift / static/shift / overall | baseline; metric; n ... | mean_diff=0.170; t_p=0.000; wilcoxon_p=0.000; dz=64.337; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/noshift / static/shift / late | baseline; metric; n ... | mean_diff=0.169; t_p=0.000; wilcoxon_p=0.000; dz=48.518; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/noshift / static/shift / early | baseline; metric; n ... | mean_diff=0.163; t_p=0.000; wilcoxon_p=0.000; dz=29.471; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/noshift / static/shift / overall | baseline; metric; n ... | mean_diff=0.167; t_p=0.000; wilcoxon_p=0.000; dz=57.654; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/shift / static/shift / late | baseline; metric; n ... | mean_diff=0.138; t_p=0.000; wilcoxon_p=0.000; dz=33.150; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/shift / static/shift / early | baseline; metric; n ... | mean_diff=0.119; t_p=0.000; wilcoxon_p=0.000; dz=24.854; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t4: bandit/shift / static/shift / overall | baseline; metric; n ... | mean_diff=0.131; t_p=0.000; wilcoxon_p=0.000; dz=43.506; holm_p=0.000; sig_holm_0.05=True | NOT FOUND | 16 | see caption | paired_holm_allocator_bandit.csv |
| 09 t5: uncorrected / none / flicker | baseline; metric; n ... | mean_diff=-38.021; t_p=0.000; wilcoxon_p=0.000; dz=-1.819; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / flicker_excess | baseline; metric; n ... | mean_diff=-38.021; t_p=0.000; wilcoxon_p=0.000; dz=-1.819; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / flicker_quiet | baseline; metric; n ... | mean_diff=-13.797; t_p=0.000; wilcoxon_p=0.000; dz=-1.524; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-13.797; t_p=0.000; wilcoxon_p=0.000; dz=-1.524; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / latency_frames | baseline; metric; n ... | mean_diff=19.049; t_p=0.000; wilcoxon_p=0.001; dz=14.802; holm_p=0.030; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / latency_ms | baseline; metric; n ... | mean_diff=634.971; t_p=0.000; wilcoxon_p=0.001; dz=14.802; holm_p=0.030; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / unresolved | baseline; metric; n ... | mean_diff=0.955; t_p=0.000; wilcoxon_p=0.001; dz=11.768; holm_p=0.025; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-5.071; t_p=0.000; wilcoxon_p=0.000; dz=-4.241; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / crit_success | baseline; metric; n ... | mean_diff=-0.950; t_p=0.000; wilcoxon_p=0.001; dz=-16.371; holm_p=0.031; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / crit_success_final | baseline; metric; n ... | mean_diff=-0.938; t_p=0.000; wilcoxon_p=0.001; dz=-11.893; holm_p=0.031; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / solves_per_frame | baseline; metric; n ... | mean_diff=-1.000; t_p=0.000; wilcoxon_p=0.000; dz=nan; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: uncorrected / none / cue_changes | baseline; metric; n ... | mean_diff=-1.929; t_p=0.220; wilcoxon_p=0.102; dz=-0.345; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / flicker | baseline; metric; n ... | mean_diff=-28.699; t_p=0.000; wilcoxon_p=0.000; dz=-1.522; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / flicker_excess | baseline; metric; n ... | mean_diff=-28.699; t_p=0.000; wilcoxon_p=0.000; dz=-1.522; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / flicker_quiet | baseline; metric; n ... | mean_diff=-11.246; t_p=0.000; wilcoxon_p=0.000; dz=-1.461; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-11.246; t_p=0.000; wilcoxon_p=0.000; dz=-1.461; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / latency_frames | baseline; metric; n ... | mean_diff=6.458; t_p=0.000; wilcoxon_p=0.000; dz=2.511; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / latency_ms | baseline; metric; n ... | mean_diff=215.269; t_p=0.000; wilcoxon_p=0.000; dz=2.511; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / unresolved | baseline; metric; n ... | mean_diff=0.039; t_p=0.048; wilcoxon_p=0.066; dz=0.583; holm_p=0.787; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-2.728; t_p=0.000; wilcoxon_p=0.000; dz=-3.039; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / crit_success | baseline; metric; n ... | mean_diff=-0.319; t_p=0.000; wilcoxon_p=0.001; dz=-2.490; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: ema / none / crit_success_final | baseline; metric; n ... | mean_diff=-0.077; t_p=0.017; wilcoxon_p=0.018; dz=-0.727; holm_p=0.341; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / flicker | baseline; metric; n ... | mean_diff=-14.573; t_p=0.000; wilcoxon_p=0.000; dz=-1.459; holm_p=0.016; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / flicker_excess | baseline; metric; n ... | mean_diff=-14.573; t_p=0.000; wilcoxon_p=0.000; dz=-1.459; holm_p=0.016; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / flicker_quiet | baseline; metric; n ... | mean_diff=-6.168; t_p=0.000; wilcoxon_p=0.001; dz=-1.549; holm_p=0.025; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-6.168; t_p=0.000; wilcoxon_p=0.001; dz=-1.549; holm_p=0.025; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / latency_frames | baseline; metric; n ... | mean_diff=0.721; t_p=0.001; wilcoxon_p=0.017; dz=1.126; holm_p=0.332; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / latency_ms | baseline; metric; n ... | mean_diff=24.049; t_p=0.001; wilcoxon_p=0.018; dz=1.126; holm_p=0.341; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / crit_min_de00 | baseline; metric; n ... | mean_diff=0.184; t_p=0.429; wilcoxon_p=0.761; dz=0.218; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / crit_success | baseline; metric; n ... | mean_diff=-0.036; t_p=0.001; wilcoxon_p=0.023; dz=-1.126; holm_p=0.341; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / crit_success_final | baseline; metric; n ... | mean_diff=0.010; t_p=0.336; wilcoxon_p=0.317; dz=0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: hysteresis / none / cue_changes | baseline; metric; n ... | mean_diff=-1.143; t_p=0.336; wilcoxon_p=0.317; dz=-0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / flicker | baseline; metric; n ... | mean_diff=-15.193; t_p=0.002; wilcoxon_p=0.001; dz=-1.002; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / flicker_excess | baseline; metric; n ... | mean_diff=-15.193; t_p=0.002; wilcoxon_p=0.001; dz=-1.002; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / flicker_quiet | baseline; metric; n ... | mean_diff=-6.848; t_p=0.001; wilcoxon_p=0.000; dz=-1.160; holm_p=0.011; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-6.848; t_p=0.001; wilcoxon_p=0.000; dz=-1.160; holm_p=0.011; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / latency_frames | baseline; metric; n ... | mean_diff=2.860; t_p=0.000; wilcoxon_p=0.001; dz=2.295; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / latency_ms | baseline; metric; n ... | mean_diff=95.318; t_p=0.000; wilcoxon_p=0.001; dz=2.295; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / unresolved | baseline; metric; n ... | mean_diff=0.010; t_p=0.336; wilcoxon_p=0.317; dz=0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-1.184; t_p=0.000; wilcoxon_p=0.000; dz=-1.999; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / crit_success | baseline; metric; n ... | mean_diff=-0.152; t_p=0.000; wilcoxon_p=0.000; dz=-2.908; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / crit_success_final | baseline; metric; n ... | mean_diff=-0.007; t_p=0.189; wilcoxon_p=0.180; dz=-0.370; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: slew / none / clamped_per_frame | baseline; metric; n ... | mean_diff=1.066; t_p=0.000; wilcoxon_p=0.001; dz=2.296; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / flicker | baseline; metric; n ... | mean_diff=-25.820; t_p=0.000; wilcoxon_p=0.000; dz=-1.473; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / flicker_excess | baseline; metric; n ... | mean_diff=-25.820; t_p=0.000; wilcoxon_p=0.000; dz=-1.473; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / flicker_quiet | baseline; metric; n ... | mean_diff=-11.931; t_p=0.000; wilcoxon_p=0.000; dz=-1.381; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-11.931; t_p=0.000; wilcoxon_p=0.000; dz=-1.381; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / latency_frames | baseline; metric; n ... | mean_diff=0.681; t_p=0.002; wilcoxon_p=0.018; dz=1.064; holm_p=0.341; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / latency_ms | baseline; metric; n ... | mean_diff=22.689; t_p=0.002; wilcoxon_p=0.018; dz=1.064; holm_p=0.341; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-0.276; t_p=0.000; wilcoxon_p=0.000; dz=-1.597; holm_p=0.016; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / crit_success | baseline; metric; n ... | mean_diff=-0.044; t_p=0.000; wilcoxon_p=0.001; dz=-2.832; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / crit_success_final | baseline; metric; n ... | mean_diff=-0.001; t_p=0.336; wilcoxon_p=0.317; dz=-0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / solves_per_frame | baseline; metric; n ... | mean_diff=-0.705; t_p=0.000; wilcoxon_p=0.001; dz=-15.452; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: event_driven / none / cue_changes | baseline; metric; n ... | mean_diff=-1.143; t_p=0.336; wilcoxon_p=0.317; dz=-0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / flicker | baseline; metric; n ... | mean_diff=-33.973; t_p=0.000; wilcoxon_p=0.000; dz=-1.666; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / flicker_excess | baseline; metric; n ... | mean_diff=-33.973; t_p=0.000; wilcoxon_p=0.000; dz=-1.666; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / flicker_quiet | baseline; metric; n ... | mean_diff=-13.544; t_p=0.000; wilcoxon_p=0.000; dz=-1.504; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-13.544; t_p=0.000; wilcoxon_p=0.000; dz=-1.504; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / latency_frames | baseline; metric; n ... | mean_diff=5.743; t_p=0.000; wilcoxon_p=0.000; dz=1.968; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / latency_ms | baseline; metric; n ... | mean_diff=191.435; t_p=0.000; wilcoxon_p=0.000; dz=1.968; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / unresolved | baseline; metric; n ... | mean_diff=0.057; t_p=0.028; wilcoxon_p=0.042; dz=0.661; holm_p=0.548; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-2.604; t_p=0.000; wilcoxon_p=0.000; dz=-2.646; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / crit_success | baseline; metric; n ... | mean_diff=-0.284; t_p=0.000; wilcoxon_p=0.000; dz=-1.997; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / crit_success_final | baseline; metric; n ... | mean_diff=-0.064; t_p=0.036; wilcoxon_p=0.028; dz=-0.625; holm_p=0.388; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / solves_per_frame | baseline; metric; n ... | mean_diff=-0.905; t_p=0.000; wilcoxon_p=0.001; dz=-129.045; holm_p=0.031; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / clamped_per_frame | baseline; metric; n ... | mean_diff=0.026; t_p=0.049; wilcoxon_p=0.011; dz=0.580; holm_p=0.238; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: combined / none / cue_changes | baseline; metric; n ... | mean_diff=-1.143; t_p=0.336; wilcoxon_p=0.317; dz=-0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / flicker | baseline; metric; n ... | mean_diff=-32.173; t_p=0.000; wilcoxon_p=0.000; dz=-1.615; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / flicker_excess | baseline; metric; n ... | mean_diff=-32.173; t_p=0.000; wilcoxon_p=0.000; dz=-1.615; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / flicker_quiet | baseline; metric; n ... | mean_diff=-13.629; t_p=0.000; wilcoxon_p=0.000; dz=-1.502; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / flicker_quiet_excess | baseline; metric; n ... | mean_diff=-13.629; t_p=0.000; wilcoxon_p=0.000; dz=-1.502; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / latency_frames | baseline; metric; n ... | mean_diff=2.571; t_p=0.000; wilcoxon_p=0.001; dz=2.045; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / latency_ms | baseline; metric; n ... | mean_diff=85.683; t_p=0.000; wilcoxon_p=0.001; dz=2.045; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / crit_min_de00 | baseline; metric; n ... | mean_diff=-1.040; t_p=0.000; wilcoxon_p=0.000; dz=-1.578; holm_p=0.010; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / crit_success | baseline; metric; n ... | mean_diff=-0.131; t_p=0.000; wilcoxon_p=0.001; dz=-2.060; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / crit_success_final | baseline; metric; n ... | mean_diff=0.007; t_p=0.487; wilcoxon_p=0.655; dz=0.191; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / solves_per_frame | baseline; metric; n ... | mean_diff=-0.905; t_p=0.000; wilcoxon_p=0.001; dz=-129.045; holm_p=0.031; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / clamped_per_frame | baseline; metric; n ... | mean_diff=0.422; t_p=0.000; wilcoxon_p=0.001; dz=2.465; holm_p=0.032; sig_holm_0.05=True | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t5: no_ema / none / cue_changes | baseline; metric; n ... | mean_diff=-1.143; t_p=0.336; wilcoxon_p=0.317; dz=-0.267; holm_p=1.000; sig_holm_0.05=False | NOT FOUND | 14 | CONFIRMATORY-VALID | paired_holm_stability_ablation.csv |
| 09 t6: B1 | Rcc; kendall; ssim ... | Rcc=0.676; kendall=0.439; ssim=0.967; tier1=0.000; composite=0.259; B1_minus_Rcc=nan; B1_minus_composite=nan | Rcc: [nan, nan]; composite: [nan, nan] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B1_no_cboost | Rcc; kendall; ssim ... | Rcc=0.640; kendall=0.436; ssim=0.970; tier1=0.000; composite=0.266; B1_minus_Rcc=0.036; B1_minus_composite=-0.007 | Rcc: [0.001, 0.089]; composite: [-0.042, 0.021] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B1_no_displacement_cost | Rcc; kendall; ssim ... | Rcc=0.847; kendall=0.292; ssim=0.934; tier1=0.000; composite=0.050; B1_minus_Rcc=-0.172; B1_minus_composite=0.209 | Rcc: [-0.264, -0.109]; composite: [0.139, 0.291] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B1_single_pass | Rcc; kendall; ssim ... | Rcc=0.663; kendall=0.421; ssim=0.965; tier1=0.000; composite=0.245; B1_minus_Rcc=0.013; B1_minus_composite=0.014 | Rcc: [-0.022, 0.047]; composite: [-0.031, 0.050] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B1_coarse_grid | Rcc; kendall; ssim ... | Rcc=0.385; kendall=0.383; ssim=0.965; tier1=0.000; composite=0.173; B1_minus_Rcc=0.290; B1_minus_composite=0.086 | Rcc: [0.220, 0.357]; composite: [0.035, 0.147] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: RS_tm | Rcc; kendall; ssim ... | Rcc=0.546; kendall=0.339; ssim=0.950; tier1=0.000; composite=0.137; B1_minus_Rcc=0.129; B1_minus_composite=0.122 | Rcc: [0.035, 0.205]; composite: [0.057, 0.183] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B3 | Rcc; kendall; ssim ... | Rcc=0.820; kendall=0.532; ssim=0.960; tier1=0.000; composite=0.460; B1_minus_Rcc=-0.144; B1_minus_composite=-0.201 | Rcc: [-0.259, -0.036]; composite: [-0.393, 0.015] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t6: B6 | Rcc; kendall; ssim ... | Rcc=0.848; kendall=0.548; ssim=0.971; tier1=0.000; composite=0.568; B1_minus_Rcc=-0.173; B1_minus_composite=-0.309 | Rcc: [-0.319, -0.037]; composite: [-0.393, -0.225] | NOT FOUND | EXPLORATORY-RESCORED | rescored/v32root/data/conf32/R6_ablation_PD.csv |
| 09 t7: B1 | Rcc; kendall; ssim ... | Rcc=0.954; kendall=0.552; ssim=0.972; tier1=0.000; composite=0.483; B1_minus_Rcc=nan; B1_minus_composite=nan | Rcc: [nan, nan]; composite: [nan, nan] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B1_no_cboost | Rcc; kendall; ssim ... | Rcc=0.946; kendall=0.543; ssim=0.970; tier1=0.000; composite=0.471; B1_minus_Rcc=0.007; B1_minus_composite=0.011 | Rcc: [0.000, 0.033]; composite: [-0.056, 0.062] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B1_no_displacement_cost | Rcc; kendall; ssim ... | Rcc=0.967; kendall=0.369; ssim=0.945; tier1=0.000; composite=0.184; B1_minus_Rcc=-0.014; B1_minus_composite=0.299 | Rcc: [-0.062, 0.000]; composite: [0.083, 0.548] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B1_single_pass | Rcc; kendall; ssim ... | Rcc=0.954; kendall=0.544; ssim=0.965; tier1=0.000; composite=0.471; B1_minus_Rcc=0.000; B1_minus_composite=0.011 | Rcc: [0.000, 0.000]; composite: [-0.083, 0.065] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B1_coarse_grid | Rcc; kendall; ssim ... | Rcc=0.907; kendall=0.525; ssim=0.968; tier1=0.000; composite=0.437; B1_minus_Rcc=0.046; B1_minus_composite=0.046 | Rcc: [0.000, 0.176]; composite: [-0.118, 0.190] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: RS_tm | Rcc; kendall; ssim ... | Rcc=0.661; kendall=0.365; ssim=0.957; tier1=0.000; composite=0.149; B1_minus_Rcc=0.293; B1_minus_composite=0.333 | Rcc: [0.104, 0.485]; composite: [0.146, 0.525] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B3 | Rcc; kendall; ssim ... | Rcc=0.872; kendall=0.532; ssim=0.963; tier1=0.000; composite=0.471; B1_minus_Rcc=0.082; B1_minus_composite=0.011 | Rcc: [-0.068, 0.254]; composite: [-0.250, 0.373] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t7: B6 | Rcc; kendall; ssim ... | Rcc=0.930; kendall=0.649; ssim=0.981; tier1=0.000; composite=0.701; B1_minus_Rcc=0.023; B1_minus_composite=-0.218 | Rcc: [-0.118, 0.124]; composite: [-0.368, -0.067] | NOT FOUND | CONFIRMATORY-ON-MISALIGNED-MASKS (OLD, superseded) | v3_2/data/conf32/R6_ablation_PD.csv |
| 09 t8: B1_no_cboost / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.876; mean_b=0.870; diff=0.005; p_holm=1.000; scenes_agree=3; effect_arm_minus_full=0.005 | ci: [0.001, 0.009] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_displacement_cost / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.895; mean_b=0.870; diff=0.025; p_holm=0.036; scenes_agree=6; effect_arm_minus_full=0.025 | ci: [0.012, 0.054] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_single_pass / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.871; mean_b=0.870; diff=0.001; p_holm=1.000; scenes_agree=4; effect_arm_minus_full=0.001 | ci: [-0.004, 0.006] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_coarse_grid / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.883; mean_b=0.870; diff=0.013; p_holm=1.000; scenes_agree=4; effect_arm_minus_full=0.013 | ci: [-0.006, 0.046] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_kind / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.905; mean_b=0.870; diff=0.035; p_holm=0.310; scenes_agree=5; effect_arm_minus_full=0.035 | ci: [0.017, 0.049] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_blind / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.886; mean_b=0.870; diff=0.015; p_holm=1.000; scenes_agree=4; effect_arm_minus_full=0.015 | ci: [-0.054, 0.090] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_preset / B1 / R_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.860; mean_b=0.870; diff=-0.010; p_holm=0.781; scenes_agree=4; effect_arm_minus_full=-0.010 | ci: [-0.024, -0.002] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_cboost / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.957; mean_b=0.957; diff=0.000; p_holm=1.000; scenes_agree=6; effect_arm_minus_full=0.000 | ci: [0.000, 0.000] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_displacement_cost / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.964; mean_b=0.957; diff=0.008; p_holm=1.000; scenes_agree=3; effect_arm_minus_full=0.008 | ci: [0.002, 0.013] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_single_pass / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.955; mean_b=0.957; diff=-0.002; p_holm=1.000; scenes_agree=2; effect_arm_minus_full=-0.002 | ci: [-0.005, 0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_coarse_grid / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.955; mean_b=0.957; diff=-0.001; p_holm=1.000; scenes_agree=3; effect_arm_minus_full=-0.001 | ci: [-0.019, 0.018] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_kind / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.951; mean_b=0.957; diff=-0.006; p_holm=1.000; scenes_agree=3; effect_arm_minus_full=-0.006 | ci: [-0.011, 0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_blind / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.914; mean_b=0.957; diff=-0.043; p_holm=0.027; scenes_agree=4; effect_arm_minus_full=-0.043 | ci: [-0.080, 0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_preset / B1 / R_S_BRE | cond_b; metric; n ... | n_scenes=6; mean_a=0.954; mean_b=0.957; diff=-0.003; p_holm=1.000; scenes_agree=2; effect_arm_minus_full=-0.003 | ci: [-0.009, 0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_cboost / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.862; mean_b=0.861; diff=0.000; p_holm=0.693; scenes_agree=3; effect_arm_minus_full=0.000 | ci: [-0.003, 0.006] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_displacement_cost / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.838; mean_b=0.861; diff=-0.023; p_holm=0.000; scenes_agree=5; effect_arm_minus_full=-0.023 | ci: [-0.036, -0.005] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_single_pass / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.855; mean_b=0.861; diff=-0.007; p_holm=0.000; scenes_agree=5; effect_arm_minus_full=-0.007 | ci: [-0.010, -0.004] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_coarse_grid / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.855; mean_b=0.861; diff=-0.007; p_holm=0.006; scenes_agree=3; effect_arm_minus_full=-0.007 | ci: [-0.018, 0.010] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_kind / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.872; mean_b=0.861; diff=0.010; p_holm=0.564; scenes_agree=4; effect_arm_minus_full=0.010 | ci: [-0.002, 0.020] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_blind / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.860; mean_b=0.861; diff=-0.001; p_holm=0.564; scenes_agree=2; effect_arm_minus_full=-0.001 | ci: [-0.029, 0.029] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_preset / B1 / J_all | cond_b; metric; n ... | n_scenes=6; mean_a=0.858; mean_b=0.861; diff=-0.003; p_holm=0.261; scenes_agree=4; effect_arm_minus_full=-0.003 | ci: [-0.006, -0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_cboost / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.563; mean_b=0.570; diff=-0.007; p_holm=1.000; scenes_agree=3; effect_arm_minus_full=-0.007 | ci: [-0.026, 0.019] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_displacement_cost / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.433; mean_b=0.570; diff=-0.137; p_holm=0.000; scenes_agree=6; effect_arm_minus_full=-0.137 | ci: [-0.202, -0.064] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_single_pass / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.537; mean_b=0.570; diff=-0.033; p_holm=0.000; scenes_agree=5; effect_arm_minus_full=-0.033 | ci: [-0.043, -0.022] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_coarse_grid / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.521; mean_b=0.570; diff=-0.049; p_holm=0.002; scenes_agree=5; effect_arm_minus_full=-0.049 | ci: [-0.107, 0.038] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_kind / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.567; mean_b=0.570; diff=-0.003; p_holm=1.000; scenes_agree=2; effect_arm_minus_full=-0.003 | ci: [-0.047, 0.040] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_blind / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.549; mean_b=0.570; diff=-0.021; p_holm=0.228; scenes_agree=4; effect_arm_minus_full=-0.021 | ci: [-0.065, 0.037] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_preset / B1 / kendall_sub | cond_b; metric; n ... | n_scenes=6; mean_a=0.572; mean_b=0.570; diff=0.002; p_holm=0.911; scenes_agree=2; effect_arm_minus_full=0.002 | ci: [-0.009, 0.017] | 147 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_cboost / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.982; mean_b=0.982; diff=-0.000; p_holm=1.000; scenes_agree=1; effect_arm_minus_full=-0.000 | ci: [-0.001, 0.000] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_no_displacement_cost / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.964; mean_b=0.982; diff=-0.019; p_holm=0.000; scenes_agree=6; effect_arm_minus_full=-0.019 | ci: [-0.025, -0.012] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_single_pass / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.978; mean_b=0.982; diff=-0.004; p_holm=0.000; scenes_agree=5; effect_arm_minus_full=-0.004 | ci: [-0.007, -0.000] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_coarse_grid / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.977; mean_b=0.982; diff=-0.005; p_holm=0.000; scenes_agree=6; effect_arm_minus_full=-0.005 | ci: [-0.009, -0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_kind / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.979; mean_b=0.982; diff=-0.003; p_holm=0.000; scenes_agree=6; effect_arm_minus_full=-0.003 | ci: [-0.003, -0.002] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_generic_blind / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.978; mean_b=0.982; diff=-0.004; p_holm=0.000; scenes_agree=6; effect_arm_minus_full=-0.004 | ci: [-0.006, -0.001] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t8: B1_preset / B1 / F | cond_b; metric; n ... | n_scenes=6; mean_a=0.981; mean_b=0.982; diff=-0.001; p_holm=1.000; scenes_agree=5; effect_arm_minus_full=-0.001 | ci: [-0.002, -0.000] | 156 | see caption | docs/final_eval_v3/data/conf_ablation_B1.csv |
| 09 t9: RS / B1 / R_all | cond_b; metric; n ... | mean_a=0.891; mean_b=0.870; diff=0.021; p_holm=0.119; scenes_agree=5 | ci: [0.002, 0.055] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B3 / B1 / R_all | cond_b; metric; n ... | mean_a=0.806; mean_b=0.870; diff=-0.064; p_holm=0.000; scenes_agree=6 | ci: [-0.098, -0.032] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B6 / B1 / R_all | cond_b; metric; n ... | mean_a=0.839; mean_b=0.870; diff=-0.031; p_holm=0.096; scenes_agree=5 | ci: [-0.064, 0.003] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_cam16 / B1 / R_all | cond_b; metric; n ... | mean_a=0.544; mean_b=0.870; diff=-0.326; p_holm=0.000; scenes_agree=5 | ci: [-0.410, -0.233] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_de76 / B1 / R_all | cond_b; metric; n ... | mean_a=0.471; mean_b=0.870; diff=-0.399; p_holm=0.000; scenes_agree=6 | ci: [-0.583, -0.251] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_BRE / B1 / R_all | cond_b; metric; n ... | mean_a=0.856; mean_b=0.870; diff=-0.015; p_holm=0.866; scenes_agree=4 | ci: [-0.039, 0.018] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_VIE / B1 / R_all | cond_b; metric; n ... | mean_a=0.902; mean_b=0.977; diff=-0.075; p_holm=0.025; scenes_agree=3 | ci: [-0.163, 0.007] | 102 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_wrong_observer / B1 / R_all | cond_b; metric; n ... | mean_a=0.827; mean_b=0.870; diff=-0.044; p_holm=0.177; scenes_agree=5 | ci: [-0.088, 0.000] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: HUEROT / B1 / R_all | cond_b; metric; n ... | mean_a=0.356; mean_b=0.870; diff=-0.515; p_holm=0.000; scenes_agree=6 | ci: [-0.675, -0.418] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10 / B1 / R_all | cond_b; metric; n ... | mean_a=0.437; mean_b=0.870; diff=-0.434; p_holm=0.000; scenes_agree=6 | ci: [-0.544, -0.336] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10_nocont / B1 / R_all | cond_b; metric; n ... | mean_a=0.437; mean_b=0.870; diff=-0.433; p_holm=0.000; scenes_agree=6 | ci: [-0.540, -0.338] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: RS / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.965; mean_b=0.957; diff=0.008; p_holm=0.564; scenes_agree=3 | ci: [-0.002, 0.028] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B3 / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.913; mean_b=0.957; diff=-0.044; p_holm=0.002; scenes_agree=5 | ci: [-0.084, -0.006] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B6 / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.944; mean_b=0.957; diff=-0.013; p_holm=0.564; scenes_agree=4 | ci: [-0.040, 0.011] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_cam16 / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.723; mean_b=0.957; diff=-0.234; p_holm=0.000; scenes_agree=5 | ci: [-0.324, -0.140] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_de76 / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.614; mean_b=0.957; diff=-0.343; p_holm=0.000; scenes_agree=6 | ci: [-0.510, -0.216] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_BRE / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.993; mean_b=0.957; diff=0.036; p_holm=0.001; scenes_agree=6 | ci: [0.029, 0.047] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_VIE / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.954; mean_b=0.979; diff=-0.025; p_holm=0.564; scenes_agree=2 | ci: [-0.095, 0.023] | 102 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_wrong_observer / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.884; mean_b=0.957; diff=-0.073; p_holm=0.001; scenes_agree=5 | ci: [-0.115, -0.040] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: HUEROT / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.407; mean_b=0.957; diff=-0.550; p_holm=0.000; scenes_agree=6 | ci: [-0.713, -0.455] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10 / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.448; mean_b=0.957; diff=-0.509; p_holm=0.000; scenes_agree=6 | ci: [-0.606, -0.433] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10_nocont / B1 / R_S_BRE | cond_b; metric; n ... | mean_a=0.448; mean_b=0.957; diff=-0.509; p_holm=0.000; scenes_agree=6 | ci: [-0.602, -0.436] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: RS / B1 / J_all | cond_b; metric; n ... | mean_a=0.839; mean_b=0.861; diff=-0.022; p_holm=0.000; scenes_agree=5 | ci: [-0.031, -0.008] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B3 / B1 / J_all | cond_b; metric; n ... | mean_a=0.830; mean_b=0.861; diff=-0.032; p_holm=0.000; scenes_agree=6 | ci: [-0.041, -0.019] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B6 / B1 / J_all | cond_b; metric; n ... | mean_a=0.863; mean_b=0.861; diff=0.002; p_holm=0.324; scenes_agree=5 | ci: [-0.018, 0.014] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_cam16 / B1 / J_all | cond_b; metric; n ... | mean_a=0.759; mean_b=0.861; diff=-0.102; p_holm=0.000; scenes_agree=6 | ci: [-0.138, -0.068] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_de76 / B1 / J_all | cond_b; metric; n ... | mean_a=0.742; mean_b=0.861; diff=-0.119; p_holm=0.000; scenes_agree=6 | ci: [-0.181, -0.068] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_BRE / B1 / J_all | cond_b; metric; n ... | mean_a=0.854; mean_b=0.861; diff=-0.008; p_holm=0.978; scenes_agree=3 | ci: [-0.017, 0.005] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_VIE / B1 / J_all | cond_b; metric; n ... | mean_a=0.877; mean_b=0.899; diff=-0.022; p_holm=0.368; scenes_agree=4 | ci: [-0.047, 0.004] | 102 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_wrong_observer / B1 / J_all | cond_b; metric; n ... | mean_a=0.845; mean_b=0.861; diff=-0.017; p_holm=0.298; scenes_agree=5 | ci: [-0.029, -0.005] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: HUEROT / B1 / J_all | cond_b; metric; n ... | mean_a=0.614; mean_b=0.861; diff=-0.247; p_holm=0.000; scenes_agree=6 | ci: [-0.300, -0.219] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10 / B1 / J_all | cond_b; metric; n ... | mean_a=0.646; mean_b=0.861; diff=-0.216; p_holm=0.000; scenes_agree=6 | ci: [-0.248, -0.188] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10_nocont / B1 / J_all | cond_b; metric; n ... | mean_a=0.649; mean_b=0.861; diff=-0.212; p_holm=0.000; scenes_agree=6 | ci: [-0.243, -0.185] | 156 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: RS / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=17.593; mean_b=15.848; diff=1.745; p_holm=0.000; scenes_agree=6 | ci: [1.240, 2.404] | 150 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B3 / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=13.442; mean_b=15.848; diff=-2.405; p_holm=0.005; scenes_agree=5 | ci: [-4.715, -0.096] | 150 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B6 / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=9.393; mean_b=15.848; diff=-6.455; p_holm=0.000; scenes_agree=6 | ci: [-7.578, -5.351] | 150 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_cam16 / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=15.216; mean_b=15.930; diff=-0.714; p_holm=1.000; scenes_agree=3 | ci: [-1.565, 0.225] | 118 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_dist_de76 / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=15.033; mean_b=16.122; diff=-1.088; p_holm=1.000; scenes_agree=3 | ci: [-2.567, 0.404] | 115 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_BRE / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=15.562; mean_b=15.724; diff=-0.163; p_holm=1.000; scenes_agree=4 | ci: [-0.627, 0.175] | 146 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_sim_S_VIE / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=16.110; mean_b=15.853; diff=0.257; p_holm=1.000; scenes_agree=4 | ci: [-0.311, 1.143] | 97 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: B1_wrong_observer / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=15.823; mean_b=15.796; diff=0.027; p_holm=1.000; scenes_agree=3 | ci: [-0.873, 0.762] | 145 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: HUEROT / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=19.132; mean_b=15.948; diff=3.184; p_holm=0.001; scenes_agree=4 | ci: [0.274, 5.431] | 147 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10 / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=11.478; mean_b=15.848; diff=-4.370; p_holm=0.000; scenes_agree=6 | ci: [-5.930, -2.325] | 150 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t9: MO10_nocont / B1 / de_orig_moved | cond_b; metric; n ... | mean_a=11.261; mean_b=15.848; diff=-4.587; p_holm=0.000; scenes_agree=6 | ci: [-6.469, -2.282] | 150 | EXPLORATORY-RESCORED | v3x_vs_B1.csv |
| 09 t10: primary / B1 / Enhanced | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B1 / Kuhn08 | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B1 / M&O10 | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B1 / random | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B1 / identity | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B6 / Enhanced | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B6 / Kuhn08 | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B6 / M&O10 | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B6 / random | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t10: primary / B6 / identity | a; b; mean_a ... | mean_a=0.000; mean_b=0.000; diff=0.000; se=nan; G=1; p_one_sided=1.000; loso_min=nan; loso_max=nan; p_holm=1.000; reject=False; verdict=NOT ESTIMABLE (1 scene) | ci95: [nan, nan]; ci90: [nan, nan]; mm: [nan, nan] | 6 | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: identity | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-4.057; kendall=0.306; ssim=1.000; tier1_changed=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: random | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=0.000; kendall=0.111; ssim=0.873; tier1_changed=24.667 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: hue_rot | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-0.936; kendall=0.661; ssim=0.941; tier1_changed=24.667 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: Kuhn08 | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-3.557; kendall=0.319; ssim=0.985; tier1_changed=4.333 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: M&O10 | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-1.120; kendall=0.717; ssim=0.943; tier1_changed=18.667 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: err_shift | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-0.649; kendall=0.458; ssim=0.945; tier1_changed=18.667 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: Enhanced | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-2.755; kendall=0.249; ssim=0.982; tier1_changed=0.667 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: Standard | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-3.205; kendall=0.246; ssim=0.989; tier1_changed=1.167 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: B1 | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=0.136; kendall=0.198; ssim=0.956; tier1_changed=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: B3 | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=0.408; kendall=0.154; ssim=0.965; tier1_changed=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: B6 | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=0.536; kendall=0.179; ssim=0.958; tier1_changed=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t11: B1_wrong | worst_case_pass; ensemble_pass; rcc_mean ... | worst_case_pass=0.000; ensemble_pass=0.000; rcc_mean=-0.462; kendall=0.206; ssim=0.956; tier1_changed=0.000 | NOT FOUND | NOT FOUND | EXPLORATORY | docs/final_eval_v4/data/analysis/primary.csv |
| 09 t12: identity | A_psep; A_ari; B_acc ... | A_psep=0.669; A_ari=0.756; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: random | A_psep; A_ari; B_acc ... | A_psep=0.739; A_ari=0.700; B_acc=0.369; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: hue_rot | A_psep; A_ari; B_acc ... | A_psep=0.770; A_ari=0.737; B_acc=0.879; pareto=True | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: Kuhn08 | A_psep; A_ari; B_acc ... | A_psep=0.669; A_ari=0.737; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: M&O10 | A_psep; A_ari; B_acc ... | A_psep=0.778; A_ari=0.654; B_acc=0.728; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: err_shift | A_psep; A_ari; B_acc ... | A_psep=0.669; A_ari=0.496; B_acc=0.733; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: Enhanced | A_psep; A_ari; B_acc ... | A_psep=0.760; A_ari=0.685; B_acc=0.879; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: Standard | A_psep; A_ari; B_acc ... | A_psep=0.842; A_ari=0.749; B_acc=0.851; pareto=True | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: B1 | A_psep; A_ari; B_acc ... | A_psep=0.757; A_ari=0.832; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: B3 | A_psep; A_ari; B_acc ... | A_psep=0.709; A_ari=0.711; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: B6 | A_psep; A_ari; B_acc ... | A_psep=0.759; A_ari=0.837; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: B1_wrong | A_psep; A_ari; B_acc ... | A_psep=0.760; A_ari=0.798; B_acc=0.823; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t12: original (normal vision) | A_psep; A_ari; B_acc ... | A_psep=0.847; A_ari=0.821; B_acc=1.000; pareto=False | NOT FOUND | 6.000 | EXPLORATORY | tasks_summary.csv |
| 09 t13: s01 / deutan | cam; kind; sev ... | cam=0; sev=1.000; n_pairs=112.000; low_info=False | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |
| 09 t13: s01 / protan | cam; kind; sev ... | cam=0; sev=1.000; n_pairs=172.000; low_info=False | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |
| 09 t13: s01 / deutan | cam; kind; sev ... | cam=1; sev=1.000; n_pairs=46.000; low_info=False | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |
| 09 t13: s01 / protan | cam; kind; sev ... | cam=1; sev=1.000; n_pairs=82.000; low_info=False | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |
| 09 t13: s01 / deutan | cam; kind; sev ... | cam=2; sev=1.000; n_pairs=1.000; low_info=True | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |
| 09 t13: s01 / protan | cam; kind; sev ... | cam=2; sev=1.000; n_pairs=3.000; low_info=True | NOT FOUND | NOT FOUND | EXPLORATORY | pairs_per_view.csv |

<!-- ===== 15_appendices/master_numbers_table_B5_10_11.md ===== -->

# Appendix A-B5_10_11: master numbers table, part B5_10_11
Format: feature | metric | value | CI | n | status label | source file. Generated from the tables of 10_results_system_rendering.md, 11_results_pagp.md (every row of every table; values copied as printed in the table, which itself is copied from the CSV named in the source column). Pairs of columns named lo/hi (or *_lo/*_hi, ci_lo/ci_hi, d_lo/d_hi) are merged into the CI column. NOT FOUND = column absent in the table. A full long-format version with one number per line is `tables/master_numbers_long.csv`.

| feature | metric | value | CI | n | status label | source file |
|---|---|---|---|---|---|---|
| 10 t1: B1 | n; solver R_all; rendered R_all ... | solver R_all=0.665; rendered R_all=0.635; Pearson r=0.986; MAD=0.030; between-repeat SD=0.001; source=webgl_analysis.log | NOT FOUND | 60 | UNAFFECTED-BY-ID-BUG | paper/data/final_eval_v3__logs__webgl_analysis.log |
| 10 t1: Enhanced | n; solver R_all; rendered R_all ... | solver R_all=0.345; rendered R_all=0.296; Pearson r=0.940; MAD=0.056; between-repeat SD=0.007; source=same | NOT FOUND | 60 | UNAFFECTED-BY-ID-BUG | paper/data/final_eval_v3__logs__webgl_analysis.log |
| 10 t1: Standard | n; solver R_all; rendered R_all ... | solver R_all=0.283; rendered R_all=0.258; Pearson r=0.965; MAD=0.025; between-repeat SD=0.000; source=same | NOT FOUND | 60 | UNAFFECTED-BY-ID-BUG | paper/data/final_eval_v3__logs__webgl_analysis.log |
| 10 t2: B1 - Enhanced | n; mean B1; mean other ... | mean B1=0.635; mean other=0.2962; diff [95% CI]=0.3388 [0.1814, 0.5409]; p (one-sided)=0.0037; Cliff=0.4; scenes agree=7; source=webgl_analysis.log | NOT FOUND | 20 | UNAFFECTED-BY-ID-BUG | paper/data/final_eval_v3__logs__webgl_analysis.log |
| 10 t2: B1 - Standard | n; mean B1; mean other ... | mean B1=0.635; mean other=0.2583; diff [95% CI]=0.3767 [0.2238, 0.5667]; p (one-sided)=0.0015; Cliff=0.5; scenes agree=7; source=same | NOT FOUND | 20 | UNAFFECTED-BY-ID-BUG | paper/data/final_eval_v3__logs__webgl_analysis.log |
| 11 t1: seq | threads; n; p50 us ... | threads=1; p50 us=580928.084; p50_lo us=580330.625; p50_hi us=583345.875; p95 us=598660.763; p99 us=636902.671; speedup vs seq=1.000; eff_vs_omp1=nan; ns per distance=151.743 | sp: [0.996, 1.004] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: neon | threads; n; p50 us ... | threads=1; p50 us=443482.750; p50_lo us=441255.250; p50_hi us=445909.000; p95 us=477590.754; p99 us=535518.273; speedup vs seq=1.310; eff_vs_omp1=nan; ns per distance=115.841 | sp: [1.303, 1.317] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp2-static | threads; n; p50 us ... | threads=2; p50 us=304196.500; p50_lo us=302666.916; p50_hi us=305545.209; p95 us=318169.375; p99 us=333384.451; speedup vs seq=1.910; eff_vs_omp1=0.966; ns per distance=79.458 | sp: [1.890, 1.932] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp4-static | threads; n; p50 us ... | threads=4; p50 us=178163.917; p50_lo us=176923.416; p50_hi us=180050.791; p95 us=189260.038; p99 us=226997.382; speedup vs seq=3.261; eff_vs_omp1=0.825; ns per distance=46.538 | sp: [3.226, 3.286] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp6-static | threads; n; p50 us ... | threads=6; p50 us=157490.166; p50_lo us=152935.167; p50_hi us=159356.083; p95 us=202778.720; p99 us=250179.537; speedup vs seq=3.689; eff_vs_omp1=0.622; ns per distance=41.138 | sp: [3.629, 3.795] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp8-static | threads; n; p50 us ... | threads=8; p50 us=138938.834; p50_lo us=132534.500; p50_hi us=140417.208; p95 us=155517.742; p99 us=165110.506; speedup vs seq=4.181; eff_vs_omp1=0.529; ns per distance=36.292 | sp: [4.138, 4.372] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp10-static | threads; n; p50 us ... | threads=10; p50 us=141328.417; p50_lo us=138703.333; p50_hi us=149014.125; p95 us=178511.441; p99 us=232357.134; speedup vs seq=4.110; eff_vs_omp1=0.416; ns per distance=36.916 | sp: [3.872, 4.174] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t1: omp10-guided | threads; n; p50 us ... | threads=10; p50 us=128086.250; p50_lo us=124536.875; p50_hi us=128925.167; p95 us=133846.546; p99 us=133948.707; speedup vs seq=4.535; eff_vs_omp1=0.459; ns per distance=33.457 | sp: [4.506, 4.660] | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | pagp_cpu_v3_analysis.csv |
| 11 t2: night_all / seq / 1.338 [1.314, 1.496] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: night_all / neon / 1.760 [1.726, 1.969] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: night_all / omp4-static / 5.010 [4.910, 5.602] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: night_all / omp8-static / 6.645 [6.498, 7.570] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: night_all / omp10-guided / 7.038 [6.855, 7.875] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: day_all / omp4-static / 4.726 [4.324, 5.607] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t2: day_all / omp10-guided / 6.461 [5.850, 7.749] | config; vs Python reference [CI]; Python reps ... | Python reps=3 | NOT FOUND | NOT FOUND | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv |
| 11 t3: day_b6 / omp10-forced | config; n; distances ... | distances=3852; p50 us=274.000; speedup vs seq=1.980 | sp: [1.962, 1.998] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: day_b6 / omp10-static | config; n; distances ... | distances=3852; p50 us=281.730; speedup vs seq=1.926 | sp: [1.908, 1.940] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: day_b6 / omp4-static | config; n; distances ... | distances=3852; p50 us=192.333; speedup vs seq=2.821 | sp: [2.807, 2.837] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: day_b6 / seq | config; n; distances ... | distances=3852; p50 us=542.500; speedup vs seq=1.000 | sp: [1.000, 1.000] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: toy_b6 / omp10-forced | config; n; distances ... | distances=36; p50 us=130.355; speedup vs seq=0.043 | sp: [0.042, 0.044] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: toy_b6 / omp10-static | config; n; distances ... | distances=36; p50 us=5.834; speedup vs seq=0.964 | sp: [0.964, 0.964] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: toy_b6 / omp4-static | config; n; distances ... | distances=36; p50 us=5.834; speedup vs seq=0.964 | sp: [0.964, 0.964] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t3: toy_b6 / seq | config; n; distances ... | distances=36; p50 us=5.625; speedup vs seq=1.000 | sp: [1.000, 1.000] | 1500 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | speedup_baselines.csv |
| 11 t4: day150_all / seq | config; samples; median_us ... | median_us=54684.792; p95_us=66542.800; speedup=1.000 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day150_all / omp10-guided | config; samples; median_us ... | median_us=12139.500; p95_us=13734.858; speedup=4.505 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day150_all / metal | config; samples; median_us ... | median_us=5878.083; p95_us=8432.892; speedup=9.303 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day150_all / hybrid-75 | config; samples; median_us ... | median_us=4647.125; p95_us=5624.783; speedup=11.767 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: syn_large / seq | config; samples; median_us ... | median_us=687900.417; p95_us=755034.767; speedup=1.000 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: syn_large / omp10-guided | config; samples; median_us ... | median_us=148564.541; p95_us=156726.200; speedup=4.630 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: syn_large / metal | config; samples; median_us ... | median_us=66798.291; p95_us=69609.596; speedup=10.298 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: syn_large / hybrid-75 | config; samples; median_us ... | median_us=45958.458; p95_us=49502.296; speedup=14.968 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: fog_all / seq | config; samples; median_us ... | median_us=51328.916; p95_us=54082.100; speedup=1.000 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: fog_all / omp10-guided | config; samples; median_us ... | median_us=11964.916; p95_us=14160.591; speedup=4.290 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: fog_all / metal | config; samples; median_us ... | median_us=15492.667; p95_us=19143.475; speedup=3.313 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: fog_all / hybrid-75 | config; samples; median_us ... | median_us=12553.042; p95_us=15779.725; speedup=4.089 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day384_all / seq | config; samples; median_us ... | median_us=70999.834; p95_us=73366.133; speedup=1.000 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day384_all / omp10-guided | config; samples; median_us ... | median_us=16451.000; p95_us=19091.417; speedup=4.316 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day384_all / metal | config; samples; median_us ... | median_us=11801.750; p95_us=15346.483; speedup=6.016 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: day384_all / hybrid-75 | config; samples; median_us ... | median_us=9449.250; p95_us=11543.300; speedup=7.514 | NOT FOUND | 105 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: night_all / seq | config; samples; median_us ... | median_us=586988.333; p95_us=636445.559; speedup=1.000 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: night_all / omp10-guided | config; samples; median_us ... | median_us=134031.084; p95_us=160523.913; speedup=4.379 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: night_all / metal | config; samples; median_us ... | median_us=56899.458; p95_us=62049.300; speedup=10.316 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |
| 11 t4: night_all / hybrid-75 | config; samples; median_us ... | median_us=41473.375; p95_us=83221.029; speedup=14.153 | NOT FOUND | 35 | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 (v3 run) | summary.csv |

<!-- ===== 15_appendices/deviations_log.md ===== -->

# Appendix B: deviations log (D1-D33)
Each entry states what changed, why, and the effect, in the words of the source files, copied unchanged: D1-D26 from `docs/final_eval_v3/DEVIATIONS.md`, D27-D33 from `docs/final_eval_v4/DEVIATIONS.md`. Order is the source order (some entries are addenda, e.g. D2 amended, D11 several parts, D27 addendum). Consistency item 8: the handoff document lists only D1-D23; this file is the authority.

## B.1 D1-D26 (`docs/final_eval_v3/DEVIATIONS.md`)
- D1 (Phase A3, user-approved in chat before freezing): edited tests/test_clip_compat.py (np.ascontiguousarray) and viewer/src/live/look.test.ts line 9 (cast type). Test files only; no evaluated algorithm touched. Check: `logs/A3_fix_check.log` (2 pytest pass, tsc silent, look.test 5 pass).
- D2 (user-approved): six symlinks examples/gen_g16..gen_g21 -> docs/final_eval_v3/scenes/out/g16..g21, the only writes outside docs/final_eval_v3/ (besides D1).
- D3 (infrastructure): the installed Playwright browser build is chromium_headless_shell-1254 while Playwright 1.65.2 wants 1255 (the build used in v2/final_eval is gone from the cache). docs/final_eval_v3/code/capture_v3.py launches the 1254 build via executable_path (eval/pwlib.py is not edited; no download). GL renderer string to be logged. Effect: browser build differs from v2 captures by one revision; object-id/A buffers are renderer outputs, so tiny pixel differences vs v2 are possible; v3 compares methods within v3 captures only.
- D2 amended: the viewer's Library hides examples matching /^(gen_g\d+|test|_template)$/ (viewer/src/library/Library.tsx HIDDEN_EXAMPLES, a Phase 3F temporary), so the capture uses six additional symlinks examples/v3fresh_g16..v3fresh_g21 (same targets; no viewer edit). The first six symlinks examples/gen_g16..gen_g21 remain, unused and hidden (I did not delete them: a delete command was declined). Captured slugs: v3fresh_gNN; scene ids in v3 data stay gNN. Failed first capture attempts (browser build, hidden slug) left empty directories under data/captures; they carry no data.
- D4 (addendum): PREREG_V3 was already frozen and the confirmatory Track S run was executed and analysed (tag conf) before the user's addendum arrived. Addendum items are pre-specified in PREREG_V3_1.md (own SHA-256 in PREREG_V3_1.sha256, frozen 2026-12-05 after the conf run). Consequence: all NEW Track S analyses are labelled EXPLORATORY-V3.1; bench, WebGL and PAGP runs not yet executed at freezing are CONFIRMATORY or CONFIRMATORY-V3.1.
- D5: the held-out R analysis (R under S_BRE, M2, M3) was added after seeing the conf result because the headline R_all includes M1 (B1's own simulator). EXPLORATORY; the headline stays R_all as registered. Logged in PREREG_V3_1 section 0.
- D6: analysis_conf.py reports the H7 verdict as SUPPORTED when the two-sided difference is confirmed; the direction (B1 lower than Enhanced) is a negative finding, replicating v2 T7.
- D7 (PAGP, PREREG_V3_1 section 6): the repository harness interleaves all (workload, configuration) runs in a seeded random order over rounds instead of inserting a 60 s cool-down between configurations; `pmset -g therm` is logged before and after the whole run and the 1-minute load average is logged per round. Rounds raised from 3 to 5 (module constant ROUNDS overridden at run time: 5 CPU, 7 GPU; GPU large = 5 calls x 7 rounds = 35, no repository file edited) so that the large workloads give >= 30 samples (7 reps x 5 rounds = 35). Weak scaling (problem grows with threads) is not part of the repository harness: reported UNTESTED.
- D8: V2 criteria (ii) for R_all and (iii) FAILED (see logs/v3x_analysis.log); reported as findings, no metric was changed. The distance-metric arms (CAM16-UCS, dE76 inside B1) keep B1's dE2000-scaled parameters (cap, lam) unmodified, so they measure "swap the distance without retuning", not a tuned alternative.
- D9: the PREREG_V3_1 idle criterion (1-min load < 1.5) could not be met: load stayed 1.7-3.7 from desktop apps (Terminal, Spotify, WindowServer) for 10+ minutes with none of our jobs running. PAGP runs went ahead with load logged per round (logs/pagp_suite_v3.log, pagp_cpu_v3.log); timing results carry this caveat.
- D10 (WebGL, CLAUDE.md 5-minute rule): the in-page harness needs 55-80 s per cell on road but 429 s per cell on the built-in industrial scene, which also did not settle (settled=false, row kept in data/webgl/rows/rep1.jsonl, excluded). Scope cut, no re-engineering: matrix with 3 repeats on road, city_street and the six fresh scenes g16-g21 (8 scenes x 3 observers x 3 repeats); tamper test on road, city_street, g16, g18, g21 (3 observers each, 3 victims x 2 modes per cell). Built-in industrial, railway, hospital, airport, supermarket: NOT RUN. rep1.jsonl (road x3 + industrial deutan) is superseded by run1..run3.
- D11 (V3.2 addendum): v3_2/PREREG_V3_2.md written and frozen (sha256 in v3_2/PREREG_V3_2.sha256: 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6) before any scoring of new scenes g22-g27. g16-g21 results are labelled EXPLORATORY-V3.2 (seen before). User conditions for g22-g27 symlinks: only examples/v3fresh_g22..g27 created, each listed below, removed after the confirmatory run; unused gen_g16..21 and v3fresh_g16..21 are left for the user to delete.
- D12: docs/STUDY_PROTOCOL.md is edited (outside docs/final_eval_v3) because the addendum names that path explicitly (R5).
- D11 symlinks created (to be removed after the confirmatory run): examples/v3fresh_g22 .. v3fresh_g27 -> ../docs/final_eval_v3/v3_2/scenes/out/g22..g27 (created 2026-12-05).
- D13: in a debug run on one g16 cell (deleted, rows not kept) the PREREG_V3_2 7.2 plate test (full Lab LDA) passed 94-100% for uncorrected CVD, i.e. it fails the pre-registered sensitivity criterion (luminance cue). The pre-registered variant is kept and will be reported as uninformative if it still fails; a luminance-controlled variant (plate_*_lc: LDA on a*,b* only) is ADDED and labelled EXPLORATORY-V3.2 for every dataset including g22-g27 (it was designed after seeing g16 data, before any g22-g27 scoring).
- D14 (before any V3.2 PAGP run): PREREG_V3_2 10.3 wording ("vary flops at fixed bytes and bytes at fixed flops, slope ratio >= 3") cannot be executed without editing frozen native code. The probe actually implemented (code/pagp_v32.py, v3_2): arithmetic intensity varied by subsampling pairs at fixed colours (input bytes fixed, flops per input byte proportional to the pair fraction, 16x range). Criterion fixed here before running: "compute-bound" SUPPORTED iff the log-log slope of time vs distances is >= 0.9 AND the lower-bound traffic is < 10% of the measured numpy copy bandwidth; otherwise the claim is removed. Hardware counters are not available.
- D15 (R7): rescore_v2_sev1.py scores only the TEST-split severity-1.0 C2/C3 cells (108 cells x 2); DEV and VAL cells are not rescored (no verdict T1-T10 uses them for C2/C3). The old TEST rows files and TEST_RUN_DONE are untouched.
- D11 (closing): symlinks examples/v3fresh_g22 .. v3fresh_g27 removed after the confirmatory capture and scoring (captures and rows under docs/final_eval_v3/v3_2/data are kept; reproduction needs the symlinks again). For the user to delete manually (unused): examples/gen_g16..gen_g21 and examples/v3fresh_g16..v3fresh_g21 (the latter are used only by the v3 WebGL and capture re-runs).
- D16 (R8): the PAGP re-run was started on the user's confirmation that the machine was idle and after my load monitor read 1.41, but the harness logged 1-min load 2.69 at its start and 4.27 at its end (busiest other process: macOS daemons, dasd/mediaanalysisd, Terminal). The PREREG_V3_2 10.2 criterion (load < 1.5 checked immediately before) was therefore NOT met at run time; results are reported with that caveat (v3_2/data/pagp_v32/bandwidth_and_state.json). No re-run was made.
- D17 (R4 WebGL): cut to 1 repeat per cell (3 in v3) for the five built-in scenes; the harness settle window was not changed. 44 of 45 cells ended with settled=false (reason: harness settle criterion not met within its window); 1 cell (supermarket, one variant) settled. Rows with rendered numbers exist for all cells but are unsettled snapshots and are NOT used for any claim. External scenes: docs/final_eval_v3/external_scenes/ does not exist: NOT DONE.
- D18 (plate test): both plate variants fail the pre-registered sensitivity criterion on all datasets, reported as uninformative; no further variant was tried.
- D19 (external): Sponza not used: no object names, interior camera path not supported, licence unclear.
- D20 (external, outside docs/final_eval_v3, created by code/gen_ext_labels.py per PREREG_V3_3_EXT 2.2; prereg sha256 ab5efee8...ecf4): examples/v3ext_virtualcity/scene.glb = symlink to external_scenes/VirtualCity/glTF-Binary/VirtualCity.glb (non-Draco); examples/v3ext_virtualcity/labels.json (167 meshes, all {"class":"uncertain","role":"neutral"}, sha256 20096182...ac1); examples/v3ext_virtualcity/manifest.json (sha256 c1658274...c1c, no spawn). The labels script needed the app's loader ids, so it first opened the scene with labels.json = {} (bootstrap) and then overwrote it. To be removed after the run (symlink and folder).
- D21 (external pilot): deutan1.0 enhanced cam0 passed the PREREG_V3_3_EXT 3 gate (86 confusable pairs >= 20, settle 3.9 s < 120 s, animation frozen); details v3_3_ext/pilot_log.json, pilot_pairs.txt. Code: code/gen_ext_labels.py, capture_ext.py, pilot_pairs_ext.py. Vite (5173) and profile_app (8000) were started in the background by me for the pilot.
- D22 (external run, EXPLORATORY-EXTERNAL, n = 1): full capture (6 cams x 6 observers x standard/enhanced) and unmodified v3_2 scoring (code/run_ext.py wraps run_v32.job, redirects capture root and rows dir only; code/analysis_ext.py). Only camera 0 has confusable pairs (49-112 per observer cell); cameras 60-300 see 3-7 visible objects and have 0 pairs (low-information, kept in v3_3_ext/data/ext_all_cameras_pairindependent.csv; R, Kendall undefined there; v3_2 loader convention drops n_pairs=0 cells from R aggregates, so every R/R_cc/composite number = camera 0 x 6 observers). Not tuned (cameras, radius, thresholds untouched). Unexplained: in cameras with 0 pairs B1/B3/B6 show SSIM 0.92-1.0 with dE_orig 0.0; not used for any claim. Tritan: S_VIE not applicable (as v3_2). Tier-1: not evaluated (0 by construction); composite without the Tier-1 component identical to composite (tier1_changed = 0 for every method).
- D23 (cleanup): vite and profile_app stopped; examples/v3ext_virtualcity (symlink, labels.json, manifest.json) removed. New .e2e-cache folders to delete by hand: cap_vcity, ext_labels. The 144 raw capture PNGs of VirtualCity in docs/final_eval_v3/v3_3_ext/data/captures (106 MB; needed to re-score) are NOT figures but are renders of a licence-unclear model: do not publish/commit them before the licence is read. No VirtualCity image was put in any figure or table.
- D24 (V3.3, user-approved): symlinks examples/v3fresh_g28 .. v3fresh_g33 -> ../docs/final_eval_v3/v3_3/scenes/out/g28..g33 created 2026-12-06 after PREREG_V3_3 was frozen (sha256 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493); scenes freshly generated with seeds 20261231-20261236, never scored before. To be removed when the run finishes. Servers vite :5173 and profile_app :8000 started by me for capture; stopped at the end.
- D25 (V3.3, interpretations fixed after freezing PREREG_V3_3 and before the full analysis; a one-scene (g28) debug run of analysis_v33.py was used only to check that code executes, output in scratchpad, not reported): (a) PREREG 6 "mean off-diagonal ratio" is computed as sum of off-diagonal R_cc / sum of the matching diagonal R_cc (ratio of sums, robust to small denominators), over the COMMON simulator set (M1, M2, M3, S_BRE; S_MAC merged into M1 when identical, S_VIE excluded because tritan has none) for H3a/H3c so PD and tritan are comparable; all-available and no-M2 variants are reported as secondary. (b) N3 claim SUPPORTED iff H3a and H3b; H3c only grades the tritan explanation. (c) N1 criteria (a)-(d) are evaluated per stratum and regime; headline = protan+deutan held-out. (d) tau bootstrap only for the all-severity pooled rows. (e) S_MAC equals M1 exactly (checked, data/analysis/smac_vs_m1.csv) and is merged as pre-registered. (f) capture 0.7 severity and capture/scoring ran sequentially/overlapped through code/drive_v33.sh.
- D26 (V3.3 closing): symlinks examples/v3fresh_g28..g33 removed after capture and scoring; vite and profile_app stopped. Captures (v3_3/data/captures) and rows kept. N1 criterion (c) used the strict prereg rule "random < min published" and failed on a 0.000 vs 0.000 tie; not relaxed. N1/N2 are therefore reported "not supported as preregistered" with the narrower supported statements listed. Literature search was shallow and several sources unverified (LITERATURE_NOVELTY.md). Test file code/test_v33.py has 4 unit tests; run_v33/analysis_v33/make_v33 have no unit tests beyond the end-to-end run.


## B.2 D27-D33 (`docs/final_eval_v4/DEVIATIONS.md`)
## D27. Id-buffer vertical flip in the capture format (found 2026-12-06 during V4 pilot)
- Finding: in every capture (v2, v3, v3.2, v3.3 and the V4 pilot) `ids.npy` is vertically flipped relative to `A.png`/`D.png`. Cause: `eval/pwlib.read_levels` flips `before`/`after` (`[::-1]`) but not `ids` (it only sets `ids_flip=True`, which nothing reads); `viewer/src/panels.ts readLevels` reads all three buffers bottom-up. All offline consumers (`eval/objects.py` Cell, `eval/metrics.py`, `eval_v2/*`, `docs/final_eval_v3/**/run_*`) pair `ids` with `A` unflipped. No downstream compensation exists (grep of eval, eval_v2, docs, scripts, extras, tests; the WebGL harness does not read ids).
- Independent verification (user condition 1): `code/diag_flip.py`, `diagnostics/flip_diagnostic.json` + 6 overlay PNGs, on eval_v2/g01 (v2), v3_2/g22, v3_3/g28 (cam0, deutan, enhanced). Within-object colour std raw vs flipped: 0.100 vs 0.044, 0.105 vs 0.044, 0.096 vs 0.040. Chromaticity error against the authored GLB base colour (mean over objects >= 200 px): 0.358 vs 0.025, 0.444 vs 0.028, 0.256 vs 0.024. Overlays show raw masks upside down against the objects.
- Fix (V4-side only, no frozen/old file edited): `code/fliploader.py` replaces numpy inside `eval/objects.py` by a proxy whose `load()` flips `ids.npy`. Captures keep the harness format; the flip happens in one place. Used by run_v4.py, rescore_flip.py, an_rescored.py.
- Consequence: all pre-V4 results were measured on misaligned masks (per-object medians, pairs, recolours, Tier-1 checks, SSIM masks). They are labelled "measured on misaligned masks". Rescored versions (EXPLORATORY-RESCORED, data already seen) are in data/rescored/; comparison in V4_RESULTS.md and RESCORE_REPORT.md.
- Effect sizes, v3_2 rescored (EXPLORATORY-RESCORED; protan+deutan, held-out; OLD -> NEW): B1 R_cc 0.95 [0.82,1.00] -> 0.68 [0.55,0.79]; B1 R_HO 0.991 -> 0.946; B1 composite (old definition) 0.48 -> 0.26; B1 Kendall 0.55 -> 0.44; B1 SSIM 0.972 -> 0.967; B6 R_cc 0.93 -> 0.85, composite 0.70 -> 0.57, Kendall 0.65 -> 0.55; B3 R_cc 0.87 -> 0.82; random R_HO 0.81 -> 0.84; Enhanced composite 0.16 -> 0.09; Tier-1 changed B1/B3/B6 0 -> 0. Contrast pass/fail changes (R4, B1 minus comparator): composite vs Enhanced and vs Standard not supported -> supported; Kendall vs Enhanced and vs M&O10 not supported -> supported (negative); SSIM vs Kuhn08 not supported -> supported; B1-M&O10 composite supported -> not supported. B1 no longer has the highest R_cc (B3 0.82, B6 0.85 > B1 0.68). Cross-simulator transfer ratio PD 0.91 -> 0.97, tritan 0.065 -> 0.125 (verdicts unchanged). Tritan S_BRE R_cc B1 0.50 -> 0.41; M2 -0.76 -> -0.83 (below random, unchanged).
- Per user condition 6 (pass/fail changes inside the V3.2 CORE_CLAIM contrasts and its headline B1 numbers) V4 scene generation was NOT started; reported to the user. v3_3 and v3 (g16-g21, H1-H8) rescoring is still running in background (logs/rescore_v33.log, rescore_v3.log).

## D28. Technical rendering pilot BEFORE the prereg freeze
- PREREG_V4 requires generator spec before any scene is generated. A feasibility pilot (generator debugging, camera API, lighting units, textures, Task A/B code) was run on DEBUG scenes p01-p04 (seeds 900001-900004, not among the confirmatory seeds) with one observer (deutan 0.7/1.0, enhanced/standard). Pilot symlinks examples/v4rich_p01..p04 (not in the pre-approved list; removed at the end with the others). Pilot rows were looked at only to confirm the task observers respond (Task B: random recolouring 0.38 vs original 1.0; Task A: B1 0.95 vs uncorrected 0.68); no method result guided any prereg threshold. Generator changes made after seeing the pilot images: layout (Tier-1 row moved behind the pair rows), legend swatch size, lighting intensities unchanged. The generator file hash is frozen in PREREG_V4.

## D29. Task A merge threshold
- First rule tried (maximise normal-vision ARI on v3_2 originals) gave TAU = 2 (and TAU = 4 under the misaligned ids): merges almost nothing, so Task A could not discriminate. Replaced, before any V4 scene existed, by the project's existing discriminability constant T_MAIN = 12 dE00 (eval_v2/metrics2.py), applied as a merge threshold in dE00 on superpixel mean colours. Logged in logs/tune_tau_v32.log.

## D27 addendum (2026-12-06, after the full rescore)
- v3_3 (54 jobs, 0 errors) and v3 g16-g21 tag conf (36 jobs) rescored with the flipped-ids loader (run_v33 / run_v3 unmodified; wrappers rescore_flip.py, an_rescored.py, an_conf_rescored.py; outputs under data/rescored/). Verdict comparison: CORRECTION_NOTICE.md section 4, RESCORE_REPORT.md. Flips: H6, N2 plateau description, N3 secondary (without M2), several V3.2 contrasts, B1 headline magnitudes. No change: N1, N2 (as pre-registered), N3 primary, H1-H5, H7, H8.
- Checked, not affected (no ids.npy use): WebGL V5, INTEGRITY_DE, PAGP. No pytest/vitest encodes the unflipped convention. Nothing edited.
- V4 remains stopped: no scene generated, PREREG_V4.md not written, thresholds/power not yet re-derived.

## D30. Scope cut to the 60-minute window (user instruction, PREREG_V4 section 1)
- N = 5 scenes, protan+deutan, severity 1.0, 3 random seeds, 3 cameras; tritan, sweep, CLIP, pretrained models NOT DONE. PREREG_V4.md text says "power calc, section 8"; the section is 5 (typo, frozen file not edited). Task B-CLIP code exists in tasks_v4.py but is disabled (CLIP_SCENES empty in run_v4.py, set before the freeze).
## D31. Capture workers
- 3 parallel capture workers (as instructed) produced page timeouts ("card-example") and 300-520 s captures while an unrelated job (Bagflow phase6_mpi) and my own profile_app (90% CPU, restarted once) loaded the machine. Reverted to a single sequential worker plus retries (code/retry_capture.sh). A restart of vite and profile_app was also needed (vite lists examples at start).
## D32. Stopping rule outcome
- Only s01 complete. The last s01 capture (deutan standard) was started before minute 38 (12:20:22) and finished ~34 s after; no capture was started after the stop (later invocations were cache hits). s01 scoring (run_v4.py, 2 jobs) ran after the stop. analysis_v4.py was patched after seeing that G = 1 (cluster inference not estimable: returns NOT ESTIMABLE); the primary definition was not changed. The drive script logged all scenes INCOMPLETE because s01 finished after its deadline check; s01 was scored manually.
## D33. PAGP
- Not re-run (load precondition not met). Load averages (1,5,15 min) at the check, 12:23: 8.49 50.40 84.26.



<!-- ===== 15_appendices/prereg_hashes.md ===== -->

# Appendix C: preregistration hashes

Hash files are the repository `.sha256` files (full sha256 copied). Verification run by `shasum -a 256 -c` in this build (documentation task, read-only).

| prereg file | sha256 (from .sha256 file) | `shasum -c` from its own folder | `shasum -c` from repo root |
|---|---|---|---|
| eval/PREREG_FROZEN.md | f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd | FAILED (sha file holds a root-relative path) | OK |
| eval_v2/PREREG_V2_FROZEN.md | daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd | FAILED (sha file holds a root-relative path) | OK |
| docs/final_eval_v3/PREREG_V3.md | 471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b | OK | not run |
| docs/final_eval_v3/PREREG_V3_1.md | 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 | OK | not run |
| docs/final_eval_v3/v3_2/PREREG_V3_2.md | 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 | OK | not run |
| docs/final_eval_v3/PREREG_V3_3_EXT.md | ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 | OK | not run |
| docs/final_eval_v3/v3_3/PREREG_V3_3.md | 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493 | OK | not run |
| docs/final_eval_v4/PREREG_V4.md | 9962797dcf61c390029588e4f49ed8079f31904a64c7542f11dc1341f9e56a01 | OK | not run |

The two FAILED-from-own-folder results are path artefacts, not content changes: the same hashes verify OK from the repo root. Frozen-at timestamps: `docs/final_eval_v3/logs/prereg_frozen_at.txt` (two timestamps; which belongs to PREREG_V3 and which to V3_1 is an open question, Appendix F item 2; V4 timestamp has no time zone). Other dates (from deviations): V3_1 frozen 2026-12-05 after the conf run (D4); V3_2 frozen before scoring g22-g27 (D11); V3_3 frozen before g28-g33 scoring (D24). Per-prereg hypotheses, criteria and outcomes: `04_methodology/preregistration.md`.

<!-- ===== 15_appendices/reproduction_index.md ===== -->

# Appendix E: reproduction index
Copied from `docs/final_eval_v4/FINAL_MASTER.md` section 15. No script was run in this build (documentation only). Reproduction of captures needs the symlinks and servers listed below; most symlinks were removed after the runs (D11, D26).
- Scripts: docs/final_eval_v3/reproduce_v3.sh; docs/final_eval_v3/v3_2/reproduce_v3_2.sh; docs/final_eval_v3/v3_3/reproduce_v3_3.sh; docs/final_eval_v4/reproduce_v4.sh; docs/final_eval/reproduce.sh. Rescoring: `rescore_flip.py v32|v33|v3`, `an_rescored.py`, `an_conf_rescored.py` (final_eval_v4/code, via `fliploader.install()`); outputs final_eval_v4/data/rescored/.
- Typical commands: `python code/run_v3.py --scenes .. --tag T --workers N`; `python code/run_v32.py --scenes S --tag T --workers N`; `analysis_v32.py LABEL tags`; `run_v33.py ... --tag conf33`; `analysis_v33.py conf33`; `run_v4.py --scenes s01 --kinds protan,deutan --sevs 1.0 --tag conf4`; `analysis_v4.py conf4`. Tables via make_paper.py / make_v32.py / make_v33.py. Servers: vite :5173 + `extras.profile_app` :8000 and symlinks needed (symlinks currently removed except g16-g21 sets).
- Seeds: bench 31001-31012 (PR §2); bootstrap rng 31337, 10,000 resamples (PR header); random recolouring v3_2 10 seeds; V4 random 31001-31003, B1 seed 31001, scenes 20270101-20270105 (PV4); v3_3 scenes g28-g33 seeds 20261231-20261236 (D3 D24); g16-g27 scene seeds: NOT FOUND in the files read.
- Prereg hashes, verified with `shasum -a 256 -c` on 2026-12-06 (eval/ and eval_v2/ checked from repo root, others from their folder):

| file | sha256 prefix | result |
|---|---|---|
| eval/PREREG_FROZEN.md | f6f24bfe | OK |
| eval_v2/PREREG_V2_FROZEN.md | daa08af8 | OK |
| final_eval_v3/PREREG_V3.md | 471ef0f7 | OK |
| final_eval_v3/PREREG_V3_1.md | 05b82dad | OK |
| final_eval_v3/v3_2/PREREG_V3_2.md | 76ab208f | OK |
| final_eval_v3/PREREG_V3_3_EXT.md | ab5efee8 | OK |
| final_eval_v3/v3_3/PREREG_V3_3.md | 70eb2d31 | OK |
| final_eval_v4/PREREG_V4.md | 9962797d | OK |





Tests and bench: `.venv/bin/python -m pytest` (756 tests in the final_eval record, see 09.9); `python -m bench run` (seeds 31001-31012); viewer `npx vitest run`, `npx tsc --noEmit`. Paper-folder assets were copied from the paths in `figures/_manifest.json`, `tables/_manifest.json`, `data/_manifest.json`.


<!-- ===== 15_appendices/consistency_items.md ===== -->

# Appendix D: consistency items (1-18)
Rule applied: where two files give different values for one quantity, the cause was identified from the files and ONE canonical value is cited in the body (order: rescored > confirmatory-valid > latest pre-registered run > other). Non-canonical values are recorded only in this file, labelled with campaign and "superseded / different dataset". Status UNRESOLVED means the files do not contain the evidence to decide. Items 1-14 are those of `docs/final_eval_v4/FINAL_MASTER.md` section 17 (FM); 15-18 were found while building paper/. The labelled OLD-vs-RESCORED comparison tables in 06-08 are a separate, requested comparison (id-bug correction, D27) and are not consistency items.

| item | quantities | value A (campaign, file) | value B (campaign, file) | cause | canonical value cited | status |
|---|---|---|---|---|---|---|
| 1 | PAGP kernel speedups, night_all | v3 CPU run: NEON 1.31x [1.30, 1.32], omp4 3.26x [3.23, 3.29], omp10-guided 4.54x [4.51, 4.66] (`docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv`; CONFIRMATORY-V3.1, interleaved, >= 35 samples, load 1.9-5.5) | v3_2 re-run (superseded for C++ speedups): NEON 1.315, omp4 3.744, omp10-guided 5.259 (`docs/final_eval_v3/v3_2/data/pagp_v32/speedup_baselines.csv`, load 2.69-4.27, 3 Python reps). final_eval (superseded, older run): NEON 1.25x, OpenMP-10 median 2.43x (max 3.71x), Metal 2.33x, hybrid 4.10x (19.8x largest) (FE section a 10b, 10). GPU-run own CPU row: omp10-guided 4.379 (`pagp_gpu_v3/20261205-183839/summary.csv`) | different campaigns, machine load, and aggregation (final_eval = median over all workloads incl. small; GPU run started at load about 10); the GPU run uses its own sequential baseline | v3 run (11.3); v3_2 used only for the Python-reference baseline (11.4) and weak scaling (11.7) | RESOLVED |
| 2 | Rendered B1 R_all | 0.635 (solver 0.665), n = 60 cell-repeats (v3 V5, `docs/final_eval_v3/logs/webgl_analysis.log`) | 0.368 (final_eval, 18 cells n = 1 each, `docs/final_eval/data/webgl_final/cells_final.csv`); 0.115 (earlier harness 3E, point predictor, 8 triples, PG) | different harness versions, scenes and repeats; 3E superseded by bracket guard | 0.635 (10.1) | RESOLVED |
| 3 | Guard refusals of unmodified B1 | 0 of 72 cell-repeats, Wilson [0.000, 0.051] (v3, bracket guard) | 0 of 6 (final_eval, one scene); 5 of 8 (3E point predictor, superseded) | different campaign / guard version | 0 of 72 (10.3) | RESOLVED |
| 4 | Tier-1 changed, Standard/Enhanced | offline rescored: v3_2 (g22-g27) Enhanced 0.468, Standard 0.511 (`rescored/v32root/data/conf32/R1_PD.csv`); v3 (g16-g21) Enhanced 0.347 (`rescored/v3root/data/conf_conditions.csv`) | WebGL strict rendered measure 0 for all (final_eval, 18 cells, n = 1); 3E said they change Tier-1 | rendered n = 1 vs offline cells; different scene sets (v3_2 vs v3 are separate data sets, each labelled in 07.3) | offline rescored values, always with the data set named (07.3) | RESOLVED |
| 5 | Calibration kind accuracy and width | v3 bench (CONFIRMATORY-VALID): kind accuracy EIG minus random +0.028 [-0.069, 0.139] Holm .918 at 40 labels; width -0.120 [-0.132, -0.107] (`docs/final_eval_v3/data/bench_contrasts.csv`) | final_eval (superseded, 4 seeds, EXPLORATORY): kind accuracy 0.33 vs 0.29; pred err 0.042 vs 0.055; width 0.464 vs 0.610 (FE row 6) | different seeds and configuration | v3 bench (9.6) | RESOLVED |
| 6 | Lighting effects | v3 bench: SH-L2 +0.105 [0.057, 0.156], CAT16 +0.075 [0.055, 0.099], shadows -0.0004 [-0.042, 0.030], whole +0.169 [0.137, 0.206] | final_eval (superseded, 20 seeds x 6 lights, seed 0): F1 albedo 0.622, sh2 0.701, sh2_shadow 0.751, sh2_cat16 0.763, sh2_full 0.820; sh2_shadow beats sh2 there; older docs ".61 to .85" not reproduced | different seeds and aggregation; v3 is confirmatory with CIs | v3 bench (9.1) | RESOLVED |
| 7 | Viénot constants | v3 PR section 3 V1(d): code constants equal constants as read (circular) | v3_2 RV R5: constants and copunctal points could not be obtained, UNVERIFIED | later run states the check was not independent | UNVERIFIED (05, 13) | RESOLVED |
| 8 | Deviation numbering | handoff doc lists D1-D23 | `docs/final_eval_v3/DEVIATIONS.md` D1-D26; `docs/final_eval_v4/DEVIATIONS.md` D27-D33 | handoff written before D24-D33 | the two DEVIATIONS files (Appendix B) | RESOLVED |
| 9 | Server throughput, 100 objects | FM text: 12.7 req/s labelled warm | CSV `server_latency.csv`: 12.655 req/s is COLD sequential; warm sequential 14.935; 4 clients 13.193; 8 clients 13.103 | FM mislabelled the cold figure as warm | CSV values with conditions (10.4) | RESOLVED |
| 10 | Random R_HO 0.835 | v3_2 rescored, g22-g27, n = 139: 0.835 (`rescored/v32root/data/conf32/R1_PD.csv`) | v3_3 OLD (superseded): 0.835 [0.787, 0.875] (`docs/final_eval_v3/v3_3/data/analysis/n1_methods.csv`); v3_3 rescored g28-g33: 0.845 [0.831, 0.857] (`rescored/v33_analysis/n1_methods.csv`) | different data sets; equal old value is coincidence | 0.835 for the core table; 0.845 as the separate g28-g33 quantity | RESOLVED |
| 11 | PREREG_V4 "section 8" for power | frozen text says section 8 | section is 5 (D30) | typo in frozen file | section 5 | RESOLVED |
| 12 | Displacement cost and separation | rescored: R_cc without displacement 0.847, B1 minus arm -0.172 [-0.264, -0.109], composite 0.050 (`rescored/.../R6_ablation_PD.csv`) | OLD (misaligned masks, superseded): R_cc 0.967, B1 minus arm -0.014 [-0.062, 0.000], composite 0.184; claim "at no separation cost" (CORE_CLAIM.md line 39) | id bug D27 | rescored (09.7) | RESOLVED |
| 13 | Composite, B1 minus Enhanced | rescored +0.173 [cr 0.012, 0.334], supported (`R4_contrasts_PD.csv`) | OLD (superseded): +0.322 [cr -0.154, 0.797], not supported | id bug D27 | rescored (07.2) | RESOLVED |
| 14 | Rounded vs 3-decimal values | rounded values in CORE_CLAIM / PROGRESS (0.48, 0.68) | 3-decimal values in the CSVs | rounding | 3-decimal CSV values | RESOLVED |
| 15 | B3 and B6 optimiser name | result documents (PAPER_RESULTS section 2, PREREG_V3_1 line 17, `run_v3x.py` docstring line 1, CORE_CLAIM) call B3 and B6 "L-BFGS methods" | code: rows labelled B3 call `methods.b3.run` (`run_v3x.py:64-65`, `run_v32.py:75-76`) -> `solve_cma` (`b3.py:6`, `optim.py:30-35`) = CMA-ES; B6 calls `b1.run` then `solve_lbfgs` (`b6.py:7-9`, `optim.py:27-29`) = L-BFGS-B | the earlier documents used a wrong name for B3 | B3 = CMA-ES, B6 = B1 + L-BFGS-B (03, 09.7, glossary) | RESOLVED |
| 16 | Brettel 1997 full text | RW R1 (v3): full text read (Eqs. 6-11, wing rule) | R7 (v3_2): only the abstract is readable; anchors confirmed from it | the files do not say which retrieval is correct; no file shows the text | anchors confirmed against the abstract (R7, RV R5); extent of reading not stated in paper/ | UNRESOLVED: contradictory statements about what was read, no evidence in any file |
| 17 | PAGP hybrid policy | v3 run (cited): threshold 24514, fraction 0.75, hybrid-75 (`pagp_gpu_v3/20261205-183839/policy.json`) | final_eval (superseded): 11556, fraction 0.9; `docs/PAGP.md` (older session 2026-12-02, low-power mode; superseded): 2724, night_all Metal 11.8x, omp10 4.6x | three tuning runs under different load and power states | v3 run | RESOLVED |
| 18 | CIEDE2000 vs CAM16 disagreement; profile error | v3 bench: disagreement 0.4%; CVaR / worst min dE -0.983 / -1.392 (Holm .03125) | final_eval (superseded): disagreement 0.54% reflective, 0.68% emissive; robust variants not better than point | different campaigns | v3 bench (9.2, 9.6) | RESOLVED |

Not conflicts but not cross-checked: final_eval solver, allocator and stabiliser values are kept in 09.3-09.5 labelled EXPLORATORY; the v3 bench rows for the same experiments are in the 9.1 table. No numeric conflict was identified there; no row-by-row comparison was made.


<!-- ===== 15_appendices/corrections_log.md ===== -->

# Appendix H: corrections log

Entries: file | line | old text | corrected text | source CSV. The CSV wins over narrative text. Line numbers are those of the file before the edit (approximate where the edit removed lines). Values are printed to 3 decimals as in the paper tables; no value was recomputed.

| file | line | old text | corrected text | source CSV |
|---|---|---|---|---|
| 05_validation.md | 41 | B1 15.8, B3 13.4, B6 9.4, M&O 10.6, random search 17.6, hue rotation 18.5 | B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147) | docs/final_eval_v3/data/v3x_vs_B1.csv (de_orig_moved rows) |
| 07_results_separation_constraints.md | 134 | B1 15.8, B3 13.4, B6 9.4, M&O 10.6, random search 17.6, hue rotation 18.5 (PR section 3 V4; v3, OLD) | B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147) (`docs/final_eval_v3/data/v3x_vs_B1.csv`; v3, OLD) | docs/final_eval_v3/data/v3x_vs_B1.csv (de_orig_moved rows) |
| 07_results_separation_constraints.md | 138 | RESCORED n = 216 (cells with valid pairs rise) | RESCORED n = 216 (H5 144; H7 209; `rescored/v3root/data/conf_hypotheses.csv`) | docs/final_eval_v4/data/rescored/v3root/data/conf_hypotheses.csv |
| 07_results_separation_constraints.md | 165 | CIs for composite B1/B6 rescored: NOT FOUND in FM; per-method values with CIs are in Table 8.1 (N1 tables). | Composite pass with CI (`n1_methods.csv`, PD held-out, all severities): B1 0.255 [0.148, 0.357] (RESCORED) vs 0.518 [0.400, 0.646] (OLD); B6 0.394 [0.255, 0.532] (RESCORED) vs 0.607 [0.500, 0.730] (OLD). | docs/final_eval_v4/data/rescored/v33_analysis/n1_methods.csv; docs/final_eval_v3/v3_3/data/analysis/n1_methods.csv |
| 07_results_separation_constraints.md | 161 | scoring under held-out Brettel gives B1 0.957 vs 0.333 / 0.314 / 0.447 / 0.448 / 0.366 (Enhanced, Standard, Kuhn, M&O, error-shift) (EXPLORATORY, `docs/final_eval_v3/data/conf_heldout_H.csv`) | scoring under held-out Brettel (R_S_BRE, OLD masks) gives B1 0.957 vs 0.333 / 0.314 / 0.447 / 0.448 / 0.366 (Enhanced, Standard, Kuhn, M&O, error-shift; H1-H5 rows, B1 0.979 on the 102 cells of H5) (EXPLORATORY, `docs/final_eval_v3/data/conf_heldout_H.csv`) | docs/final_eval_v3/data/conf_heldout_H.csv |
| 09_results_other_components.md | 139 | Values quoted from FE: CD 9.16 [8.59, 9.74], success 0.98, 310 ms; DE 9.58, 0.98, 1265 ms; global daltonisation 4.16, 0.27; CD vs global daltonisation +5.0 dE, Holm p = 0.0012; DE vs global Holm .0068; local daltonisation and Kuhn 2008 not significantly differ | Values from `solver_compare_summary.csv` (n = 16): CD min dE00 9.165 [8.591, 9.739], success 0.982, solver_ms 309.612; DE 9.577 [9.023, 10.131], success 0.983, solver_ms 1265.295; global daltonisation 4.160, success 0.266. Paired Holm (table above): CD minus g | docs/final_eval/data/bench/solver_compare/solver_compare_summary.csv; docs/final_eval/data/paired_holm_solver_compare.csv |
| 09_results_other_components.md | 181 | Weighted success at f0.15: uniform 0.051, round-robin 0.418, greedy 0.911, DP 0.904, Lagrangian 0.907, full 0.961; | Weighted success at f0.15 (`bench/allocator_quality/allocator_quality_summary.csv`): uniform 0.0510, round-robin 0.4180, greedy 0.9109, DP 0.9035, Lagrangian 0.9073, full 0.9612; | docs/final_eval/data/bench/allocator_quality/allocator_quality_summary.csv |
| 09_results_other_components.md | 196 | final_eval (14 seeds, EXPLORATORY): flicker none 85.3, EMA 56.6, hysteresis 70.7, slew 70.1, event-driven 59.5, combined 51.3 (-34, Holm .0096); combined critical-success -0.064 (raw p .028, Holm .39), latency +191 ms; EMA latency +215 ms with critical-success | final_eval (14 seeds, EXPLORATORY; `bench/stability_ablation/stability_ablation_summary.csv`): flicker none 85.273, EMA 56.574, hysteresis 70.700, slew 70.080, event-driven 59.453, combined 51.300; paired contrasts with Holm are in the table below (rows `flick | docs/final_eval/data/bench/stability_ablation/stability_ablation_summary.csv; docs/final_eval/data/paired_holm_stability_ablation.csv |
| 11_results_pagp.md | 17 | table 11.3 in ms (p50 178.164 ms etc.) | table 11.3 in microseconds exactly as in the CSV (p50 178163.917 us etc.) and one ns-per-distance column | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv (unit conversion removed) |
| 11_results_pagp.md | 45 | day_b6 4 threads 2.90x, 10 threads 1.90x (FM / PR text) | day_b6 omp4-static 2.821, omp10-static 1.926, omp10-forced 1.980 (table 11.5) | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv |
| 11_results_pagp.md | 82 | About 152 ns per distance; slope 0.97 | 151.743 ns per distance (night_all seq); slope 0.968405 (seq) / 0.969552 (omp8-static) | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv; docs/final_eval_v3/v3_2/data/pagp_v32/intensity_probe.csv |
| 10_results_system_rendering.md | 29 | 100 objects 60/96 warm (12.7 req/s) | 12.7 req/s is the cold sequential rate (12.655); warm sequential 14.935 req/s | docs/final_eval/data/server_latency.csv |
| 03_components/server.md | 24 | 12.7 req/s (warm) | 12.655 req/s (cold sequential); warm 14.935 | docs/final_eval/data/server_latency.csv |
| 15_appendices/master_numbers_table.md | 0 | small batches row 2.90x / 1.90x (see table) | replaced below by CSV values | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv |
| 15_appendices/master_numbers_table.md | 99 | seq median 580.9 ms) | seq p50 580928.084 us) | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv |
| 15_appendices/master_numbers_table.md | 102 | own sequential baseline 586.988 ms | own sequential baseline p50 586988.333 us | docs/final_eval_v3/data/pagp_gpu_v3/20261205-183839/summary.csv |
| 03_components/pagp.md | 26 | sequential median 580.9 ms [580.3, 583.3] | sequential p50 580928.084 us [580330.625, 583345.875] | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv |
| 03_components/pagp.md | 26 | About 152 ns per distance sequential; | 151.743 ns per distance sequential (night_all); | docs/final_eval_v3/data/pagp_cpu_v3_analysis.csv |

## H.2 Items whose narrative numbers were verified against the CSVs without a change
07 sections 7.1-7.3 (R1_PD old and new: Rcc, composite, Kendall, SSIM, Tier-1, dE for B1, B3, B6, Enhanced, Standard, random, identity), 7.4 (conf_hypotheses.csv old and new, H1-H8), 7.5 (n1_methods.csv old and new), 7.2 contrasts quoted in 06 (R4_contrasts_PD.csv old and new), 08 N1/N2/N3 (verdicts.json old and new), 09 solver, allocator and stabiliser summaries (bench summary CSVs), 10 (webgl_analysis.log, server_latency.csv), 11 (pagp_cpu_v3_analysis.csv, speedup_baselines.csv, weak_scaling.csv, intensity_probe.csv, bandwidth_and_state.json).

## H.3 Mechanical check: decimals in 05-11 not found in a cited CSV/JSON/log
Method: every decimal number in non-table lines of 05-11 was looked up in the CSV, JSON and log files cited in the same file (plus the numbers printed in that file's own tables); decimals not found are listed. A match shows only that the number occurs somewhere in a cited file, not that it sits in the right row; the row-level spot checks are in H.1 and H.2. Numbers in tables are copies of CSV cells by construction (generated from the CSVs).

| file | line | number | context | status |
|---|---|---|---|---|
| 05 | 35 | -1.57 |  Tritan: passes under S_BRE, FAILS under M2 (B1 R_cc -0.76 [-1.57, -0.17] old; wrong-obser | text-sourced (FM, CN, RR, PR, NC or RV text); not in a cited CSV |
| 05 | 35 | 0.539 | er margin (+0.034 R) is small. AUC of B1 vs wrong observer: 0.539 [0.514, 0.562] old; 0.58 | text-sourced (FM, CN, RR, PR, NC or RV text); not in a cited CSV |
| 05 | 44 | 0.665 |  B1: **PASS**. B1: Pearson r 0.986, MAD 0.030 (solver R_all 0.665 vs rendered 0.635, n = 6 | text-sourced (FM, CN, RR, PR, NC or RV text); not in a cited CSV |
| 05 | 44 | 0.635 |  Pearson r 0.986, MAD 0.030 (solver R_all 0.665 vs rendered 0.635, n = 60 cell-repeats wit | text-sourced (FM, CN, RR, PR, NC or RV text); not in a cited CSV |
| 06 | 74 | 0.648 | E direction (B1 separates above baselines; B1-Enhanced R_HO 0.648 -> 0.658); random separa | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.658 | on (B1 separates above baselines; B1-Enhanced R_HO 0.648 -> 0.658); random separates (R_HO | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.185 | HO 0.648 -> 0.658); random separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]) | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.112 | -> 0.658); random separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]); B6 comp | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.067 | 8); random separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]); B6 composite > | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.156 | dom separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]); B6 composite > B1 (0. | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.129 | B1 search beats time-matched random search (R_cc +0.293 -> +0.129 [0.035, 0.205]); N1 not  | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.035 | ch beats time-matched random search (R_cc +0.293 -> +0.129 [0.035, 0.205]); N1 not support | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.205 | s time-matched random search (R_cc +0.293 -> +0.129 [0.035, 0.205]); N1 not supported as p | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.177 |  (0.656 -> 0.753 [0.580, 0.998]); N3 explanation "partly" (+0.177 -> +0.141 [0.083, 0.245] | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.141 |  0.753 [0.580, 0.998]); N3 explanation "partly" (+0.177 -> +0.141 [0.083, 0.245]); WebGL V | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 74 | 0.083 | [0.580, 0.998]); N3 explanation "partly" (+0.177 -> +0.141 [0.083, 0.245]); WebGL V5, INTE | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.012 | D: H6 SSIM non-inferiority supported -> not supported (diff -0.012 [-0.024, 0.001]); "B1 re | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.001 | nferiority supported -> not supported (diff -0.012 [-0.024, 0.001]); "B1 reaches R_cc 0.95 | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.012 | / B1-Standard composite not supported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003,  | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.334 | andard composite not supported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]) | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.165 | mposite not supported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]); B1-Enha | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.003 |  not supported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]); B1-Enhanced an | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.328 | pported -> supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]); B1-Enhanced and B1-M& | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.232 | d and B1-M&O10 Kendall not supported -> supported negative (-0.232, -0.199); B1-Kuhn08 SSIM | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.199 | -M&O10 Kendall not supported -> supported negative (-0.232, -0.199); B1-Kuhn08 SSIM -> supp | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.009 | ive (-0.232, -0.199); B1-Kuhn08 SSIM -> supported negative (-0.009 [-0.017, 0.000]); B1-M&O | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.017 | 232, -0.199); B1-Kuhn08 SSIM -> supported negative (-0.009 [-0.017, 0.000]); B1-M&O10 compo | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.201 | 17, 0.000]); B1-M&O10 composite supported -> not supported (0.201 [0.001, 0.402], LOSO fai | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.001 | 00]); B1-M&O10 composite supported -> not supported (0.201 [0.001, 0.402], LOSO fails); R6 | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.402 | 1-M&O10 composite supported -> not supported (0.201 [0.001, 0.402], LOSO fails); R6 "displ | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.264 | splacement raises R_cc 0.676 -> 0.847; B1 minus arm -0.172 [-0.264, -0.109]); N2 "plateau t | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.109 | nt raises R_cc 0.676 -> 0.847; B1 minus arm -0.172 [-0.264, -0.109]); N2 "plateau then clif | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.79 |  -0.109]); N2 "plateau then cliff" (now graded: 0.85, 0.83, 0.79, 0.69 default, 0.26 at 2 | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -2.34 | f" (now graded: 0.85, 0.83, 0.79, 0.69 default, 0.26 at 2x, -2.34 at 4x); N3 secondary "su | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.187 | t 4x); N3 secondary "supported without M2" (now fails, diff 0.187 [-0.003, 0.475]); v3_3 B | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | -0.003 | N3 secondary "supported without M2" (now fails, diff 0.187 [-0.003, 0.475]); v3_3 B1/B6 hea | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 06 | 75 | 0.475 | dary "supported without M2" (now fails, diff 0.187 [-0.003, 0.475]); v3_3 B1/B6 headline m | verified by hand against R4_contrasts_PD.csv, R6_ablation_PD.csv, n2_points.csv or verdicts.json (CSV not named in the paragraph) |
| 08 | 393 | 0.092 | l 15 kind x severity cells; mismatched-observer drop deutan 0.092, protan 0.102, tritan 0. | text-sourced (FM, CN, RR, PR, NC or RV text); not in a cited CSV |
| 09 | 451 | -0.454 | ask B expectation "random recolouring fails" point estimate -0.454 (random 0.369 vs uncorre | criterion constant, section number, or text-sourced value (PR/V4_RESULTS); not in a cited CSV |
| 10 | 6 | 0.15 | ebGL capture; criterion r >= 0.7 and mean abs difference <= 0.15 (PREREG_V3_1 V5). | criterion constant, section number, or text-sourced value (PR/V4_RESULTS); not in a cited CSV |
| 10 | 19 | 7.4 | ll (legacy, includes the in-model simulator; see 07 section 7.4 caveat). **Not shown:**  | criterion constant, section number, or text-sourced value (PR/V4_RESULTS); not in a cited CSV |
| 10 | 30 | 9.9 |  vs regenerated Python reference 4 of 53 fail (`09` section 9.9). Play-mode physics: uni | criterion constant, section number, or text-sourced value (PR/V4_RESULTS); not in a cited CSV |

<!-- ===== 15_appendices/open_questions.md ===== -->

# Appendix F: open questions for the authors
Copied from `docs/final_eval_v4/FINAL_MASTER.md` section 16, plus items found in this build. Former questions on PAGP run choice, rendered B1 R_all, B3 naming and the PAGP threshold were resolved (Appendix D items 1, 2, 15, 17); the Brettel question remains (item 16).
1. Who authored which component (code, specs, evaluation)? No named attribution found.
2. Which of the two timestamps in final_eval_v3/logs/prereg_frozen_at.txt belongs to PREREG_V3 and which to V3_1? V4's timestamp has no time zone.
3. Which licence applies to the repo itself (no LICENSE file found)? What does LicenseRef-3DRT-Testing allow for VirtualCity renders; Sponza's licence?
4. v1 Track A headline numbers: not in the files I was asked to read; where should the paper take them from, and do you want v1/v2/B1 tuning rescored on correct masks?
5. Still missing after lookup: a CI on R_HO itself (v3_2, B1/B3/B6; only R_cc and R_HO-minus-random CIs exist), and aggregate rescored naturalness for v3_2/v3_3 (per-cell rows only).
8. v3 H1-H5 were registered on R_all (includes M1 which B1 optimises); do you want them reported at all given V2 failure on R_all?
9. Is the V4 s01 Kendall shortfall (B1 0.198 vs 0.439 in v3_2) a scene property or a generator property? Not determinable from the files.
10. Should V4 be completed (s02-s05) before submission? Power needs about 32 scenes for B1 arms (V4R §1).
11. v3_2 and v3 `data/captures` are both 424M: identical content or coincidence? Not checked.
12. Authors: not recorded anywhere; this folder says "Authors: to be completed". Equal authorship was requested.
16. Rescored versions of the v3_2 and v3_3 result plots are not in the repository; should they be produced (needs re-plotting from the rescored CSVs)?


<!-- ===== 15_appendices/glossary.md ===== -->

# Appendix G: glossary
| term | meaning |
|---|---|
| CVD | colour vision deficiency (protan, deutan, tritan; severity 0 to 1) |
| Confusable pair | two objects with typical-vision dE00 >= 10 (PAIR_TYP) and simulated dE00 < 12 (T_MAIN) under at least one model |
| dE00 | CIEDE2000 colour difference |
| M1 | Machado 2009 simulator (colour-science matrices); S_MAC is the same model (merged into M1) |
| M2 | Viénot-style simulator; tritan version is an approximation, not a published tritan model |
| M3 | Brettel-style simulator with Stockman-Sharpe cones |
| S_BRE, S_VIE | held-out simulators (Brettel-style, Viénot-style) used for R_HO; S_VIE has no tritan |
| R | separation rate: share of confusable pairs with simulated dE00 >= 12 after correction |
| R_all | R requiring all three simulators (legacy v2/v3 headline; includes M1) |
| R_HO | held-out R = mean(R_S_BRE, R_S_VIE) (protan, deutan) |
| R_cc | chance-corrected R = (R - R_rand)/(1 - R_rand), ceiling 1.0 explicit, ratio of group means |
| R_rand | R of random recolouring (10 seeds v3_2/v3_3; 3 in V4) |
| Composite (pass) | per cell: R_HO >= 0.5, Tier-1 changed 0, naturalness violations 0, Kendall >= 0.5, SSIM >= 0.95 (V4: R_cc >= 0.5, Kendall 0.56, SSIM 0.96) |
| Tier-1 | safety-critical object classes that must not change colour |
| Naturalness | constraints on colour classes (e.g. vegetation) preventing implausible colours |
| Kendall (kendall_sub) | rank correlation of pairwise typical dE00 (original) vs simulated dE00 (corrected) over confusable-subset objects |
| SSIM (F) | structural similarity between the original and recoloured image |
| B1 | greedy maximin object-level search with displacement cost (primary solver) |
| B3 | evolutionary object-level search (CMA-ES, `eval_v2/methods/b3.py:6`, `optim.py:30-35`) |
| B6 | B1 initialisation refined by L-BFGS-B |
| B2, B4, B7 | other method labels used in the v2/v3 benches; see `03_components/b3_b6_variants.md` and `04_methodology/baselines.md` (definitions not repeated here) |
| RS_tm | time-matched random search |
| Standard / Enhanced | the app's shipped corrections |
| Kuhn08, M&O10, DALT_ER, HUEROT | reproduced or approximated published or standard baselines (see 04 baselines) |
| Held-out | scored under a simulator the method did not optimise; held-out scenes used for headline claims |
| LOSO | leave-one-scene-out |
| D27 | id-buffer flip bug: `ids.npy` vertically flipped relative to A/D in offline captures |
| OLD | CONFIRMATORY-ON-MISALIGNED-MASKS values; RESCORED = EXPLORATORY-RESCORED, primary |
| PAGP | parallel CIEDE2000 kernel (NEON, OpenMP, Metal, hybrid) |
| INTEGRITY_DE | bracket guard threshold (6 dE) in the browser integrity check (`03_components/integrity_guard.md`) |
| V1-V5 | validation checks: simulators, metric, observer robustness, image metrics, rendered vs predicted |
| FM, CN, RR, PR, RV, NC, LN | source keys, see README |
| Status labels | CONFIRMATORY-VALID, CONFIRMATORY-ON-MISALIGNED-MASKS, EXPLORATORY-RESCORED, EXPLORATORY, NOT-RESCORED, NOT DONE, UNAFFECTED-BY-ID-BUG (+ V3.1, V3.2, V3.3, EXTERNAL variants) |
