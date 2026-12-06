# FINAL_MASTER: SemanticVision consolidation (written 2026-12-06; no new analysis, no re-runs)

Rules used: every number is copied from a repo file (source beside it). "NOT FOUND" = not in any file I read; nothing computed or estimated. Simulated observers only; NO human data anywhere. Paths are relative to `docs/` unless they start with `eval`.

**Source keys** (full path = `docs/` + path): CN = final_eval_v4/CORRECTION_NOTICE.md; RR = final_eval_v4/RESCORE_REPORT.md; D4 = final_eval_v4/DEVIATIONS.md (D27-D33); V4R = final_eval_v4/V4_RESULTS.md; PV4 = final_eval_v4/PREREG_V4.md; HO = final_eval_v3/HANDOFF.md; D3 = final_eval_v3/DEVIATIONS.md (D1-D26); PR = final_eval_v3/PAPER_RESULTS.md; CC = final_eval_v3/v3_2/CORE_CLAIM.md; RV = final_eval_v3/v3_2/REVIEWER_RESPONSE.md; R7 = final_eval_v3/v3_2/R7_BASELINES.md; NC = final_eval_v3/v3_3/NOVELTY_CLAIMS.md; LN = final_eval_v3/v3_3/LITERATURE_NOVELTY.md; FE = final_eval/FINAL_EVAL_REPORT.md; PG = PROGRESS.md; EXT = final_eval_v3/v3_3_ext/data/ext_vs_g22_27.csv; WS = final_eval_v3/v3_2/data/pagp_v32/{speedup_baselines,weak_scaling}.csv; RW33 = final_eval_v4/data/rescored/v33_analysis/n1_methods.csv.

**Status labels**: CONFIRMATORY-VALID | CONFIRMATORY-ON-MISALIGNED-MASKS | EXPLORATORY-RESCORED | EXPLORATORY | NOT-RESCORED (UNTESTED-ON-CORRECT-MASKS) | NOT DONE | UNAFFECTED-BY-ID-BUG. Where I add a parenthesis it only records what the source says.

---
## 1. Executive summary
- **Project**: observer-conditioned, lighting-aware colour correction for dynamic 3D scenes (research tool, not diagnostic; README.md). Components: correction solver + viewer, B1/B6 palette variants, integrity guard, PAGP parallel colour-difference kernel benchmark.
- **Single defensible core claim (rescored, EXPLORATORY-RESCORED; CN §3-4, RR)**: on 6 synthetic scenes (g22-g27), protan+deutan, held-out simulators, constrained-search recolouring separates confusable pairs far above shipped/published baselines: B1 R_cc 0.676 [0.554, 0.794], B6 0.848, B3 0.820 (baselines R_cc about -2 to -4 in RR), with Tier-1 changed 0 for B1/B3/B6, at a cost in rank preservation (Kendall B1 0.439, B6 0.548) and with random recolouring already at R_HO 0.835. B6 has the higher composite (0.568 vs B1 0.259).
- The pre-registered form of this claim (CC; B1 R_cc 0.954 [0.816, 1.000], "B1 is the best separator") was CONFIRMATORY-ON-MISALIGNED-MASKS.
- **After the id-flip bug (D27)**: `ids.npy` was vertically flipped against A/D in every offline capture. Rescored: B1 R_cc 0.95 -> 0.68; B1 is no longer the best separator (B3 0.82, B6 0.85); several V3.2 contrast verdicts flipped (CN §4); N1, N2 (prereg form), N3 primary, H1-H5, H7, H8 unchanged; H6, N2 plateau, N3 no-M2 variant changed.
- **Unaffected** (browser-side/no captures): WebGL rendered-vs-predicted r = 0.986, guard 0/72 false refusals, PAGP (CN §2, §4).
- **Not established**: any human benefit; tritan (model-dependent, transfer ratio 0.125 with CI including 0); generalisation beyond one generator, 6 scenes and one single-view external scene; B1 superiority over B3/B6; the V4 pre-registered primary claim (G = 1 scene, not estimable = NOT SUPPORTED, V4R §2); v1/v2 Track A/B results and B1 tuning have NOT been rescored.
- Hashes of all 8 frozen prereg files verified OK (section 15).

*Status: section 1 done.*

---
## 2. System overview
**Stack** (README.md, docs/ARCHITECTURE.md, FE header): Python (app tested 3.11.16; eval `.venv` 3.12.6, FastAPI/uvicorn core server :8000 via `extras.profile_app`), Node (app tested 22.21.1; this machine 26.13.1), Vite + React + Three.js viewer :5173, pydantic protocol + JSON schemas, C++17/ARM NEON/OpenMP/Metal native kernel, ONNX learned allocator tier (`core/allocator/learned.onnx`, git-ignored), colour-science, pytest, vitest, Playwright chromium_headless_shell-1254 (D3 in D3 file; wanted 1255). Hardware for all timings: one MacBook Air M1, 4P+4E cores, 8 GB, fanless (PR §5).

| Component | Where | Role / status (docs/ARCHITECTURE.md, PG) |
|---|---|---|
| Protocol | protocol/ | snapshot/override schemas v1.0 |
| Core solver server | core/ (hash-frozen) | `/correct`: palette solve (coordinate descent; DE reference), gate, allocator (greedy/DP/Lagrangian MCKP, bandit, learned ONNX tier) |
| Perception | core/perception | Machado/Vienot/Brettel simulators, CIEDE2000, CAM16-UCS, CAT16 |
| Lighting | core/ | SH-L2 lighting model, CAT16, shadows (bench: no effect) |
| Calibration | calibration/ | EIG probing for observer profile |
| Stabiliser | viewer/ live | flicker control (EMA, hysteresis, slew, event-driven, combined) |
| Correction v2/v2.1 (Standard, Enhanced) | viewer/src/live/paletteCorrectorV2.ts | shipped app corrections |
| B1 variant | viewer/src/live/paletteCorrectorB1.ts + eval_v2/methods/b1.py | experimental object-level constrained search; Tier-1 lock; PG Phase 3-3F |
| Integrity guard | b1Protection.ts (bracket predictor, INTEGRITY_DE = 6) | refuses/rolls back wrong renders |
| PAGP | native/, bench/pagp_*.py, viewer/src/pagp | CIEDE2000 kernel benchmark, not called by the live solver |
| SceneAct (AI) | kaggle/, extras/sceneact | offline activity/role model; live inference blocked (ARCHITECTURE.md) |
| Study framework | viewer/src/study, docs/STUDY_PROTOCOL.md | no participants run |
| Evaluation | eval/ (v1 Track A), eval_v2/ (Track B), docs/final_eval*/ | simulated-observer harness |

