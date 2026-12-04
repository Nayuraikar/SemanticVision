# Implementation briefs: generic scene upload

## Shared preamble (applies to E1-E5)

Do not edit `core/solver`, `core/gate.py`, `viewer/src/shaders.ts`, `protocol/`, `calibration/bayes.py`, `learning/`, or `native/`; read only named files; run only new tests + core hash test + tsc + vitest on new tests; append 6 lines to `docs/PROGRESS.md`; stop.

All paths below are repository-relative. `NEW` paths are proposed, not present yet. Evidence about current behavior cites existing source lines; proposed acceptance checks are not claims of existing coverage. E4 is blocked until a separate explicit scope entry authorizes a core edit, and its requested `core/solver/problem.py` exception must be approved against the shared preamble first (`docs/SCOPE.md:1-11`; `docs/CODEMAP.md:47-51`).

## E1. GLB loader, name labeller, editable labels

- **READ:** `viewer/src/appState.tsx:12-24`, `Root.tsx:53-64`, `screens.tsx:99-145`, `App.tsx:345-380`, `adapters/threejs/scenes/types.ts:3-17`, `registry.ts:1-25`, `snapshot.ts:6-22,67-76`, `protocol/models.py:33-48`, `viewer/package.json:10-29`.
- **NEW:** `viewer/src/uploadScene/GLBLoader.ts`, `LabelTable.tsx`, `uploadedScene.ts`, and `loader.test.tsx`.
- **EDIT:** `viewer/src/appState.tsx`, `Root.tsx`, `screens.tsx`, and `App.tsx` to add `#/upload-scene`. Current parser and registry do not provide this route or an upload loader (`appState.tsx:12-24`; `registry.ts:8-25`).
- **API (proposed):** `loadGLB(file: File): Promise<UploadedScene>`; `UploadedScene` holds root, camera, mesh-id map, and editable `{class,state,task_tags}` labels; `snapshotUploaded(scene, labels, frame, observerId, budgetMs): Snapshot`. Use the existing per-mesh `userData.sv` contract and snapshot exporter (`snapshot.ts:6-22,67-76`).
- **Acceptance tests:** loader assigns stable unique ids and editable labels to each supported mesh; malformed/unsupported GLB reports an error; label edits appear in the generated snapshot; router opens and exits the route. Add the tests at `viewer/src/uploadScene/loader.test.tsx` and `route.test.tsx` (NEW).
- **Hash guard:** no direct core/protocol/calibration/learning edit proposed; viewer and adapters are not in the core hash set (`tests/test_core_hash.py:6-12`).
- **Known gaps:** `SceneDef` registration is static and existing PlaySession has only three fixed world builders (`registry.ts:8-25`; `adapters/threejs/play/session.ts:28-35`). Three addon loader import and support for material arrays/extensions are UNVERIFIED; package.json lists `three`, not a separate loader package (`viewer/package.json:10-29`).

## E2. Role mapping, generic context engine, Explore mode

- **READ:** `core/server.py:91-108,170-183,205-222`, `core/importance/features.py:85-103`, `core/solver/problem.py:82-94,125-143,197-211`, `core/allocator/allocator.py:129-145`, `adapters/threejs/play/movement.ts:1-77`, `play/session.ts:17-40,77-84`, `viewer/src/play/PlayHud.tsx:144-183`, `viewer/src/appState.tsx:12-24`, `viewer/src/App.tsx:824-850`.
- **NEW:** `viewer/src/explore/context.ts`, `Explore.tsx`, `context.test.ts`, and `Explore.test.tsx`.
- **EDIT:** `viewer/src/appState.tsx`, `Root.tsx`, `App.tsx`; leave Play mission/scoring code unchanged (`viewer/src/play/missions.ts:1-22,48-86`).
- **API (proposed):** `deriveContext(snapshot, gaze, previous): ContextState`; `scoreRoles(objects, context, priors, previous, dt): SmoothedImportance[]`; `Explore({ scene, snapshot, observer, ... })`. Contexts: `stopped_looking`, `moving_fast`, `approaching`, `state_changed`; score is `role_prior[context][role] × view(gaze,distance,size) × recent_change × (1 + 0.5 × confusable_for_this_person)`. EMA smoothing, dwell >=1 s, maximum 10 Hz; optional JSON traffic/lab packs override priors only. Unknown role receives neutral prior. Freeze priors before held-out evaluation.
- **Acceptance tests:** seeded motion sequences exercise all four contexts; verify smoothing/dwell/rate bound and formula; Explore shows corrected image, hold-to-compare, one-line context reason, and no mission/score UI; existing Play route remains unchanged.
- **Hash guard:** no-core desired, but importance is recomputed in `Corrector._track` and passed to allocator; `SceneObject` has no importance field (`server.py:170-183,220-222`; `protocol/models.py:33-48`). Generic role priors will not automatically affect `/correct`.
- **Known gaps / no-core alternative:** map roles into existing `task_tags` (`hazard`, `signal`, `info`) and known class/state feature inputs for an approximation (`features.py:85-103`; `problem.py:139-143`). This cannot express arbitrary per-context priors or replace the server scorer; a true solver-side importance override needs a separate scope decision.

## E3. CLIP/SigLIP crop labeller and evaluation harness

