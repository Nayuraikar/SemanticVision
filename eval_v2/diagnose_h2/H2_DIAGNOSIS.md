# H2 diagnosis (read-only, stored cells in eval/data; no new capture; Track A H2 unchanged and still reported as FAILED)
Scripts: diagnose.py (cells_changed.csv), classify.py (classification.csv, h2_recompute.json). 1805 Tier-1 object observations in 222 stored cell groups (measurement + shipped), 569 changed by dE00>1.0 under Standard and/or Enhanced.

## Tolerance and definitions
- "Changed" = dE00 > 1.0 between A and D median colour of the object's 3x3-eroded mask (eval/metrics.py CHANGE_DE; render noise floor from the pre-reg). Visible = >=30 eroded px (eval/objects.py MIN_OBJ_PX).
- Eval-side Tier 1: eval/objects.py:12 `tier1(lab)` = role status_indicator|wayfinding OR EMERGENCY regex on `class + " " + noun`.
- Corrector Tier 1: viewer/src/live/paletteCorrectorEnhanced.ts:25 `isTier1` = `o.lamp || role status_indicator|wayfinding || EMERGENCY.test(o.cls)`, with `lamp` = role status_indicator or class light|indicator with tag signal|hazard (paletteApplyV2.ts:39, sim/scope.ts:6) and `cls = noun ?? class ?? o.class` (paletteApplyV2.ts:46). Standard v2 has no Tier concept (paletteCorrectorV2.ts); Enhanced states Tier 1 "is exactly what v2 gives" (paletteCorrectorEnhanced.ts:1-3), so v2 itself recolours Tier 1 by design (lamp pair separation).
- Python port of the corrector rule: diagnose.py `corr_tier1` (port, uses stored labels; the scene's raw `o.class` is not stored, label class used: small residual uncertainty, unverified).
- Disagreements (objects where eval list != corrector rule): 0 objects the eval list counts and the corrector does not; objects the corrector counts and the eval list does not (e.g. traffic-light visor/headlight/brake-light `light` objects with tag signal|hazard, since `lamp` is tag-based): 34 Enhanced-changed observations (city_street, all class `light`).

## Classification rules (thresholds fixed in classify.py before counts were seen)
a = eval/corrector Tier-1 definition mismatch; d = Standard also changed it (> tol), so Enhanced is not the cause; c = readback/lighting artefact: shipped-only change, OR thin/mixed mask (eroded px < 150, or mean-channel linear std of A inside mask > 0.15, or the object is a colour twin of a non-Tier-1 object: same A and D colour within dE00 1.0/1.5, i.e. the id-mask shows that neighbour); b = real corrector change (pure mask, Standard unchanged); e = other (none). Order: a, d, c, b.
Counts below are Enhanced-changed observations (n=549; 20 more observations were changed by Standard only).

### Per class x category
| cls | a | b | c | d |
|---|---|---|---|---|
| control panel | 0 | 1 | 15 | 9 |
| display screen | 0 | 3 | 9 | 10 |
| indicator | 0 | 0 | 22 | 5 |
| light | 34 | 18 | 85 | 54 |
| pedestrian signal housing | 0 | 0 | 6 | 1 |
| pressure gauge | 0 | 0 | 59 | 49 |
| road marking | 0 | 12 | 29 | 36 |
| sign | 0 | 0 | 3 | 67 |
| stop sign | 0 | 0 | 0 | 6 |
| traffic light housing | 0 | 0 | 4 | 12 |

### Per scene x category
| scene | a | b | c | d |
|---|---|---|---|---|
| city_street | 34 | 12 | 66 | 101 |
| industrial | 0 | 6 | 131 | 95 |
| road | 0 | 16 | 35 | 5 |
| test | 0 | 0 | 0 | 48 |

### Per mode x category
| mode | a | b | c | d |
|---|---|---|---|---|
| measurement | 21 | 19 | 197 | 204 |
| shipped | 13 | 15 | 35 | 45 |

### Mean dE00 (Enhanced-changed rows) by category
| c | dE00_enh | dE00_std |
|---|---|---|
| a | 5.780 | 3.680 |
| b | 7.480 | 0.070 |
| c | 7.290 | 0.010 |
| d | 8.670 | 8.430 |

## H2 recomputed three ways (cells with no Tier-1 object are excluded here; the registered H2 counted them as zero)
| mode_set | definition | cells | share_cells_zero | mean_changed | max_changed |
|---|---|---|---|---|---|
| measurement_all | registered | 150 | 0.373 | 2.800 | 25 |
| measurement_all | excl_a_c | 150 | 0.500 | 1.490 | 20 |
| measurement_all | only_b | 150 | 0.907 | 0.130 | 3 |
| measurement_test | registered | 42 | 0.286 | 2.810 | 8 |
| measurement_test | excl_a_c | 42 | 0.476 | 1.830 | 8 |
| measurement_test | only_b | 42 | 0.881 | 0.140 | 2 |
| measurement_dev | registered | 72 | 0.556 | 3.710 | 25 |
| measurement_dev | excl_a_c | 72 | 0.708 | 1.540 | 20 |
| measurement_dev | only_b | 72 | 0.875 | 0.180 | 3 |
| shipped_all | registered | 36 | 0.222 | 2.640 | 9 |
| shipped_all | excl_a_c | 36 | 0.278 | 1.670 | 6 |
| shipped_all | only_b | 36 | 0.778 | 0.420 | 3 |
| shipped_test | registered | 12 | 0.083 | 5.080 | 9 |
| shipped_test | excl_a_c | 12 | 0.167 | 3.000 | 6 |
| shipped_test | only_b | 12 | 0.583 | 0.500 | 2 |
| shipped_dev | registered | 12 | 0.583 | 1.750 | 6 |
| shipped_dev | excl_a_c | 12 | 0.667 | 0.920 | 4 |
| shipped_dev | only_b | 12 | 0.750 | 0.750 | 3 |
Reproduction check: "registered" over the 186 stored C3 cells reproduces results/cells_all.csv exactly (dev 3.71 mean changed, test 2.81 over the 42 test cells that have Tier-1 objects). The published H2 figure (61.5% of 78 test-split cells, mean 1.51) is that test split including 36 hospital cells with no Tier-1 object counted as 0 changed (12 of 42 cells with Tier-1 have 0: (36+12)/78 = 61.5%; 2.81*42/78 = 1.51). The registered rule is therefore diluted by cells without Tier-1 objects; the original verdict (failed) stands either way.

## Findings
1. Most Enhanced "Tier-1 changes" are not Enhanced's doing: 249/549 also changed under Standard (d). Magnitudes under Enhanced are larger on average (table above), so Enhanced still moves Tier-1 pixels more than Standard in those cases (mechanism below).
2. 232/549 sit on thin or colour-twin masks or appear only in shipped (lighting) mode (c): the eroded median is dominated by neighbouring Tier-2 pixels (A std large, many different objects share an identical A colour such as sRGB 225,226,228, e.g. traffic-light visors, headlights, road dashes in city_street). Enhanced recolours big Tier-2 surfaces (sky/road/ground) more than Standard (lightness up to 0.25), and those pixels bleed into the measured mask. This is a measurement artefact of the eval-side pixel readback, not a corrector change of the Tier-1 object.
3. 34 are a definition mismatch (a): the corrector treats tag-based signal/hazard lamps as Tier 1; the eval list did not. Under the corrector's definition these objects count and the registered count misses them.
4. 34 observations (b), all at severity 0.7, are pure masks (A std ~0, shift fraction up to 1.0) where Standard did not change the object and Enhanced did by 2-29 dE00: mostly signal lamps in road (off/on lamps, 19 of 34 in road/industrial `light`) and road markings in city_street. Static reading of paletteCorrectorEnhanced.ts finds NO code path that assigns a colour to a Tier-1 member (`movable` false at :62, final null for it; coloursEnhanced skips `o.lamp || isTier1(o)` at :208). Stored metadata show the two captures had very different solver histories (meta.rollbacks e.g. 1 vs 16-33 on road, status `update cap` vs `converged` differ in 9 of the 34), so the likely cause is v2's incremental solve (`previous`/`reverted` state, update cap) reaching a different state under the Enhanced run, i.e. a capture/solve-history difference. This is UNVERIFIED: confirming it needs a replay with per-object override dumps, which the stored cells do not contain.
5. Verdict: MIXED. Definition mismatch (a) 34, readback/lighting artefact (c) 232, Standard also changed (d) 249, real/unexplained corrector-side change (b) 34 of 549 Enhanced-changed observations. No Enhanced code path leak was found by static reading; the 34 (b) cases are reported as an unresolved real-looking difference, not hidden.

## Smallest proposed fixes (NOT applied)
- (a) eval: build the Tier-1 set from the corrector's `isTier1` inputs (cls = noun ?? class; lamp = class light|indicator + tag signal|hazard). Track B does this (see PROGRESS).
- (c) eval: measure Tier-1 change on a >=3-px eroded interior with a purity gate (skip masks < 150 px or A std > 0.15), or compare per-object overrides from the corrector instead of pixels.
- (d) none for Enhanced: v2 recolours Tier-1 lamps by design. The hypothesis should say "no more than v2".
- (b) make the Enhanced Tier-1 output a verified copy of the v2 solution for the same inputs (assert in test: for every Tier-1 object colours equal `applySolved` output) and replay with deterministic `previous`; if a difference remains, trace it in `correctObjectsV2` call args (`previous`, `reverted`).
