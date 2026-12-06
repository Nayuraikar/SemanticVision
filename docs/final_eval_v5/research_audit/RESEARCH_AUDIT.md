# RESEARCH_AUDIT (read-only; 2026-12-06)

Scope: read-only audit. No git, no frozen file, source, result or paper file was touched. Companion files: `IMPLEMENTATION_MAP.csv`, `DATA_AVAILABILITY.csv`.
Sources read: docs/PROGRESS.md, docs/final_eval_v3/v3_2/CORE_CLAIM.md, v3_3/NOVELTY_CLAIMS.md, final_eval_v5/{STOPPED,quick/QUICK_RESULTS,quick2/QUICK2_RESULTS}.md, docs/PRIORITY.md, paper/00 and 12, plus the code named below. docs/SPEC.md was not read.
No literature search was done in this audit. Novelty statements below are therefore **unverified** and must be checked by hand.

## 0. Status labels used
- SHIPPED = reached by the default app path (`correctionVariant: "standard"`, `viewer/src/live/paletteCorrectorV2.ts`). DEV-ONLY = behind a dev radio (B1). EVAL-ONLY = Python, `eval_v2/`, never in the app (B3, B6, all Track-B scoring). NOT CONNECTED = exists, no call from the correction path (PAGP, `core/importance`, `core/allocator`).
- AUDIT-SCRATCH = a number I computed during this audit with a throw-away script (deterministic B1, existing captures, D27 flip fix). **Exploratory, not a bench number, not citable** until re-created under `bench/` or `docs/final_eval_v*/code/` with a seed and a plan.

## 1. What the repository actually is (two correction stacks)
1. **Shipped v2 path (TypeScript, viewer-only).** `buildEntries` (paletteCorrectorV2.ts:36) clusters *objects* into palette entries by lit colour (CLUSTER_DE 2) + same `role|state` + lamp/held flag; `selectPairs` (:76) picks key pairs with priority ranks; `solvePalette` (:154) solves entries with hue/shift limits and warm start from `Previous` (:117, `previousOfV2` :355); `judge` (:486), `planRollback` (:592) and the hold/probe state machine in `engine.ts` protect against worsened pairs. Standard/Enhanced = this path (Enhanced adds `paletteCorrectorEnhanced.ts`).
2. **Evaluated research methods (Python, object-level).** `eval_v2/methods/{b1,b2,b3,b4,b6,b7}.py` over `common.Prob`. B1 = greedy maximin palette assignment over an Oklab candidate grid (`b1.run`, `b1.candidates`). B3 = CMA-ES on the B2 hinge objective (`optim.solve_cma`). B6 = B1 init + L-BFGS-B (`b6.run`, `optim.solve_lbfgs`). All outputs pass `constraints.repair_one` (Tier-1 fixed, |dL|<=0.25, hue<=90 deg, naturalness, gamut). B1 has a TS port (`paletteCorrectorB1.ts`, parity 18/18) reachable only as the dev variant "b1" with `b1Protection.ts` guards. **B3 and B6 exist only in Python.**
3. Legacy `core/` (SPEC solver, allocator, MLP importance, learned solver, stabiliser) is **not on the v2 path**; `correctionPath: "v2"` bypasses it. PAGP (`native/`, `bench/pagp_live.py`) is a separate service on port 8010 that times the CIEDE2000 kernel on a *copy* of a frame; core.server never calls it.

Consequence for the paper: the evidenced research methods (B1/B3/B6) and the shipped app are different code. Any claim about B3/B6 is a claim about an offline harness.

