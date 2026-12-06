# Component: B3 and B6 variants (and B2, B4, B7 siblings)
Files: `eval_v2/methods/b3.py`, `b6.py`, `b2.py`, `b4.py`, `b7.py`, shared `optim.py`, `common.py`. Parameters: `eval_v2/results/best_params.json`.

## Purpose
B3 = evolutionary search (CMA-ES, package `cma`: `eval_v2/methods/b3.py:6` calls `solve_cma`, `eval_v2/methods/optim.py:30-35`) over the same objective as B2 (B2 is the L-BFGS-B method, `optim.py:27-29`); `pareto()` returns the non-dominated set per cell over scalarisation weights (separation vs fidelity) (`b3.py:1`). B6 = "hybrid: B1 maximin assignment as initialisation, then B2 L-BFGS-B refinement started from the B1 solution" (`b6.py:1`).

## Inputs and outputs
Same as B1: `run(view, obs, params)` returning per-object colours in linear sRGB (module convention, `methods/__init__.py`). The B2/B3/B4 objective terms are in `methods/optim.py` (not read in detail in this build: NOT CONFIRMED FROM CODE beyond the docstrings and parameter names).

## Algorithm
- B3: CMA-ES with population `pop`, step `sigma`, `iters` generations, box constraint `box`, fidelity weight `lam_f`, relationship weight `lam_r`, margin `margin` (`b3.py:4` sample ranges).
- B6: B1 maximin (parameters nL, nH, cboost, lam, passes, cap, order as B1) -> L-BFGS-B refinement with `lam_f`, `lam_r`, `box`, `iters`, `margin`.
- Call chain from the row label to the optimiser (read in this build): result rows labelled `B3` and `B6` are produced in `docs/final_eval_v3/code/run_v3x.py:64-65` and `docs/final_eval_v3/v3_2/code/run_v32.py:75-76`: `importlib.import_module(f"methods.{nm.lower()}")` then `mod.run(view, M1, params[nm])`, with `params = RE.load_best()` (`eval_v2/run_eval.py:14`, reads `best_params.json`). `methods.b3.run` (`b3.py:6`) calls `solve_cma` = `cma.CMAEvolutionStrategy` (`optim.py:31,33`): **B3 = CMA-ES**. `methods.b6.run` (`b6.py:7-9`) runs `b1.run` for initialisation then `solve_lbfgs` = `scipy.optimize.minimize(method="L-BFGS-B")` (`optim.py:29`): **B6 = B1 + L-BFGS-B**. Earlier result documents that call the B3 rows "L-BFGS B3" use a wrong name; see `15_appendices/consistency_items.md` item 15.

## Key parameters (frozen, `eval_v2/results/best_params.json`)
| method | parameters |
|---|---|
| B3 | `lam_f 0.24039158640103955, lam_r 0.47466939881058834, box 0.33335131519730393, iters 20, pop 10, sigma 0.0418381624435614, margin 2.1611471036488963` |
| B6 | `nL 5, nH 9, cboost 1.3157442801375459, lam 28.878557608368194, passes 2, cap 20.717942830043146, order "degree", lam_f 0.5779940618981482, lam_r 1.3218157850569856, box 0.3337227156228553, iters 36, margin 2.97539011071388` |
| B2 | `lam_f 0.9648197532137298, lam_r 0.9323016720826667, box 0.15386327378189166, iters 48, margin 2.9024817950530606` |
| B4 | `lam_f 0.007852614137008398, lam_r 0.34601702378024973, box 0.1246851164617735, iters 55, margin 0.32238122118528956, typ_min 13.764638813114452` |
Note on naming: PREREG_V2 describes "B1..B8 as listed in the task"; B5 and B8 have no method files (FE section 11: "Cannot run").

## Complexity / runtime
B3 / B6 per-call runtime: not found separately. v3 reports dE00 moved from original: B3 13.4, B6 9.4 (PR section 3 V4; v3, misaligned masks).

## Tests
Same harness tests as B1 (`eval_v2/tests/`, 20/20 pass; `test_v3.py`, `test_v32.py`, `test_v33.py`). No dedicated B3/B6 unit tests identified in this build.

## Known limitations
- Frozen parameters were tuned in v2 on misaligned masks (D27), not rescored.
- B6 "nearly dominates" B1 on the Pareto front in the original data (RV R2); N2 table shows B6 also on the front (NC).
- Under the held-out Brettel simulator the CMA-ES B3 arm is worse than B1 (-0.064 [-0.098, -0.032], Holm .0003, v3, EXPLORATORY-V3.1, NOT-RESCORED) and B6 equal (-0.031 [-0.064, +0.003]) (PR section 2).

## Results in the paper that depend on it (rescored, EXPLORATORY-RESCORED; protan+deutan, held-out, v3_2; CN section 3, RR)
| method | R_cc | composite | Kendall | SSIM | source |
|---|---|---|---|---|---|
| B3 | 0.820 [0.735, 0.891] | 0.460 [0.279, 0.679] | 0.532 | 0.960 | FM 5a/5b; RR; `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| B6 | 0.848 [0.763, 0.916] | 0.568 [0.453, 0.684] | 0.548 | 0.971 | same |
Old values (CONFIRMATORY-ON-MISALIGNED-MASKS): B3 R_cc 0.872 (CI [0.68, 0.96]), composite 0.471, Kendall 0.532, SSIM 0.963; B6 R_cc 0.930 (CI [0.82, 0.98]), composite 0.701, Kendall 0.649, SSIM 0.981 (CC; RR). See 07.
