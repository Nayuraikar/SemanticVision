# Phase 3 report: offline B1 integrated into the live viewer (experimental)

> Phase 3E update (docs/PHASE3E_WEBGL_VALIDATION_REPORT.md): real WebGL run. B1 colours reach materials exactly and Tier-1 stays untouched, but INTEGRITY_DE=6 is UNRELIABLE on glossy objects (5 of 8 cells refused); Phase 3 is NOT complete. Statements below remain stand-in/offline unless marked.

> Phase 3F update (docs/PHASE3F_CODE_AUDIT_REPORT.md section 11): the integrity test is now a physical bracket (same 6 dE); on a real Road capture (DEV, 17 objects) false positives 2 -> 0, wrong-colour detection unchanged (14/17). VAL validation and a live B1 re-check are still open.

> Phase 3D update (docs/PHASE3D_PROTECTION_POLICY_REPORT.md): B1 is now exempt from the global never-worse rule and has its own protection policy. Every result in "Stage G" and "Main finding" below is the PRE-FIX BASELINE (b1_app_eval.csv, kept unchanged); post-fix results are in the Phase 3D report and b1_app_eval_phase3d.csv (B1 applied == B1 solved, 0 rejections). The statements in Stage C-E on rollback/hold for B1 and in "Other findings" are superseded there.

Status: B1 is a selectable, experimental correction variant (`correctionVariant: "b1"`, radio "B1 (experimental)" shown only with dev tools). Default unchanged: Standard. Standard and Enhanced code paths unchanged. Reference implementation `eval_v2/methods/b1.py` untouched.

## Verification levels (applies to every result below)
- Solver parity: TypeScript port vs the UNMODIFIED Python B1 on deterministic fixtures. Exact to stated tolerances.
- Engine integration and application-level evaluation: SOFTWARE stand-in renderer only (flat unlit patches; no lighting, shadows, bleed), road stand-in scene, paused traffic.
- Real WebGL: NOT run at Phase 3 time; run in Phase 3E (see report). Claims in this document are stand-in/offline.
- Offline captures (eval/data, eval_v2/data `A.png`/`ids.npy`, 2.1 GB, git-ignored) are ABSENT on this machine: offline B1 could not be re-run on the evaluation views. Offline numbers below are quoted from eval_v2/results/tables/test_conditions.tex, not reproduced.

## Stage A: the offline B1 (eval_v2/methods/b1.py, methods/common.Prob, constraints.py)
1. Objective: greedy maximin graph colouring per confusable component. Each movable object, in order of descending degree (tuned `order="degree"`), takes the candidate maximising `min_j min(dE00_M1(cand, cur_j), cap) - lam * |Oklab(cand) - Oklab(orig)|` over ALL kept-pair neighbours j (confusable or not, inside or outside the component, Tier 1 included as fixed). `passes` sweeps. Tuned: nL 6, nH 6, cboost 1.2666, lam 26.13, passes 2, cap 21.02 (best_params.json; tuned on DEV, M1, deutan/protan 0.5/0.7).
2. Input: per-object median linear sRGB of a lighting-off capture (3x3-eroded id masks; visible = >= 30 eroded px).
3. Output: per-object linear sRGB; Tier-1 and invisible objects keep their colour.
4. Pairs: eval/objects.pairs_near (4-neighbour touching in the id buffer, or eroded centroids within 0.25 x image diagonal); kept if typical dE00 >= 10 and >= 1 member movable. Confusable: M1 simulated dE00 < 12 and severity > 0. Components: union-find of movable objects over confusable pairs.
5. Candidates: Oklab LCh grid around the original: L offsets linspace(-0.25, 0.25, nL); for chromatic objects (C >= 0.02) hue offsets linspace(-90, 90, nH) x chroma factor {1, cboost}; each projected by repair_one; plus the original (73 candidates chromatic, 7 achromatic).
6. Colour difference: CIEDE2000 (colour-science) on Lab from XYZ by the 4-digit sRGB matrix, white = D65 from its xy chromaticity.
7. Observers: solved under M1 only (Machado 2009, colour-science `matrix_cvd_Machado2009`), any of protan/deutan/tritan. Scored under M1/M2/M3.
8. Severity: enters only through the Machado matrix; severity 0 = identity, nothing confusable, nothing moved.
9. Tier 1: `cells.corr_tier1` (status indicators, signal/hazard light/indicator classes, wayfinding, emergency classes): never movable, exact.
10. Hue / shift: |dL| <= 0.25 (L kept in [0.02, 0.98]); hue within 90 - 1 deg; 'light' (surface) class within 10 - 1 deg; achromatic originals chroma <= 0.08 (light class stays achromatic); gamut by 24-step chroma bisection.
11. Naturalness: vegetation hue band 85-175 deg (unless within 5 deg of the original), light class hue rule. SSIM is NOT a constraint (a metric; part of the tuning objective J).
12. Stopping: fixed number of passes; no convergence test.
13. Complexity: per component O(passes x |comp| x C x deg) CIEDE2000 evaluations (C = 73) plus |comp| x C repairs (<= 24 bisections each).
14. Dependencies: numpy, colour-science (Lab, Oklab, CIEDE2000, Machado). Python specifics: component order follows CPython set iteration; numpy argmax takes the first index on ties.

