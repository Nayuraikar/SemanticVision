# PREREG_V5 (frozen by SHA-256 before any V5 scene is generated). Simulated observers only, no human data. Scenes are "richer synthetic scenes authored by us": NOT independent, NOT external.
Code hashes frozen with this file: data/code_hashes_pre.txt (V5 code, V5 harness, and the unmodified V4 generator/runner/tasks/loader). Bug fixes after the freeze go to DEVIATIONS.md; analysis_v5.py is frozen untested on real data (unit-tested on synthetic data only).

## 0. Provenance of the primary choice (disclosure)
- B6 (B1 + L-BFGS-B) was chosen as the PRIMARY method AFTER seeing the v3 / v3_2 / v3_3 results (B6 R_cc 0.848 and composite 0.568 rescored, above B1). This is a data-informed choice, not a pre-specified one; the V5 test is the first test of it on new scenes. B1 and B3 are secondary.
- PREREG_V4 s01 (the only complete V4 scene) gave a worst-case composite of 0.00 for ALL methods (Kendall >= 0.56 unmet). NO threshold is changed in V5 because of that. If the composite is again ~0 for all methods the primary claim is NOT SUPPORTED and that is the result.
- Thresholds are copied VERBATIM from PREREG_V4 section 3; they were derived from RESCORED v3_2 only (flipped ids, protan+deutan, Standard and Enhanced pooled, n = 288 cell-method rows). They are not re-derived here and are never changed after seeing V5 data.

