# QUICK2_RESULTS — EXPLORATORY-RESCORED, simulated observers, no new captures/method runs. Plan: QUICK2_PLAN.md sha256 ec41aac4...99b8 (verified unchanged after compute; frozen before).
Code: quick2.py (seed 20270301, 10000 scene-cluster bootstrap resamples). Data: docs/final_eval_v3/v3_3/data/captures g28-g33 (6 scenes, 216 cells, 9 observers) read via D27 flip fix (docs/final_eval_v4/code/fliploader.py). **All CIs rest on 6 scenes. Nothing confirmatory.**

## Status per item
1. FCR identity / Standard / Enhanced: DONE (quick2/fcr_summary.csv, fcr_cells.csv).
2. FCR random, hue rotation, Kuhn08, M&O10, error-shift, B1, B3, B6: NOT AVAILABLE. Rows are scalar only (docs/final_eval_v4/data/rescored/v33/rows/*.json); these methods' per-object colours were never stored (computed in memory, docs/final_eval_v3/v3_3/code/run_v33.py); re-running forbidden.
3. FCR Tier-1 (separate): DONE for identity/Standard/Enhanced (same files).
4. FCR 5.0 sensitivity: DONE (rows thr=5.0).
5. CVC identity / Standard / Enhanced: DONE (quick2/cvc_summary.csv, cvc_objects.csv).
6. CVC for all other methods: NOT AVAILABLE (no per-camera corrected colours stored).

## FCR (moved > thr dE2000; negatives = visible objects in no confusable pair under M1,M2,M3,S_BRE,S_MAC,S_VIE[non-tritan]). Source: quick2/fcr_summary.csv
Negative-control objects: 1504 over 216 cells (all), 421 Tier-1 (20 cells have none).
| method | subset | thr | FCR [95% CI] (all obs) | prot+deut | tritan |
|---|---|---|---|---|---|
| identity | all | 2.0 | 0 | 0 | 0 |
| Standard | all | 2.0 | 0.136 [0.105, 0.165] | 0.128 [0.087, 0.175] | 0.151 [0.080, 0.222] |
| Enhanced | all | 2.0 | 0.212 [0.192, 0.238] | 0.203 [0.188, 0.220] | 0.231 [0.196, 0.271] |
| Standard | all | 5.0 | 0.090 [0.066, 0.120] | 0.083 [0.063, 0.104] | 0.104 [0.051, 0.163] |
| Enhanced | all | 5.0 | 0.154 [0.132, 0.174] | 0.146 [0.132, 0.160] | 0.170 [0.127, 0.211] |
| Standard | Tier-1 | 2.0 | 0.209 [0.151, 0.262] | 0.229 [0.155, 0.312] | 0.172 [0.087, 0.291] |
| Enhanced | Tier-1 | 2.0 | 0.199 [0.151, 0.250] | 0.223 [0.139, 0.323] | 0.172 [0.117, 0.236] |
| Standard | Tier-1 | 5.0 | 0.142 [0.087, 0.201] | 0.148 [0.088, 0.227] | 0.140 [0.051, 0.267] |
| Enhanced | Tier-1 | 5.0 | 0.141 [0.090, 0.202] | 0.161 [0.091, 0.273] | 0.128 [0.059, 0.212] |

Identity = 0 by definition (pipeline control: medA vs medA). Caveat: moved = median colour of the captured corrected render D vs original render A; render-side differences (not only recolouring) cannot be separated from stored data. Tier-1 objects moved here means the viewer variants altered them (B1/B3/B6 are 0 by hard constraint, docs/final_eval_v5/quick/QUICK_RESULTS.md section 1; not re-derived here).

## CVC (mean pairwise dE2000 of an object's colour across cameras, objects seen in >=2 cameras; lower = more consistent). Source: quick2/cvc_summary.csv
| method | CVC [95% CI] | minus identity [95% CI] | n object-observer |
|---|---|---|---|
| identity (original colours) | 6.32 [5.93, 6.70] | 0 | 696 |
| Standard | 7.67 [7.14, 8.22] | +1.35 [1.08, 1.59] | 696 |
| Enhanced | 8.70 [7.73, 9.64] | +2.38 [1.73, 3.02] | 696 |

Strata (protan+deutan / tritan) in the CSV, same pattern. Identity CVC is large (view-dependent shading in A), so raw CVC mixes shading and correction effects; use "minus identity".

## Claims
- Supported (descriptive, 6 scenes, simulated): Standard and Enhanced move a non-trivial share of objects that are in no confusable pair (13.6% and 21.2% at 2.0; 9.0% and 15.4% at 5.0); Enhanced > Standard overall (CIs do not overlap at either threshold). Both raise cross-camera colour spread over the uncorrected render (CI of difference excludes 0).
- Not supported: Standard vs Enhanced differ on Tier-1 FCR (CIs overlap); any claim that B1/B3/B6 have lower FCR or better CVC (no data).
- Untested: FCR and CVC for random, hue rotation, Kuhn08, M&O10, error-shift, B1, B3, B6; whether hard-constraint methods beat Standard/Enhanced (needs a run that stores per-object colours, outside this task); real observers.