## 2. Pipeline facts relevant to the candidates
- **Object identity.** The id buffer holds one id per *mesh/authored object* (`names.json`, 17-25 objects per scene; visible >=30 eroded px, `objects.medians`, MIN_OBJ_PX 30). There is **no logical-object (assembly) grouping anywhere**: grep for parent/assembly/instance/logical finds nothing in the correction path. The nearest things are (a) `buildEntries` colour+meaning clusters, (b) `naming.ts` using parent/node names to *name* meshes (CLIP text/Ollama), (c) `labeller/experiment` mesh clusters for labelling. None feeds a recolouring constraint.
- **Compound objects in the data.** Generator scenes g28-g33 contain only two compound kinds: signal/status-lamp assemblies (`*_housing` + `*_lamp_red|amber|green`) and signs (`*_post` + `*_plate`). Everything else is a single mesh.
- **Roles/priority.** Roles from `explore/context.ts roleOf` (word lists, hand-set) and `library/vocabulary`; priority from `live/priority.ts` = clamp(max(F, A*(0.5+0.5T)*(0.75+0.25S)*(0.75+0.25V))). PRIORITY.md states it is "hand-set, not fitted, not evaluated". In the v2 solver priority only orders entries and weights pairs (`buildEntries` sort, `selectPairs` rank, `solvePalette` low/high priority tie-breaks). **B1/B3/B6 do not use priority**: Tier-1 is a binary hard lock (`cells.corr_tier1`: role status_indicator|wayfinding or emergency words) and `order` is area or degree. B7 (`pair_weights`) uses boundary pixels and area but is not a headline method.
- **Visibility/occlusion.** Eval: binary visibility from the id buffer (>=30 eroded px); no occlusion fraction, no depth, no partial-visibility weighting. Viewer: rendered-reader `visible` set; `explore/visible.ts anyMeshInView` is bbox-vs-frustum only (PROGRESS: "occlusion ... not detected"). `screen_area` is used as area weight.
- **State.** Viewer: `meaningOf = role|state`, lamp state from emission (`lampStateFrom`), cue text from state. Python eval: `state` is read into `Cell.state` but not used by any method or metric.
- **Cameras.** Capture = six orbit cameras (cam0,60,...,300; radius 0.65 diag, elev 0.349 rad) per scene x observer x variant. Every Track-B solve is **per scene x camera, independent** (`cells.load`, `run_v3.py` loops cells). No code shares a colour decision across cameras. The v2 app keeps colours stable over *time* (`Previous`, correction cache hold) but solves the current view only.
- **Cues.** `cuesV2.ts cueSpec` (6 glyph shapes + text from role/state, never colour alone) and legacy `core/solver/cues.py assign_cues` (vertex cover + DSATUR over an 8-cue vocabulary). Cues are overlay tags; no Track-B metric scores them. Over g28-g33 Standard/Enhanced captures, pairs are `unresolved` 3,599/3,444 and `cue` 700/667 of about 21.6k pair rows (per-cell categories in `meta.json pairs.rows`).
- **Validation harness.** v5 `harness/maskval(_v5b).py` (5 checks: orientation, colour, registry, centroid raycast, dense raycast agreement) with `faultinj`: clean false alarms 0/100; flipped, swapped ids, missing mask, duplicate ids, wrong visibility 100/100; **shifted masks 54/100** (`results/fault_injection_v5b.csv`). Real-WebGL integrity guard: 0/72 false refusals, swap faults 8/9, **authored (missing-correction) faults 0/9**. D27 (ids stored bottom-up) invalidated pre-rescore scores; every use of g22-g33 captures must go through `docs/final_eval_v4/code/fliploader.install()`.
- **V5 is stopped** (14/64 captures validated, nothing scored): do not reuse its captures for any claim.