## 1. Scope (binding)
- N = 8 scenes s01..s08, fixed order, generator code/gen_v4_scenes.py UNMODIFIED, invoked `--seed0 20270200 --ids 1..8 --tag s` (scene j seed 20270200+j; V4 used 20270100+j). Lighting LIGHTS[(j-1)%4], theme THEMES[(j-1)%6] as in the generator (j=7,8 repeat plaza, market). Scenes are NOT regenerated or replaced after seeing any result.
- Observers: protan and deutan, severities 0.4 and 1.0 (4 observer cells per scene). Cameras: the three geometric cameras of the V4 manifest (orbit, eye, close). Cell = scene x camera x kind x severity with >= 1 confusable pair (n_pairs > 0 under the cell's own observer); cells without pairs are not in the test.
- Methods and seeds: as V4 (identity, random 3 seeds C6s31001-31003, hue rotation, Kuhn08, M&O10, error-shift, Standard, Enhanced, B1 (seed 31001), B3 (CMA-ES), B6, wrong-observer B1). Scoring = V4 run_v4.job unmodified (eval_v2 RE.score), flipped-ids loader fliploader (D27).
- Tritan: EXPLORATORY ONLY, severity 1.0, scored under S_BRE only, descriptive contrasts, no inference claim, no Holm family. M2 (Stockman-Sharpe Brettel-style) and the Vienot tritan plane are UNVERIFIED per results/provenance.md (Vienot tritan coefficients NOT reproduced, max diff 0.73; Vienot eq. 2 constants UNVERIFIED) and are not used for any V5 conclusion. Vienot is used for protan/deutan only (provenance: verified for those).
- Held-out discipline: held-out simulators are S_BRE and S_VIE; no V5 quantity is optimised against them. Scenes are new seeds; no tuning on V5 data.

## 2. Capture, validity, stopping rule
- Sequential, one capture process at a time; before every heavy step wait for 1-min load < 1.5 (10-minute limit, then STOP and list the CPU users); per-capture hard timeout 1500 s and page timeout 180 s; up to 3 attempts per capture (retries use force). No parallel workers.
- EVERY capture must pass maskval validation (harness/maskval.py) with the id flip applied (ids as stored are bottom-up) before it is scored; run_v5.py refuses to score a cell whose captures lack a passing record (maskval.require_valid). Camera for the raycast checks = the manifest camera of the capture (viewer orbit model). maskval parameters (P) are used as shipped. Captures that fail after all attempts are LISTED in V5_RESULTS.md (logs/capture_failed.json), never dropped silently; a scene with any failed capture is incomplete.
- Fixed capture order: scene-major s01..s08, then kind, severity, variant (enhanced, standard). Scoring after captures, scene by scene.
- Stopping rule: analysis uses only scenes with ALL cells complete (4 observer cells x 2 variants, all validated, scored, no error rows, cameras 0-2 present), in the fixed order; the included and excluded lists (with reasons) are reported. Selection never depends on outcomes. If load gate or servers fail, the run stops and the partial state is reported.

## 3. PRIMARY OUTCOME (one claim)
- Composite pass per cell and method = separation AND Tier-1 unchanged AND naturalness AND Kendall AND SSIM, where: separation under simulator s: R_s >= Rrand_s + 0.5*(1 - Rrand_s), Rrand_s = mean over the 3 random seeds of the same cell; tier1_changed == 0 and viol_nat == 0; kendall_sub >= 0.56; SSIM F >= 0.96. Worst case: the cell passes only if it passes under BOTH S_BRE and S_VIE (pass_worst = min). Random recolouring contributes its mean pass over the 3 seeds.
- PRIMARY CLAIM: over protan+deutan cells at severities 0.4 and 1.0 pooled, the worst-case composite pass rate of B6 exceeds that of each of Enhanced, Kuhn08, M&O10, random and identity by more than delta_sup = 0.05, paired by cell. Supported iff all 5 one-sided tests reject after Holm (family of 5, alpha 0.05).
- Test: d_cell = pass_B6 - pass_comparator; estimate = mean over cells; scene-cluster-robust OLS intercept (CR1, t with G-1 df) for H0: diff <= 0.05; one-sided p. Reported: 95% cluster-robust CI, mixed-model (scene random intercept) CI, leave-one-scene-out (per comparison), per-scene table. Pooling over severity is the primary; severities are reported separately (unadjusted).
- Ties: no strict-less-than. Each comparison is labelled SUPERIOR (Holm-rejected), TIE (90% CI inside +-0.05), or inconclusive. Non-estimable if fewer than 2 scenes are included (then NOT SUPPORTED).
- A non-rejection is NOT evidence of no difference. A claim whose pre-registered test fails is "not supported".

## 4. Secondary (listed, unadjusted; no claim rests on them)
- B1 and B3 versus the same five comparators; B6 versus Standard, error-shift, hue-rotation, wrong-observer B1; the ensemble-mean variant (mean R vs mean Rrand over both simulators) of the primary family; B6 per severity; B1 vs B6 (superiority margin 0.05 either way, non-inferiority margin 0.15 for B1 (lower 95% CI of B1-B6 > -0.15), tie if 90% CI inside +-0.05). Per-method component pass rates (separation, Tier-1, naturalness, Kendall, SSIM) and means (R_cc, Kendall, SSIM, Tier-1) are descriptive. Task A (segmenter) and Task B (legend matching) are descriptive, label "simulated observer, not human".

## 5. Power (stated, not recomputed)
- PREREG_V4 section 5 (RESCORED v3_2: B6 comparators SD 0.110, mean diff 0.340 => 6-7 scenes at Holm-worst alpha 0.005) is the only a-priori power information; it assumes the v3_2 composite level, which the V4 s01 result (0.00 for all methods) puts in doubt. No post-hoc power is computed. N = 8 gives 7 df; CIs are reported with every estimate.

## 6. Reporting and registry
- V5_RESULTS.md: primary result with CI, secondary, tritan exploratory, per-scene and leave-one-scene-out, claims supported / not supported / untested, failures. Every run (capture, scoring, analysis) is written with harness/registry.py (write-once) and V5_RESULTS.md numbers are checked with registry check. DEVIATIONS.md lists every departure (D numbering continues from V4: D34+).