Ported (translated, viewer/src/live/paletteCorrectorB1.ts): colour primitives with colour-science's constants (not the app's Oklab/Lab constants, which differ slightly), repair_one, violations, Prob, components, candidates, run. Reused directly: the app's Machado tables (`cvd.machadoMatrix`) and CIEDE2000 (`sim/deltaE.ciede2000`), both verified below.

Not reproducible exactly, documented instead of approximated:
- colour-science extrapolates Machado matrices off the 0.1 grid (for 0.05 it uses the [0.1, 0.2] interval); the app interpolates correctly. Identical at every grid severity, including all evaluation severities (0.3/0.5/0.7/1.0). The port uses the app's matrices.
- CPython set order of components: the port uses ascending order; the reference was re-run in that order on every fixture and the output did not change (`order_sensitive: false` in all 18).
- argmax ties: candidates reaching the same capped worst case at the same displacement are exact ties in Python but differ in the last bits in TypeScript; the port takes the lowest index within 1e-9 (TIE_EPS), as numpy does for exact ties. Without it 2 of 18 fixtures diverged.

## Stage B: parity (eval_v2/b1_parity.py -> viewer/src/live/fixtures/b1, tested in paletteCorrectorB1.test.ts)
Fixtures (deterministic, no randomness except the seeded primitives file): generated DEV scenes g01-g03 (material colours parsed from scene.glb, labels -> corr_tier1/corr_nat, every object pair as the pair list because no id buffer exists) x deutan 0.5 / protan 0.7 / tritan 1.0, g01 at severity 0, three hand-made edge sets (light-class hue, grey + vegetation, Tier-1 neighbours) x 2 observers, and a second point of the B1 search space (area order, lam 40, cap 12, 1 pass) x 2 observers: 18 fixtures, 20-25 objects, 3-26 confusable pairs, 0-22 left unresolved.
- Primitives vs colour-science: CIEDE2000, Lab, Oklab, Oklab->linear, repair_one: max abs difference < 1e-9. Machado: < 1e-9 at grid severities.
- Per fixture: kept pairs, components, confusable flags identical; typical/simulated dE00, targets, Oklab originals, candidate lists < 1e-9; output colours < 1e-6 (linear sRGB, max abs); objective (sum of per-object final scores) < 1e-6; simulated dE00 after < 1e-6; resolved, confusable, unresolved pair lists, constraint-violation counts identical; Tier-1 changes 0 in both. 18/18 pass.
- Evaluation code (b1Metrics.ts) vs eval_v2/metrics2.py on the same fixtures: n_pairs, R_M1, R_M2, R_M3, R_all, kendall_sub < 1e-9. M2 (Vienot, published constants) and M3 (Brettel in Stockman-Sharpe cone space; matrices exported from eval/observers._m2_full) < 1e-9. Note: the APP's own Vienot simulator differs from M2 for tritan 0.5 (0.45 max abs) and the app's Brettel differs from M3 by 0.07-0.21; the evaluation therefore uses the offline M2/M3, not the app simulators.
- Not covered by parity: captured evaluation views (absent), pairs_near on real id buffers (unit-tested in TS only).