- **READ:** `adapters/threejs/gt.ts:1-35,79-108`, `snapshot.ts:6-22,67-76`, `protocol/models.py:33-48`, `viewer/package.json:10-29`, `bench/experiments/importance_eval.py:1-48`, `tests/test_dashboard_heldout.py:50-96`.
- **NEW:** `viewer/src/uploadScene/CropLabeller.ts`, `CropLabeller.test.ts`; `scripts/eval_labeller/eval_labeller.py`, `heldout_glbs.txt`, `README.md`, and `test_eval_labeller.py`.
- **EDIT:** `viewer/src/uploadScene/LabelTable.tsx` and `uploadedScene.ts` to add tier selection and confidence/review UI; keep instance-ID pass lookup-only. The existing ID pass encodes mesh identity, while the color buffer is separate (`adapters/threejs/gt.ts:1-35,79-108`).
- **API (proposed):** `labelCrops({ image, instanceIds, meshIds, tier, model }): Promise<LabelProposal[]>`; proposals contain class and confidence only, never use instance IDs as semantic input. `eval_labeller.py --list scripts/eval_labeller/heldout_glbs.txt --seed N --out DIR` reports per-scene role/state accuracy and intervals.
- **Acceptance tests:** mocked model output tests crop-to-mesh mapping, confidence thresholds, and stable output schema; seeded evaluation harness verifies held-out list separation and per-scene metrics; include hand-labelled test cases not used to author prompts/priors.
- **Hash guard:** no core/protocol edits proposed; the existing held-out word guard prohibits new tuning references to the held-out scene outside its precise allowlist (`tests/test_dashboard_heldout.py:63-96`).
- **Known gaps:** no CLIP/SigLIP runtime package is declared in `viewer/package.json:10-29`; browser runtime, model download size, GPU support, licensing, GLB corpus, and held-out list contents are UNVERIFIED. Do not fetch models or GLBs without an approved source.

## E4. Pixel-anchored lit colour

- **READ:** `protocol/models.py:33-58`, `adapters/threejs/snapshot.ts:117-140`, `adapters/threejs/gt.ts:79-108`, `viewer/src/panels.ts:170-177`, `core/solver/problem.py:125-169,175-204`, `core/server.py:111-143`, `tests/test_core_hash.py:6-12`.
- **NEW:** `tests/test_lit_color_roundtrip.py` (NEW), using deterministic synthetic pixels and lighting; no fixture edits without separate authorization.
- **EDIT:** exactly `core/solver/problem.py`: make `Scene.from_snapshot` consume measured `lit_color` when present and repair its inverse `to_overrides` mapping while retaining authored albedo/emissive for unchanged objects. The protocol already defines `lit_color`, but current `from_snapshot` recomputes it (`protocol/models.py:44`; `problem.py:125-138`).
- **API (proposed):** keep `POST /correct` and Snapshot shape; `Scene.from_snapshot(snapshot)` uses per-object measured linear-RGB `lit_color` as its base colour, while retaining per-object material/lighting metadata for `to_overrides`. Measurement source and conversion from pixel sRGB must be explicit (`viewer/src/panels.ts:170-177`).
- **Acceptance tests:** measured pixels are consumed per object; unchanged authored material values round-trip exactly; correction reaches requested display colour across gain <1, emissive HDR and clipping cases; absent `lit_color` preserves existing behavior.
- **Hash guard:** touches exactly `core/solver/problem.py`, listed in `tests/fixtures/core_hash.json:47`; `tests/test_core_hash.py` covers all core Python files (`tests/test_core_hash.py:6-12`). Do not start before a separate explicit E4 scope entry. This is the one requested exception to the shared no-`core/solver` rule and requires confirmation.
- **Known gaps:** current pixel readers are screen-space samples, not a robust per-object material inversion API (`viewer/src/panels.ts:170-177`; `gt.ts:79-108`). Tone mapping, texture variation, antialiasing, hidden surfaces, and non-linear render transforms require explicit handling; coverage is UNVERIFIED.

## E5. Texture handling

- **READ:** `adapters/threejs/snapshot.ts:25-39,117-140`, `adapters/threejs/overrides.ts:62-84`, `viewer/src/uploadScene/GLBLoader.ts` (NEW from E1), `core/solver/problem.py:125-169`, `protocol/models.py:33-48`.
- **NEW:** `viewer/src/uploadScene/textureColor.ts` and `textureColor.test.ts`.
- **EDIT:** `viewer/src/uploadScene/GLBLoader.ts`, `uploadedScene.ts`, and label UI to compute a linear-RGB texture average for solving, add the `textured` tag, and visibly flag that the average is approximate. Keep per-mesh texture/material references for rendering; tint the material color on override. Existing exporter reads base material color/emissive, not texture pixels (`snapshot.ts:25-39,117-140`), and override mutates material values without cloning (`overrides.ts:72-76`).
- **API (proposed):** `averageTexture(texture): Promise<LinearRGB>`; uploaded object metadata `{ albedoAverage, emissive, textured: true }`; preserve existing `Snapshot` fields and add `textured` to `task_tags` (`protocol/models.py:33-48`).
- **Acceptance tests:** deterministic image texture average in linear RGB; missing/unsupported texture returns a visible error or explicit missing-data state, never a success-shaped fallback; tint affects a textured material without changing the source texture; multiple meshes sharing a material do not cross-mutate.
- **Hash guard:** no core edit proposed; adapter/viewer edits are outside the core hash set (`tests/test_core_hash.py:6-12`).
- **Known gaps:** one average cannot represent spatial texture contrast, UV transforms, baked lighting, or emissive texture regions; texture colour-space and GPU readback behavior need validation. GLB texture support is UNVERIFIED.
