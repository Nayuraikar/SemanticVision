# Component: viewer (`viewer/`, Vite + React + Three.js)

## Purpose
In-browser application: scene loading, rendering, live correction loop, shipped corrections (Standard v2, Enhanced), the B1 port, the integrity guard, in-page WebGL evaluation harness, calibration UI, PAGP panel, play mode, study framework.

## Inputs and outputs (files read for this document: directory listing only, plus headers)
- Live correction: `viewer/src/live/` (`engine.ts`, `correction.ts`, `paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts`, `paletteCorrectorB1.ts`, `b1Protection.ts`, `webglEval.ts`, `webglStress.ts`, `tier1.ts`, `cues.ts`, `cuesV2.ts`, `rendered.ts`).
- `paletteCorrectorB1.ts`: faithful port of `eval_v2/methods/b1.py`; "The offline file is the reference; parity is tested against its outputs (`eval_v2/b1_parity.py` -> fixtures/b1, `paletteCorrectorB1.test.ts`). Pure: no scene, no renderer, no engine" (`paletteCorrectorB1.ts:1-4`). Details in `b1.md`.
- PAGP panel: `viewer/src/pagp/` (`Dashboard.tsx`, `Gpu.tsx`, `runner.ts`, `settle.ts`, `liveClient.ts`, ...). Study: `viewer/src/study/`. Play: `viewer/src/play/`.
- Evaluation hooks used by the harness: `window.__sim`, `__live`, `__svPause` (`?dev=1`) (PREREG_V2 section 1; `eval/pwlib.py:38-41`).

## Algorithm
Not summarised here: the viewer is a large TypeScript application; only the B1 and guard parts are described in `b1.md` and `integrity_guard.md`. Whole-application algorithms: NOT CONFIRMED FROM CODE in this build.

## Key constants found
`INTEGRITY_DE = 6` (`b1Protection.ts:12`); `B1_PARAMS` (`paletteCorrectorB1.ts:92`); `PAIR_TYP = 10.0, TARGET_MIN = 12.0, TARGET_MAX = 25.0, MARGIN = 1.0, T_MAIN = 12.0` (`:93`); `MIN_OBJ_PX = 30, NEAR_FRAC = 0.25` (`:228`); `DL = 0.25, HUE = 90.0, VEG_HUE = [85, 175], LIGHT_HUE = 10, VEG_KEEP = 5` (`:44`); `TIE_EPS = 1e-9` (`:150`).

## Complexity / runtime
In-page harness: 55-80 s per cell on road, 429 s per cell on built-in industrial, which did not settle (D10 in `docs/final_eval_v3/DEVIATIONS.md`). B1 solve time 83 ms vs Enhanced 373 ms (FE section b.7, real WebGL).

## Tests
vitest: 714 pass, 8 skip, 0 fail (88 files, 5 skipped) (FE row 1.3; `docs/final_eval/logs/vitest.log`). `tsc --noEmit` exit 2 on `look.test.ts(9,71)` (FE row 1.4); the later project history records a fix (D1 in D3 file; `viewer/src/live/look.test.ts` in git status as modified). No Playwright test suite exists in `viewer/` (FE row 1.5). B1 TS port vs freshly regenerated Python reference: 4 failures of 53 checks; vs committed fixtures: pass (FE row 7a).

## Known limitations
Committed B1 parity fixtures are stale relative to the regenerated Python reference (19 of 20 files differ); cause unconfirmed ("tie-flip or version drift", FE section b.7).

## Results that depend on it
Real-WebGL results (`10_results_system_rendering.md`), integrity guard, B1 parity statement.
