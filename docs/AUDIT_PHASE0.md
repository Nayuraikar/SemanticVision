# Phase 0 audit (static; NO tests executed, see Baseline)

## Baseline
- Branch main @ 4a2f7b9, tree clean (snapshot from session start; git not run per CLAUDE.md).
- Tests NOT run: no `.venv`, no `viewer/node_modules`, system Python 3.13 lacks `colour-science` (eval_v2 pytest fails at collection: `No module named 'colour'`; vitest cannot load `vitest`/`@vitejs/plugin-react`). Baseline test results therefore unavailable.
- `cvd_check/` is at `artifacts/final-validation/cvd_check/VERDICT.md`. Reported numbers (0.421 / 0.675 / ~0.98 etc.) not yet reproduced.
- Frozen/protected: `eval/PREREG_FROZEN.*`, `eval_v2/PREREG_V2_FROZEN.*`, `eval/data`, `eval_v2/data`, `eval_v2/scenes`, `tests/fixtures/core_hash*.json` (core/ hash test).

## Findings (file:line, cause, effect, fix, test)
1. Incomplete rollback. `viewer/src/live/engine.ts:306` `bad = got.renderedWorst[0]`; rollback reverts one entry (`:342-350`) and returns. A second worsened pair stays. Fix: iterate all `renderedWorst` pairs, revert every offending entry (or reject candidate), re-absorb once. Test: synthetic evaluation with two worsened pairs -> both restored.
2. Hue-lock breach. `paletteCorrectorV2.ts:172-178` `within()` checks Oklab hue of the palette colour with `HUE_LIMIT 15 + HUE_TOLERANCE 0.5`; nothing re-checks after 8-bit quantisation / rendering (VERDICT: 16.7 deg vs 15.5). Note the solver itself ALLOWS 15.5, so the "permitted window" is 15.5 and drift is post-quantisation. Fix: verify hue on the final sRGB-8-bit round-trip colour inside the solver, with a quantisation margin; do not widen the window. Test: boundary hues at +-15.5, quantised.
3. Dim amber = BROWN. `colourName.ts:11` `max < 0.55 ? "BROWN"` (sRGB value only, no lamp context) -> `isSafetyColour` (`paletteCorrectorV2.ts:142`) is false -> no hue lock. Fix: a lamp (emissive) in the BROWN band is treated as AMBER for safety; non-lamp brown unchanged. Test: bright amber, dim amber lamp, orange, brown decor, yellow.
4. Default corrector. `ui/prefs.tsx:28,37` `correctionVariant: "enhanced"`, `correctionPath: "v2"`; docs/paper say v2.1/Standard. Decision needed: Standard until B1 validated (requested). Fix is one default + migration of saved prefs + labels/docs.
5. Why offline B1 >> shipped (read from code, not yet measured): b1.py is a one-shot greedy maximin over an Oklab grid per component, constraints = `eval_v2/constraints.py` (dL <= 0.25 Oklab, hue <= 90 deg, Tier-1 exact, naturalness classes), object medians of captured frames, no lighting loop. App: `paletteCorrectorV2.ts` caps (`SHIFT_LIGHT 30`/`SHIFT_OTHER 20` dE00, `UPDATE_CAP 6`, `PROTECT_CAP 12`, `NONLAMP_KEY 20`, `MAX_PALETTE 60`), warm-start/rollback loop, unlit palette colours (`VERDICT`: 26.3 solver vs 12.8 rendered). B1's wider hue/L allowance is a comparability confound: the two must be measured under the SAME constraint set before attributing the gap to the solver.
6. Tier-1 bleed, labeller, priority/naturalness ablations: not yet inspected (Phases 2, 5, 6).

## Repair plan (order)
P1 bugs 1-4 + regression tests -> P2 Tier-1 (render-level, mask contamination) -> P3 port B1 as one-shot solver (TS, `paletteCorrectorB1.ts`, variant "b1", not default) under app constraints -> P4 rendered-colour input -> P5 ablations -> P6 labeller -> P7 eval -> P8 docs/paper. Phases 3+ change what is measured: B1-in-app must be evaluated with the app's constraints and the original (frozen) metric definitions.
