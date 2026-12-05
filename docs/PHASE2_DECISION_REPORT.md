# Phase 2 decision report: experimental Tier-1 lock (Enhanced) and rendered rollback

Status: Phase 2 approved. Tier-1 lock is experimental: `lockTier1` default false, effective only with variant Enhanced on path v2, not permanent. Default variant Standard. Standard's Tier-1 behaviour is unchanged by the lock. The rollback changes (Phase 1 bug 1, Phase 2b, Phase 2c) are in the shared v2 engine path and apply to Standard and Enhanced alike.

## Verification levels (read every result against this)
- SOFTWARE stand-in renderer (headless vitest, tier1Lock.test.ts): one flat unlit patch per object; before = authored colour, after = applied override (emissive if emitting, else albedo). No lighting, shadows, bleed or mask edges. All lock comparison numbers and ALL rollback/hold results come from this renderer, road stand-in scene only.
- REAL WebGL (browser pane, vite :5173): unlocked Enhanced only, 49 samples, deutan 1.0. Locked arm NOT run (pane hidden, render loop stopped). No rollback has been observed or tested in real WebGL. Real rendered Tier-1 preservation under the lock and the rollback hold are therefore UNVERIFIED in real rendering.

## Final architecture
- Lock (engine.ts, tier1.ts): `lockOn()` = lockTier1 && variant enhanced && path v2. When on, Tier-1 objects are marked `held` for the solver and `guarded()` strips Tier-1 overrides (lockTier1) at every override site. Lock flag is part of the base/owner keys, so toggling it re-solves.
- Audit (tier1.ts): `auditTier1` after each readback -> Report.tier1 {materialChanged, measured, renderedChanged (material|bleed|mask), exact}; Report.tier1Lock.
- Rollback (paletteCorrectorV2.ts `planRollback`, engine.ts `protect`): the entry that made each DAMAGED member's current colour (member's own rendered colour moved) is reverted, de-duplicated across all worsened pairs. Verified pairs still worsened escalate: attempt 1 both members' entries, attempt 2 reject (every recoloured entry).
- Rollback hold (Phase 2c): `RollbackState.held` (id -> original colour) and `phase` holding | probing | rejected. `guarded()` strips held ids from every override (solve result, newly visible objects, rollback re-absorb), so the forced hard-pair re-solve cannot re-apply them; `cache.restore` removes the 0.3 s fade so rolled-back objects show authored colours on the next frame. Solver state (hard pairs, warm start, update cap) is not modified.
- Release: a check with none of the verified pairs worsened, no forced solve pending and not update-capped -> probing (hold lifted, solver colours back) -> next such check clean -> released. A failed probe re-holds and escalates.
- Rejected-candidate lifecycle: entered when escalation reaches "reject", a rollback adds no new held object, or a verified pair has nothing left to take back. While rejected: held objects stay at authored colours, protect() does nothing (no further rollbacks), solves may still run for other objects, `Report.error` keeps "Correction rejected: ..." across solves; console.warn once. Cleared only by: activity / Correct mode / observer / path / variant / lock change (base or owner key), or severity 0 (clearCorrection). NOT cleared when the key-pair signature changes within the same base, so the held objects can stay uncorrected after the scene changes. The phase is exposed as `engine.rollbackHold`, not as a Report field; the UI only sees the error string.

## Exact test results (final run, after Phase 2c)
- vitest src/live src/ui src/activities: 22 files passed, 1 skipped; 195 tests passed, 6 skipped, 0 failed.
- eval_v2 pytest: 8 passed, 1 skipped.
- tsc --noEmit (viewer): 1 error, pre-existing and unrelated: src/live/look.test.ts(9,71) CanvasRenderingContext2D vs GPUCanvasContext.
- New/changed tests: phase1.test.ts 15; tier1.test.ts 13; tier1Lock.test.ts engine-level: 3 rollback, 5 hold (4 persistent-damage, 1 transient-damage), 2 lock, 1 CSV writer (skipped unless SV_COMPARE); simulation.test.ts +1 (cache.restore).
- Strict immediate-state assertion ("one update damages two independent pairs", victims not overridden right after the rollback) passes unchanged. One assertion in that test was changed in Phase 2b: "exactly 2 entries reverted" -> ">= 2, each once, fewer than worsened pairs" (the old count encoded the old larger-shift rule).
- Hold run figures (one wall-clock run each, not bit-reproducible): persistent damage: 7 solves during the hold, none re-applied held colours; >= 6 unrelated objects corrected in every held frame; rejected after 4 rollbacks, 0 rollbacks in the 80 frames after. Transient damage: holding -> probing -> released after 3 rollbacks; corrections returned.

