# Phase 3D report: B1 protection policy, rejection and rollback-lookup fixes

Protection-policy separation, NOT a weakening of safety. Standard (default) and Enhanced keep the Phase 2 never-worse rule unchanged. Verification level of everything below: SOFTWARE stand-in renderer (flat unlit patches, road scene, paused traffic) and unit tests. Real WebGL: not run.

## Why B1 differs
Phase 2's rendered protection (`evaluateV2.renderedWorst` -> `protect()`) applies a global never-worse floor: any measured pair, clear before and now less separated by more than the slack, is rolled back. That rule belongs to Standard/Enhanced, whose objective includes it. B1's preregistered objective is maximin over NEAR pairs under its own hard constraints; it has no never-worse term and may lower a distant or non-optimised pair. Applying the global rule to B1 rolled back its palette (pre-fix: 10 rollbacks per cell, candidate rejected in 7 of 9 cells, R_all 0.862 -> 0.624) although the rendering was exact.

## Final B1 protection policy (engine.ts `protectB1`, b1Protection.ts)
Bypassed for variant b1 only (`policyB1 = path v2 && variant b1`; the never-worse `protect()` call is conditioned on `!policyB1 && !solved2?.b1`; no shared flag):
- the global never-worse pair rule, its rollbacks, hard-pair re-solves and `renderedWorst`-driven rejection. A lower separation of a pair B1 does not optimise is reported (`worsened_rendered`), never acted on.

