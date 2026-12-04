# SCOPE (frozen)

## In scope: contributions K1-K5
| ID | Contribution | Falsifiable claim | Experiment |
| --- | --- | --- | --- |
| K1 | Observer-conditioned amortised solver | One network conditioned on an observer embedding approximates the exact solver on unseen observers/scenes with small optimality gap and >=100x lower latency | Gap, latency, constraint violations vs exact solver |
| K2 | Posterior-robust correction | Worst-case/CVaR ΔE00 over an observer posterior beats point-estimate correction under profile error | Success under profile error, with/without robustness |
| K3 | Lighting- and adaptation-aware confusion prediction | Lit colour (SH-L2), emissive sources and chromatic adaptation predict confusion better than albedo-only, esp. emissive small-field objects | Ablation: albedo-only, SH, SH+CAT16, rendered ground truth |
| K4 | Budgeted allocation + temporal stability | MCKP with learned benefit beats uniform, round-robin, greedy at equal compute; event-driven updates + slew limiting cut flicker | Quality at fixed budget, flicker metric, frame-time percentiles |
| K5 | Engine-agnostic contract, white-box and black-box | Same unchanged core corrects two structurally different environments; white-box vs black-box gap is measurable | Held-out-scene transfer, perception-gap measurement |

Status (2026-11-30): K5's white-box versus black-box comparison is **pending**: no black-box front end is implemented
(`blackbox/` is empty). K5's engine-agnostic contract was exercised with a held-out second scene; its results and
censoring are in `docs/PROGRESS.md`. This note does not change the scope, and does not certify K1-K4's claims.

Scope rules: core never imports an engine; protocol (schema_version 1.x) is the only coupling; all benchmark numbers come from seeded scripted runs; scoring only on held-out observers and scenes.

## Deferred (out of scope for v1)
- PSO, SA (metaheuristic solvers): exact solver (K1 reference) and learned solver cover the claim.
- NSGA-III (many-objective search): single scalarised/CVaR objective only.
- BO (Bayesian optimisation of hyper-parameters / calibration): fixed seeded configs.
- Unity (or other engine) adapter: Three.js + headless synthetic generator suffice; Unity only proves K5 further.
- Cockpit / ICU domain environments: generic dynamic scenes only.

Anything on the deferred list needs an explicit scope change here before work starts.

## Scope change 2026-11-30: v1.1 extension features F1-F5
Added in spec section 18 (additive viewer/server features, no solver tuning). K1-K5 claims are unchanged. F1 is a minimal pixel-only mode and does not close the K5 black-box comparison.

## Scope change 2026-11-30: v1.2 generic upload, labeller, Explore mode

Additive generic GLB/glTF upload, labelling, context-aware importance, and Explore mode; K1-K5 remain unchanged (`docs/SPEC.md:19`, `docs/SCOPE.md:1-8`). E4 pixel-anchored lit colour needs a separate explicit scope entry before any `core/` edit (`docs/CODEMAP.md:47-51`).

## Scope change 2026-11-30: core perf
core perf: _cluster vectorisation, scene build reuse, no behaviour change. User approved; limited to `core/solver/problem.py`, `core/server.py`, `core/gate.py`. Frozen-core baseline regenerated; the previous one is `tests/fixtures/core_hash_v9.json`.

## Approved 2026-11-30: enforced no-new-confusion guard in the allocator
Approved by the user with this bar, which replaces the unagreed retained share below: scoring observers are the 8
held-out ones only (he-0-000 ... he-0-007); newly confusable <= 5% of fixed pairs AND fixed pairs >= 50% of the
unguarded run. The approval also covers, in order and re-measured after each on scenes 01-03 (500 and 2000 ms):
(2) the learned-tier screen counts only newly failing pairs, (3) after execute, skipped groups with confusable pairs are
coarse-solved while time remains, (4) recalibrated cost estimates with an observer-count term. These supersede "no
change to tiers or tables" below; the solver objective and thresholds stay unchanged. Previous core-hash baseline:
`tests/fixtures/core_hash_v10.json`. Measuring on 01-03 was requested; the held-out-scene condition below is not met.

Why: at larger budgets the allocator creates new confusions while fixing others (`extras/results/flat_diagnosis.csv`,
5000 ms, train observer tr-0-007, scenes 01-03: newly confusable 2672/1083/707 against fixed 4436/3286/782). The existing
`guard_priority` (`core/allocator/allocator.py:55-71`) covers informative safety-lamp pairs only. Those figures are under
an optimised-for observer: they motivate the work and are not acceptance evidence.

Scope: in `Allocator.solve`, after the tiers run, every adjacent cross-group pair that all solver observers separate on
the original colours (D >= tau) must stay separated for all of them. Offending moved groups are reverted to their
original colour until no such pair remains (terminates: each pass reverts at least one of finitely many groups).
Enforced on the displayed colours, with no off switch in the live path. Limited to `core/allocator/` and its tests;
frozen-core hash baseline regenerated, old one kept. No change to the protocol, objective, tiers, tables or lamp gate.
Not covered: the later stabiliser and lamp gate also alter colours; acceptance therefore measures what is shown.

Acceptance (seeded, scripted, one run script):
- Observers: held-out only, all of `heldout_observers(8, 0)` (he-0-000 ... he-0-007, he-0-000 included). Never tr-0-007
  or any train observer for scoring; the solver never optimises for the scoring observer.
- Scenes: held-out scenes only. Named 01-03 were used for this diagnosis, so they are reported but do not count. The
  held-out set and viewpoints are fixed in writing before the first run and not used to develop the guard.
