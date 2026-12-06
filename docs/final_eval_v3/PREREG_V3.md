# PREREG_V3: pre-registration for the v3 confirmatory evaluation

Written 2026-12-05 BEFORE any confirmatory run. Frozen by the SHA-256 in `PREREG_V3.sha256`. After freezing this file is never edited; deviations go in `DEVIATIONS.md`.
Scope: simulation and model-observer evaluation only. No human study. Old TEST split (`eval_v2/results/TEST_RUN_DONE`) is not unlocked or re-scored. Frozen core files and hashes are not modified.

## 0. Already done before this registration (not confirmatory; listed for transparency)
- Phase A1 diagnosis of B1 fixture drift (`logs/A1_*.log`, `code/a1_*.py`): uses only the existing DEV generated scenes g01-g03, no outcome of any hypothesis below.
- Phase A3 (approved by the user): two test-file fixes (`tests/test_clip_compat.py`, `viewer/src/live/look.test.ts`). Neither touches an evaluated algorithm.
- Reading and verifying the references (`RELATED_WORK.md`). Fresh scenes g16-g21 generated (not yet captured or scored); six symlinks `examples/gen_g16..21` added with the user's approval.
- Code state that is being evaluated is fixed by `data/code_hashes_pre.txt` (sha256 of that file: `94465b84133e6e7b697885acf870985254bb17cfb6e4a9d276f0098584efd5ed`). B1 parameters are `eval_v2/results/best_params.json["B1"]` exactly as hashed there. No method is tuned in v3.

## 1. Hypotheses (confirmatory, object-level, "Track S")
Unit of observation = cell = scene x camera x observer. n_pairs = confusable movable pairs of the cell (eval_v2 `metrics2.View.conf_pairs`).
- **H1** B1 has higher R_all than Enhanced (C3).  **H2** B1 higher R_all than Standard (C2).
- **H3** B1 higher R_all than Kuhn 2008 (KUHN08).  **H4** B1 higher R_all than Machado & Oliveira 2010 (MO10).  **H5** B1 higher R_all than error-redistribution daltonisation (DALT-ER).
- **H6** (non-inferiority) B1 fidelity F (SSIM of A vs recoloured image) is not worse than Enhanced by more than 0.02: mean paired difference (B1 - C3) > -0.02.
- **H7** B1 kendall_sub (relationship preservation) differs from Enhanced (two-sided; v2 found it lower, T7 failed; this tests replication).
- **H8** B1 changes fewer Tier-1 objects per cell (`tier1_changed`) than Enhanced.
Directions are one-sided where stated "higher/fewer/non-inferior", H7 two-sided. Falsified hypotheses are reported as findings.

## 2. Primary metrics
R_all = fraction of confusable movable pairs whose simulated dE00 >= 12 under all of M1, M2, M3 (eval_v2 `metrics2.separability`; pre-existing definition, unchanged). F = SSIM (`metrics2.ssim_ab`). kendall_sub, tier1_changed, viol_nat, viol_cap, J_all are secondary and as defined in `eval_v2/metrics2.py`. Scoring models M1/M2/M3 are those of `eval_v2/observers2.py`. The simulation-model experiment (section 6) additionally scores under the new faithful implementations S_BRE, S_VIE, S_MAC.

## 3. Data: seeds, scenes, observers
- **Fresh scenes** g16-g21: generator `eval_v2/scenes/gen.py` builders, themes traffic, rail_yard, ward, warehouse, kitchen, parking; scene i uses seed 20261203+i, i = 16..21 (v2 used i = 1..15). Not used by any tuning, selection or earlier scoring. Cameras: all six (0, 60, 120, 180, 240, 300), same as v2.
- **Observers (confirmatory)**: kind in {protan, deutan, tritan} x severity in {0.4, 1.0}. Severity 0.4 and 1.0 were not in the tuning set (deutan/protan 0.5, 0.7 only).
- Cells = 6 scenes x 6 cameras x 6 observers = 216 maximum. Standard (C2) and Enhanced (C3) come from captures of the shipped app (Playwright, Apple M1, Metal) at default prefs `correctionVariant` standard / enhanced, `correctionPath` v2, `originalGeometry` true, as `eval/capture.py`. B1, KUHN08, MO10, DALT-ER, C4-C6 are computed offline on the A image and id buffer of the same view.
- **Seeds (confirmatory, stochastic components and bench experiments)**: S_CONF = 31001, 31002, ..., 31012 (12 seeds, fixed). Bench experiments run with `--seed 31001 --n-seeds 12`. C6 random uses seeds 31001-31003. No seed is added, dropped or replaced after the registration.
- **Real-WebGL (Phase E)**: see section 8.