Active for B1 (unchanged or added):
- Tier-1 lock (`lockOn` always true for B1; `guarded()` strips Tier-1 overrides) and the rendered Tier-1 audit. A Tier-1 object changed by its OWN material (`tier1Violations`: `materialChanged` + `renderedChanged` cause "material") is a violation: restore at once, hold, probe, refuse if it recurs. Rendered `bleed` / `mask` stay reports, as in Phase 2.
- Invalid output: colours that are non-finite, outside the gamut (tolerance 1e-6) or for an id not in the snapshot are dropped before any material (`guard.violations.invalid`).
- `validateB1` (B1's hard constraints: Tier-1 exact, dL/hue caps, naturalness, gamut, safety hue lock) unchanged; violating objects restored.
- Object identity / mapping and rendering integrity (`renderIntegrity`): an overridden object whose rendered colour differs from the colour its own material change predicts (before x shown/original per channel) by more than INTEGRITY_DE = 6 dE00 (masks >= THIN_PX eroded pixels, plain/shared materials only) is a failure. A priori constant, not tuned; real-lighting false-positive rate UNKNOWN.
- Response, bounded: failing ids and their entry-mates restored from the next frame and held (B1_HOLD_S 1.5 s), then probed (B1_PROBE_S 1.2 s) with the colours put back; a failure during the probe, a stuck rollback or more than B1_ACTIONS = 2 actions -> the whole candidate is refused (`refuse`). Objective-related pair decreases never take this path.

## Rollback bug 1: rejection left part of the candidate drawn
Cause: the "rollback adds no new held object" (stuck) path rejected the candidate but held only the damaged pair's entries; the other recoloured objects kept their corrected colours while the error said "rejected" (Standard, persistent damage: 6 of the candidate held).
Fix (engine.ts `refuse`, `restoreNow`; correction.ts `settle`): rejection reverts EVERY recoloured entry of the candidate, holds all their members at their original colours, absorbs the restored state, and restores in-view objects immediately (no fade) and out-of-view objects via `cache.settle` (their known entry is written as "authored", so they cannot reappear when they come into view). The stuck, exhausted-attempts and unrepaired paths all use it. Rejected phase strips held ids from every later solve (`guarded`). Unrelated corrections outside the candidate are not part of a rejection; on partial rollbacks (holding/probing) they are kept.
Limitation: a change of activity, correction scope, observer or variant is a new request and clears the hold (Phase 2 behaviour, all variants); the new solve is then validated afresh.

## Rollback bug 2: wrong entry reverted
Cause: `planRollback`'s `entryOf` returned the first usable entry that listed the object OR looked like its current colour (<= 2 dE, same meaning), so a similar-colour group earlier in the list could be reverted instead of the object's own.
Fix (paletteCorrectorV2.ts `rollbackEntryOf`): the object's own entry (by member id) is used when usable (not already reverted, shift > 0), else nothing (-1), never a similar one; only objects no entry lists fall back to the NEAREST usable entry of the same lamp/held/meaning within CLUSTER_DE; unknown ids are unresolved (-1). Engine keep-lookup uses the same function.

## Tests (all run; exact counts)
- src/live/b1Protection.test.ts: 10/10 pass. Pure: predictedAfter, renderIntegrity (pass, wrong colour, thin mask, ineligible, unchanged, no readback), tier1Violations / b1Violations. Engine: (1) B1 not rolled back or rejected although the never-worse rule would flag 25 pairs (rollbacks 0, rejections 0, drawn == solver colours); (2) cap/nat/nan violations 0 and Tier-1 exact on the drawn palette; (3) a corrected object relabelled Tier 1 -> restored next frame, held, stays restored, other corrections stay; (4) transient wrong draw -> rollback next frame, hold, probe, release, colours return; (5) persistent wrong draw -> refusal, all 30 candidate objects un-overridden, no later solve (pair-set change forces one) reapplies them, no more rollbacks; (6) NaN / out-of-gamut / ghost-id colours injected into the solver output never reach a material (counted); (7) Standard and Enhanced still roll back the same damage by the never-worse rule, B1 guard counters 0; (8) Standard -> B1 (rejected) -> Standard: no stale override, protection state reset.
- src/live/rollbackEntry.test.ts: 5/5 pass (drifted colour, never another object's entry, similar colours with distinct entries, nearest fallback / unresolved, previous lookup shown to fail the same cases).
- tier1Lock.test.ts: 11 pass, 1 skipped (new: rejected candidate restores every drawn object and none returns over 79 further frames; 29 held at rejection, was 6). b1Engine.test.ts: 5/5 (the old rendered-damage test, whose premise was the never-worse rollback under B1, replaced by an integrity-based one; not weakened: strict next-frame restore, hold, no pair rollback, no hard-pair retry, final refusal).
- Full runs: `vitest run src/live src/ui src/activities` 269 passed, 7 skipped, 0 failed (28 files, 2 skipped; was 253 / 7); eval_v2 pytest 8 passed, 1 skipped; `tsc --noEmit` only the pre-existing look.test.ts(9,71).

## Evaluation re-run (extras/results/b1_app/b1_app_eval_phase3d.csv; pre-fix baseline b1_app_eval.csv kept untouched)
Same setup (road stand-in, software renderer, paused traffic, 3 kinds x 0.5/0.7/1.0, 73 objects, one run per cell, same settings), no tuning. Means over 9 cells. Pre-fix / Phase 3D:

| arm | R_all | Tier-1 changed (material) | Kendall (sub) | rollbacks | rejections | objects restored | cap/nat/nan viol. | unresolved pairs |
|---|---|---|---|---|---|---|---|---|
| none | 0 / 0 | 0 | 0.630 | - | - | - | 0 | 140.3 |
| Standard | 0.549 / 0.549 | 12.2 | 0.396 | 0 / 0 | n/a / 0 | n/a / 0 | 0.78/0.67/0 | 66.2 |
| Enhanced | 0.739 / 0.739 | 11.9 | 0.313 | 0.22 / 0.22 | n/a / 0 | n/a / 1.2 | 0/0/0 | 41.3 |
| B1 as solved | 0.862 / 0.862 | 0 | 0.280 | - | - | - | 0/0/0 | 25.0 |
| B1 as applied | 0.624 / 0.862 | 0 | 0.333 / 0.280 | 10.0 / 0 | n/a / 0 | n/a / 0 | 0/0/0 | 56.8 / 25.0 |

- B1 applied == B1 as solved in every cell (R_all protan/deutan 1.000, tritan 0.587; tritan was never tuned). Candidate rejections 0 of 9 (pre-fix: 7 of 9). Guard violations (tier1/integrity/invalid) 0/0/0. Pairs lower than before but ignored by the policy (`worsened_rendered`, B1 applied): 13.2 per cell (pre-fix counter 5.4 after rollbacks). Standard and Enhanced rows identical to the baseline (same behaviour; objects-restored counter did not exist before).
- Unresolved constraint violations: B1 hard constraints (cap, naturalness, NaN) 0 in all cells; "unresolved pairs" above are confusable pairs B1 could not separate (an objective outcome).
- SSIM and local contrast: unavailable (no image in the stand-in). Standard/Enhanced wall-clock budgets: not bit-reproducible.

## Limitations
- Software stand-in prediction is exact; real WebGL has lighting, shadows, bleed, antialiasing: INTEGRITY_DE = 6 may false-trigger or miss there. Not validated.
- Without the never-worse rule, B1 can leave visible pairs less separated (13 per cell here); that is B1's preregistered behaviour, not a protection failure, but is a product decision.
- The B1 palette in the app is not claimed to equal offline B1 on captured scenes until validated on rendered scenes (offline captures absent).
- Moving traffic, activity changes mid-hold and multi-scene behaviour not exercised.
