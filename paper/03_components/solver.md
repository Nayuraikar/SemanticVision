# Component: solver (`core/solver/`, `core/gate.py`)

## Purpose
Palette-level correction: choose a corrected Lab colour per palette entry so that pairs that are confusable for the selected observer(s) become distinguishable, within deviation, luminance and naturalness constraints (SPEC 5.5; `core/solver/solver.py:1`). A product gate (`core/gate.py`) additionally guards safety-lamp corrections.

## Inputs and outputs
- `correct(scene: Scene, observers, cfg: SolverConfig, seed=0) -> Solution` (`solver.py:127`). `Scene.from_snapshot(snap, fov=60.0, adj_margin=0.3, far_weight=0.0, bg_lum=0.2, brand=None, ...)` builds the problem from a protocol snapshot (`problem.py:137`). `Scene.to_overrides(colors)` converts back (`problem.py:179`).
- `Solution` (dataclass, `solver.py:14`) holds the palette, objective, `n_infeasible` (`:28`).
- `de_reference(scene, observers, cfg, seed, maxiter=80, popsize=10)` = differential-evolution reference (`solver.py:159`).
- `gate_lamps(snap, ov, obs, base=None) -> (Overrides, GateReport)` (`gate.py:49`).

## Algorithm as implemented (`coordinate_descent`, `solver.py:36-73`)
1. Start from `P = pb.lab0` (original Lab palette) or a projected warm start.
2. Grid init (if no warm start): offsets `g = linspace(-1, 1, cfg.grid)` on each Lab axis (grid^3 candidates), `cfg.sweeps` sweeps over active entries; each candidate set is scored by `pb.objective` and the best is kept after `pb.project` (constraint projection).
3. Coordinate descent: loop up to `cfg.max_iter*4` times; for each active entry try six moves (+/- step on each Lab axis, step = `step * delta[e]`); accept the best if it improves the objective by more than 1e-7; if no entry improved, halve `step`; stop when `step < cfg.step_min`.
4. A deadline (`perf_counter`) is checked before every candidate batch (`_late`, `solver.py:32`), so the best feasible palette so far is returned when the budget is spent.
5. `correct()` adds retries and a verification loop (`solver.py:127-157`, `screen_check` `:76`): not read line by line in this build.
6. Gate: guarantees listed in the docstring (`gate.py:1-24`): distinguishable pairs stay distinguishable, confusing pairs never get closer, no lamp changes if no needed pair is fixed or improved by more than `MIN_GAIN`, entries tested one at a time. The gate runs only at the `/correct` API; benchmarks do not use it ("gated output must NOT be reported as independent (held-out) evidence", `gate.py:3-6`).

## Key parameters (`SolverConfig`, `core/solver/problem.py:29-47`)
| name | value | note |
|---|---|---|
| delta | 15.0 | max dE00 deviation per entry |
| delta_mem | 3.0 | tight region for memory colours (`MEMORY_CLASSES = ("sky","skin","grass","brand")`, `problem.py:11`) |
| L_range | (8.0, 95.0) | CIE L* bounds |
| cap | 2.0 | separation beyond cap*tau earns nothing |
| beta | 1.0 | soft-min sharpness |
| lam | 0.02 | naturalness penalty weight |
| grid / sweeps | 5 / 2 | coarse grid |
| step0 / step_min | 0.33 / 0.02 | CD step fraction of delta |
| max_iter / budget_ms / retries | 60 / 1500.0 / 3 | |
| n_cues | 8 | |
| risk / alpha | "softmin" / 0.25 | softmin, cvar or worst over observers (K2) |
Other: `LIT = 0.05` lamp-on emission threshold (`problem.py:13`); `SAME_LAB = 1e-2` (`solver.py:93`); `MIN_GAIN = 0.5`, `EPS = 1e-6` (`gate.py:29-30`). Live server overrides: `LIVE_CFG = dict(retries=1, grid=3, sweeps=1, max_iter=20)` (`core/server.py:49`).

## Complexity / runtime (recorded)
Fresh run, 16 held-out seeds (FE section b.3; `docs/final_eval/data/paired_holm_solver_compare.csv`): coordinate descent 310 ms, DE reference 1265 ms. Server `/correct` latency in `10_results_system_rendering.md`.

## Dependencies
`core/perception` (distance, CVD), `core/observers.py`, `protocol/models`.

## Tests
`tests/test_solver.py` (9 test functions), `tests/test_lamp_gate.py` (16), `tests/test_robust.py` (5). Definition counts at build time.

## Known limitations
- Coordinate descent is a local search; DE is nominally better but not significantly (-1.07 [-2.30, -0.15], Holm .098, PR section 2).
- Robust variants (CVaR, worst-case) were not better than point on any listed arm in the final_eval run (4 seeds, FE section c, K2).
- NSGA-II (`bench/pareto.py`) and CSP at object level: UNTESTED (NOT DONE).
- The gate's guarantees hold for the core colour model, not rendered pixels (`gate.py:23`).

## Results in the paper that depend on it (bench, CONFIRMATORY-VALID or EXPLORATORY as labelled)
- final_eval, EXPLORATORY: CD min dE00 9.16 [8.59, 9.74], success 0.98; DE 9.58, 0.98; global daltonisation 4.16, 0.27; Holm p .0012 and .0068; 16 seeds (FE section a row 3).
- v3 bench, CONFIRMATORY-VALID: CD beats none/Kuhn/daltonise on min dE00 by +4.4 to +5.8 (Holm .02-.05), 10 seeds (PR section 2).
See `09_results_other_components.md`. Note: the object-level B1/B3/B6 results in 07/08 do NOT use this solver (they use `eval_v2/methods/`), see `b1.md`.