## 3. Strongest defensible contributions *already implemented*
Ranked by how well the existing evidence supports them (labels as in FINAL_MASTER / CORRECTION_NOTICE):
1. **Evaluation contribution: the separation metric is gameable and the repo shows it, with controls.** Random recolouring R_HO 0.835; B1 vs wrong-observer AUC 0.54-0.58; held-out simulators; chance-corrected R_cc; the D27 id-flip correction with old-vs-rescored tables. Most robust: it survives rescoring and is a negative/diagnostic result that does not depend on tuning. EXPLORATORY-RESCORED for D27-affected numbers.
2. **Integration contribution: hard-constrained object-level recolouring with a never-touched Tier-1 tier.** B1/B3/B6 change 0 Tier-1 objects by construction while Standard/Enhanced change about 0.4 per cell (QUICK_RESULTS q1) and move 13.6%/21.2% of objects that are in no confusable pair (quick2 FCR, thr 2.0). Object-level correction and a safety tier are not claimed novel as ideas (paper 12.1 rows a, b). The defensible part is the protocol and measured protection.
3. **Method contribution (modest): B1/B6.** B1 R_cc 0.676 [0.554, 0.794] rescored (0.95 before D27); B6 composite 0.568 vs B1 0.259; B6 on the Pareto front; B1 beats time-matched random search (+0.129 [0.035, 0.205]); displacement cost buys Kendall at no separation cost until a cliff (plateau-then-cliff, N2). B1 Kendall is *worse* than Enhanced (H7).
4. **System-validation contribution:** rendered-vs-predicted r 0.986 on real WebGL; bracket-based integrity predictor (false positives 2->0 on Road, n small).
5. **Simulator-transfer result (N3):** PD transfer 0.974, tritan 0.125 (CI includes 0), M2 tritan below random. Real, but partly an artefact of an unvalidated M2.
Not a contribution: PAGP speedups (engineering, load caveat, not in the perceptual claim); legacy core learned solver/MLP importance (synthetic labels from the same generator, not on the v2 path).
**Missing everywhere: any human data; any ground truth for object importance; any cross-camera decision; any logical-object grouping; any scored cue.**

## 4. Candidate analysis

### A. Semantic logical-object correction
- **Implemented:** mesh-level identification (`naming.ts`: vocabulary word -> CLIP text similarity -> optional Ollama; `authored.ts`; `labeller/v1`), roles (`explore/context.ts roleOf`), Tier-1 from role/class (`cells.corr_tier1`, `paletteCorrectorEnhanced.ts isTier1`), colour+meaning clustering (`buildEntries`).
- **Partial:** parent/node names are used for *naming* only. Material sharing is detected (`paletteApplyV2.materialClasses` "shared") only to classify coverage, not to constrain recolouring. GLB upload path exists (`uploadScene/`), labeller scores are weak (role acc .485 at coverage .798 on unseen 11-13; class 0/279).
- **Missing:** an assembly/logical-object structure and any rule such as "parts of one logical object keep a coherent palette (lamp lenses excepted)", a part-of constraint in the solver, any evaluation of it.
- **Closest functionality:** `buildEntries` (groups *colour-alike* objects, not *part-of* objects); `Tier-1` lock (per-mesh).
- **Measured now (AUDIT-SCRATCH, protan+deutan sev 1.0, g28-g33, 6 scenes x 2 kinds x 6 cams = 72 cells, pair counts only, no scoring):** 60 of 969 confusable pairs (6.2%) lie inside one logical object under the naming rule `*_housing|*_lamp_*|*_post|*_plate`; 61 pairs are Tier-1 x Tier-1. So grouping would alter the *problem* for about 6% of pairs, and only in two generator-defined assembly types (housing+lamps, post+plate).
- **Experiment that would prove value:** on scenes with real node hierarchy (GLB), compare per-mesh B1 vs group-coherent B1 on (i) intra-object colour coherence, (ii) R_HO on inter-object pairs, (iii) Task B legend consistency, (iv) Tier-1 changed = 0, with grouping from ground-truth parents. Human judgement of "looks like one object" is the real endpoint and is absent.
- **Current data supports it?** No (partial). Synthetic scenes have 2 compound kinds; VirtualCity (v3_3_ext) has hierarchy but is licence-unclear, single-view informative, all meshes labelled neutral/uncertain; uploaded GLBs 04-15 have no correction captures.
- **Type:** integration contribution (grouping rule is simple). Method novelty: low. Part of the problem (intra-object pairs counted in R) is an **evaluation fix**, small.

