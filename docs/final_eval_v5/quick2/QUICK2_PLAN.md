# QUICK2_PLAN — negative controls (FCR) and cross-view consistency (CVC). EXPLORATORY-RESCORED, simulated observers. Analysis only (no captures, servers, scenes, method re-runs).
Frozen by SHA-256 (QUICK2_PLAN.sha256) BEFORE any computation. Output dir: docs/final_eval_v5/quick2/ only.

## Availability audit (done before this plan, no numbers computed)
- Rows (docs/final_eval_v4/data/rescored/v33/rows/*.json) hold scalar metrics only (keys: R_*, de_*, tier1_changed, ...). No per-object colours.
- Captures (docs/final_eval_v3/v3_3/data/captures/g28-g33/<kind><sev>/{standard,enhanced}/cam*) hold A.png, D.png, ids.npy, meta.json: per-object original (medA) and corrected (medD) colours are derivable for Standard and Enhanced ONLY (eval/objects.Cell via eval_v2/cells.load, with the D27 id-flip fix docs/final_eval_v4/code/fliploader.install()).
- identity: original colour = medA (FCR = 0 by definition; CVC = spread of original colours).
- random, hue rotation, Kuhn08, M&O10, error-shift (DALT_ER), B1, B3, B6: outputs were computed in memory and not stored -> NOT AVAILABLE (re-running forbidden). Reported as NOT AVAILABLE, not imputed.

## Data scope
Scenes g28-g33 (6), kinds protan/deutan/tritan, sev 0.4/0.7/1.0 (9 observers), all cameras having both standard and enhanced captures. Cell = scene x cam x kind x sev. Visible objects = Cell.vis.

## FCR (fixed now)
- Confusable object in a cell: appears in at least one pair P from view.conf_pairs-style test (candidate pairs eval/objects.pairs_near, typical dE2000 >= PAIR_TYP, simulated dE2000 < T_MAIN) under ANY of: cell observer M1, held-out M2, M3, S_BRE, S_MAC, and S_VIE (not for tritan). Tier-1/Tier-1 pairs are NOT excluded for this membership. Simulators from eval_v2/observers2.Obs and eval_v3/sims_v3.SimObs, read-only.
- Negative-control object = visible object NOT confusable under all of the above. 
- Moved = dE2000(medA, medD) > 2.0 (primary threshold). Sensitivity row: > 5.0. Threshold not changed after seeing data.
- Cell FCR = moved/negative objects (cells with 0 negatives excluded, count reported). Tier-1 negatives (Cell.tier1 by the corrector rule as in cells.load) reported separately, same definitions.
- Aggregation: per-scene mean over cells, then mean over scenes; 95% scene-cluster bootstrap (percentile), 10000 resamples, seed 20270301. Strata: all observers, protan+deutan, tritan.
- Methods requested: identity, random, hue rotation, Kuhn08, M&O10, error-shift, Standard, Enhanced, B1, B3, B6. Computed: identity, Standard, Enhanced. Others NOT AVAILABLE.

## CVC (fixed now)
- For scene, kind, sev, object (visible in >= 2 cameras): mean pairwise dE2000 of the object's colour across those cameras, per method (identity=medA, Standard=medD_standard, Enhanced=medD_enhanced). Lower = more consistent.
- Per-scene mean over objects (and observers); scene-cluster bootstrap as above. Also report the paired difference method minus identity (correction-induced inconsistency vs inherent shading variation).
- Other methods: NOT AVAILABLE (no stored per-camera corrected colours).

## Claims labelling
Supported / not supported / untested stated in QUICK2_RESULTS.md. 6 scenes; nothing confirmatory; simulated observers only.
