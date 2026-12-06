# Component: integrity guard (`viewer/src/live/b1Protection.ts`, `tier1.ts`, `webglStress.ts`)

## Purpose
Protection policy of the B1 variant (docs/PHASE3D_PROTECTION_POLICY_REPORT.md): refuse or roll back a correction when (a) a Tier-1 object's own material changed or its rendered colour moved because of it ("tier1"), or (b) an overridden object's rendered colour is not the colour its own material change predicts, i.e. a wrong draw or wrong mapping ("integrity") (`b1Protection.ts:1-6`). B1's objective has no never-worse rule over every measured pair, so a lower separation of some pair never triggers rollback by itself (`b1Protection.ts:3-5`).

## Inputs and outputs
- `predictedAfter(before, original, shown)`: per channel `before * (shown/original)` where `original > 1e-3`, else additive; clamped to [0, 1] (`:18-20`).
- `bracketAfter(before, original, shown, after)`: Phase 3F physical bracket. A real draw is `rendered = albedo*D + S` (D light, S >= 0 reflection/emission/see-through, same in both draws); with r = a'/a, `after = before*r - S*(r-1)`, so `after` lies between `before` and `before*r`. A channel whose original albedo is ~0 has bound `[before, 1]` (`:21-37`). Replaces the point predictor that over-reported for glossy and dark-albedo objects.
- `integrityAudit(...)` (`:44`): `de` = dE00 of the rendered colour to the bracket (0 = inside; what the decision uses); `dePoint` = dE00 to the old point prediction (diagnostic only) (`:39,59`).
- `renderIntegrity`, `tier1Violations`, `b1Violations(audit, failures) -> Map<string, "tier1"|"integrity">` (`:67-78`).

## Algorithm
An object fails integrity when the dE00 of its rendered `after` colour to the bracket exceeds `INTEGRITY_DE`; judged only if the eroded mask has at least `INTEGRITY_MIN_PX` pixels. The engine acts on failures by rollback/hold (engine apply / rollback / hold machinery, `paletteCorrectorB1.ts:7`).

## Key parameters
| name | value | file:line |
|---|---|---|
| INTEGRITY_DE | 6 (dE00; "A priori, not tuned") | `viewer/src/live/b1Protection.ts:12` |
| INTEGRITY_MIN_PX | = THIN_PX of the Tier-1 audit | `b1Protection.ts:14` |
Comment records the evidence behind the choice: the old point predictor reached 13 dE for glossy/dark-albedo objects and injected faults reached 16-34 dE in Phase 3E real WebGL (`b1Protection.ts:11`).

## Complexity / runtime
NOT FOUND.

## Tests
`viewer/src/live/b1Protection.test.ts`, `integrityAudit.test.ts` (includes a "KNOWN LIMITATION" test recording current behaviour of the unchanged point predictor, `:2`), `integrityReal.test.ts`, `tier1.test.ts`, `tier1Lock.test.ts`. Counts not tallied in this build. The audit tests are explicitly "not real-WebGL evidence" (`integrityAudit.test.ts:2`).

## Known limitations (measured)
- Does not detect a missing correction: authored-fault catch 0 of 9 cells, Wilson [0.000, 0.299]; 18 of 18 victims remained drawn (PR section 6, UNAFFECTED-BY-ID-BUG). Interpretation in the source, "not proven": reverting to the authored colour is a legal colour, and the guard flags only corrections whose simulated distance from the original exceeds the threshold.
- Catch-rate intervals wide (9 eligible cells; 6 of 15 cells had no eligible victim).
- Harness-side `integrity_over` metric is the legacy point predictor and still flags objects above 6 dE in some B1 cells (v3: 15 of 72 cell-repeats, max 12.2; final_eval: 4 B1 cells, max 15.5) while the engine's bracket guard refused none (PR section 6; FE section b.7).

## Results in the paper that depend on it (UNAFFECTED-BY-ID-BUG; PR section 6; WebGL v3 campaign, 8 scenes x 3 observers x 3 repeats)
- False refusals: 0 of 72 cell-repeats, Wilson 95% [0.000, 0.051]; 0 of 48 where B1 actually overrode objects, [0.000, 0.074].
- Swap fault caught: 8 of 9 cells [0.565, 0.980]; victims no longer drawn 17 of 18 [0.742, 0.990].
- Authored fault caught: 0 of 9 [0.000, 0.299]; 18 of 18 victims remained drawn.
Full table in `10_results_system_rendering.md`.