**Who built what**: NOT RECORDED in any file I read as a named attribution. Recorded facts only: repo owner/clone URL github.com/Nayuraikar/SemanticVision (README.md); git user "Nayana" (session git status header); CLAUDE.md constrains Claude Code in this repo; D-entries and PROGRESS are written in the first person ("I") without a name; docs/PROJECT_DESCRIPTION.md line 543 says priority weights were hand-set "by the author who also wrote the activity library" (no name). Do not infer authorship; see section 16.

*Status: section 2 done.*

---
## 3. Timeline of evaluations
Timestamps are as logged (time zones are mixed: Z, +05:30, or none).

| Stage | Prereg file, sha256 (verified OK, §15) | Frozen (log) | What it established (status) |
|---|---|---|---|
| v1 (Track A, final_eval Stage 0) | eval/PREREG_FROZEN.md f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd | "written 2026-12-03 before any result" (file header) | Track A frozen; its numbers are NOT FOUND in the files I was told to read. NOT-RESCORED (UNTESTED-ON-CORRECT-MASKS, CN §4) |
| v2 (Track B, T1-T10) | eval_v2/PREREG_V2_FROZEN.md daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd | "written 2026-12-03 before any Track B result" (file header). A git tag `prereg-v2` exists (not read) | T1-T6, T9, T10 held; T7 FAILED (Kendall vs Enhanced -0.121 [-0.165, -0.074]); T8 partly (FE §c, recomputed from stored rows; TEST split not re-scored, guard `TEST_RUN_DONE`). NOT-RESCORED; B1 tuning was on misaligned masks (CN §4) |
| final_eval (fresh bench/PAGP/WebGL/server run) | none | 2026-12-05 (FE title) | see section 5; not pre-registered = EXPLORATORY |
| v3 | PREREG_V3.md 471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b | final_eval_v3/logs/prereg_frozen_at.txt holds two lines: 2026-12-05T10:57:46Z and 2026-12-05T12:03:57Z (which line belongs to V3 vs V3_1 is not labelled) | Track S on g16-g21, H1-H8 (PR §1): CONFIRMATORY-ON-MISALIGNED-MASKS. The conf run was executed before the V3_1 addendum (D4 in D3) |
| v3.1 | PREREG_V3_1.md 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 | 2026-12-05 (D4), frozen AFTER the conf run | Track S extras = EXPLORATORY-V3.1; bench/V1-V5/PAGP/WebGL run after freeze = CONFIRMATORY-V3.1 (D4, HO §4) |
| v3.2 | v3_2/PREREG_V3_2.md 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 | 2026-12-05T21:24:52+05:30 | g22-g27: R_HO, R_cc, controls, composite (CC): CONFIRMATORY-ON-MISALIGNED-MASKS; rescored = EXPLORATORY-RESCORED |
| v3.3 ext (VirtualCity) | PREREG_V3_3_EXT.md ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 | 2026-12-05T20:08:41Z | n = 1 scene, only camera 0 has pairs; labelled EXPLORATORY-EXTERNAL by the source (HO §4); NOT-RESCORED |
| v3.3 novelty N1-N3 | v3_3/PREREG_V3_3.md 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493 | 2026-12-06T02:11:47+05:30 | g28-g33 (254 cells): N1/N2 not supported as pre-registered, N3 transfer failure supported (NC); CONFIRMATORY-ON-MISALIGNED-MASKS; rescored in CN |
| D27 correction | none | 2026-12-06 | bug found during V4 pilot, v3_2/v3_3/v3(conf) rescored = EXPLORATORY-RESCORED |
| V4 (INCOMPLETE) | final_eval_v4/PREREG_V4.md 9962797dcf61c390029588e4f49ed8079f31904a64c7542f11dc1341f9e56a01 | 2026-12-06T11:45:01 (no tz); 60-min run from 11:42:22 | 5 scenes generated, only s01 fully captured; primary claim not estimable = NOT SUPPORTED; nothing supported (V4R §0, §2, §5) |

*Status: section 3 done.*

