# SemanticVision code map

Evidence is cited as `path:line`; UNVERIFIED means not confirmed from source. New feature routes and modules are proposals, not existing code.

## Top-level directories: relevant files

- `adapters/`
  - `adapters/threejs/snapshot.ts` discovers `userData.sv` meshes and exports snapshot objects (`snapshot.ts:6-22,67-76,117-140`).
  - `adapters/threejs/lighting.ts` exports SH lighting and calculates irradiance, lit colour, and visibility (`lighting.ts:54-74,76-149`).
  - `adapters/threejs/overrides.ts` mutates material overrides and draws cue children (`overrides.ts:24-59,62-84`).
  - `adapters/threejs/scenes/types.ts` defines the `SceneDef` contract (`types.ts:3-17`).
  - `adapters/threejs/scenes/registry.ts` statically registers scenes and planned cards (`registry.ts:1-25`).
  - `adapters/threejs/play/movement.ts` implements generic player motion and `Ground.blocks` collision (`movement.ts:1-77`).
  - `adapters/threejs/play/session.ts` creates the existing Play world and writes camera pose (`session.ts:17-40,77-84`).
  - `adapters/threejs/play/worlds.ts` builds the traffic, dashboard, and toy Play worlds (`worlds.ts:146-150,248-251,275-300`).
- `bench/`
  - `bench/pareto.py` runs the optional seeded Pareto experiment (`pareto.py:1-10,74-83`).
  - `bench/experiments/importance_eval.py` defines the held-out importance experiment (`importance_eval.py:47-48`).
  - `bench/importance_report.py` selects whether the importance MLP is kept (`importance_report.py:1-19`).
- `blackbox/`
  - No implementation confirmed; scope records it as empty (`docs/SCOPE.md:9-11`).
- `calibration/`
  - `calibration/bayes.py` implements the particle posterior (`bayes.py:24-33,116-119`).
  - `calibration/session.py` implements calibration sessions (`session.py:11-33`).
  - `calibration/stimuli.py` builds the stimulus pool (`stimuli.py:33-63`).
- `core/`
  - `core/server.py` serves `/correct` and recalculates live importance (`server.py:91-115,170-183,205-222`).
  - `core/solver/problem.py` constructs `Scene`/`Problem` and maps corrected lit colours back to materials (`problem.py:82-94,125-169,217-240`).
  - `core/importance/features.py` extracts class/state/motion/geometry/tag features (`features.py:55-103`).
  - `core/importance/__init__.py` loads the learned scorer when present, otherwise rules (`__init__.py:1-9`).
  - `core/allocator/allocator.py` applies importance to tier benefits (`allocator.py:103-145`).
  - `core/solver/cues.py` assigns non-colour fallback cues (`cues.py:9-39`).
  - `core/solver/solver.py` invokes the cue assignment (`solver.py:8,115`).
- `docs/`
  - `docs/SPEC.md` states project design and requirements (`SPEC.md:1-6`).
  - `docs/SCOPE.md` freezes K1-K5 and scope status (`SCOPE.md:1-11`).
  - `docs/PROGRESS.md` records implementation/API status (`PROGRESS.md:1-8`).
  - `docs/HANDOFF.md` records current component limits (`HANDOFF.md:1-12`).
- `learning/`
  - `learning/data.py` builds solver training data (`data.py:123`).
  - `learning/model.py` defines the learned solver configuration/network (`model.py:53-70`).
  - `learning/train.py` trains and validates the learned solver (`train.py:21-35,138`).
  - `learning/export.py` exports the model to ONNX (`export.py:22-40`).
- `native/`
  - `native/src/main.cpp` dispatches sequential/NEON/OpenMP/Metal/hybrid kernels (`main.cpp:1-15,276`).
  - `native/README.md` documents native verification and limitations (`README.md:1-6,73-77`).
