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