- Measured on `/correct` output (solver, stabiliser, lamp gate) at the Explore budget (2000 ms), under the scoring
  observer, on adjacent cross-group pairs. fixed = D < tau before and >= tau after; newly = D >= tau before and < tau
  after.
- Pass: for every held-out observer, pooled over the scenes, newly <= 0.05 * fixed (fixed = 0 requires newly = 0).
  Also report each scene x observer cell, including failures, plus the same run with the guard disabled in the bench.
- Non-triviality (an idle allocator would pass the ratio): fixed > 0 for every observer with confusable pairs, and the
  guarded fixed count is reported against the unguarded one. A minimum retained share is to be agreed before approval.

Risk: the guard works under train (solver) observers, so it guarantees nothing under held-out thresholds or models; the
5% test may fail. A threshold margin would be a further, separately approved change; no tuning on held-out results.

## Approved 2026-11-30: member-preserving display colours; no-new-confusion guard disabled
Approved by the user. Supersedes "no off switch in the live path" and steps 2-4 of the guard entry above.
(1) The no-new-confusion guard leaves the live path: `GUARD_CONFUSION = False` (`core/allocator/allocator.py`); code and tests are kept.
(2) `display_colors` (`core/solver/solver.py`) adds each changed entry's Lab change to every member's own colour, preserving member differences.
Unchanged: objective, thresholds, clustering (the chain merge stays unless separately approved), tiers, tables, lamp gate, protocol.
Stop condition: if the area-weighted lit Y ratio (returned / original) is below 0.8 on a junk-name scene, report and stop.
Frozen-core hash baseline regenerated; the previous one is `tests/fixtures/core_hash_v11.json`.

## Approved 2026-12-01: per-object "hold" (do not change) for activity Tier 3
Approved by the user for protocol/ and core/, for this change only; solver objective, thresholds and clustering unchanged.
Previous core-hash baseline: `tests/fixtures/core_hash_v12.json`.
As built, replacing the two parts of "Scope (2)" below that conflict with it: `hold` is NOT in the clustering key, and no
delta is changed. An entry may mix held and free members: its free members get the entry's offset, held members keep their
authored colours. A fully held entry is not active and gets no budget. The objective still sees a mixed entry as one colour
that moves, so its predictions for the held members of that entry are wrong, and held-free pairs inside it are not
reported pairs. The stabiliser shows held objects as authored at once (no slew) and re-solves when a hold flag changes.
The `onnx_tier` question below does not arise (deltas unchanged, fully held entries are never passed to a tier).

Why: no current request field keeps an object unchanged. `SceneObject` (`protocol/models.py:33`) has no lock field and
rejects extra fields (`protocol/models.py:16`). The solver's limits are server-side: `delta` 15, `delta_mem` 3
(`core/solver/problem.py:30-31,237`). Tags only (a) feed importance (`core/importance/features.py:99-100`) and (b) mark
memory colours via sky/skin/grass/brand (`problem.py:48-61,153`). (b) caps the change at about 3 dE00 instead of 15, and
it applies per palette entry (`.any()`, `problem.py:221`), so it also holds other members of the entry.
Probe (one saved market snapshot, 439 objects, stand-in Tier 3 = every other non-lamp id, 190; one wall-clock run per
cell, train observer, not an evaluation), no tag -> "brand" tag: at 5000 ms Tier 3 changed (dE00 > 1) 41 -> 17,
max 15.48 -> 3.01; other objects changed 68 -> 34. At 2000 ms Tier 3 changed 21 -> 0, others 32 -> 15. 18 of 42 entries
mix both sets; non-Tier-3 objects in protected mixed entries 28 -> 181.

Scope: (1) protocol: optional `hold: bool = false` on `SceneObject` (schema 1.x minor; TS types regenerated).
(2) core: `hold` is part of the clustering key, so no entry mixes held and free objects; a held entry has delta 0, gets no
allocator budget and no cue; held objects return their authored albedo and emission verbatim, also after the stabiliser
(no slew from an earlier correction). Held objects stay in the scene, graph and reported pairs, so free objects are
solved against their real colours. No change to the objective, thresholds, tiers, tables or lamp-gate rules; lamps are
Tier 1, so never held by the viewer. Frozen-core hash baseline regenerated, old one kept.
Unverified: whether the learned tier's constraint check (`core/allocator/onnx_tier.py:70`) rejects whole calls when
held entries have delta 0.

Acceptance: held objects byte-identical to authored values with no cue (first and repeated requests, including a session
where the object was corrected before being held); a request with no `hold` gives the same reply as before (existing
perf-identity references). Correction quality then measured on held-out observers and scenes, fixed in advance.

Not equivalent, no core edit: the viewer drops Tier 3 overrides after the reply (as `applyScope`,
`viewer/src/explore/scope.ts:28-39`). Pixels stay authored, but the request marks nothing, the solver spends budget on
Tier 3 and separates objects against colours never shown. Pair counts would have to be recomputed on the shown colours.
Needs the user's explicit choice as the "do not change" definition.

## Bug fix 2026-12-01: E3 truth map (viewer/src/labeller/truthMap.ts)
truthMap fixed after seeing scenes 04-07 names; 04-07 are now development scenes for the labeller; confirmation must use unseen scenes.
Bugs: a colour suffix "orange" matched the food rule; colour words hid the head noun. A bug fix, not tuning: core/, prompts.json, min_confidence and the model are unchanged. Frozen before any scene 08-22 name or label was opened, sha256 8b0d7bbf14396d4361d4f90b3de9d7d0a75fdea4bfa60d1c6792019d82091d71.