- `protocol/`
  - `protocol/models.py` defines snapshot/override models, including `task_tags` and `lit_color` (`models.py:33-58`).
  - `protocol/ts.py` generates TypeScript protocol types from schemas (`ts.py:1-12`).
- `tests/`
  - `tests/test_dashboard_heldout.py` enforces held-out isolation and its allowlist (`test_dashboard_heldout.py:50-96`).
  - `tests/test_core_hash.py` hashes frozen source and model assets (`test_core_hash.py:6-12,26-37`).
- `viewer/`
  - `viewer/src/App.tsx` drives scene rendering and `/correct` (`App.tsx:345-380,580-630`).
  - `viewer/src/appState.tsx` defines hash routes and app state (`appState.tsx:12-24`).
  - `viewer/src/Root.tsx` dispatches routes to screens (`Root.tsx:53-64`).
  - `viewer/src/screens.tsx` renders scene picker/cards (`screens.tsx:99-145`).
  - `viewer/src/panels.ts` renders A/B/C and toggles cues (`panels.ts:15-35,75-115`).
  - `viewer/src/play/PlayHud.tsx` implements the Play HUD and minimap (`PlayHud.tsx:1,144-183`).
- Root `README.md` gives setup/usage guidance (`README.md:1-12`). Hidden/runtime directories `.git`, `.venv`, `.pytest_cache`, and `.claude` are not mapped as product source; contents beyond that are UNVERIFIED.

## Requested questions

### a. Mesh to snapshot object

`SVTag` requires `id` and `cls`, with optional `state` and `tags`; the adapter discovers any mesh with `userData.sv` (`adapters/threejs/snapshot.ts:6-22`). `exportSnapshot` reads authored albedo/emissive, computes bounds, camera-facing normal, world position and dominant-light visibility, then calls the model lighting functions and emits a `SceneObject` (`snapshot.ts:67-76,117-140`). SH coefficients and dominant lighting are exported by `exportLightingSH`; `shadowVisibility` raycasts around the selected face point (`adapters/threejs/lighting.ts:76-121,123-149`).

### b. Importance in `/correct`

`SceneObject` has no `importance` field; it carries class/state/tags, velocity, depth, bbox, and screen area (`protocol/models.py:33-48`). `Scene.from_snapshot` seeds importance as 2 for a `hazard` tag and 1 otherwise (`core/solver/problem.py:125-143`), but the live allocator path recomputes it: `Corrector._track` derives features from snapshot class/state/motion/geometry/tags and feeds the loaded scorer (`core/server.py:170-183`; `core/importance/features.py:85-103`; `core/importance/__init__.py:1-9`). `solve` replaces `Scene.importance` when allocator importance is supplied (`core/server.py:96-108`), and `Corrector.run` passes the recomputed values (`server.py:220-222`). `Scene.palette()` groups by maximum importance; `Problem` passes group importance to `build_graph`, where it affects pair weights; `Allocator.plan` multiplies estimated benefit by importance (`core/solver/problem.py:197-211,223-236`; `core/perception/graph.py:39-46,74-82`; `core/allocator/allocator.py:129-145`). `Problem` has no separate `importance` field.

### c. Scene registration and uploaded files

`SceneDef` is a TypeScript shape with id/title/description, `build`, `step`, tasks, and tags (`adapters/threejs/scenes/types.ts:3-17`). The registry statically imports toy/traffic/dashboard into `SCENES`; `getScene` searches that list (`registry.ts:1-25`). The current route parser accepts only existing route patterns and the app rejects ids that `getScene` does not find (`viewer/src/appState.tsx:12-24`; `viewer/src/App.tsx:349-360`). A runtime object could structurally satisfy `SceneDef`, but no upload-to-SceneDef path is implemented; UNVERIFIED beyond those call sites.

### d. Override application and material ownership

`applyOverrides` finds registered meshes by id and writes palette values directly to `m.material.color`, emissive, and emissive intensity (`adapters/threejs/overrides.ts:62-84`). It does not clone materials per mesh. If different meshes share a material object, direct mutations can therefore affect every mesh sharing it; no per-mesh isolation is established here (`overrides.ts:72-76`).