### B. Semantic- and visibility-aware priority
- **Implemented:** full formula and tags (`live/priority.ts priorityOf, safetyFloor, rankLive, tagsFor`; `activities/priority.ts`; PRIORITY.md), used by the v2 solver for ordering/weights; activity relevance from the manifest; TTC, state-change and CVD-risk terms.
- **Partial:** an eval-side *proxy* priority (Tier-1 = 1.0 else 0.3+0.7*min(1, px/5%)) exists in `eval/enh.py`/`ablate_port.py`; ablation "no_priority": J(full)-J(abl) = -0.037 (CI_lo -0.081, Holm p 3.6e-8, H7 "partly"), i.e. removing the proxy priority *raised* J by 0.037: the proxy priority did not help J, so no gain from priority is evidenced. Pair-level variants in RESULTS_FULL.
- **Missing:** priority in B1/B3/B6; any occlusion/partial-visibility/eccentricity term in the eval; any ground truth of importance; any test that the *semantic* terms (A, S, T) change outcomes; sensitivity of F floors (0.6/0.8) and hand-set role priors.
- **Closest functionality:** B7 `pair_weights` (area, boundary px), Tier-1 lock (binary priority), `core/importance` MLP (trained on synthetic task-observer labels; not used by v2).
- **Experiment:** weight B6's objective by priority (and by a visibility/occlusion fraction from the id buffer) and measure priority-weighted R and a task metric. Needs a ground-truth "what mattered" signal; only computational task observers exist (Task A segmenter, Task B legend matching: both colour-only and already shown to be dominated by the metric weakness).
- **Current data supports it?** Partly for *visibility* (ids, boxes, pixel counts per cam), **no** for importance ground truth.
- **Type:** integration (priority formula) + evaluation. Without human or task ground truth, any priority-weighted gain is circular.

