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
