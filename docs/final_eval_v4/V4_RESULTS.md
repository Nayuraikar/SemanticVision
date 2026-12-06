# V4_RESULTS (simulated observers only, no human data; 5 richer synthetic scenes authored by us were planned, they are NOT independent or external). PREREG_V4.md sha256 9962797d...9a56a01 (frozen 2026-12-06 before generation).

## 0. What actually ran (read this first)
- Scope (60-minute hard limit): s01..s05, protan+deutan, severity 1.0, 3 cameras, 3 random seeds. All 5 scenes were generated (seeds 20270101-20270105).
- Capture failed repeatedly with 3 parallel workers ("card-example" page timeout) while an unrelated job (`Bagflow phase6_mpi`) and the machine load (200+) starved the browsers; after the stop rule only **s01 had all its cells (2 kinds x 2 variants x 3 cameras)**. s02-s05 are INCOMPLETE and were excluded by the pre-registered rule (listed in logs/drive_v4.log; s03 has 1 of 4 captures, s02/s04/s05 none). Included scenes: **s01 only (G = 1, 6 cells, 2 of 6 views low-information: 1 and 3 pairs on cam2)**.
- Consequence: scene-cluster inference (G-1 = 0 df), Holm and all CIs are NOT ESTIMABLE. Everything below is descriptive for one scene (plaza, day lighting). CI widths: infinite (not estimable).

## 1. Power (pre-registered, from RESCORED v3_2 only; data/power_composite.csv)
| contrast (worst-case composite, delta 0.05, Holm-worst alpha 0.005) | mean diff | scene SD | scenes needed 80% / 90% |
|---|---|---|---|
| B1 - each comparator | 0.104 | 0.078 | 32 / 39 |
| B6 - each comparator | 0.340 | 0.110 | 6 / 7 |
| B1 vs B6 non-inferiority (margin 0.15) | -0.236 | 0.108 | 25 / 31 |
Power with 24 scenes would be 0.61 for the B1 arms; with 1 scene the power is nil.

## 2. PRIMARY (one claim): NOT SUPPORTED (test could not be run)
Claim: B1 and B6 each exceed Enhanced, Kuhn08, M&O10, random and identity by more than 0.05 in worst-case (min over S_BRE, S_VIE) composite pass rate, paired by cell, scene cluster, Holm 10. Result: **not estimable (1 scene), listed NOT SUPPORTED per the rule that a claim whose pre-registered test fails or is not run is not supported.** Descriptive s01 (6 cells, protan+deutan): worst-case composite pass is 0.00 for EVERY method including B1 and B6 (tie at zero, all 10 differences 0.000; ensemble-mean variant also 0.00 everywhere). Reasons (data/analysis/methods_summary.csv): Kendall threshold 0.56 is not met by any constrained-search method in this scene (Kendall: B1 0.198, B3 0.154, B6 0.179, Enhanced 0.249, identity 0.306), and mean R_cc (held-out) is B6 0.54, B3 0.41, B1 0.14 (below the 0.5 separation bar). Tier-1 changed: 0 for B1/B3/B6, 0.7-1.2 Enhanced/Standard, 4-25 for Kuhn08/hue/M&O/random. SSIM: 0.956-0.965 for B1/B3/B6 (threshold 0.96: B1 below it on average).
Secondary tests (tie-aware margins, B1 vs B6 non-inferiority 0.15, ensemble variant, other comparators): all NOT ESTIMABLE (data/analysis/secondary.csv).

## 3. Task A / Task B (simulated observer, not human; descriptive, 6 cells of s01, worst of S_BRE/S_VIE)
| method | Task A pair separation | Task A ARI | Task B legend-matching accuracy | Pareto (A,B) |
|---|---|---|---|---|
| original (normal vision) | 0.847 | 0.821 | 1.000 | ref |
| identity (uncorrected CVD) | 0.669 | 0.756 | 0.823 | no |
| random (3 seeds) | 0.739 | 0.700 | **0.369** | no |
| hue rotation | 0.770 | 0.737 | 0.879 | yes |
| Kuhn08 / err-shift | 0.669 | 0.737 / 0.496 | 0.823 / 0.733 | no |
| M&O10 | 0.778 | 0.654 | 0.728 | no |
| Standard | 0.842 | 0.749 | 0.851 | yes |
| Enhanced | 0.760 | 0.685 | 0.879 | no |
| B1 / B6 / B3 | 0.757 / 0.759 / 0.709 | 0.832 / 0.837 / 0.711 | 0.823 each | no |
- Task B tested the expectation that random recolouring fails: point estimate random - uncorrected = -0.454, consistent with the expectation, but no CI (1 scene), so "expectation confirmed" is NOT claimed. B1/B3/B6 equal the uncorrected score on Task B (Tier-1 coded objects untouched, so they neither help nor hurt it); hue rotation and Enhanced score 0.88 (above uncorrected) in this scene. Task A: B1/B6 improve pair separation over uncorrected (+0.09) but Standard scores higher (0.84, near the normal-vision 0.85). Figure: figures/fig_taskA_vs_taskB.{pdf,png} (Okabe-Ito palette); tables/*.tex.
- Task B-CLIP, pretrained detector: NOT DONE (no pretrained models allowed). Threshold-based discriminability: NOT DONE.

## 4. Per-scene / LOSO / failures
Per-scene: s01 only (data/analysis/per_scene_worstcase_pass.csv). LOSO: not estimable. Failures: s02-s05 not captured (page timeouts under load, unrelated 10-process MPI job; machine load 70-330); 3 workers abandoned for 1 sequential worker (D31); PAGP re-run not done (section 6).

## 5. Claims
- SUPPORTED: none from V4.
- NOT SUPPORTED: the primary claim (not estimable); all secondary contrasts (not estimable); "random recolouring fails Task B" (descriptive only).
- UNTESTED: tritan, severity sweep, matched-preservation (not run by scope); the richer-scene replication of the rescored v3 findings (needs >= 6 scenes for B6 arms, ~32 for B1 arms); pretrained-model observers.
- Descriptive only (1 scene): the Kendall >= 0.56 threshold (from rescored v3_2) is not met by the constrained-search methods in this richer scene, so the composite is 0 for all methods; the preservation cost of B1 is larger here than in v3_2 (Kendall 0.20 vs 0.44).

## 6. PAGP quick re-run
Not re-run: load average was far above 1.0 (70-330 during the window; see DEVIATIONS D33), the precondition was not met (load 8.49 50.40 84.26 at 12:23).