### C. Multi-view correction consistency
- **Implemented:** temporal continuity only: `Previous`/`previousOfV2` warm start, update cap, correction cache hold, `core/stabiliser` (legacy). **Evaluation metric already defined and run for identity/Standard/Enhanced:** CVC (mean pairwise dE00 of an object's colour across cameras) and FCR (quick2). Result: Standard/Enhanced *raise* CVC over identity by +1.35 [1.08, 1.59] / +2.38 [1.73, 3.02] dE (identity CVC 6.32 is shading); FCR Standard 0.136, Enhanced 0.212.
- **Partial:** six cameras with identical object ids/names exist for g16-g33 (g28-g33 verified six cams, 17-20 visible objects per cam). Harness recolours per view via median ratio (`metrics2.recolour`).
- **Missing:** any cross-camera sharing in a solver; CVC/FCR for B1/B3/B6/random/Kuhn08/M&O10 (per-object colours were never stored; B3 not reproducible, quick3 gate failed 26/708); a scene-level object colour (gain/offset) variable; a joint objective over the union of pairs from all views.
- **Closest functionality:** `common.Prob` + `components()` already build confusable components per view; a union over views is a small extension (pairs keyed by object id). B7/B2 weight vectors can express per-view weights.
- **Measured now (AUDIT-SCRATCH, deterministic B1 with eval_v2 `best_params.json["B1"]`, M1 observer, protan and deutan sev 1.0, g28-g33, 12 scene x observer sets, each solved per camera):** of 174 object instances B1 moves in at least one camera (objects visible in >=2 cams), 138 (79%) are moved in some cameras and left unchanged in others; the per-cell median disagreement of the Oklab offset across cameras is 0.16-0.30 (max 0.41-0.57). The per-view rendered median of the *unchanged* object itself already varies by a median of 12.8-17.4 dE00 across cams (shading), which is why CVC must be reported "minus identity" or on a ratio/offset basis. This shows the per-view protocol answers a question the app does not ask: the app applies one albedo override to the whole scene.
- **Experiment that would prove value:** (1) joint scene-level B1/B6 (one offset per object, pairs pooled across the six cameras, same hard constraints, same Tier-1 lock) vs per-view B1/B6 vs Standard/Enhanced; (2) endpoints: CVC-minus-identity on offsets, R_HO and R_cc (held-out S_BRE/S_VIE, optimise under M1 only), Kendall, FCR, Tier-1 changed, wall time; (3) apply the joint colour to *all* views via ratio recolour and score every view with the unchanged v3_2 scoring; (4) controls: random scene-level colours (same displacement budget), wrong observer, identity. Prediction to falsify: joint solve costs <= a few R points and removes the cross-view flips; if R_HO drops materially the per-view numbers in the paper were optimistic, which is itself reportable.
- **Current data supports it?** Yes: g28-g33 x 6 cams x 9 observers (and g22-g27, g16-g21), authored colours in `v3_3/scenes/out/<scene>/scene.glb`, flip fix available. B1/B6 are deterministic; B3 is not. B1 hyper-parameters were tuned on DEV scenes g01-g15 (VAL/TEST used once), so g22-g33 are held-out for tuning; g28-g30 were used for maskval thresholds only.
- **Type:** mostly **evaluation + integration**; the method part (joint objective over views) is a small extension of B1/B6. Novelty vs temporal-coherence video recolouring and 3D-consistent recolouring is **unchecked**; do not claim a new algorithm without a literature check.

### D. Adaptive non-chromatic structural cues
- **Implemented:** `cuesV2.ts` (shape+text from role/state), `live/cues.ts` (placement, tag layout), legacy `core/solver/cues.py` (8-cue CSP, DSATUR), cue category in `judge`/`pairs.rows`. Cues replace colour when a pair is `unresolved`.
- **Partial:** adaptivity exists only as "which pairs lack a colour solution". Cue choice depends on role/state, not on object size, background or the observer's residual contrast. Tag overlays are drawn in the viewer; D.png captures may include them (not verified in this audit) but no metric scores them.
- **Missing:** structural (edge, hatch, outline, texture) cues in the rendered scene; any detectability model; any evaluation; B1/B3/B6 produce a colour-only output so cues are not their fallback.
- **Closest functionality:** `cuesV2.cueSpec/distinctCues`, `cues.py assign_cues`, `Overlay.tsx`.
- **Experiment:** apply cues only to pairs left below target by the constrained solver; measure with a computational observer on a *non-chromatic* channel (edge/texture contrast on the CVD-simulated render) plus clutter cost (area covered). Human legibility is the real test.
- **Current data supports it?** Partly: unresolved-pair counts and boxes exist, but the constrained methods leave few pairs (B1 R_HO ~0.99 PD in v3_2, though rescored lower), so the cue need after B1/B6 is small except tritan/M2 and tight constraints. No validated observer for cue detectability.
- **Type:** integration at best; structural cues for CVD (patterns, symbols) are an established idea; the adaptive selection rule would be incremental.

### E. Learned visual importance with pretrained vision models
- **Implemented:** CLIP ViT-B/32 used for *naming* (`labeller/clip.worker.ts`, `live/naming.ts`, `activities/textClip.worker.ts`) and as a secondary task observer (`tasks_v4.py` Task B-CLIP). `core/importance/learned.py` MLP (held-out Spearman .61 vs rules .39) on **synthetic task-observer labels from the same generator**, not on the v2 path. No saliency/segmentation/ViT importance model anywhere.
- **Missing:** any importance ground truth (eye tracking, annotations), any pretrained-model importance, any path from importance to the solver.
- **Experiment:** compare priority from a pretrained saliency/segmentation model vs hand-set P against a human importance signal. Needs human labels.
- **Current data supports it?** No. Only synthetic renders; no human importance data; labeller evidence shows CLIP is weak on junk-named meshes (class 0/279).
- **Type:** would be a new dependency and an evaluation exercise; risk of fashionable-model scope creep. Not recommended.

## 5. Rankings (1 = most favourable on that axis; 5 = least)
| candidate | novelty potential | implementation effort (1 = smallest) | evaluation feasibility (1 = best) | scope-expansion risk (1 = lowest) |
|---|---|---|---|---|
| A logical-object correction | 3 | 3 | 2 | 2 |
| B semantic+visibility priority | 1 | 2 | 4 | 3 |
| C multi-view consistency | 2 | 1 | 1 | 1 |
| D adaptive structural cues | 4 | 4 | 3 | 4 |
| E learned importance (pretrained) | 5 | 5 | 5 | 5 |
Notes on the novelty column: B ranks first on potential only; it is unevaluable without ground truth, so its realisable novelty is low now. C is second because the *evaluation* gap it exposes (per-view vs scene-level) is concrete and measurable; method novelty unverified. E is last because pretrained saliency for importance is not new and nothing here can validate it.

## 6. Recommendation: ONE primary technical contribution
**C. Scene-level, view-consistent object recolouring: one colour offset per object, solved jointly over all cameras with B1 (and B6 as the second arm), under the same hard constraints and Tier-1 lock, evaluated with CVC-minus-identity, R_HO/R_cc, Kendall, FCR and Tier-1 changed against per-view B1/B6, Standard/Enhanced, random scene-level, wrong-observer and identity.**
Why this one, in order of weight:
1. It closes a real validity gap, not a fashion gap: the per-view protocol lets an object take different colours in different cameras (79% of moved instances here), while the app applies one override per object. Either the joint solve matches per-view R (then the paper's numbers transfer to the app) or it does not (then the numbers were optimistic). Both outcomes are publishable.
2. It reuses what exists: `Prob.components`, B1/B6, `repair_one`, `metrics2`, `run_v32/v33`, quick2 CVC/FCR definitions, fliploader, 12 scenes x 6 cameras. New code is a union-of-views problem builder and a scene-level apply/score step (est. 200-300 lines + tests), no new data capture, no model, no human data.
3. It answers the weaknesses reviewers will raise: random recolouring games R (so add scene-level random control), per-object colours were never stored (so store them now), FCR/CVC are missing for the headline methods.
4. Lowest scope risk: no new capture pipeline, no new observer, no new dependency.
Conditions that must be met before any claim (from CLAUDE.md and the audit):
- Pre-register (plan + sha256) before running; optimise under M1 only; score under S_BRE/S_VIE (held-out) and report M1 separately; fixed seeds; B1/B6 only (B3 is not reproducible, quick3 gate 682/708).
- Tune nothing on g22-g33; reuse frozen B1/B6 parameters from `eval_v2/results/best_params.json`. Fresh confirmatory scenes would need new captures (load-gate problems D31/D35 stopped V4/V5); otherwise label results EXPLORATORY on 12 re-used scenes.
- Define consistency on offsets or ratios (scene-level gain/offset applied to authored colour), not on per-view rendered medians, whose own spread is 12.8-17.4 dE00; report CVC minus identity.
- State plainly: simulated observers only, synthetic scenes from one generator, no human data; the joint objective is a small extension of B1/B6, and its novelty relative to temporally/3D-consistent recolouring work is unchecked.
- Do not use V5 captures. Run all g22-g33 loads through `fliploader.install()`.

## 7. Open issues found during the audit
- B3 is non-reproducible even self-vs-self (quick3: 26/708 values), so B3 cannot be a contribution arm until fixed.
- Paper-level disagreement: rescored B1 R_cc 0.676 vs older 0.95 in CORE_CLAIM.md (D27); use rescored values only.
- Python `Cell.state` and role-derived `state` are unused by every method; stated state-awareness in the paper applies to the viewer path only.
- INTEGRITY_DE guard cannot detect a missing correction (0/9), so "protection" claims cover Tier-1 changes, not delivery.
- My AUDIT-SCRATCH numbers were first computed on misaligned ids (before applying the D27 flip fix) and were discarded; the reported values are the flip-corrected re-run. The scratch scripts live only in the session scratchpad.
- docs/PROGRESS.md was **not** appended, because the task said to write only the three audit files.
