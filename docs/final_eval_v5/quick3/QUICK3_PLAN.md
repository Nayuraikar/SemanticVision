# QUICK3_PLAN — store per-object colours; FCR, CVC, selectivity. EXPLORATORY-RESCORED, simulated observers.
Frozen by SHA-256 (QUICK3_PLAN.sha256) BEFORE any computation. Writes only docs/final_eval_v5/quick3/.

## What this is
A RE-RUN of the existing frozen methods UNCHANGED on the stored v3_3 g28-g33 captures (docs/final_eval_v3/v3_3/data/captures), with the D27 id-flip loader (docs/final_eval_v4/code/fliploader.install()), same seeds and parameters as docs/final_eval_v3/v3_3/code/run_v33.py (RE.load_best(), params["X6"]={"seed":SEED}, PB1, Obs("M1"), same MO10 camera-order state, same call sequence). Per-object original (medA) and corrected (medD, NaN->medA as in run_v33) colours are SAVED per cell and camera. No method, parameter or threshold changes. quick3.py copies the call sequence; it imports, never edits, frozen code.
Methods: identity (C0), random (C6s31001..C6s31010, 10 seeds, averaged over seeds per scene), Kuhn08, M&O10, error-shift (DALT_ER), B1, B3, B6; also Standard (C2) and Enhanced (C3) from stored captures as cross-checks vs QUICK2.
Hue rotation: NO frozen implementation exists in v3_3/eval code (grep: none) -> NOT AVAILABLE; not invented here (would be a new method).

## Data scope (runtime cut, CLAUDE.md 5-minute rule)
B6 costs ~6 s/cell (stored solve_s) -> full 324 cells is >5 min per method. Primary scope: severity 1.0 only, kinds protan/deutan/tritan, scenes g28-g33, all cameras with standard+enhanced captures (<=108 cells), 4 workers. Limit noted in results; no further optimisation attempts.

## Reproduction gate (before any FCR/CVC/selectivity)
Run scene g28 (3 kinds, sev 1.0) first. Compare against stored rows (docs/final_eval_v4/data/rescored/v33/rows/conf33__g28_<kind>1.json), per cell and cond in {C0,C2,C3,B1,B3,B6,KUHN08,MO10,DALT_ER,C6s31001..10}: R_HO = mean(R_M2,R_M3) and kendall_sub, recomputed with RE.score as in run_v33. PASS iff max |difference| <= 1e-3 for every compared (cell, cond) (values deterministic given seeds). If any exceeds: STOP, report in QUICK3_RESULTS.md, no analysis.

## Definitions (QUICK2 reused, fixed now)
- Visible = Cell.vis. Confusable object = in >=1 pair (pairs_near candidates, typical dE2000 >= 10, simulated dE2000 < 12) under M1, M2, M3, S_BRE, S_MAC, S_VIE (not tritan). Negative-control object = visible and not confusable. Tier-1 by corrector rule (cells.load).
- FCR = share of negatives with dE2000(medA, medD) > 2.0 (primary) and > 5.0 (sensitivity); Tier-1 negatives separately; cells with 0 negatives excluded (count reported).
- CVC: per scene, kind, object (observer = kind at sev 1.0), mean pairwise dE2000 of medD across cameras where visible, objects visible in >=2 cameras. Coverage = share of visible (scene,kind,object) with >=2 cameras. Worst-view deviation = max pairwise dE2000 across cameras for that object. Also each minus identity.
- Selectivity = sum dE2000(medA,medD) over confusable visible objects / sum over all visible objects, per cell (cells with zero total movement excluded, count reported; identity undefined).
- Aggregation: per-scene mean over cells (or objects for CVC), 95% scene-cluster percentile bootstrap, 10000 resamples, seed 20270302; strata all, protan+deutan, tritan.

## Labelling
6 scenes, simulated observers, nothing confirmatory. Claims in results: supported / not supported / untested.
