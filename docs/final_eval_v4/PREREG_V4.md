# PREREG_V4 (frozen by SHA-256 before any V4 scene is generated). Simulated observers only, no human data. Scenes are "richer synthetic scenes authored by us": NOT independent, NOT external.
Clock: 60-minute hard limit from 2026-12-06T11:42:22 local. Scope is cut from the 24-scene plan (power calc, section 8) to what fits.

## 1. Scope (binding)
- N = 5 scenes s01..s05, fixed order, seeds 20270100+j (j=1..5), generator code/gen_v4_scenes.py (hash in data/code_hashes_pre.txt, frozen after this file's hash). Lighting LIGHTS[(j-1)%4] = day, dusk, indoor_warm, mixed_colour, day; theme THEMES[(j-1)%6] = plaza, market, lab, control_hall, depot. Scenes s06..s24 of the generator spec are NOT generated.
- Observers: protan and deutan, severity 1.0 only. Tritan and the severity sweep are NOT DONE in V4 (earlier rescored v3 results stand: CORRECTION_NOTICE.md). 
- Cameras (geometric rule, never chosen by pair counts): cam0 orbit (target (0,0.8,0), azimuth 0, elevation 20 deg, radius 1.15*R0), cam1 standing eye (target (0,1.6,0), elevation 2 deg, radius 0.75*R0), cam2 close (target = mean xz of Tier-1 non-legend object box centres, y=1.0, elevation 12 deg, radius 0.38*R0); R0 = half footprint diagonal (18 x 12 m). Views with < 20 confusable pairs are reported as low-information, not dropped.
- Methods: identity, random (3 seeds, C6s31001-31003), hue rotation, Kuhn08, M&O10, error-shift, Standard, Enhanced, B1, B3, B6, wrong-observer B1. B1 seed 31001. 3 capture workers.
- Id masks: flipped (D27 loader fliploader.install()). No pretrained models: Task B-CLIP and any pretrained detector are NOT DONE.
- Stopping rule: capturing stops at minute 38 (12:20:22). Analysis uses only scenes with ALL their cells complete (2 kinds x 1 severity x both variants x 3 cameras), in the fixed order; the included list is reported. Selection never depends on outcomes.

## 2. Generator spec (summary; code is the spec)
Non-box primitives (sphere, cylinder, cone, torus, lathe, extruded prism, fused irregular blobs); 4 lighting setups with KHR_lights_punctual; gradient textures on ~60% of Tier-2 objects and ground/floor/walls; 6 confusable colour pairs per scene (gen.confusable_pair, typical dE00 in [12,30], simulated dE00 < 7 under one of M1 at 0.7); 10-14 clutter blobs, 3 occluders; Tier-1 colour-coded objects: 3 single-lamp signals, 4 status LEDs, a 6-region colour-coded map, 3 signs, 5 coloured cables, plus legend swatches per family; Tier-2 fruit with ripeness colours.

## 3. PRIMARY OUTCOME (one claim)
- Cell = scene x camera x kind x severity, with >= 1 movable confusable pair. Composite pass (per cell, per method) = separation AND Tier-1 unchanged AND naturalness AND Kendall AND SSIM:
  - separation under simulator s: R_s >= Rrand_s + 0.5*(1 - Rrand_s) (R_cc >= 0.5), Rrand_s = mean over the 3 random seeds in the same cell;
  - tier1_changed == 0 and viol_nat == 0 (existing eval_v2 definitions);
  - kendall_sub >= 0.56 and SSIM F >= 0.96.
- Thresholds are fixed from RESCORED v3_2 only (flipped ids; data/rescored/v32, protan+deutan cells, Standard and Enhanced pooled, n = 288 cell-method rows): Kendall = 25th percentile = 0.5643 -> 0.56; SSIM = 10th percentile = 0.9699 -> 0.96; R_cc threshold 0.5 = halfway between random and perfect. Never changed after this freeze.
- Worst case across held-out simulators: a cell passes only if it passes under BOTH S_BRE (Brettel 1997) and S_VIE (Vienot 1999) (pass_worst = min). Secondary: ensemble-mean variant (mean R vs mean Rrand over both). Tritan not run.
- Random recolouring contributes its mean pass over the 3 seeds as the cell value.
- PRIMARY CLAIM: in protan+deutan cells at severity 1.0, the worst-case composite pass rate of B1 AND of B6 each exceeds that of each of Enhanced, Kuhn08, M&O10, random and identity by more than delta_sup = 0.05 (paired by cell). Supported iff all 10 one-sided tests reject after Holm (family of 10, alpha 0.05).
- Test: paired difference d_cell = pass_A - pass_B; estimate = mean over cells; scene-cluster-robust OLS intercept (CR1, t with G-1 df) for H0: diff <= 0.05; one-sided p; Holm over the 10 tests. Also reported: 95% cluster-robust CI, mixed model (scene random intercept) CI, leave-one-scene-out. With G = 5 scenes, df = 4: CIs will be wide.
- Ties: no strict-less-than rule. Each comparison is labelled superior (Holm-rejected), TIE (90% CI inside +-0.05), or inconclusive. 
- B1 vs B6 (secondary): superiority margin 0.05 either direction; non-inferiority margin 0.15 (B1 non-inferior if lower 95% CI of B1-B6 > -0.15); tie if 90% CI inside +-0.05. Also B1/B6 vs Standard, err-shift, hue-rotation, wrong-observer B1 as secondary (unadjusted, listed).
- Threshold-based discriminability (published psychophysical threshold): NOT DONE; no threshold was found and verified from a paper text, none invented.

## 4. Task observers (label every result "simulated observer, not human")
- Task A (separation-dependent): colour-only segmenter on the simulated-CVD render (simulators S_BRE, S_VIE): SLIC (500 superpixels, compactness 10) + merge of adjacent superpixels with mean-colour dE00 < 12 (the project constant T_MAIN, not tuned; D29); scored vs the id buffer: primary = pair-separation fraction over the cell's confusable pairs, secondary = adjusted Rand index. Original (normal vision), uncorrected simulated CVD (identity), each method.
- Task B (colour-semantics): legend matching. Each coded Tier-1/fruit object is assigned the state of the nearest legend swatch of its family (dE00 on object median colours of the same simulated image; ties within 1 dE00 share credit). Authored labels.json is ground truth. Expectation (to be tested, not assumed): random recolouring scores below uncorrected CVD. 
- Joint report: 2D plot of Task A pair-separation vs Task B accuracy (per method, mean over cells, worst-case across the two simulators), with Pareto front.

## 5. Power (from RESCORED v3_2 only; code/power_v4.py, data/power_composite.csv)
- v3_2 rescored scene-level SD of paired worst-case composite differences: B1-comparators 0.078 (mean diff 0.104, comparators ~0 composite), B6-comparators 0.110 (mean diff 0.340). Needed scenes at delta_sup = 0.05, Holm-worst alpha 0.005: B1 arms 32 (80%) / 39 (90%); B6 arms 6 / 7; B1-B6 non-inferiority at 0.15: 25 (80% at 0.005). The 24-scene plan was already below 80% for B1 arms (power 0.61). With N = 5 the power is far below that plan (the B1 arms essentially cannot reach Holm significance unless the effect is large); CI widths are reported with every estimate. A non-rejection is NOT evidence of no difference.
- Kendall-axis matched-preservation contrasts: not testable in V4 (no sweep run), NOT DONE.

## 6. Reporting
V4_RESULTS.md: primary result and CIs, secondary results, Task A/B and Pareto, per-scene and LOSO, failures, claims supported / not supported / untested. A claim whose pre-registered test fails is "not supported". Deviations go to DEVIATIONS.md (D30+).