### e. Reusable Play-mode pieces

`movement.ts` defines generic `Player`, `Ground`, key movement, look, zoom, walk-to and axis-resolved rectangular-block collision (`adapters/threejs/play/movement.ts:1-77`). `PlaySession.pose` writes player position/orientation into a `PerspectiveCamera`; the session factory itself is hard-coded to traffic/dashboard/toy worlds and `GROUNDS` (`session.ts:17-40,77-84`; `movement.ts:98-120`; `worlds.ts:146-150,248-251,275-300`). `Minimap` maps any supplied `Ground`, player and hazards (`viewer/src/play/PlayHud.tsx:144-183`). Scene geometry, starts, bounds, and the traffic/dashboard simulation factories are scene-specific; traffic requires physics initialization (`session.ts:28-35`; `worlds.ts:146-150,248-251`). Player collision uses `Ground.blocks`; generic GLB mesh collision is UNVERIFIED (`movement.ts:67-82`). Reusing first-person mode for uploads needs a generated `Ground` and a runtime world factory; neither exists in these call sites.

### f. Cues: production, rendering, and default

`assign_cues` maps infeasible group pairs to distinct outline/hatch/icon/label variants (`core/solver/cues.py:9-39`); the solver calls it (`core/solver/solver.py:8,115`). The server expands group cue assignments to object ids (`core/server.py:129-132`); `applyOverrides` draws outline/hatch child meshes or icon/label sprites (`adapters/threejs/overrides.ts:24-59,77-82`). `ThreePanels.show` displays cue children only in corrected mode C and only when `showCues` is true (`viewer/src/panels.ts:101-115`). `showCues` and the overlay preference default false; comments explain cues obscure the colour comparison (`panels.ts:32-33`; `viewer/src/overlays.ts:1-3,18-20`).

### g. `lit_color`

`exportSnapshot` calculates `lit_color` from authored material values, SH irradiance, surface normal, position, shadow visibility, and exposure (`adapters/threejs/snapshot.ts:117-140`; `lighting.ts:54-74`). `Scene.from_snapshot` does not consume `SceneObject.lit_color`; it calls `object_lit` from albedo/emissive and the snapshot lighting (`core/solver/problem.py:125-138`; `core/lighting/lit.py:38-44`). UNVERIFIED: no alternative consumer was found in the inspected solver path.

### h. Hash guard

`tests/test_core_hash.py` hashes every Python file under `core/`, `protocol/`, `calibration/`, and `learning/`, plus `core/allocator/tables.json`, `core/allocator/learned.onnx`, and `core/importance/mlp.npz` (`tests/test_core_hash.py:6-12,26-37`). Thus mapped files under those roots are guarded; viewer/adapters/bench source is not in this hash set. `tests/test_dashboard_heldout.py` separately guards held-out mentions in designated source roots (`test_dashboard_heldout.py:79-96`).

### i. Viewer packages

`viewer/package.json` declares `three`, React, and Rapier, but no direct package named `GLTFLoader`, `GLTFExporter`, `onnxruntime-web`, or `@huggingface/transformers` (`viewer/package.json:10-29`). Three addon availability/importability is not verified here; none of the four names is a declared dependency.

### j. Held-out word guard

`tests/test_dashboard_heldout.py` is the guard (`:79-96`). Under `bench/`, only `bench/experiments/transfer.py`, `bench/configs/transfer.json`, and `bench/configs/transfer_b500.json` may read the held-out environment data; each must contain the word. Two exact pre-existing lines are also tolerated (`learning/data.py` palette name and `bench/experiments/importance_eval.py` held list), but tuning references are otherwise rejected and held-out environment artifact patterns are rejected under all checked benchmark files (`test_dashboard_heldout.py:63-77,79-96`). The comment explains these are distinct from the 3D held-out scene (`:63-65`).
