# QUICK3_RESULTS — STOPPED AT REPRODUCTION GATE (EXPLORATORY-RESCORED). Plan QUICK3_PLAN.md sha256 a6668c3a...9a64 (verified unchanged).
Collected: g28 only (protan/deutan/tritan, sev 1.0, 6 cams each; quick3/data/g28_*.pkl, 36 s) with quick3.py (call sequence copied from run_v33.py, D27 flip loader). Compared with docs/final_eval_v4/data/rescored/v33/rows/conf33__g28_*1.json by quick3/repro.py.

## Gate result: FAIL (plan rule: stop and report)
- 708 values compared (R_HO = mean(R_M2,R_M3) and kendall_sub, 20 conds x cells). 682 within 1e-3 (max diff 0 for the rest to tolerance); 26 fail, ALL in B3 (max |diff| 0.233).
- Passed (reproduce stored rows): C0, C2, C3, X1, C6s31001-10 (random, 10 seeds), B1, B6, KUHN08, MO10, DALT_ER.
- B3 is not reproducible even against itself: two in-process runs of the same cell (g28 protan cam 120, same params) differ by up to 0.67 in per-object colour. Likely cause (not verified in cma source here): methods/b3.run calls solve_cma with seed 0 for the first component, and cma treats seed=0 as time-based. This is a property of the frozen B3, not a harness mismatch.

## Items (one line each)
- FCR, CVC (coverage, worst-view), selectivity: NOT COMPUTED (gate failed; nothing computed on g29-g33).
- Hue rotation: NO frozen implementation exists; not run, not invented.
- Claims: supported none; not supported none; untested all (FCR/CVC/selectivity for random, Kuhn08, M&O10, error-shift, B1, B3, B6).

## Decision needed (user)
Option A: proceed for all methods except B3 (the 19 other conds reproduce); B3 reported NOT AVAILABLE/non-reproducible. Option B: proceed with B3 as a stochastic method, several unseeded repeats, labelled non-reproducible. Either needs an amended plan with a new SHA before running; I did not amend it myself.
