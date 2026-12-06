# Component: calibration (`calibration/`)

## Purpose
Estimate an observer profile from a short interactive session: a particle-filter posterior over observer parameters with maximum-expected-information-gain (EIG) stimulus selection, QUEST+ style: EIG = H(E[p(resp)]) - E[H(p(resp))] over the posterior; deterministic given (seed, history) (`calibration/bayes.py:1-3`).

## Inputs and outputs
- Observer parameter vector theta = (w[3] type mixture over protan/deutan/tritan on the simplex, severity s, log k, rho, bg_gain); perceived colour = (sum_i w_i M_i(s)) rgb with Machado matrices on linear sRGB (`calibration/model.py:3-6`). `PARAMS = ("e_protan","e_deutan","e_tritan","severity","k","s_L","s_C","bg_gain")` (`model.py:25`).
- Response models: modes `MODES = ("same_different", "slider")` (`bayes.py:9`); ratings `RATINGS = [0, .25, .5, .75, 1]`, bin edges `[.125, .375, .625, .875]` (`model.py:20-21`).
- `Calibrator` (`bayes.py:24`), `Session` (`session.py:33`, next stimulus, answer, stop rule, replay from stored trials), `CalibConfig` (`session.py:11`).
- Stimulus pool: colour pairs along cone-confusion lines (protan = L, deutan = M, tritan = S) plus a lightness axis, linear sRGB (`stimuli.py:1-4`).

## Algorithm as implemented
Particle posterior; for each candidate stimulus compute EIG from the predicted response distribution; present the max-EIG stimulus; update weights from the response; stop by the session stop rule (`session.py`). Stop-rule thresholds and resampling details: not read in this build (NOT CONFIRMED FROM CODE).

## Key parameters
| name | value | file:line |
|---|---|---|
| MAP_DELTAS | geomspace(0.02, 1.0, 24) | `calibration/bayes.py:10` |
| stimulus base luminance LEVELS_Y | (0.08, 0.2, 0.4, 0.7) | `calibration/stimuli.py:11` |
| DELTAS (relative modulation) | (0.04, 0.07, 0.12, 0.2, 0.33, 0.55) | `calibration/stimuli.py:13` |
| SIZES (deg) | (0.5, 2.0, 6.0) | `calibration/stimuli.py:14` |
| BGS (background rel. luminance) | (0.02, 0.2, 0.6) | `calibration/stimuli.py:15` |
| BG_RANGE | (0.05, 0.6) | `calibration/model.py:23` |
| REF_COMBO | 2 deg on 0.2 background | `calibration/stimuli.py:17` |
The note shown to users: "Accessibility parameters estimated from your answers; not a medical diagnosis." (`core/server.py:279`).

## Complexity / runtime
NOT FOUND.

## Tests
`tests/test_calibration.py` (18 test functions), `viewer/src/calibLib.test.ts` (7), `tests/test_manual_profile.py` (6). Definition counts at build time.

## Known limitations
- The calibration does not recover observer type: kind accuracy 0.46 (EIG) vs 0.43 (random), Holm .92 (v3 bench, CONFIRMATORY-VALID; PR section 2). Other runs: `15_appendices/consistency_items.md` item 5.
- Simulation only; no humans.

## Results in the paper that depend on it
- v3 bench, 12 seeds, CONFIRMATORY-VALID: posterior width EIG vs random -0.12 [-0.13, -0.11] Holm .004; kind accuracy not improved (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`).
See `09_results_other_components.md`.
