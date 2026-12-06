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