---
## 4. The id-buffer bug (D27)
- **What** (CN §1): `eval/pwlib.read_levels` flips before/after (`[::-1]`) but returns the id buffer untouched (`ids_flip=True` set, never read). Offline consumers (eval/objects.py, eval/metrics.py, eval_v2/*, all v3/v3.2/v3.3 runners) paired ids with A/D unflipped, so per-object medians, confusable pairs, recolour mask, Tier-1 check and SSIM masks used a vertically mirrored mask.
- **How found/verified** (CN §2, D4 D27): found while testing V4 task observers on a pilot render (legend-swatch medians returned sky colour); checked on three captures (v2 g01, v3_2 g22, v3_3 g28; cam0 deutan enhanced). Within-object colour std raw vs flipped 0.100 vs 0.044, 0.105 vs 0.044, 0.096 vs 0.040; chromaticity error vs authored base colour 0.358 vs 0.025, 0.444 vs 0.028, 0.256 vs 0.024.
- **Fix**: V4-side only (`code/fliploader.py`); no frozen file/hash/old output edited.
- **Touches**: v1 eval/, v2, v3 (g16-g21), v3.2, v3.3, v3.3-ext, V4 pilot. **Does not touch** (CN §2): WebGL V5, INTEGRITY_DE, PAGP. Bench and simulator-validation/plate test: "not examined; no capture-mask path found" (CN §4).
- Cells with valid pairs rise: v3_2 87 -> 139, v3_3 168 -> 216 (CN §3).

**Old vs rescored, protan+deutan, held-out S_BRE/S_VIE (RR table rows; CN §3). OLD = CONFIRMATORY-ON-MISALIGNED-MASKS; NEW = EXPLORATORY-RESCORED. Source: final_eval_v4/RESCORE_REPORT.md (PD stratum), CN §3.**

| metric | B1 old | B1 rescored | B6 old | B6 rescored |
|---|---|---|---|---|
| R_HO | 0.991 | 0.946 | 0.986 | 0.975 |
| R_cc | 0.954 [0.816, 1.000] | 0.676 [0.554, 0.794] | 0.930 | 0.848 (CI NOT FOUND) |
| composite (old def.) | 0.483 | 0.259 | 0.701 | 0.568 |
| Kendall | 0.552 | 0.439 | 0.649 | 0.548 |
| SSIM | 0.972 | 0.967 | 0.981 | 0.971 |
| Tier-1 changed/cell | 0 | 0 | 0 | 0 |
Same RR table: B3 R_cc 0.872 -> 0.820, composite 0.471 -> 0.460, Kendall 0.532 -> 0.532; random R_HO 0.806 -> 0.835; Enhanced composite 0.161 -> 0.086.

**UNCHANGED** (verdict same on rescored data, CN §4): H1-H5, H7, H8; V3.2 CORE direction (B1 separates above baselines; B1-Enhanced R_HO 0.648 -> 0.658 supported); random separates (R_HO 0.835; B1-random 0.185 -> 0.112 [0.067, 0.156]); B6 composite > B1 (stronger: 0.70 vs 0.48 -> 0.57 vs 0.26); V2 controls all pass (wrong-observer margin 0.011 -> 0.034 [0.023, 0.044]); PD transfer holds / tritan not (0.974 / 0.125); tritan S_BRE yes, M2 below random (0.405 / -0.832); B1 search beats time-matched random search (R_cc +0.293 -> +0.129 [0.035, 0.205]); N1 not supported as pre-registered; N2 prereg form not supported; N3 transfer failure supported (diff 0.656 -> 0.753 [0.580, 0.998]); N3 explanation "partly" (residual +0.177 -> +0.141 [0.083, 0.245]); WebGL V5, INTEGRITY_DE, PAGP.
**CHANGED** (CN §4): H6 SSIM non-inferiority (supported -> not supported, diff -0.012 [-0.024, 0.001]); "B1 reaches R_cc 0.95 / is the best separator"; V3.2 contrasts B1-Enhanced/Standard composite (not supported -> supported, +0.173 [0.012, 0.334], +0.165 [0.003, 0.328]); B1-Enhanced and B1-M&O10 Kendall (not supported -> supported negative, -0.232, -0.199); B1-Kuhn08 SSIM (-> supported negative, -0.009 [-0.017, 0.000]); B1-M&O10 composite (supported -> not supported, 0.201 [0.001, 0.402], LOSO fails); R6 "displacement cost buys preservation at no separation cost" (removing displacement now raises R_cc 0.676 -> 0.847, B1 minus arm -0.172 [-0.264, -0.109]); N2 "plateau then cliff" (now graded: 0.85, 0.83, 0.79, 0.69 default, 0.26 at 2x, -2.34 at 4x); N3 secondary "supported without M2" (now fails, diff 0.187 [-0.003, 0.475]); v3_3 B1/B6 headline magnitudes (B1 R_cc 0.946 -> 0.685 [0.618, 0.758]; composite B1 0.518 -> 0.255, B6 0.607 -> 0.394).
**NOT-RESCORED (UNTESTED-ON-CORRECT-MASKS)**: v1 Track A; v2 Track A/B, dev/val/test splits, B1 parameter tuning (eval_v2/tune.py, load_best; B1 parameters may not be optimal); v3 extras (A1 diagnoses, ablation table, V3_matched/drop, sweep tag); v3.3 ext VirtualCity.

*Status: section 4 done.*

---
## 5. Master results table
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
| v3_3 composite B1 / B6 | composite | 0.518 / 0.607 -> 0.255 / 0.394 | NOT FOUND | 168 -> 216 | as above | CN §3 |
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
| Composite pass (v3_2) | composite | B1 0.483 -> 0.259; B6 0.701 -> 0.568; B3 0.471 -> 0.460; Enhanced 0.161 -> 0.086; Standard 0.138 -> 0.094 | NOT FOUND | 87 -> 139 | as above | RR |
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
| lighting F1 (final_eval) | F1 | albedo 0.622, sh2 0.701, sh2_shadow 0.751, sh2_cat16 0.763, sh2_full 0.820; Holm p .029/.004/.007/.0003 | NOT FOUND | 20 seeds x 6 lights | EXPLORATORY | FE §2 |
| solver | min dE00 / success | CD 9.16 [8.59, 9.74] / 0.98; DE 9.58 / 0.98; global daltonisation 4.16 / 0.27; Holm .0012, .0068 | as given | 16 seeds | EXPLORATORY | FE §3 |
| optimiser (v3 bench) | min dE00 vs none/Kuhn/daltonise | +4.4 to +5.8 Holm .02-.05; DE better than CD -1.07 [-2.30, -0.15] Holm .098 (n.s.) | as given | 10 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| NSGA-II / CSP object level | | UNTESTED | | | NOT DONE | PR §2; FE row 3b |
| allocator | weighted success at f0.15 | greedy 0.911, DP 0.904, Lagrangian 0.907, uniform 0.051, round-robin 0.418, full 0.961; all Holm p > 0.28 vs greedy | NOT FOUND | 8 seeds | EXPLORATORY | FE §4 |
| allocator (v3 bench) | DP vs greedy/Lagrangian | indistinguishable; both above uniform at 15% (+0.83 wsuccess, Holm .007) | | NOT FOUND (bench run, 12 seeds) | CONFIRMATORY-VALID (bench) | PR §2 |
| calibration | posterior width EIG vs random | -0.12 [-0.13, -0.11] Holm .004; kind accuracy 0.46 vs 0.43 Holm .92 (not improved) | as given | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| calibration (final_eval) | kind accuracy EIG vs random | 0.33 vs 0.29; pred err 0.042 vs 0.055 | NOT FOUND | 4 seeds | EXPLORATORY | FE §a row 6 |
| stabiliser (v3 bench) | flicker vs none | -23 to -50 Holm .010; event-driven final critical success +0.003 at +19 ms; combined/EMA lose 0.10-0.13 critical success (p_holm .19-.23) | | 12 seeds | CONFIRMATORY-VALID (bench) | PR §2 |
| stabiliser (final_eval) | flicker | none 85.3, combined 51.3 (-34, Holm .0096), latency +191 ms | | 14 seeds | EXPLORATORY | FE §a 5a |
| profile error (K2) | min dE00 | CVaR / worst-case lower than point (-0.98 / -1.39, Holm .031) in v3; FE: robust not better than point | | | CONFIRMATORY-VALID (bench) / EXPLORATORY | PR §2; FE §c |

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
| earlier harness (3E) | rendered R_all Std/Enh/B1 | 0.000 / 0.145 / 0.115; B1 refused in 5/8 cells (point predictor) | | 8 triples | EXPLORATORY (superseded by bracket guard, PG 3F) | PG Phase 3E, 3F |
| final_eval WebGL | rendered R_all Std/Enh/B1; refused | 0.000 / 0.088 / 0.368; 0/6 refused | | 18 cells, n=1 each | EXPLORATORY | FE §7 |
| server /correct latency | p50/p95 ms | 4 objects: 7.6/9.4 cold, 4.0/4.8 warm; 100 objects: 79/114 cold, 60/96 warm (12.7 req/s) | | | EXPLORATORY | FE §a row 9 |
| server concurrency | throughput | 13.2 req/s at 4 clients, 13.1 at 8, p95 903 ms (effectively serial) | | | EXPLORATORY | FE §9 |

### 5g. PAGP (M1 MacBook Air; load/idle caveat on every row: criterion load < 1.5 NOT met, D9/D16 in D3)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| CPU NEON, night_all (3.83 M distances; seq median 580.9 ms) | speedup vs seq C++ | 1.31x | [1.30, 1.32] | >= 35 samples | UNAFFECTED-BY-ID-BUG; CONFIRMATORY-V3.1 | PR §5 |
| OpenMP 2 / 4 / 8 / 10-guided threads | speedup | 1.91x / 3.26x / 4.18x / 4.54x | [1.89,1.93] / [3.23,3.29] / [4.14,4.37] / [4.51,4.66] | | same | PR §5 |
| parallel efficiency 2/4/6/8/10 | efficiency | 0.97 / 0.82 / 0.62 / 0.53 / 0.42 | | | same | PR §5 |
| Metal / hybrid-75 (night_all) | speedup | 10.3x / 14.2x (OpenMP-10 4.4x); syn_large 10.3x / 15.0x; fog_all 3.3x / 4.1x (hybrid not better than OpenMP) | | | same | PR §5 |
| small batches | speedup | day_b6 4 threads 2.90x, 10 threads 1.90x; 642-distance batch: OpenMP 0.99x, Metal 0.22x | | | same | PR §5 |
| second baseline: vs Python reference (v3_2 re-run) | speedup vs Python | omp4 5.0x, omp8 6.6x, omp10-guided 7.0x, NEON 1.76x; vs seq C++: omp4 3.74x, omp8 4.97x (CSV 4.96), omp10 5.26x; C++ seq vs Python 1.34x | CSV CIs in WS | 3 Python reps | UNAFFECTED-BY-ID-BUG; v3_2 run under load 2.69-4.27 | RV R8; WS |
| weak scaling | efficiency | 0.98 (2), 0.95 (4), 0.64 [0.61, 0.66] (8) | as given | 20 samples | same | RV R8; WS |
| compute-bound probe | slope / traffic | 0.97 / 4% of 5.6 GB/s copy bandwidth; "consistent with compute-bound", no hardware counters | | | same | RV R8 |
| final_eval PAGP (older run) | speedup medians | NEON 1.25x; OpenMP-10 2.43x (max 3.71x); Metal 2.33x; hybrid 4.10x (19.8x largest); GPU run started at load about 10 | | | EXPLORATORY | FE §a 10b, §10 |
| correctness | max abs dE00 vs seq | CPU bit-identical; worst GPU 9.7e-12 (v3), Metal/hybrid <= 2.5e-11 (FE) | | | UNAFFECTED-BY-ID-BUG | PR §5; FE §10 |

### 5h. Power and V4 (incomplete)
| feature | metric | value | CI | n | status | source |
|---|---|---|---|---|---|---|
| V4 primary claim | B1 and B6 vs 5 comparators, worst-case composite | NOT ESTIMABLE (G = 1); worst-case composite 0.00 for every method in s01 | infinite / not estimable | 6 cells, 1 scene | NOT SUPPORTED (per rule); CONFIRMATORY-VALID design, test not runnable | final_eval_v4/V4_RESULTS.md §2 |
| V4 s01 Kendall | Kendall | B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306 (threshold 0.56 unmet) | none | 6 cells | EXPLORATORY (descriptive, one scene) | V4R §2 |
| V4 s01 held-out R_cc | mean R_cc | B6 0.54, B3 0.41, B1 0.14 | none | 6 cells | EXPLORATORY | V4R §2 |
| Task A (s01, descriptive, simulated observer) | pair separation | original 0.847, identity 0.669, random 0.739, B1 0.757, B6 0.759, B3 0.709, Standard 0.842, Enhanced 0.760 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| Task B (s01, descriptive) | legend-matching accuracy | original 1.000, identity 0.823, random 0.369, B1/B3/B6 0.823 each, Standard 0.851, Enhanced 0.879, hue rotation 0.879 | none | 6 cells | EXPLORATORY (descriptive only) | V4R §3 |
| power (from rescored v3_2) | scenes needed 80% / 90% | B1 vs comparators 32 / 39; B6 6 / 7; B1 vs B6 non-inferiority (margin 0.15) 25 / 31; power with 24 scenes 0.61 (B1 arms) | | | EXPLORATORY-RESCORED | V4R §1 |

*Status: section 5 done.*

---
## 6. Good results vs weak results
**Good**
- Rendered-vs-predicted agreement (r = 0.986, MAD 0.030): independent of the id bug, measured in real WebGL (PR §6).
- Guard: 0/72 false refusals, swap faults caught 8/9 (PR §6): small CIs on the false-refusal side.
- Tier-1 never changed by B1/B3/B6 (0 before and after rescoring): constraint holds under both mask conventions (RR).
- PD simulator transfer 0.974 [0.944, 1.025] (CN §3): robust after rescoring.
- B1 over Enhanced/Standard/Kuhn08/M&O10/error-shift on separation: direction unchanged, large (CN §4).
- B1 search beats time-matched random search, R_cc +0.129 [0.035, 0.205] (CN §4): survives, smaller.
- PAGP: correct (bit-identical CPU, 9.7e-12 GPU) and 10-15x with Metal/hybrid on large batches (PR §5): engineering result, load-contaminated.
- Honest negatives are documented (N1, N2 not supported, H6 flip, V4 not estimable).

**Weak**
- Random recolouring reaches R_HO 0.835: separation alone has a high floor (RR).
- B1 is not the best separator (B3 0.820, B6 0.848 > B1 0.676) and pays in Kendall 0.439 and composite 0.259 (RR).
- Tritan: transfer ratio 0.125, CI [-0.167, 0.401] includes 0; M2 below random (-0.832) (CN §3).
- Displacement cost now costs separation (R_cc 0.676 -> 0.847 without it) (CN §4).
- Wrong-observer margin is small: +0.034 R (CN §3); AUC vs wrong observer 0.539 (old, NC).
- Authored-fault catch 0/9: guard does not detect a missing correction (PR §6).
- No B1 component helps R_all; calibration does not recover observer kind; shadows no effect; allocator MCKP no gain over greedy (PR §2; FE §4).
- 6 scenes, one generator: wide CIs; many old magnitudes were measured on misaligned masks.
- v2/v1 and B1 tuning not rescored (CN §4).
- V4: 1 scene, nothing estimable (V4R §0).
- Kernel timings disagree across runs and were not on an idle machine (section 17 consistency).

*Status: section 6 done.*

---
## 7. Novelty assessment
Verdict columns: pre-registered (PV) = NC; rescored (RS) = CN §4; literature (LIT) = LN (shallow search, 2026-12-06; absence of a hit is not proof of absence).

| claim | PV verdict | RS verdict | LIT verdict | What it does NOT show |
|---|---|---|---|---|
| N1 random recolouring beats published methods on separation-only metrics | NOT SUPPORTED as pre-registered (criterion c: composite tie 0.000 vs 0.000); a, b, d pass (+0.52 [0.39, 0.55]; +9.5 [3.5, 15.1]; AUC 0.979 [0.961, 0.994]) | UNCHANGED not supported; R +0.454, mean dE +14.2, c still 0 vs 0; TRI M2 criterion d now passes | novel to our knowledge, with CVD-MET and 2021 survey unread | Random is below B1/B3/B6 on R; claim is about four palette/image-level reproductions, not original full pipelines; not human perception (NC) |
| N2 sweep traces a trade-off above published at matched preservation | NOT SUPPORTED as pre-registered (7 of 9 testable combinations; Kuhn08 and Standard fail on Kendall axis); plateau-then-cliff | UNCHANGED prereg form; Kendall axis Kuhn08 +2.77 [0.69, 4.25], Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails; plateau description CHANGED to graded trade-off | partly anticipated (trade-off is the standard framing; only object-level Tier-1-protected sweep/front is ours) | Baselines barely separate (R_cc -3 to -4), so "above them" is an easy bar; B6 also on the front; no extrapolation (NC) |
| N3 simulator dependence (tritan) | transfer failure SUPPORTED (0.82 vs 0.16); explanation "partly" (residual +0.18 [0.12, 0.23]); secondary supported only without M2 | UNCHANGED transfer failure (0.774 vs 0.022); explanation partly (+0.141 [0.083, 0.245]); secondary CHANGED to not supported | partly anticipated (model differences known; transfer failure/tritan not quantified in sources read) | Which simulator is correct; that M2 is wrong; causal direction (NC) |
| (a) object-level correction | n/a | n/a | not claimed novel as an idea (verified Hue4U is per-pixel; patents unverified) | only our evaluation protocol |
| (b) safety-priority tier | n/a | n/a | patent snippets only, unverified | |
| (e) rendering-in-the-loop WebGL validation | n/a | UNAFFECTED | not found by shallow search | not a novelty verdict |

**Literature sources UNVERIFIED and to be read by hand** (LN): L4 CVD-MET (Optics Express 2022; handle 10481/77737; title/authors/DOI unverified); L5 survey of CVD recolouring evaluation (Springer s00371-021-02240-0, 2021); L6 Image Adaptation for CVD Viewers Using Vision Transformers (WACV 2025); L7 Luque et al. 2013 (Color Research & Application) and the DaltonLens notebook; L8 Unity VisionUtility / Unreal forum; L9 Capilla et al. 2004; L10 behavioural daltonization evaluation (ResearchGate); patents US 9398844, 10565872, 12430816, 11657545 (claims unread). Also R7: Rasche 2005, Huang 2007, Fidaner 2005 report (full text unreadable), Flatla and Gutwin CHI 2012 (DOI found was a different paper; citation needs a human check), 2018+ methods. VERIFIED: L1 Hue4U (arXiv:2509.06776), L2 Machado 2009 (project page), L3 CVDLoss (arXiv:2603.09832).

*Status: section 7 done.*

---
## 8. Baseline fidelity
| method | status | why (source) |
|---|---|---|
| Brettel 1997 (sim) | reproduced (partial verification) | from paper text; only abstract readable, anchors 575/475, 660/485 nm confirmed (R7; PR §4) |
| Viénot 1999 (sim) | reproduced from printed constants, constants UNVERIFIED | PR §4 says matched; HO/RV R5: Viénot constants and copunctal points not obtainable; V1b "not testable" (disagreement, §17) |
| Machado 2009 (sim) | reproduced | matrices equal published table, max abs diff 0 (RV R5); M1 = colour-science call so V1a is near-tautological (PR §3) |
| Kuhn 2008 | approximated (palette-level core) | Verlet step/damping not in paper; steps 1 and 3 replaced (PR §4; NC N1) |
| M&O 2010 | approximated / partly reproduced | image level; cross-view temporal coherence, not video (PR §4, §8) |
| Error-shift daltonisation (Fidaner 2005) | approximation under its own name | matrix from common implementations, not from the report (R7) |
| Hue rotation (HUEROT/X1) | approximation, NOT Huang 2007 | R7 |
| Rasche 2005 | not reproduced | no fetchable text/code (R7) |
| Huang 2007 | not reproduced | same |
| Flatla and Gutwin SSMRecolor | not reproduced | not found; ACM 403 (R7) |
| Swin 2023 | not reproduced | no licence, no weights, CUDA only (PR §4) |
| InnoColor/DALT-NET, Hue4U 2025, Zhu/DaltonGAN | not reproduced | weights external / no matrix or code / not verified (PR §4) |
| 2018+ methods generally | not reproduced | no permissively licensed recolouring code found (R7) |
| Legacy X1-X6 (v2) | approximations written from memory, exploratory only | PR §4 |
| Standard, Enhanced | the app's shipped corrections (own code) | PG |

*Status: section 8 done.*

---
## 9. Reviewer-concern matrix (RV; "after D27" from CN)
| concern | status (RV) | after D27 | evidence |
|---|---|---|---|
| R1 metric (random floor, held-out, chance-corrected) | partly resolved | R_cc 0.68; random 0.835; V2 controls still pass | RV; CN §3-4 |
| R2 Pareto / matched preservation | partly resolved | matched-sweep part moved to N2: Kendall-axis partly supported now; B6 on front | RV; NC; CN §4 |
| R3 circularity (held-out, cross-simulator) | partly resolved | PD small circularity (0.974), tritan large (0.125) | RV; CN §3 |
| R4 scenes and inference | unresolved beyond our generator; inference part resolved | external n=1 single view, NOT-RESCORED; built-in WebGL 44/45 unsettled | RV; HO §5; D3 D17, D22 |
| R5 beyond model observers | partly resolved (no human evidence) | plate test uninformative; sim validation not affected | RV R5; D3 D18 |
| R6 components | resolved (claim narrowed) | CHANGED: displacement cost now costs separation | RV; CN §4 |
| R7 baselines | resolved for severity-format bug; baselines unresolved | unchanged | R7; RV |
| R8 kernel (baselines, weak scaling, compute-bound) | partly resolved | unaffected; idle criterion NOT met | RV R8; D3 D16 |

*Status: section 9 done.*

---
## 10. Claims, corrected for the id bug
**SUPPORTED** (label in brackets)
- Constrained-search recolouring (B1, B3, B6) separates confusable pairs far above Enhanced/Standard/Kuhn08/M&O10/error-shift/hue-rotation under held-out simulators, protan+deutan [EXPLORATORY-RESCORED, CN §4; CONFIRMATORY-ON-MISALIGNED-MASKS in the original].
- B1/B3/B6 change no Tier-1 object (0) [same].
- Rendered separation tracks solver predictions (r 0.986) [UNAFFECTED-BY-ID-BUG].
- Guard: no false refusal in 72 cell-repeats; swap faults caught 8/9 [UNAFFECTED].
- Cross-simulator transfer for protan/deutan (0.974); fails for tritan (0.125, CI includes 0) [EXPLORATORY-RESCORED].
- B1 search beats time-matched random search (+0.129) [EXPLORATORY-RESCORED].
- Lighting model (SH-L2, CAT16) improves F1; shadows do not [CONFIRMATORY-VALID, bench].
- PAGP correct; speedups with load caveat [UNAFFECTED].
**NOT SUPPORTED**
- B1 is the best separator / reaches R_cc 0.95 [CHANGED by D27].
- B1 preserves relationships as well as Enhanced (H7, Kendall -0.220); B1 SSIM non-inferior to Enhanced (H6, now fails).
- N1 and N2 as pre-registered [CONFIRMATORY-ON-MISALIGNED-MASKS, unchanged on rescore]; N3 secondary without M2 [CHANGED].
- V4 primary claim (not estimable) [NOT SUPPORTED by rule].
- Each B1 component improves R_all; calibration recovers observer kind; EIG; MCKP beats greedy; guard catches missing corrections (0/9); R discriminates wrong observer (AUC 0.54).
**UNTESTED**
- Human legibility/preference; real colour-vision measurements; v1/v2 and B1 tuning on correct masks; external scenes beyond one single view; tritan with a validated simulator; severity sweep, CLIP/pretrained-model observers, richer-scene replication (needs >= 6 scenes for B6 arms, about 32 for B1 arms, V4R §5); NSGA-II/CSP; LOSO re-tuning; time-budget sweep; other GPUs/machines; built-in WebGL scenes.

*Status: section 10 done.*

---
## 11. Limitations and threats to validity
- Simulated observers only; simulators share lineage (Machado, Vienot, Brettel); no human study (STUDY_PROTOCOL.md is a power-based protocol, no participants).
- Synthetic scenes from one generator (g16-g33; V4 scenes also ours, "NOT independent, NOT external", PV4 header); 6-scene CIs are rough (CC); one external scene, single view with pairs only in camera 0, all objects labelled uncertain, Tier-1 not evaluated (D3 D22).
- Tritan: simulators disagree (inter-simulator dE00 8.06 vs 2.27, NC); M2 unvalidated.
- Thresholds of the composite (Kendall >= 0.5, SSIM >= 0.95, R >= 0.5) were round numbers chosen after seeing g16-g21 means (PR V3.2 section); V4 thresholds were derived from rescored v3_2.
- Misaligned masks affected every pre-V4 offline number; rescored values are exploratory (data already seen).
- One machine (M1 MacBook Air, fanless); load not idle for PAGP (loads 1.9-5.5, 2.69-4.27, about 10 at one GPU start); V4 capture ran under load 70-330 (D31, D33).
- V4 incomplete: s02-s05 not captured; G = 1.
- Held-out simulators share lineage with M1; matched-preservation sweeps use our own alpha interpolation (PR V3.2 limitations).
- Baselines are re-implementations; Rasche, Huang, 2018+ not reproduced; Viénot constants unverified.
- R can be satisfied by random colouring; B1 optimises under M1 which is in headline R_all (held-out added post hoc, D5).
- WebGL path is one engine (headless Chromium, ANGLE Metal); built-in scenes not run.
- Authorship/licence: authorship not recorded (section 2); no LICENSE file found at the repo root (`ls LICENSE*` matched nothing); VirtualCity licence LicenseRef-3DRT-Testing text is not in the repo and renders are licence-unclear (do not publish, D3 D23, HO §6); Sponza licence unclear (D19), Sponza copies present; docs/final_eval_v3/external_scenes/LICENSES.txt exists.

*Status: section 11 done.*

---
## 12. Not done and why
- Five built-in WebGL scenes (industrial, railway, hospital, airport, supermarket): cells never settle in the harness window (industrial 429 s/cell); 44/45 unsettled; no re-engineering allowed (D3 D10, D17).
- Sponza: no object names, interior camera path unsupported, licence unclear (D19).
- Other external scenes: none supplied (RV R4).
- Rasche, Huang, Flatla/Gutwin, 2018+ methods, Swin, InnoColor, Hue4U, DaltonGAN: not reproducible (R7; PR §4).
- Viénot constants/copunctal points verification (RV R5).
- Weak scaling in v3 harness (reported only in v3_2); idle-machine PAGP; PAGP in V4 (load 8.49/50.40/84.26, D33).
- Time-budget sweep; LOSO re-tuning; NSGA-II/CSP object level; Lamp-state task 2; K5 black-box/self-labelling; illuminant re-render; supplied01 baseline; B5, B8; cue augmentation (FE §11, §c).
- Plate test: uninformative (D18). Human study: NOT DONE.
- V4: s02-s05 capture; tritan; severity sweep; Task B-CLIP/pretrained detector; threshold-based discriminability; PAGP re-run (D30-D33; V4R §3, §6).
- Rescoring of v1, v2 (incl. B1 tuning), v3 extras, v3.3 ext (CN §4).
- TEST-split re-score (needs user decision, FE intro).
- Tests for ext scripts (gen_ext_labels, capture_ext, run_ext, analysis_ext) (HO §5).
- VirtualCity results are not in PAPER_RESULTS.md, tables or figures (HO §5).

*Status: section 12 done.*

---
## 13. Manual cleanup and housekeeping checklist (nothing deleted by me; I cannot run git, so git status is from the session-start snapshot)
- [ ] Symlinks in `examples/` (observed now): gen_g16..gen_g21 and v3fresh_g16..v3fresh_g21 -> docs/final_eval_v3/scenes/out/g16..g21 (unused; v3fresh_* needed only to re-run v3 or reproduce_v3.sh). gen_g01..gen_g15 point to eval_v2/scenes/out (earlier phase; decide). No v3fresh_g22..g33, v3ext, v4rich links remain.
- [ ] `.e2e-cache/` is 8.8 GB; contains cap_g01..g33, cap_vcity, ext_labels, cap_p01-p04 (V4 pilots), cap_s01-s03, cap_road/test/city_street/hospital/industrial/railway etc. HO §6 names cap_vcity and ext_labels explicitly; PG names vite/profile_app and examples/v4rich_p01..p04 (not present now).
- [ ] Pilot folders: docs/final_eval_v4/data/pilot_captures (3.3M), pilot_captures2 (23M), pilot_captures3 (7.8M), pilot_rows.
- [ ] Captures folders (keep for re-scoring unless you decide otherwise): final_eval_v3/data/captures 424M; v3_2/data/captures 424M; v3_3/data/captures 637M; v3_3_ext/data/captures 106M; final_eval_v4/data/captures 18M.
- [ ] Sponza: docs/final_eval_v3/ex/ (51M, misplaced, UNUSED, D19) and root glTF-Sample-Assets/ (95M, untracked). Licences unresolved.
- [ ] VirtualCity: docs/final_eval_v3/external_scenes/ (14M incl. LICENSES.txt) and v3_3_ext/data/captures (106M renders): do not publish or commit before the 3DRT licence is read (text not in repo; Khronos glTF-Sample-Assets LICENSES folder).
- [ ] Servers: `ps` found no vite/profile_app process now.
- [ ] Git (user only), snapshot at session start: modified docs/PROGRESS.md, docs/STUDY_PROTOCOL.md, tests/test_clip_compat.py, viewer/src/live/look.test.ts; untracked assets/, docs/final_eval/, docs/final_eval_v3/, docs/final_eval_v4/, examples/gen_g16..21, examples/v3fresh_g16..21, glTF-Sample-Assets/. Re-run `git status` yourself; it may now also show this file.
- [ ] Large generated docs before committing: final_eval_v3/NUMBERS_SO_FAR.md (925 KB), final_eval_v4/RESCORE_REPORT.md (164 KB).

*Status: section 13 done.*

---
## 14. Paper-writing guide
**Title framing**: "Separation is cheap, preservation is the problem: constrained object-level recolouring for colour-vision deficiency in 3D scenes, evaluated with simulated observers and controls" (do not claim "best method", do not claim human benefit).

**Abstract skeleton (<= 200 words; supported claims only; rescored values EXPLORATORY-RESCORED)**
People with colour-vision deficiency can lose the distinction between objects that differ only in colour. We study object-level palette recolouring in dynamic 3D scenes, with a safety tier (Tier-1) that is never altered, and evaluate it with simulated observers only; no human data exist. On synthetic scenes from one generator, with simulators held out from the optimiser, constrained-search recolouring (B1) separates confusable pairs far more than shipped and published baselines (rescored R_cc 0.68, 95% CI 0.55-0.79; baselines negative), changes no Tier-1 object, and its rendered separation tracks solver predictions in real WebGL (r = 0.986). Two controls qualify this: random recolouring already reaches held-out separation 0.84, and every constrained method pays in rank-order preservation (B1 Kendall 0.44). A sibling method (B6) preserves more and passes the composite more often (0.57 vs 0.26). Transfer across simulators holds for protan and deutan (ratio 0.97) but not tritan (0.13, CI includes 0). An id-buffer misalignment found after the main evaluation lowered headline separation from 0.95 to 0.68; we report both. Findings are exploratory after rescoring, and a pre-registered replication on richer scenes was incomplete.

**Contributions (supported only)**: (1) object-level constrained recolouring with Tier-1 protection and an evaluation protocol with random/identity/wrong-observer controls; (2) measured metric weakness (random R_HO 0.835; AUC vs wrong observer 0.539); (3) simulator-transfer result PD vs tritan; (4) real-WebGL rendered-vs-predicted validation and guard behaviour (incl. the authored-fault failure); (5) a documented measurement-bug correction with old vs rescored tables; (6) PAGP kernel study (separate engineering section).
**Tables/figures**: Table = section 4 old/rescored B1 and B6 (keep both columns); R1 table from RR with controls; transfer matrix (NC/CN); V5 scatter and guard table (PR §6); N2 sweep figure (rescored version); V4 s01 figure only in an appendix. Figures exist at final_eval_v3/figures, v3_2/figures, v3_3/figures, final_eval_v4/figures (fig_primary, fig_taskA_vs_taskB).
**Limitations/appendix**: v3 H1-H8 (legacy R_all, superseded); N1-N3 (negative/partial); ablations; PAGP; V4; external VirtualCity (no images; licence); tritan details.
**Must stay beside the claims they qualify**: random R_HO 0.835 beside every separation number; Kendall 0.439 / composite 0.259 beside B1; B6 > B1; tritan 0.125 beside transfer; "simulated observers, 6 synthetic scenes" beside any scene-level claim; misaligned-mask old numbers labelled; guard authored-fault 0/9 beside guard claim; PAGP load caveat beside speedups; N1/N2 "not supported as pre-registered" beside any novelty statement.

*Status: section 14 done.*

---
## 15. Reproduction index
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

*Status: section 15 done.*

---
## 16. Open questions for the authors
1. Who authored which component (code, specs, evaluation)? No named attribution found.
2. Which of the two timestamps in final_eval_v3/logs/prereg_frozen_at.txt belongs to PREREG_V3 and which to V3_1? V4's timestamp has no time zone.
3. Which licence applies to the repo itself (no LICENSE file found)? What does LicenseRef-3DRT-Testing allow for VirtualCity renders; Sponza's licence?
4. v1 Track A headline numbers: not in the files I was asked to read; where should the paper take them from, and do you want v1/v2/B1 tuning rescored on correct masks?
5. Still missing after lookup: a CI on R_HO itself (v3_2, B1/B3/B6; only R_cc and R_HO-minus-random CIs exist), and aggregate rescored naturalness for v3_2/v3_3 (per-cell rows only).
6. Why do the same-named PAGP quantities differ across three runs (section 17)? Which run is the one to report?
7. Which rendered-B1 R_all (0.635, 0.368 or 0.115) is the reference for the paper (different harness versions/scenes)?
8. v3 H1-H5 were registered on R_all (includes M1 which B1 optimises); do you want them reported at all given V2 failure on R_all?
9. Is the V4 s01 Kendall shortfall (B1 0.198 vs 0.439 in v3_2) a scene property or a generator property? Not determinable from the files.
10. Should V4 be completed (s02-s05) before submission? Power needs about 32 scenes for B1 arms (V4R §1).
11. v3_2 and v3 `data/captures` are both 424M: identical content or coincidence? Not checked.

*Status: section 16 done.*

---
## 17. Consistency check
**Disagreements: origin of each number and which to cite** (lookup only; campaign identities taken from the source files' own descriptions)
| # | disagreement | origin of each number | cite |
|---|---|---|---|
| 1 | Kernel speedup, night_all | PR §5 (4 thr 3.26x, 10 guided 4.54x, NEON 1.31x) = v3 PAGP run, CONFIRMATORY-V3.1, interleaved rounds, >= 35 samples, load 1.9-5.5. RV R8 / WS (3.74x, 5.26x, NEON 1.32x) = v3_2 re-run, 3 Python reps, load 2.69-4.27. FE (OpenMP-10 median 2.43x, NEON 1.25x) = earlier final_eval run, a median over all workloads (small ones included), GPU run started at load about 10 | PR §5 for CPU/GPU speedups (pre-registered, per-workload CIs); RV R8/WS only for the Python-reference baseline and weak scaling; do not cite FE medians. State the load caveat |
| 2 | Rendered B1 R_all 0.635 / 0.368 / 0.115 | PR §6 0.635 (solver 0.665) = v3 V5, 8 scenes x 3 observers x 3 repeats, n = 60 cell-repeats. FE 0.368 = 6 scene/observer triples, one run each, includes protan 0.5 cells with 0. PG 3E 0.115 = 8 triples, earlier guard (point predictor), B1 refused in 5/8 | PR §6 (0.635) |
| 3 | Guard refusals 0/72, 0/6, 5/8 | PR §6 0/72 = v3 campaign, bracket guard. FE 0/6 = final_eval, bracket guard, one scene. PG 3E 5/8 = point predictor, superseded by 3F | PR §6 (0/72, Wilson [0.000, 0.051]) |
| 4 | Tier-1 under Standard/Enhanced in WebGL | PG 3E = earlier harness (says they change Tier-1). FE §7 = strict rendered measure, 18 cells n = 1 (0 for all). Offline Enhanced Tier-1 is 0.35 rescored (CN) | For B1: 0 (PR §6 / FE). For Standard/Enhanced cite the offline rescored value 0.347-0.468 (conf_conditions.csv, RR), not the WebGL values |
| 5 | Calibration kind accuracy 0.46/0.43 vs 0.33/0.29 | PR §2 = v3 bench (CONFIRMATORY-V3.1, Holm .92). FE = final_eval default config, 4 seeds | PR §2; say both are near chance |
| 6 | Lighting F1 effects | PR §2 = v3 bench, seeds 31001-31012, confirmatory, effect sizes with CIs. FE §2 = 20 seeds, k3_ablation seed 0, absolute F1 | PR §2 for effects; FE only as an absolute-F1 illustration, labelled EXPLORATORY |
| 7 | Viénot constants | PR §3 V1d = check against constants as read from the paper (circular). RV R5 / HO §5 = later, states constants and copunctal points could not be obtained | RV R5 / HO (unverified) |
| 8 | D-numbering | HO §3 lists D1-D23 (written before D24-D26); D3 file has D1-D26 | D3 file |
| 9 | Server 12.7 vs 13.2/13.1 req/s | FE table = warm, 100 objects; FE §9 = concurrent 4 and 8 clients. Both from data/server_latency.csv | cite with conditions: single-client warm and concurrent figures separately |
| 10 | v3_3 random R_HO 0.835 equals v3_2 rescored 0.835 | RESOLVED by lookup: old v3_3 PD HO random 0.835 [0.787, 0.875] (RR n1_methods OLD) and v3_2 rescored 0.835 (R1_PD.csv) are different data sets, coincidentally equal. v3_3 rescored random is 0.845 [0.831, 0.857] (RW33) | v3_2 rescored 0.835 for the core table; v3_3 rescored 0.845 for replication |
| 11 | PREREG_V4 "section 8" | frozen-file typo, section is 5 (D4 D30) | D4 D30 |
| 12 | Displacement "no separation cost" vs 0.676 -> 0.847 | CC = old (misaligned); CN = rescored | CN (rescored); cite old only as the superseded value |
| 13 | Composite B1-Enhanced +0.32 not supported vs +0.173 supported | CC old; CN rescored | CN |
| 14 | Rounding (0.48 vs 0.483 etc.) | CC/PROGRESS rounded vs RR | RR 3-decimal values |

**Still NOT FOUND after the lookup**: a CI on R_HO itself for v3_2 B1/B3/B6 (only R_cc and R_HO-minus-random CIs exist); aggregate rescored naturalness violations for v3_2 and v3_3 (per-cell rows only in data/rescored/v32/rows, v33/rows); v1 Track A headline numbers; g16-g27 scene seeds; rescored VirtualCity numbers (NOT-RESCORED).
**Note**: rescored H1-H5/H8 use n = 216 cells (old n = 156/102 excluded cells without pairs); R1_PD.csv carries label CONFIRMATORY-V3.2 inside the file, but the values are the EXPLORATORY-RESCORED ones.

**Section status log**: 1-17 done. No git run.