## Locked vs unlocked (extras/results/tier1_lock/tier1_lock_compare.csv)
Software stand-in, road scene, 3 kinds x severity 0.5/0.7/1.0, ONE wall-clock run per cell (not bit-reproducible), moving traffic, 24 Tier-1 objects measured. Other five scenes need GLBs absent on this machine (not run, not failed). The CSV was generated BEFORE Phase 2b/2c and was not re-run; it recorded 0 rollbacks in all 27 runs, and the hold acts only after a rollback, so those runs would not have reached the changed code, but this was not re-checked by running.
Arm means over the 9 cells (standard / enhanced / enhanced+lock):
- Tier-1 material changed: 12.6 / 12.6 / **0**; rendered changed: 12.0 / 12.0 / **0** (Enhanced's Tier 1 is v2's by design).
- Colour-resolved pairs 4.9 / 5.4 / 5.0; cue 7.7 / 4.3 / 5.8; unresolved 4.1 / 3.1 / 2.7; worsened pairs 12.0 / 18.3 / 6.9 (very noisy: 0..78 per cell).
- Relationship preservation (Kendall, all measured) 0.77 / 0.54 / 0.61; confusable subset 0.80 / 0.63 / 0.66. Lock vs unlocked Enhanced +0.07 / +0.03 (better in 8 of 9 / 6 of 9 cells).
- Paired lock minus unlocked Enhanced: colour -0.44 (0 wins, 7 ties, 2 losses), unresolved -0.44, cue +1.44. No significance test (n=9, single runs).

## Material vs rendered Tier-1 colours
- Material: exactly preserved with the lock (0 of 24 in all 9 cells; tolerance 1e-6). Rendered, software stand-in: preserved. Real WebGL, unlocked only: 49 samples (sim 21.9-94.7 s) 0 material / 0 rendered Tier-1 changes, while an earlier session's first reading showed 8 (mid-solve, "update cap"); unexplained. No real-render evidence on bleed (0 by construction in the stand-in; no bleed/mask cases in the unlocked real run).

## Lamps (computational only)
- 11 lamp pairs per cell; both lamps cued in 81 of 99 per arm. Min simulated dE00 after: unlocked 18.1 vs locked 14.5 (= original); lower in 6 of 9 cells. Under the lock lamp pairs rely on cue tags; cue presence is not evidence of identifiability. Locked lamp minima 5.5 (protan 1.0), 6.8, 9.4 (deutan 1.0/0.7): below the 12 target. No human data.

## Outstanding limitations
1. Moving traffic: protect() needs `settled` (not busy, >= 0.45 s since the last solve, and not update-capped unless a rollback is under verification). With traffic moving the engine re-solves about every 1.5 s, so settled is rarely true: 0 rollbacks in every moving run (27 CSV runs, real browser). All rollback/hold tests freeze the traffic driver. In normal moving use the rollback and hold are rarely exercised; rendered damage during motion is not corrected.
2. Update cap: status stays "update cap" for tens of seconds in the live app; the hold is never released while capped, so a hold can last that long.
3. Rejected candidate is sticky until a base/owner change (see lifecycle); not visible in the Report except as the error string.
4. Comparison: one scene, one run per cell, software render; real-WebGL locked arm missing; lighting untested; CSV pre-dates 2b/2c.
5. Default Standard is weakly supported here: same Tier-1 changes as Enhanced, more unresolved pairs (4.1 vs 3.1), better Kendall (0.77 vs 0.54).
6. Environment: .claude/launch.json added (dev server config); uvicorn :8000 and vite :5173 left running; bench/logs/profiles.sqlite was written by the running server (git-ignored).

## Not done
Phase 3 not started. Default unchanged (Standard). Lock off by default. Frozen eval, data, hypotheses, ground truth untouched.
