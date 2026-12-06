# Component: allocator (`core/allocator/allocator.py`, `mckp.py`, `tiers.py`, `bandit.py`, `predictor.py`, `tables.py`)

## Purpose
Budgeted allocation (SPEC 5.8): for each palette group choose one correction tier by multiple-choice knapsack (MCKP) under a time budget `budget_ms`, then run only the chosen tiers (`allocator.py:1`).

## Inputs and outputs
- `Allocator(tables="auto", method="lagrangian", bandit=None, tiers=None, ...)` (`allocator.py:156-157`); `estimates(pb, scene_keys, deficit, deg, F, imp)` (`:168`), `choose(ben, cost, B, method=None)` (`:192`).
- MCKP solvers take benefit and cost arrays `b, c` of shape (n, T), tier 0 = (0, 0), budget `B`, and return the chosen tier per item (`mckp.py:1-8`). `SOLVERS = {"uniform", "greedy", "lagrangian", "dp"}` (`mckp.py:183`); also `RoundRobin` (`:42`), `lp_bound` (`:128`), `bnb` (`:140`, node_limit 300000, time_limit 5.0).
- `Plan` dataclass (`allocator.py:20`).

## Algorithm as implemented
1. Tier names: `TIER_NAMES = ("skip", "reuse", "learned", "coarse", "fine")` (`allocator.py:15`). Tiers are objects with `run(pb, P, groups, deadline, cache, keys)` (`tiers.py:43-48`): `Skip`, `Reuse` (cache hit if the original colour changed by less than `REUSE_TOL = 6.0` dE00, `tiers.py:11`), `LearnedStandIn`, exact tiers (`_Exact`, `tiers.py:93`), and the ONNX tier (`learned_onnx.md`).
2. Group statistics and priority (`group_stats`, `priority_groups`, `guard_priority` `allocator.py:33-66`).
3. Benefit/cost tables come from calibrated tables (`core/allocator/tables.py`, `tables.json`) plus optional bandit and Kalman-style predictor (`bandit.py`, `predictor.py`).
4. MCKP: `greedy` (hull steps, `mckp.py:13,61`), `lagrangian` (`iters=40`, `:77`), `dp` (`bins=None`, `:101`), `uniform` (`:34`).
5. `guard_confusion` is DISABLED in the live path: `GUARD_CONFUSION = False` (`allocator.py:16`; docs/SCOPE.md).

## Key parameters
| name | value | file:line |
|---|---|---|
| default method | "lagrangian" | `core/allocator/allocator.py:157` |
| REUSE_TOL | 6.0 dE00 | `core/allocator/tiers.py:11` |
| Lagrangian iterations | 40 | `core/allocator/mckp.py:77` |
| GUARD_CONFUSION | False | `core/allocator/allocator.py:16` |
| bnb limits | 300000 nodes, 5.0 s | `core/allocator/mckp.py:140` |
| GroupCache per_key | 16 | `core/allocator/tiers.py:17` |

## Complexity / runtime
Not recorded for the MCKP solvers separately (NOT FOUND). Learned tier vs exact: see `learned_onnx.md`.

## Tests
`tests/test_allocator.py` (10 test functions), `tests/test_allocator_diagnosis.py` (2), `tests/test_critical_priority.py` (5), `tests/test_learning.py` (11, shared with the learned tier). Definition counts at build time.

## Known limitations
- MCKP (DP, Lagrangian) does NOT beat greedy at any budget; with n = 8 seeds nothing can pass Holm over 36 tests (FE section b.4).
- At f0.3 and f0.6 uniform equals or slightly exceeds MCKP (FE).

## Results in the paper that depend on it
- final_eval, 8 seeds, EXPLORATORY: weighted success at f0.15: greedy 0.911, DP 0.904, Lagrangian 0.907, uniform 0.051, round-robin 0.418, full 0.961; all Holm p > 0.28 vs greedy (FE section a row 4a; `docs/final_eval/data/k4_equal_budget_holm.csv`). Bandit +0.131 under distribution shift (Holm significant); Kalman predictor recall 0.89 vs 0 (FE section b.4).
- v3 bench, 12 seeds, CONFIRMATORY-VALID: DP vs greedy and Lagrangian indistinguishable at all budgets; both above uniform at 15% budget (+0.83 weighted success, Holm .007) (PR section 2).
See `09_results_other_components.md`.