## 4. Conditions and baselines
C0 none; C2 Standard; C3 Enhanced; **B1** (frozen); C4 existing daltonise (`eval/conditions.py`); C5 unconstrained optimum (upper bound reference, not a competitor); C6 random (3 seeds). Phase B baselines (faithful status in `RELATED_WORK.md`, which is the authority on what is reproduced):
- KUHN08: Kuhn, Oliveira, Fernandes 2008, palette-level (palette = object median colours). Core mass-spring step reproduced as in the paper: CIE Lab, plane angles theta_p=-11.48, theta_d=-8.11, theta_t=46.37 degrees, masses m_i = 1/||q_i - D q_i||, complete spring graph with k_ij = 1 and rest length l_ij = ||q_i - q_j||, b* sign switch with tau = 15, 500 iterations. The paper does not give the Verlet time step or damping: fixed once in code (`code/baselines_v3.py`) and not tuned. Quantisation and image reconstruction steps are replaced by the palette = objects (stated in the report).
- MO10: Machado & Oliveira 2010, image-level on the captured A image: Gaussian pairing, contrast-loss direction v_ab as principal eigenvector of M^T M, projection on the (L*, v_ab) plane, rotation to the dichromat plane, v_ab sign continuity across the six camera views in order. Dichromat model only (the paper has no severity parameter); applied unchanged for severities 0.4 and 1.0.
- DALT-ER: error-redistribution daltonisation (error = original - Vienot-simulated original, redistributed with the commonly distributed shift matrix). The Fidaner et al. 2005 report does NOT specify its error transform, so this condition is NOT called Fidaner 2005 and is labelled "common daltonize (matrix not from the paper)".
- Legacy approximations X1-X6 (`eval_v2/baselines`, written from memory in v2) run EXPLORATORY only, labelled approximations.
- Simulation-model baselines for Phase B part 1: S_BRE (Brettel 1997), S_VIE (Vienot 1999, protan/deutan only), S_MAC (Machado 2009 via colour-science, matrices checked against the paper's values where the text is readable).

## 5. Ablations (Phase C). Each arm is "full system minus one component", same cells or seeds as the full system
**5.1 Object-level (same 216 cells, B1 offline)**: no chroma boost (`cboost=1.0`); no displacement cost (`lam=0`); single pass (`passes=1`); coarse grid (`nL=nH=3`); observer conditioning generic-kind (right kind, severity 1.0 regardless of the true severity) and generic-blind (deutan 1.0 for every observer); preset observers (nearest of presets {0.5, 1.0} of the right kind, vs the true severity as given by calibration); B1 vs Enhanced vs Standard; time-budget sweep passes in {1,2,3,4} x grid n in {3,5,7,9} (quality vs measured ms, single-process, idle machine). Primary metric R_all, secondary J_all.
**5.2 Seeded bench experiments (`python -m bench run`, config files hashed in `code_hashes_pre.txt`, only seed and n_seeds overridden: 12 seeds from 31001)**:
- Lighting: `k3_ablation` rungs albedo, sh2, sh2_shadow, sh2_cat16, sh2_full (SH-L2, shadows, CAT16 separately). Primary F1.
- CAM16-UCS vs dE2000: `metric_disagreement` (disagreement rate) and the distance arms `k3_ablation` exposes.
- Solver: `solver_compare` arms none, global_dalt, local_dalt, kuhn2008 (bench's own), cd, de. Primary min dE00 and success rate. NSGA-II (`bench/pareto.py`) and CSP are NOT part of a comparable arm set: registered as UNTESTED unless an experiment with a comparable metric exists at run time (then exploratory).
- Allocator: `allocator_quality` arms uniform, round_robin, greedy, dp (MCKP), lagrangian; learned ONNX tier vs fallback from `bench.learned_report`. Primary weighted success.
- Stabiliser: `stability_ablation` arms as in its config (none, EMA, hysteresis, slew, event-driven, combined). Primary flicker and crit_success_final.
- Calibration vs preset: `calibration_recovery` (EIG vs random) and `profile_error` (correct|point).
- Chroma boost (T8): section 5.1.
Contribution table: each component's effect on its primary metric (full minus ablated), 95% bootstrap CI, effect size, Holm p; ordered by |effect size|. Components whose CI contains 0 after Holm are reported "does not help".

## 6. Phase B experiment: effect of the simulation model
B1 is run with its internal observer = each of S_BRE, S_VIE (protan, deutan only), S_MAC, (and M1 as in v2) and every output is scored under every model (cross matrix). Reported as exploratory unless stated: the pre-registered question is only "does the ranking B1 > Enhanced > Standard on R_all hold under each scoring model" (descriptive: sign of the mean paired difference per model).

## 7. Statistics (applied to everything labelled CONFIRMATORY)
- Point estimate: mean of paired per-cell differences. 95% CI: **cluster bootstrap over scenes** (resample the 6 scenes with replacement, keep all cameras and observers of each, 10,000 replicates, numpy `default_rng(31337)`), percentile interval. For bench experiments (seed = unit): ordinary paired percentile bootstrap over seeds, 10,000 replicates, `default_rng(31337)`.
- p-value: paired Wilcoxon signed-rank (two-sided unless the hypothesis is one-sided; zero differences dropped, reported) on per-cell differences (bench: per seed); non-inferiority H6 by one-sided Wilcoxon on diff + 0.02. Because cells of a scene are correlated this p-value is anti-conservative; therefore a claim is called **supported** only if ALL hold: Holm-adjusted p < 0.05 in the family, the cluster-bootstrap CI excludes the null (0, or -0.02 for H6), and the sign agrees in at least 5 of 6 scenes (scene-mean difference). Otherwise "not supported".
- Holm correction: family F1 = {H1..H8} (8 tests); family F2 = the 5.1 ablation arms vs full (one test per arm on R_all); per-experiment families in 5.2 (all arm-vs-baseline tests of that experiment's primary metrics). Alpha 0.05.
- Effect sizes: Cliff's delta (on the two paired samples) and Cohen's d_z (mean diff / sd of diff). n (cells, scenes, seeds) in every table.
- All tables carry the label CONFIRMATORY or EXPLORATORY.

## 8. Phase E (real WebGL) and Phase A2 (integrity guard)
Browser: headless Chromium via Playwright, ANGLE Metal on Apple M1 (the viewer's own render, `viewer/src/live/webglEval.ts`, `webglStress.ts`, unmodified). Scenes: every scene the app can open and that opens within 180 s: library scenes and examples (road, industrial, railway, hospital, airport, supermarket if loadable; city_street, test; fresh g16-g21). Observers deutan 1.0, protan 0.5, tritan 1.0. Variants standard, enhanced, b1. **Repeats: 3 per cell** (fresh page per repeat). Reported: rendered R_all, Tier-1 changes, SSIM, INTEGRITY_DE refusals (B1 cells with `rejections > 0` or phase rejected) with Wilson 95% CI.
**Injected-fault test (A2)**: per scene x observer, B1 with `stressTamper` modes authored and swap, count 3 victims, persist = true, 20 s watch, 3 repeats. *Catch* = at the end of the watch, the guard recorded `rejections > 0` or phase in {holding, rejected, probing} AND no victim is still drawn with the faulty colour (`victims_still_drawn == 0`). *Catch rate* = caught / injected. *False refusal rate* = clean B1 runs (same scenes/observers/repeats as Phase E) with `rejections > 0` or phase rejected / clean runs. Wilson 95% CI. Runs where fewer than 3 override candidates exist are excluded from the catch rate and counted.

## 9. Exploratory analyses (labelled EXPLORATORY, no hypothesis test claims)
Legacy baselines X1-X6; leave-one-scene-out parameter selection of B1 (K = 20 parameter draws from `methods/b1.SPACE`, seed 31001, chosen on 5 fresh scenes, scored on the held-out one; repeated for each of the 6 scenes); observer severity sweep 0.2-1.0 (step 0.2, anomalous trichromacy, protan and deutan; tritan at 0.4, 0.6, 0.8, 1.0) with offline methods on the fresh A images; illuminant re-render only if existing code supports it without editing frozen files (`eval_v2/illum.py` is the candidate), else UNTESTED; failure analysis of cells where B1 R_all < Enhanced R_all; the TS-vs-Python B1 parity under the new reference; Phase A logs.

## 10. Exclusion rules
1. A cell with `n_pairs == 0` is excluded from every R-based and J metric (counted and reported per scene and observer); it stays in constraint counts.
2. A capture that fails twice (Playwright error, timeout, missing id buffer) removes that cell for ALL conditions (listwise); the list is published.
3. A condition that raises an error on a cell is recorded as missing for that cell and reported; the cell stays for the other conditions only in descriptive tables, not in the paired test of the failed condition.
4. No outlier removal, no seed dropped or re-drawn, no re-run after seeing results, except a re-run of an identical command after an infrastructure crash (logged in DEVIATIONS.md, results of the crashed attempt discarded unseen).
5. Runtime limit per CLAUDE.md: if a step exceeds 5 minutes of foreground time it is cut (seeds/data) once, never re-engineered; any cut is a deviation and the cut data are listed.

## 11. Deliverables and labels
`PAPER_RESULTS.md`, `tables/*.tex`, `figures/*.{pdf,png}` (colour-blind-safe palette, all seeds and cells plotted or aggregated, none selected), `RELATED_WORK.md`, `DEVIATIONS.md`, `reproduce_v3.sh`. Every number in these files must trace to a command and a log in `logs/`.