## Stage C-E: integration
- `jobs.ts`: `correct2` with variant "b1" runs `correctObjectsB1` (worker-safe; one shot: no warm start, no update cap, no 6 dE00 step, no SHIFT caps; status "converged").
- Input from the app: objects = the same ObjectV2 list Standard/Enhanced use (material palette colours, labels, priorities do not enter B1: B1 has no priority term), observer = the app's Machado observer; Tier 1 = the app's `isTier1` (every lamp, status indicators, wayfinding, emergency classes: a superset of corr_tier1 for lamps) plus held objects; naturalness = `naturalnessOf` (same regexes as corr_nat).
- Pairs: `pairsFromIds` (port of pairs_near: touching or eroded centroids within 0.25 x diagonal, visible >= 30 eroded px) on the engine's last rendered id buffer; before any readback exists, `pairsFromBoxes` (view boxes; an approximation). The first solve can use boxes; later solves use ids.
- Output: the app's Correction shape (entries as buildEntries makes them, per-object colours in `b1.colours`), applied through the existing toOverridesV2 -> correction cache -> material overrides on the actual scene objects (albedo; emissive for lit lamps, never reached since lamps are Tier 1). The four comparison panels are unchanged.
- Validation (`validateB1`, after the solver, never relaxes): every visible object re-checked against Tier-1 exactness, L/hue caps, naturalness, NaN/gamut, plus the app safety rule (a safety-coloured lamp must stay inside the v2 8-bit hue lock). A violating object is restored to its original colour and reported (`reply.rejected`, `engine.b1.rejected`). Unresolved pairs and pairs B1 made worse (clear before, < 12 after) are reported (`engine.b1.unresolved/worsened`).
- Tier-1 lock: always on for B1 (`lockOn` true), so `guarded()` strips any Tier-1 override as a second barrier; the rendered audit runs as before.
- Rollback / hold (PRE-FIX; superseded in Phase 3D): B1 entries flowed through the never-worse planRollback, hold and cache.restore. From Phase 3D B1 uses protectB1 (Tier-1 / integrity / invalid-colour guard) instead; Standard and Enhanced unchanged.
- Switching variants: owner/base keys include the variant, so the solve state, reverted set, hard pairs and hold reset and the cache is replaced; tested (no stale overrides either way).
- Phase 4 hook: rendered colours can enter as `B1Object.rgb` (and pairs already come from the rendered id buffer) without touching the solver.

## Stage F: tests (all executed)
- paletteCorrectorB1.test.ts: 53 tests (parity 3 + 18, metrics parity 2 + 18, safety/behaviour 8: multiple pairs and Tier-1 objects for protan/deutan/tritan, observer-specific output, severity 0, hue boundaries, worsened-pair reporting, unresolved reporting, invalid candidates rejected (Tier-1, cap, naturalness, NaN, safety hue), determinism; adapters 4).
- b1Engine.test.ts (engine, stand-in, paused traffic): B1 colours reach the scene objects and only B1 colours do; Tier 1 exact at material and rendered level; deterministic across runs; Standard -> B1 -> Standard leaves no stale overrides and Standard keeps no lock; severity 0 solves nothing; injected rendered damage under B1 is rolled back and held from the next frame, no hard-pair retry.

## Stage G: initial application-level evaluation, PRE-FIX BASELINE (extras/results/b1_app/b1_app_eval.csv)
Road stand-in, SOFTWARE renderer, paused traffic, 3 kinds x severity 0.5/0.7/1.0, one run per cell (Standard/Enhanced wall-clock budgets: not bit-reproducible; B1 deterministic), 73 objects, 92-225 confusable movable pairs per cell. Pairs by pairs_near on the stand-in id buffer (a patch grid: adjacency is not scene adjacency). b1_solver = B1's palette before the engine's rendered protection; b1_applied = what the scene drew 60 frames after settling. Means over the 9 cells:

| arm | R_M2 | R_M3 | R_all | Kendall (sub) | unresolved | Tier-1 changed (material / rendered) | cap / nat viol. | rollbacks | latency ms |
|---|---|---|---|---|---|---|---|---|---|
| none | 0.145 | 0.321 | 0.000 | 0.630 | 140.3 | 0 / 0 | 0 / 0 | - | - |
| Standard | 0.583 | 0.660 | 0.549 | 0.396 | 66.2 | 12.2 / 12.2 | 0.78 / 0.67 | 0 | 958 |
| Enhanced | 0.767 | 0.848 | 0.739 | 0.313 | 41.3 | 11.9 / 11.9 | 0 / 0 | 0.2 | 1567 |
| B1 solver | 0.862 | 0.975 | 0.862 | 0.280 | 25.0 | 0 / - | 0 / 0 | - | 194 |
| B1 applied | 0.675 | 0.818 | 0.624 | 0.333 | 56.8 | 0 / 0 | 0 / 0 | 10.0 | 194 |

- protan/deutan R_all: B1 solver 1.000, B1 applied 0.752, Enhanced 0.802, Standard 0.584. tritan: 0.587 / 0.367 / 0.612 / 0.477 (B1 was never tuned on tritan).
- Hue violations measured with B1's constraint rules (constraints.violations); Standard is not designed to those rules. Naturalness = viol_nat. SSIM and local contrast: NOT measurable with the stand-in (no image). Not computed.
- Latency: B1 = in-process solve time (directRunner); Standard/Enhanced = reply.ms (request to result). Not the same quantity; indicative only.
- Offline reference (TEST split, captured views, quoted not reproduced): B1 R_M2 0.898, R_M3 0.927, R_all 0.864, Kendall 0.585, SSIM 0.982, Tier-1 0; Standard (C2) R_all 0.405; Enhanced (C3) 0.404. Not comparable with the table: different scenes, lighting-off captured medians vs material colours, real scene adjacency vs a patch grid, image-based SSIM.

## Main finding / decision needed (RESOLVED in Phase 3D: option 2, scoped to B1 only; see Phase 3D report)
The engine's Phase 2 rendered protection takes back a large part of B1's palette even when rendering is exact (stand-in): mean 10 rollbacks per cell, the candidate ends "rejected" in 7 of 9 cells, R_all falls from 0.862 to 0.624. Cause: evaluateV2.renderedWorst applies v2's never-worse floor to EVERY pair of measured objects; B1's preregistered constraints have no never-worse rule and B1 only looks at near pairs, so it legitimately (by its own rules) lowers some previously clear, often distant, pairs. Phase 2 protection was NOT weakened. Options (not implemented):
1. Keep as is: safe, but in-app B1 is not B1.
2. Exempt B1 from the rendered floor rule but keep rollback for rendered DAMAGE (rendered colour differing from the intended palette colour): faithful B1, protection narrowed to its original purpose; weakens a Phase 2 guarantee for B1.
3. Add v2's never-worse constraint to B1 (as hard pairs / a neighbour floor in the objective): changes the algorithm; needs re-tuning on DEV and a new evaluation; no longer the preregistered B1.
4. Restrict the protection's pair set to near pairs for all variants: changes Standard/Enhanced behaviour.

## Other findings
- Phase 2 gap seen here: when the hold enters "rejected" through the "rollback adds no new held object" path, objects not yet held keep their corrected colours and the error says rejected while some pairs stay worse (b1Engine run: 8 pairs). FIXED in Phase 3D (rejection restores every object of the candidate).
- planRollback's entry lookup accepts a colour/meaning-similar entry before the object's own entry; harmless for v2 (CLUSTER_DE merges such objects), can pick the wrong entry with per-object colours. FIXED in Phase 3D (`rollbackEntryOf`: own entry by id first, never a similar one).
- (Phase 3D: replaced by an integrity-based test.) The rendered-damage engine test under B1 could not separate injected damage from B1's own floor violations (both trigger rollbacks).

## Dependencies for Phase 4 (lighting-aware)
B1 input colour is a pure argument (`B1Object.rgb`); the engine already reads rendered medians (`measured`) and the id buffer, so rendered colours and rendered adjacency can be supplied without changing the solver. Blocking issues: the protection interplay above; lit lamps (emissive) map palette colour to albedo/emissive in overrideFor, untested for B1 because lamps are Tier 1; the solve runs on the first frame without an id buffer (box pairs).

## Not done
Real-WebGL verification; evaluation on the five original scenes and on captured views (data absent); SSIM/local contrast in-app; moving-traffic evaluation (protection rarely reached there); default unchanged; no tuning.
