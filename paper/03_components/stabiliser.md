# Component: stabiliser (`core/stabiliser/`; viewer live path)

## Purpose
Temporal stabiliser (SPEC 5.9): wraps a per-frame solver to control flicker. Each mechanism is an independent switch so ablations are possible (`stabiliser.py:1`; `MECHANISMS = ("ema", "hysteresis", "slew", "event_driven")`, `:24`).

## Inputs and outputs
- `Stabiliser(cfg: StabConfig, verify=None)`; `step(snap, solve_fn, analyse_fn=None) -> StepResult` per frame (`stabiliser.py:93-142`); `replay(snaps, cfg, solve_fn, analyse_fn, verify)` (`:300`).
- Triggers: `TriggerDetector.detect(snap, new_pairs=()) -> list[str]`, `ORDER = ("profile_change","enter_view","collision","state_change","lighting_change","importance_jump","new_pair")` (`triggers.py:6,41-49`).
- Hysteresis: `PairHysteresis(enter, exit, dwell, hold).update(ratios, frame)`, `CueHysteresis(hold=15)` (`hysteresis.py:5,40`). Slew: `slew_limit(prev, target, max_de, iters=30)` (`slew.py:7`).

## Algorithm as implemented
1. EMA smoothing of palette colours with time constant `ema_tau`.
2. Hysteresis on confusion decisions: a pair becomes active when dE00/tau < `enter` and inactive when > `exit`, with `dwell` and `hold` frame counts.
3. Perceptual slew limiter: dE00(p(t), p(t-1)) <= `r_max` * dt per palette entry (`slew.py:1`).
4. Event-driven recompute: re-solve only on trigger events (list above) or after `max_age` frames if set.
5. `StabConfig.all_on()` = combined; `StabConfig.only(*names)` for single mechanisms (`stabiliser.py:58-62`).
Frame-by-frame detail of `step()` (`stabiliser.py:142-298`): not read line by line in this build.

## Key parameters (`StabConfig`, `core/stabiliser/stabiliser.py:39-57`)
| name | value |
|---|---|
| ema_tau | 0.25 s |
| enter / exit | 1.8 / 2.2 (dE00/tau) |
| dwell / hold / cue_hold | 8 / 8 / 15 frames |
| r_max | 60.0 dE00/s |
| compute_frames, max_age | 0, 0 (off) |
| default_dt | 1/30 |
| importance_jump, lighting_eps | 0.5, 0.05 (`triggers.py:36-38`) |
| SAME_RGB | 1e-3 (`stabiliser.py:26`) |
All mechanisms default to False (`stabiliser.py:39-43`).

## Complexity / runtime
Latency costs are recorded below (measured in benches, not per-call complexity).

## Tests
`tests/test_stabiliser.py` (17 test functions), `tests/test_stabiliser_stale.py` (3), `tests/test_hold.py` (6). Definition counts at build time.

## Known limitations
- EMA and combined lose critical success 0.10-0.13 (v3 bench, not significant after Holm, p_holm .19-.23); final_eval combined: critical-success -0.064 (raw p .028, Holm .39) at +191 ms latency (PR section 2; FE row 5a).
- Lamp-state task 2 not implemented (FE section 11).

## Results in the paper that depend on it
- v3 bench, 12 seeds, CONFIRMATORY-VALID: all stabilisers cut flicker (-23 to -50 vs none, Holm .010); event-driven keeps final critical success equal to none (+0.003) at +19 ms (PR section 2).
- final_eval, 14 seeds, EXPLORATORY: flicker none 85.3, EMA 56.6, hysteresis 70.7, slew 70.1, event-driven 59.5, combined 51.3 (-34, Holm .0096); EMA latency +215 ms with critical-success -0.077; combined +191 ms (FE section b.5; `docs/final_eval/data/paired_holm_stability_ablation.csv`).
See `09_results_other_components.md`.
