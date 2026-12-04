# SemanticVision: project description

Written 2026-12-03 from repository files only (docs, PROGRESS logs, result files, source). Nothing was run for this document: no tests, benchmarks, browser scripts or servers.

Tag key. **[verified]**: the number or fact was read in a result file or in source code during this writing. **[reported]**: stated in a repository document, not re-checked here. **[unverified/planned]**: not evidenced, or planned only. "NOT FOUND IN REPO" marks a missing detail; every such item is listed in section 17. Square brackets after a claim name the source file.

## 1. Overview and motivation

**Problem.** People with colour vision deficiency (CVD) confuse colours that carry meaning in 3D environments: traffic and annunciator lamps, signs, wayfinding colours, product categories. A single global colour transform ignores which objects matter and what the viewer is doing [docs/SPEC.md sec. 2, reported].

**Goal.** An observer-conditioned, activity-aware colour correction for dynamic 3D scenes: simulate how a scene looks to a given observer, rank objects by importance for the current activity, recolour confusable objects within safety limits, and add non-colour cues where colour cannot separate a pair [README.md; docs/SPEC.md sec. 1; reported].

**Target users.** CVD users of 3D scenes (the research target), and researchers and examiners who inspect the pipeline. No user has been tested (section 10).

**What it is not.** It is not a diagnosis tool and not a medical device. The welcome screen says so in the UI: "It is **not a diagnosis** and not a medical device." [viewer/src/screens.tsx, verified]. The calibration result page says its numbers "are not a medical diagnosis" [viewer/src/Calibration.tsx, verified]. Achromatopsia is not implemented and not claimed [docs/CVD_CORRECTION.md, reported].

**Course context.**

| Course | Part that serves it | Source |
|---|---|---|
| CGVR (computer graphics / VR) | Viewer, scene library, simulation shader, correction, validation of scenes | docs/CGVR.md [reported] |
| PAGP (parallel algorithms and processing) | One CIEDE2000 colour-difference kernel in C++ with OpenMP, NEON, Metal and hybrid backends, plus benchmark study, dashboard and live panel | docs/SPEC.md sec. 9, docs/HANDOFF.md, native/README.md [reported] |
| Others | NOT FOUND IN REPO: no other course is named in the files read | - |

**Scope history.** Five research contributions K1-K5 were frozen in docs/SCOPE.md (observer-conditioned amortised solver, posterior-robust correction, lighting-aware confusion prediction, budgeted allocation with temporal stability, engine-agnostic contract) [docs/SCOPE.md, reported]. The K5 white-box versus black-box comparison was never done: `blackbox/` holds only `__init__.py` [verified: file listing]. The full evaluation and write-up of the SPEC build plan (phase 12) has no completion record [README.md, reported].

## 2. System architecture

### 2.1 Module map

| Folder | Purpose | Language | Key files |
|---|---|---|---|
| `core/` | Perception model, lighting (SH), solver, allocator (tiers, MCKP, learned ONNX tier), importance scorer, stabiliser, FastAPI server. Frozen, hash-tested. Never imports an engine. | Python | `server.py`, `solver/solver.py`, `solver/problem.py`, `perception/cvd.py`, `perception/distance.py`, `allocator/allocator.py`, `profiles.py` [verified: listing; rules in CLAUDE.md] |
| `protocol/` | Snapshot and override contract: pydantic models, JSON schema, generated TypeScript types | Python | `models.py`, `schemas/*.json`, `ts.py` |
| `calibration/` | Bayesian particle-filter calibration ("Take the test"): stimuli, response model, posterior, session | Python | `stimuli.py`, `model.py`, `bayes.py`, `session.py` |
| `learning/` | Training and ONNX export of the learned solver | Python (torch) | `model.py`, `train.py`, `export.py`, `kaggle_train.py`, `artifacts/sv_learned.onnx` |
| `adapters/` | Engine side. `threejs/`: snapshot export, overrides, lighting, traffic and dashboard simulations. `synthetic/`: headless generator | TypeScript, Python | `threejs/snapshot.ts`, `lighting.ts`, `overrides.ts`, `synthetic/generator.py` |
| `viewer/` | The application: Vite + React + Three.js. Scene library, upload, labeller, priority, correction v2.1, four panels, study, PAGP pages | TypeScript | `src/live/Live.tsx`, `engine.ts`, `paletteCorrectorV2.ts`, `cvd.ts`, `library/`, `uploadScene/`, `pagp/` |
| `native/` | PAGP kernel: sequential, OpenMP, NEON, Metal, hybrid; verifier; workload generator | C++20, Objective-C++, Metal, Python | `src/kernel.cpp`, `kernel_omp.cpp`, `kernel_neon.cpp`, `metal_backend.mm`, `metal/kernel.metal`, `kernel_hybrid.cpp`, `verify.py`, `tolerances.py` |
| `bench/` | Seeded benchmark scripts, experiments, PAGP benchmark and report exporter, PAGP live service | Python | `runner.py`, `experiments/`, `pagp_cpu.py`, `pagp_gpu.py`, `pagp_report.py`, `pagp_live.py` |
| `extras/` | Backend entry `profile_app.py`, SceneAct loader and CLIP compatibility, explore replay, saved results | Python | `profile_app.py`, `sceneact/sceneact.py`, `sceneact/clip_compat.py` |
| `scripts/` | Start script, browser check scripts (Playwright), scene generators, final-validation scripts `f_*.py` | Python, shell | `start.sh`, `live_check.py`, `final_validation.py`, `make_city_street.py`, `make_test_example.py`, `f_calib_harness.py` |
| `docs/` | Spec, progress log, results, handoff, per-topic notes | Markdown | `SPEC.md`, `PROGRESS.md`, `HANDOFF.md`, `PRIORITY.md`, `CORRECTION_V2*.md`, `PAGP_DEMO.md` |
| `artifacts/` | Evidence from the final validation: screenshots, JSON, logs | PNG, JSON, MD | `final-validation/REPORT.md`, `PROGRESS_F.md`, `phase1..6/` |
| `kaggle/` | SceneAct training notebook and its exported outputs | Jupyter, zip | `semantic-vision.ipynb`, `semanticvision_outputs.zip` |
| `examples/` | User-supplied scene slot: `city_street/`, `test/`, `_template/` | GLB, JSON | `city_street/scene.glb`, `labels.json`, `manifest.json` |
| `archive/` | Files moved (never deleted) for the demo cut on 2026-12-02 | mixed | `MANIFEST.md`, `scenes_original/` (original 5 GLBs) |
| `tests/` | pytest suite, including frozen-core hash tests and fixtures | Python | `test_core_hash.py`, `test_sharma_ciede2000.py`, `fixtures/` |
| `blackbox/` | Empty placeholder for the unimplemented black-box front end | - | `__init__.py` only [verified] |

### 2.2 End-to-end data flow

```mermaid
flowchart LR
  OBS[Observer: type + severity<br/>preset, typed, or calibrated] --> SIM
  SCN[Scene: library GLB, stand-in, examples slot, or upload] --> LAB[Labels: authored / name / cue rules / CLIP suggestion]
  LAB --> ACT[Activity chosen by user]
  ACT --> PRI[Priority engine A,T,S,V,F -> P]
  PRI --> COR
  OBS --> COR[Correction v2.1: pairs, hue-locked palette solve, cues]
  SIM[CVD simulation: Machado matrix in shader] --> V
  COR --> V[Four panels: Original, As I see it,<br/>Corrected as I see it, Corrected no simulation]
```
[docs/ARCHITECTURE.md sections 1-5, reported; viewer/src/live/engine.ts line 49 for the four panel names, verified]

The default correction path is "v2" and runs inside the viewer in a web worker (`runner.run({ kind: "correct2" ...})`) [viewer/src/live/engine.ts lines 206-218, verified]. It does not call the `/correct` endpoint of the Python server. The older "old" path posts to `/correct` (`postCorrect`) [engine.ts line 178, verified] and is selectable only with the dev switch [viewer/src/devTools.ts `activePath`, verified]. The Python backend is therefore needed for observer profiles (`/observers`, `/profiles`) and for the PAGP live service; the learned allocator and the importance MLP sit behind `/correct`, not behind the default viewer path.

### 2.3 Backend, ports, start

| Item | Value | Source |
|---|---|---|
| Documented default backend | `uvicorn extras.profile_app:app --port 8000`; it wraps the core API and adds `POST /profiles/manual` (typed observers). `core.server:app` alone "cannot save typed observers" | README.md; extras/profile_app.py [verified] |
| Core endpoints | `/health`, `/observers`, `/correct`, `/profiles` (POST, GET), `/profiles/{pid}` and `/next`, `/answer`, `/finish`, `/gt` | core/server.py [verified: route list] |
| Viewer | Vite dev server, port 5173 | README.md [reported] |
| PAGP live service | `bench/pagp_live.py`, port 8010 | docs/PAGP_DEMO.md [reported] |
| Start script | `scripts/start.sh`: refuses to start if :8000 is in use, then runs `.venv/bin/python -m uvicorn extras.profile_app:app --port 8000` and `npm run dev` in `viewer/` | scripts/start.sh [verified] |

## 3. Observer model and CVD simulation

### 3.1 Observer parameters and where they go

The core observer has a type mixture, a severity, a threshold scale `k`, lightness and chroma sensitivities `s_L`, `s_C`, and a background gain [calibration/model.py docstring, verified]. A manual profile carries `kind`, `severity`, `k` (0.5-3.0) and optional per-channel intensities of the other two types, each below `severity` [extras/profile_app.py, verified].

| Parameter | Reaches the viewer simulation and corrector? | Evidence |
|---|---|---|
| type (protan, deutan, tritan) | yes | `Live.tsx` builds `observer = {kind, severity}` from the model [viewer/src/live/Live.tsx, verified] |
| severity 0-1 | yes | same |
| sensitivity `k` | no: stored, used on the server solver path only | artifacts/final-validation/REPORT.md Phase 2 [reported]; PROGRESS_F.md [reported] |
| per-channel values | no: stored, but `core.profiles.profile_observer` keeps only the strongest channel | extras/profile_app.py docstring [verified] |
| `s_L`, `s_C`, background gain | no in the viewer (calibrated profiles only carry them) | same reasoning; viewer reads `{kind, severity}` only [verified] |

The typed-values form shows only type and severity, with the note "Type and severity only. The viewer simulates and corrects with these two values; sensitivity and per-channel values are not used." [viewer/src/ManualObserver.tsx, verified]. The sensitivity and channel inputs were hidden in the final validation [PROGRESS_F.md, reported].

### 3.2 Machado 2009 simulation

The simulation uses the Machado, Oliveira and Fernandes (2009) matrices, one per type at severity steps of 0.1, linearly interpolated between steps [`machadoMatrix`, viewer/src/cvd.ts, verified]. Constants live in `viewer/src/cvd.gen.ts` (probably generated from `core/perception/_machado_table.py` by `core/perception/export_ts.py`; the generation step was not checked) [unverified]. The code also supports Viénot 1999 and Brettel 1997 models, used as the second cross-check model at severity 1.0 [viewer/src/cvd.ts `buildCvdUniforms`; docs/CORRECTION_V2.md sec. A; verified/reported].

**Implementations.** Python `core/perception/cvd.py`; TypeScript `viewer/src/cvd.ts`; GLSL in `viewer/src/shaders.ts` applied per panel [verified: file names].

**Validation against an independent library** (colour-science 0.4.7 `matrix_cvd_Machado2009`):

| Check | Result | Source |
|---|---|---|
| TypeScript matrices vs colour-science, 3 types x severity 0..1 step 0.1 x 24 colours | max error 0 (`maxM` 0, `maxC` 0) | artifacts/final-validation/phase3/machado_vitest.json [verified] |
| Real GLSL shader through ThreePanels on 8-bit swatches | max error 0/255; negative control (wrong type) 46/255 | phase3/glsl_vs_machado.json [verified] |
| Matrices at 0.25 and 0.75 severity | differ from colour-science by 0.0085 to 0.022, because the two implementations interpolate differently between the published 0.1 points; which is better is unknown | REPORT.md Phase 2 [reported] |
| Tritan | colour-science warns Machado tritan tables are a shift-paradigm approximation | REPORT.md Phase 3a [reported] |

The 0 error holds on the 0.1 grid, where both sides use the same published table. This is agreement with a published table, not a test on people.

### 3.3 Severity-0 identity guard and the kind-at-zero fix

At severity 0 the live engine clears and skips every solve and reports `noCorrection`; the UI shows the chip "No correction needed (severity 0: normal colour vision)" and the pair text "No correction needed: severity 0 is normal colour vision, so the picture is shown unchanged, with no pairs and no cue tags." [viewer/src/live/Live.tsx (`no-correction-chip` and `no-correction` elements), verified; PROGRESS.md "Phase A+B", reported]. Before this guard, severity 0 still recoloured pairs (documented defect) [docs/FINAL_PROJECT_AUDIT.md, reported]; the pre-guard CVD table shows road protan 0.0 with 6 colour passes and 10 unresolved [docs/CVD_CORRECTION.md, reported].

Evidence for identity: 0 pairs, 0 changed objects, 0 cues, banner shown, all scenes [REPORT.md Phase 3c(i), reported]. In the city_street check, severity 0 gives corrected panel equal to original, but the simulated and uncorrected-colour panels differ from the original by 2.2-3.5 on a 0-255 scale; cause unverified [PROGRESS_F.md PART 1, reported].

**Kind-at-zero fix.** A typed observer with severity 0 used to lose its type. `profile_app` now keeps the typed kind for manual profiles (`typed_kind` returns `summary["dominant"]` when `source == "manual"`) [extras/profile_app.py, verified]. Check: 90 of 90 type x severity x k x channels combinations keep kind and severity through POST /profiles/manual and GET /profiles, including severity 0 (the stored `got` pair for protan at severity 0 is `["protan", 0.0]`) [artifacts/final-validation/phase2/results.json, verified for the rows read; 90/90 count reported in REPORT.md].

## 4. Calibration ("Take the test")

### 4.1 Design

The observer step offers four cards: **Take the test** ("Recommended", button **Run calibration**), **Enter your values**, **Preset observer**, **Saved profile** [viewer/src/screens.tsx, verified].

**Stimuli.** Colour pairs along cone-confusion lines (protan = L, deutan = M, tritan = S, by scaling one cone in HPE LMS) and a lightness axis; four base luminance levels (0.08, 0.2, 0.4, 0.7); tints gray, red, green, blue; six relative modulations (0.04 to 0.55); patch sizes 0.5, 2, 6 degrees; three background luminances (0.02, 0.2, 0.6). All colours are linear sRGB [calibration/stimuli.py, verified]. Patch size in pixels uses a nominal 40 px per degree; the display is not measured [viewer/src/calibLib.ts, verified].

**Algorithm.** A particle filter (1200 particles by default) over theta = (type mixture, severity, log k, lightness/chroma ratio, background gain). Each next stimulus maximises expected information gain (QUEST+ style). Trials are "same / different" or a five-level "how different" slider. Colour appearance uses the Machado matrices; difference is CIEDE2000 scaled by a threshold law `tau(size, background, k, bg_gain)`; response probabilities are `gamma + (1-gamma-lapse)(1 - exp(-r^beta))` with gamma 0.05, lapse 0.03, beta 2 [calibration/bayes.py, calibration/model.py, verified]. The stop rule fires when the 90% interval width reaches the target 0.4, with minimum 12 and maximum 50 trials [PROGRESS.md "Phase: calibration", reported].

**Type and severity.** `type_probs` are posterior probabilities of protan, deutan, tritan and "normal"; `effective_severity` is the per-type strength; the page shows ranges and "chance this is the main pattern" per type [viewer/src/Calibration.tsx, verified].

### 4.2 Bias-corrected display mapping, outcomes, caveats

The summary page applies a display-only inverse mapping `severity = 0.114 + 1.038 x estimate`, clipped to [0, 1] [REFINE constants in viewer/src/calibLib.ts, verified; fit file followup2/calib_fit.json: sev_a 0.1136, sev_b 1.0380, verified]. The stored profile is unchanged.

- **"No deficiency detected".** Shown when posterior probability of normal is at least 0.05 and the raw estimate is at most 0.225: "**No colour-vision deficiency detected.** The test cannot prove typical vision, but nothing here separates you from it." [calibLib.ts `refine`, Calibration.tsx, verified].
- **Top-2 types.** The second type is shown when its probability is at least 0.85 times the first: "Most likely: A or B (too close to separate)." [calibLib.ts, Calibration.tsx, verified].
- **Caveats shown** (`caveats()`): typical vision cannot be ruled out; red-weak and green-weak not reliably separable; strong severity tends to be underestimated [calibLib.ts, verified].

### 4.3 Phase 1 harness numbers and the circularity caveat

Harness `scripts/f_calib_harness.py`: 156 synthetic observers = 3 types x severity {0, 0.25, 0.5, 0.75, 1.0} x threshold scale {0.7, 1.0, 1.5} x clean/noisy x 2 seeds. The simulated observer uses colour-science Machado2009 and colour-science CIEDE2000 with a probit response and its own threshold law; "noisy" means 15% random answers, 25% threshold jitter and wide slider noise. Seeds were cut to 2; the run took about 12 minutes, over the 5-minute rule, and was kept [REPORT.md Phase 1; PROGRESS_F.md; reported]. Result files: `phase1/summary.json`, `phase1/calib_runs.json` [verified].

| Quantity | Clean | Noisy | Source |
|---|---|---|---|
| Severity bias by true severity 0.25 / 0.5 / 0.75 / 1.0 | -0.062 / -0.111 / -0.166 / -0.189 | 0.007 / -0.149 / -0.186 / ... (1.0 not read in full) | phase1/summary.json [verified] |
| Mean absolute error range (clean) | 0.069 (sev 0.25) to 0.189 (sev 1.0) | 0.144 (sev 0.25), 0.191 (sev 0.5), 0.196 (sev 0.75) | phase1/summary.json [verified] |
| Misclassified type, severity >= 0.5 | 7.4% (0.0741) | 19% | summary.json [verified clean]; REPORT.md [reported noisy] |
| Misclassified type, severity >= 0.25 | 13.9% (0.1389) | not read | summary.json [verified] |
| Clean confusion, sev >= 0.5 | protan->protan 15, protan->deutan 3, deutan->deutan 17, deutan->protan 1, tritan->tritan 18 | - | summary.json [verified] |
| Severity-0 observers: mean estimated severity | 0.170 | 0.241 | summary.json [verified] |
| Probability "normal" for severity-0 observers | 0.289 | 0.154 | summary.json [verified] |
| 90% interval coverage, severity < 1 | 96.3% | 87% | summary.json [verified clean]; REPORT.md [reported noisy] |
| Mean trials | 30.6 overall; 12.6 at severity 1.0; 50 at severity 0.25 | 41-48 for mild | summary.json [verified] |

**After the display mapping** (fit on clean seeds 0 and 1; held-out seed 2 and the noisy model): severity MAE 0.195 -> 0.123 (clean, seed 2), 0.174 -> 0.113 (noisy, seed 2), 0.218 -> 0.153 (noisy, seeds 0 and 1). "No deficiency" fires for 100% of clean severity-0 observers and for 50-67% of noisy ones, with only 3 severity-0 observers per set. Strong severity (0.75 and above) stays biased low by about 0.13 [REPORT.md, reported; fit file, verified for the coefficients only].

**Circularity caveat.** The synthetic observers follow the same Machado model family that the estimator and the corrector use, plus a threshold law and response function chosen by the author. The results show consistency with that model family, not accuracy on people. There is no human calibration data [REPORT.md "Limitations for the paper", reported]. An earlier harness (4 seeds x 6 held-out Brettel/Viénot observers, model-mismatched) found type identification near chance for mild observers (kind accuracy 0.33) and prediction error on held-out probes falling from 0.107 (prior) to 0.041 at 40 trials [PROGRESS.md "Phase: calibration", reported].

## 5. Colour difference and correction

### 5.1 CIEDE2000

CIEDE2000 (kL = kC = kH = 1) is implemented in Python (`core/perception/distance.py`) and in TypeScript (`viewer/src/live/colour.ts`), both used by the corrector and by the PAGP kernel's reference [file names verified; kernel parameters in native/README.md, reported].

**Sharma test.** The published Sharma, Wu and Dalal test pairs: 33 of 34 pairs compared. Pair 14 is excluded "in the source data for a hue-angle ambiguity". TypeScript maximum error 4.95e-5 on 33 pairs (`n: 33`, `maxErr: 4.9499e-5`) [artifacts/final-validation/phase3/sharma_ts.json, verified]. The Python core reached the same maximum error [REPORT.md Phase 3b, reported]. Tests: `tests/test_sharma_ciede2000.py`, `viewer/src/sharma.test.ts` [named in PROGRESS_F.md, reported; the viewer test file exists, verified]. The reference values are given to 4 decimals, so 5e-5 is the data precision, not a defect (the PAGP tolerance file uses the same 5e-5 for Sharma) [native/tolerances.py, verified].

### 5.2 Correctors v1, v2, v2.1

All DE00 here is simulated: CIEDE2000 of linear sRGB colours passed through the Machado model, not a test with people [docs/CORRECTION_V2.md header, reported].

| Version | What it does | Evidence recorded |
|---|---|---|
| v1 (`docs/CORRECTION.md`, `paletteCorrector.ts`) | Palette corrector. Synthetic test: 216/216 invariants held, but colour separation only 20 of 102 pairs (18/34 pair-high, 0/34 pair-low, 2/34 held-mixed); search stopped at about 24.7 against target 25.0 | docs/CORRECTION_V2.md "v1 baseline" [reported] |
| v2 (`docs/CORRECTION_V2.md`, `live/paletteCorrectorV2.ts`) | Constrained optimisation per palette entry, rendered-level measurement, protection set, rollback, cues | Synthetic 216 cases: v1 0 colour-separated, v2 93/93 (54 robust, 39 not cross-checked at 0.5), clear pairs worsened 0/0 [PROGRESS.md "scenes cut to six", reported] |
| v2.1 (`docs/CORRECTION_V2_1.md`, default) | (1) pairs clear in albedo but confusable as rendered are attempted; (2) capped updates continue until every attempted pair is met, never "unresolved" only because of the cap; (3) one retry of a rolled-back colour with a hard pair constraint; (4) no cue tag for structure_decor, surface_path, neutral | docs/CORRECTION_V2_1.md [verified read]. Gate result: robust v2.1 vs v2 road 3 vs 2, industrial 7 vs 4, railway 1 vs 2, so railway fewer; stopped, not tuned [PROGRESS.md, reported] |

**Constraints of v2 (kept by v2.1).** Constants: target = min(25, max(12, normal-vision DE00)); margin 1.0; shift limit DE00 30 if lightness-dominant else 20; protection floor min(before, 12); update cap DE00 6 per update; at most 60 palette entries; at most 20 non-lamp key pairs plus all lamp-lamp pairs; protection set = every pair with Machado DE00 at least 8 before [docs/CORRECTION_V2.md sections B-D, verified read].

- **Hue lock.** Safety colours (a lamp whose colour name is red, orange, amber, yellow or green): OKLCh hue within **15 degrees** of the original (`HUE_LIMIT` = 15 in `paletteCorrectorV2.ts` line 9, enforced at lines 175-177 and 214-217) [CORRECTION_V2.md sec. C verified read; line numbers from artifacts/final-validation/REPORT.md "Lamp trace", reported].
- **Visible-set filter.** The corrector judges only objects measured on screen (`view.visible`; `MIN_PIXELS = 4`); an off-screen or unmeasurable object is never part of a pair [REPORT.md Lamp trace, reported; CORRECTION_V2.md sec. E: mask eroded by one pixel, fewer than 4 pixels left means not measurable, verified read].
- **Step limits.** Per update no colour moves more than DE00 6 from its previous corrected colour; blend about 300 ms [CORRECTION_V2.md sec. D, verified read].
- **Objective and solver.** Cost = sum over entries of (0.25 + priority) x DE00(corrected, original), minimised by a heuristic search in OKLab on the intact axes (protan, deutan: L and b; tritan: L and a): a line search along L, then 2-D, then a bisection projection; joint solve by coordinate descent over violated pairs (at most 40 sweeps). "A heuristic, not a proof of the global minimum." [CORRECTION_V2.md sec. C, verified read]. This is a viewer-side solver and is separate from the Python `core/solver`.
- **Rendered measurement.** Pixels come from the Corrected panel's render target before the observer pass; per-object median over an ID-pass mask; then Machado (and at severity 1.0 a second model, Viénot 1999 or Brettel 1997) [CORRECTION_V2.md sec. A and E, verified read].
- **Robust label.** A pair counts as "robust" only if a second model agrees, which exists only at severity 1.0. Below 1.0 colour passes are counted as "unchecked" (colour, not cross-checked), so `robust` is 0 at every severity below 1.0 by definition [CORRECTION_V2.md sec. A verified read; counts in phase3/base.json, verified].

### 5.3 Non-colour cues, lamp assist, strength, scope

- **Cue tags and key.** Where colour cannot separate a pair, a text and shape tag is drawn on the Corrected panel. The "Cue legend" reads: lamps: check = go / normal, triangle = caution / warning, exclamation = stop / critical, dash = off; others (colour name plus role): ring = status, interactive; square = wayfinding, path; triangle = hazard, moving; dash = other [viewer/src/live/Live.tsx and Overlay.tsx, verified]. Tags avoid their own object, other tags and keep-off areas, shorten their text when no free place fits, use a leader line when not touching their object, and are hidden and counted if no place exists [viewer/src/live/tagLayout.ts header, verified].
- **Lamp assist overlay.** A separate aid, "NOT part of the (frozen) corrector": a small overlay dot on the corrected panels for red, amber and green lamps, using a luminance split (red -0.12, green +0.12 in Oklab L), a pulse (red 2 Hz, amber 1 Hz, green steady, depth 0.35) and an optional ring pattern (red double, amber dashed, green solid). It changes no scene colour [viewer/src/live/lampAssist.ts, verified]. **Unevaluated:** simulated check on 60 lamp pairs gives pooled DE00 38.4 -> 39.2 with the split, 27 of 60 pairs worse; only Road and Railway had lit lamp pairs [artifacts/final-validation/followup2/lamp_table.md, verified]. The pulse benefit is temporal and not measured by DE00 [REPORT.md, reported]. Defaults: lamp assist on, ring off [viewer/src/ui/prefs.tsx, verified].
- **Strength slider.** "Correction strength N%", range 0-100, step 5, default 100 [Live.tsx, verified]. How strength enters the colours was not traced in this task (NOT FOUND in the files read). Pixel checks of strength 0 versus 100 were inconclusive [REPORT.md Phase 3c(iv), reported].
- **Scope ("Correct:").** Three options named "Top priority only", "Top + medium", "Whole scene" [viewer/src/activities/tiers.ts, verified]. Automatic picks "Whole scene" when severity is at least 0.7 and the scene has at most 600 objects, otherwise "Top + medium" [viewer/src/live/correctionMode.ts, verified].

### 5.4 Per-scene results (corrector v2.1, all scenes, 3 types x 5 severities)

Source: `artifacts/final-validation/phase3/base.json` (52 runs; one run each; headless Chromium on an Apple M1; world paused with dev hooks) [verified from the file]. Counts are of key pairs in view at that run. Pair counts depend on the camera view and moving objects, so they are not stable across runs.

Severity 1.0, robust / cue-assisted / unresolved (and key pairs) [phase3/base.json, verified]:

| Scene | protan | deutan | tritan |
|---|---|---|---|
| Road | 0 / 14 / 9 (23) | 3 / 17 / 5 (25) | 4 / 8 / 10 (23), 1 model-dependent |
| Industrial | 5 / 5 / 10 (20) | 4 / 10 / 9 (23) | 8 / 2 / 6 (20), 4 model-dependent |
| Railway | 10 / 1 / 9 (20) | 8 / 0 / 13 (21) | 2 / 5 / 11 (20), 2 model-dependent |
| Hospital | 1 / 0 / 11 (12) | 1 / 0 / 2 (3) | 1 / 0 / 11 (12) |

Other severities: robust is 0 (see 5.2); examples of unresolved at severity 0.5: Road protan 1, Industrial protan 11, Railway deutan 20, Hospital protan 12 [phase3/base.json, verified]. At severity 0 the engine shows no pairs and no cues for all four scenes (0 key pairs, 0 cues in the file) [verified].

A second record, with a different view and run, gives different counts: CVD_CORRECTION.md (road and industrial, 9 observers each, earlier pass, before the severity-0 guard) lists for Road protan 1.0: 10 colour, 11 cue, 3 unresolved of 26 key pairs [docs/CVD_CORRECTION.md, reported]. The paused-run table in REPORT.md ("Limitations for the paper") lists unresolved at severity 0.5 / 1.0: Road protan 1 / 0, deutan 1 / 1, tritan 1 / 0; Industrial 11 / 10, 11 / 10, 12 / 7; Railway 12 / 13, 18 / 9, 17 / 14; Hospital 20 / 14, 12 / 8, 19 / 12 [reported]. These three records disagree (e.g. Road protan 1.0 unresolved is 9, 3 or 0), which shows the sensitivity to view and cue placement. A cue placement fix earlier reduced Road unresolved from 13 to 0 (protan) because tags had fallen outside panel bounds [PROGRESS.md "finalise correction", reported].

**Lamp trace findings (by-design limits).** Deutan 0.7, world paused [REPORT.md "Lamp trace", reported; trace data `followup3_trace_*.json` exist]:
- Industrial [REPORT.md Lamp trace, reported]: the top-priority red lamp `annunciator_panel_1_lamp_10_red` (priority 0.80) is off screen in the default view, so it was never in a pair. The visible "red" and "green" valve lamps are both off; they have the same meaning `status_indicator|off`, so they are not paired. Corrected equals original.
- Road, "Whole scene" [REPORT.md Lamp trace, reported]: the top red `sig_N_red` is darkened (DE00 between lamps 48.8 -> 62.2); lit red against an unlit amber (`sig_E_red` vs `sig_E_amber`) stays at 11.4 because the 15 degree hue window left the target unreachable, so the pair gets a cue.
- Verdict recorded: by-design limits, not bugs [REPORT.md, reported]. Whether a wider hue window would help is [unverified/planned].

## 6. Scene understanding and labelling

### 6.1 Scene library

Library cards shown by default: **Road**, **Industrial plant**, **Railway station**, **Hospital**, plus any folder in `examples/` (card "Your scene"; with several folders "Your scene: <folder>"), plus **Upload your own scene** [viewer/src/library/Library.tsx `DEMO_SCENES`, `exampleTitle`, verified]. With the dev switch, airport, supermarket and three cards "awaiting model" (Medical Theatre, Air Traffic Control, Substation; disabled) also appear [Library.tsx `visibleCards`; docs/CGVR.md; verified/reported].

| Scene | Source | Meshes | Triangles | Materials | Source of numbers |
|---|---|---|---|---|---|
| Road | Built-in procedural `TrafficSim` stand-in; no road GLB exists; badge "stand-in scene" | 129 (104 registered) | about 14.4k | 7 | PROGRESS_F.md step 0 [reported] |
| Industrial | `viewer/public/scenes/industrial.glb`, GLB nodes 491, mesh nodes 436 | 436 | 20,584 | 98 | CGVR.md, PROGRESS_F.md [reported] |
| Railway | `railway.glb`, nodes 529, mesh nodes 496 | 496 | 14,272 | 104 | same [reported] |
| Hospital | `hospital.glb`, nodes 466, mesh nodes 451 | 451 | 15,860 | 206 | same [reported] |
| city_street (examples slot) | `examples/city_street/scene.glb`, 1.49 MB, generated by `scripts/make_city_street.py` | 348 | 25,252 | 47 | PROGRESS_F.md PART 1 [reported] |
| test (examples slot) | `examples/test/scene.glb`, 3.2 KB, 6 boxes, 3 labelled | 6 | NOT FOUND IN REPO | NOT FOUND IN REPO | phase5/results.json [verified: 6 meshes, 3 of 6 labelled] |

The five library GLBs are procedurally built, fictional dataset scenes copied from outside the repo; they are not real-world captures and their descriptive node names make identification easier than for arbitrary uploads [docs/CGVR.md, reported]. City_street and test are generated in code (numpy and scipy; `docs/ASSETS.md`: no third-party assets) [verified read].

GLB loading goes through `viewer/src/uploadScene/GLBLoader.ts` (Draco and meshopt decoders configured locally; skinned, non-PBR, point and line objects skipped and counted) [PROGRESS.md E1, reported]. Mesh names become object ids. A library scene is `viewer/public/scenes/<id>.glb` if that file exists, otherwise its stand-in [viewer/src/library/open.ts, verified].

### 6.2 Labelling tiers

Order of authority: (1) authored `labels.json` (class, role, state, task tags; source "authored", confidence 1; CLIP is not run); (2) mesh-name matching ("name"); (3) cue rules from geometry and animation, giving a role but never a class ("cue"); (4) CLIP view-c suggestion for still-unknown clusters; the user may accept per object or cluster; (5) manual edit (source "manual") [viewer/src/library/examples.ts, docs/LABELLER_V1.md, docs/CUE_RULES.md, verified read].

- **Labeller v1** (product flow): name tier, then cue rules 2, 3, 4, 7, 8, 10, 13 (rules 1, 5, 6, 9, 11, 12 retired), then CLIP as a suggestion only; "v1 has NOT been scored" [docs/LABELLER_V1.md, verified read].
- **Cue rules** were fixed and hashed before scoring (docs/FREEZE.md lists the sha256 values) [verified read]. Developer-set thresholds, not fitted.
- **Examples slot report** uses three sources: "N meshes labelled from labels.json", "No entry, labelled from the mesh name (N)", "No entry and no usable name, shown as uncertain (N)" [Library.tsx, verified]. City_street: 168 authored, 65 by name, 115 uncertain [phase 5 file for test; city results.json, verified: label_sources cue 115, name 65, authored 168].
- **Upload path vs examples slot.** The upload path's scene analysis gives every unlabelled mesh a name class (180 by name for city_street), so "uncertain" is specific to the examples slot [PROGRESS_F.md, reported]. Since the F-phase fix, upload `labels.json` honours `role` (`sidecar.ts` line 81) [PROGRESS_F.md FOLLOWUP 3, reported; code line verified].

### 6.3 CLIP

| Item | Value | Source |
|---|---|---|
| Model | `Xenova/clip-vit-base-patch32`, dtype q8, zero-shot image classification | viewer/src/labeller/prompts.json, clip.worker.ts [verified] |
| Where it runs | In the browser, in a web worker (`clip.worker.ts`), on crops rendered by the viewer; needs the model downloaded | clip.worker.ts [verified]; AI_PIPELINE.md [reported] |
| Confidence cut-off | 0.35 (labeller); 0.1 softmax for the name-to-class table (`MIN_CONFIDENCE`) | prompts.json, live/naming.ts [verified] |
| Time | 18.6 to 26.9 s per scene (cached model; SwiftShader; scenes 11-13, outside the repo) | PROGRESS.md [reported] |
| Class accuracy | **0 of 279** on the unseen frozen score (scenes 11-13, 1477 meshes; role accuracy 0.485 at coverage 0.798, versus a majority baseline 0.299 over all) | PROGRESS.md "Frozen score" [reported] |
| Representatives | 82 of 88 CLIP representatives wrong; 438 copies inherit | PROGRESS.md [reported] |

CLIP therefore gave no usable class on the unseen scenes in the recorded run, and the product flow lets it suggest only. Authored labels skip it because they are exact for the author's own scene and cost nothing; the library scenes (not authored) still run analysis, which took 49-103 s through the upload path [phase5/results.json, verified]. Scenes 11-13 are not in the repo, so these numbers cannot be reproduced from the repository.

### 6.4 SceneAct

SceneAct (SceneActV2) is a transformer over scene objects that predicts which of 71 activities apply in 9 environments and, per activity, each object's role. 2.19 M parameters, d = 192, 4 layers, 6 heads, spatial-relation attention bias; input per object = MiniLM-L6 text embedding (384) + 10 geometry + 8 material + 2 meta = 404, up to 64 objects. Checkpoint epoch 13 of 14, `emb.kind = minilm`, `gen_key 3bfc9119456e`. Trained on a synthetic scene generator on Kaggle (notebook `kaggle/semantic-vision.ipynb`; checkpoint in `kaggle/semanticvision_outputs.zip`, 8.8 MB). Validation numbers (application AUC 0.998, F1-micro 0.990, primary-role F1 0.970, top-1 primary hit 0.996) are on the synthetic generator's held-out split only [docs/AI_PIPELINE.md, docs/ARCHITECTURE.md, reported]. Loader: `extras/sceneact/sceneact.py` (strict load, `tests/test_sceneact_load.py`).

Status: **offline snapshot only.** The `#/integration` page (dev switch) shows exported results for a 26-object test industrial cell that is not the library's Industrial scene. Live inference is blocked (MiniLM weights absent locally; the feature builder exists only in the notebook). SceneAct output does not drive the live priority panel, which uses the rule labeller and manifest activities. The Kaggle export is not self-consistent: `run.log` says visual recognition was disabled with an AttributeError, while `run_metadata.json` says enabled and 25 of 26 objects carry CLIP evidence [docs/AI_PIPELINE.md, reported]. Real-scene accuracy of SceneAct: NOT FOUND IN REPO (never measured).

### 6.5 Every AI/ML component

| Model | Role | Stage | Input | Output | Metric | Status | Source |
|---|---|---|---|---|---|---|---|
| SceneActV2 (2.19 M params) | Activity applicability and per-object role | Offline, before priority | 404-d object features | 71 activity scores, roles | Synthetic split: AUC 0.998, F1-micro 0.990 | Offline snapshot; live blocked [reported] | docs/AI_PIPELINE.md |
| all-MiniLM-L6-v2 (sentence-transformers) | Text embedding inside SceneAct features; also name-to-class matching | SceneAct features; `live/naming.ts` via the text embedder | name words | 384-d vector | none recorded | Used in SceneAct training; weights not local [reported] | AI_PIPELINE.md; naming.ts header [verified] |
| CLIP ViT-B/32 q8 (Xenova) | Class suggestion for unknown meshes | Labelling, browser worker | rendered crops | class + score | 0/279 class on unseen scenes; 18.6-26.9 s/scene | Live in analysis, suggestion only [reported/verified] | prompts.json, PROGRESS.md |
| Learned allocator tier (`core/allocator/learned.onnx`, DeepSets, 162,915 params, 1.19 MB) | Amortised palette solver, tier 2 of the allocator | Python `/correct` (not the default viewer path) | scene features + observer embedding | corrected Lab | Raw success .988-.994 vs exact .991-.999; tier with verify and repair success 1.000, fallback 2.75%; median 5 ms vs exact 1000 ms budget; ONNX vs torch max abs 1.6e-5 | Behind `/correct`; git-ignored file | core/allocator/learned.metrics.json [verified: 162,915 params, 60 epochs, best epoch 39, 1,192,844 bytes, ONNX max_abs 1.62e-5]; success and timing numbers PROGRESS.md [reported] |
| Importance MLP (`core/importance/mlp.npz`, NumPy) | Object importance in `/correct` | Python server | class/state/motion/geometry/tag features | importance | Held-out Spearman 0.61 vs rules 0.39; top-20 0.63 vs 0.25; trained on synthetic labels from the same generator | Behind `/correct` | PROGRESS.md "importance + allocator" [reported] |
| LinUCB bandit | Allocator benefit estimation | Python allocator | features | benefit | "under gain shift .84 vs static .46 of oracle" | In the allocator | PROGRESS.md [reported] |
| Particle-filter calibrator (not a neural network) | Estimate observer | "Take the test" | answers | posterior | section 4.3 | Live | calibration/ [verified] |
| Ollama `qwen2.5:3b` | Optional extra activity suggestions and object naming where rules fail; model name only is sent, never images | Dev guided flow; naming | text | names, activities | none recorded | Off by default (`llmEnabled: false`); local server at localhost:11434 | viewer/src/activities/llm.ts, ui/prefs.tsx, live/naming.ts [verified] |

The learned allocator and the importance MLP were developed under K1/K4 and evaluated on held-out observers and scenes in `bench/results/` [docs/RESULTS.md, reported]; the K2 posterior-robust correction did not beat point-estimate correction [README.md "Status", docs/RESULTS.md, reported].

## 7. Activities and priority engine

### 7.1 Activities per scene

| Scene | Activities (labels in the UI) | Source |
|---|---|---|
| Road | Cross the road; Walk along the pavement; Drive a car; Park a vehicle; Free explore | viewer/src/library/road.ts, common.ts [verified] |
| Industrial plant | Monitor machinery; Operate equipment; Inspect a fault; Emergency response; Free explore | industrial.ts [verified] |
| Railway station | Find a platform; Board a train; Navigate the station; Wait for a train; Free explore | railway.ts [verified] |
| Hospital | Find a department; Find equipment; Navigate to exit; Inspect equipment; Free explore | hospital.ts [verified] |
| Uploaded / examples | Generic activities from `genericActivities()` and what `discover()` finds; hidden ones are listed with a reason ("Hidden: <label> (<reason>).") | Live.tsx, match.ts [verified, generic list not read] |

Free explore: "Look around. No task: every object with a role counts the same." Each activity has an objective line shown under the chips.

### 7.2 Formula (frozen, hand-set, not fitted, not evaluated on people)

P = clamp( max( F , A x (0.5 + 0.5 T) x (0.75 + 0.25 S) x (0.75 + 0.25 V) ), 0, 1 ) [docs/PRIORITY.md, verified read]

| Term | Definition | Values |
|---|---|---|
| A | Activity relevance from the manifest | primary match 1.0, secondary 0.6, other 0.05; Free explore 0.5 for any object with a role other than `neutral`, else 0.05 |
| T | Time to contact | approaching with time to contact ttc seconds: 0.5 + 0.5 / (1 + ttc/3); stationary, receding or unknown 0.5 |
| S | Recent state change | 0.5 + 0.5 exp(-age/3) after a seen change; 0.5 if none |
| V | CVD risk | share of pairs (normal-vision DE00 at least 10) that the observer's Machado simulation brings below 10; unknown 0.5 |
| F | Safety floor | critical lamp state 0.8; warning state 0.6; red-lit hazard 0.6; approaching mover with ttc under 4 s 0.6; otherwise 0 |

Lamp state ("normal / warning / critical") applies only to `status_indicator` objects, in order: explicit simulation state; label state word (critical, fault, damaged, collided, or warning, warn); a fault-reporting lamp (annunciator, alarm, fault, warning, emergency) currently emitting red or amber; any other lamp is normal. Paint is never evidence. CVD risk is not part of F and cannot lower it.

**Ties.** Compare P to 6 decimals, then smaller distance to the player, then larger screen share, then higher V, then id ascending. **Solver tags** come from the first 12 displayed rows, only if P is at least 0.1: role hazard or agent gives `hazard`, status_indicator gives `signal`, wayfinding, interactive or surface_path gives `info`, any other role gives `info` if A is at least 0.6 [PRIORITY.md, verified read].

### 7.3 Evidence

- Browser run, 6 scenes, 28 activity runs, 10,676 object-activity samples: formula mismatches 0, P below F in 0 samples; the UI top-1 id equals the engine top-1 id in 28 of 28 runs [docs/TEST_RESULTS.md, reported]. This compares the UI with the repo's own formula; it is not an independent validation of the weights.
- Activity dependence: objects whose A differs between activities: road 108 of 112, industrial 436 of 436, hospital 439 of 451 [TEST_RESULTS.md, reported].
- Floors bind by design: industrial "Inspect a fault" and "Free explore" top-12 are all F = 0.80 (lit red annunciators); examples: Industrial "Monitor machinery" top `valve_10_indicator_green` (A 1.00, S 0.94, P 0.588); "Operate equipment" top `valve_17_handle_red` (P 0.555); Railway "Navigate the station" top `mezz_sign_b_badge_line_13_teal` (P 0.526) [TEST_RESULTS.md, reported].
- Oddity kept: Supermarket "Find a product" top objects are `category_band_*` decor at A = 1.0 (name keyword "category") [TEST_RESULTS.md, reported].
- The weights, thresholds and floors are hand-set by the author who also wrote the library weights, so "library only" is not an independent test [docs/ACTIVITY_KEY.md, verified read].

## 8. Views and interaction

**Panels.** Four panels in the live view: "Original", "As I see it", "Corrected (as I see it)", "Corrected, no simulation" [viewer/src/live/engine.ts line 49, verified]. Panel 4 shows the corrected colours plainly (what a real screen would show to the observer) so no simulation is applied twice [docs/PROGRESS.md "Phase A+B: demo cut" (layout Pane D, `paneUsesCorrected`), reported]. The older `#/sim/<id>` screen keeps three panels, named "Original", "How you see it", "Corrected, as you see it" [viewer/src/sim/view/layout.ts, verified].

**Controls on the Experience step.** View buttons "Four panels" and "Split"; "Hold to compare (C)"; checkbox "boxes"; slider "Split position" (enabled only in Split); slider "Correction strength"; radio group "Correct" [Live.tsx, verified]. In Split, the labels read "As I see it" and "Corrected" (or "Uncorrected (held)").

**Control modes.** Walk ("W A S D move, mouse or drag to look, Shift run, E interact, C compare"), Drive, Orbit ("drag to orbit, scroll to zoom, W A S D pan, C compare"). Orbit is used until the Experience step; then the activity's own mode applies. A model with no floor gets orbit with the note "This model has no floor to walk on: orbit mode is used." [viewer/src/live/controls.ts, verified]. A scene's `fp_camera_spawn` node sets the walking start; the manifest `spawn` entry is accepted but ignored by the walk start [PROGRESS_F.md PART 1, reported].

**Tags and key box.** Box names on the identification step and cue tags on the corrected panel share one layout (`tagLayout.ts`). Known issues: some tags truncate or cluster; a tag with no free place is hidden and counted ("N cue tags had no free place outside their object and are not drawn.") [Live.tsx, verified; tag-layout issues noted in PROGRESS.md, reported].

**Realistic lighting.** Setting "Realistic lighting": soft shadows from the scene's directional light(s), a procedural sky (background plus ambient light, intensity 0.35), subtle procedural bump on large flat surfaces; tone mapping, fog and ambient occlusion are not used because they would sit between measured and displayed colours [REPORT.md Phase 6; viewer/src/live/realistic.ts exists; reported]. **Measured effect on the corrector.** Unpaused run (Phase 6): only 2 of 24 realistic runs are identical to baseline in counts and changed objects, but an off-versus-off repeat is identical in only 4 of 24; mean absolute difference in unresolved pairs 2.9 and in changed objects 8.2 (realistic versus baseline) against 2.0 and 5.6 (repeat versus baseline). Paused-world rerun: realistic on differs from off in 24 of 24 runs, against 6 of 24 for an off-versus-off repeat [artifacts/final-validation/REPORT.md Phase 6 and "Limitations for the paper", reported]. Conclusion recorded: realistic lighting changes the measured colours and so the corrector's pairs; any corrector result must state the lighting setting. Differences were not tested for significance. **Default.** Default ON since the 2026-12-03 look pass (viewer/src/ui/prefs.tsx). Earlier validation ran with it OFF; corrector results measured with it OFF are not guaranteed to hold with it ON (24/24 paused runs differed). For measurements, switch Realistic lighting off. [viewer/src/ui/prefs.tsx, verified; REPORT.md, reported]

**Look / geometry upgrade.** `viewer/src/live/look.ts` adds unlabelled background props (merged meshes, 5-10 per scene) with `userData.svDecor`; labelled meshes are never replaced, recoloured, renamed or moved. Setting "Original geometry (no added props)" turns it off [PROGRESS_F.md Part 2; prefs.tsx; reported/verified]. Hospital frame rate rose from 9 to about 37 fps (paused simulation) after two exact speed-ups in `adapters/threejs/lighting.ts` and `live/rendered.ts` [PROGRESS_F.md, reported].

**Dev flag `?dev=1`.** Opening the app once with `?dev=1` (remembered; `?dev=0` clears; `VITE_DEV_TOOLS=1` at build) reveals: routes `#/study`, `#/integration`, `#/eval-labeller`, `#/guided`; Play mode and missions; the Explore diagnostics chip; extra library cards (airport, supermarket, three awaiting-model); correction-path radios ("v2 constrained (default)", "v1 palette corrector", "Server + lamp step (oldest)"); and the debug hooks `__svPause`, `__svDt`, `__panels` [viewer/src/devTools.ts, Live.tsx, Library.tsx, verified].

## 9. PAGP (parallel algorithms and processing)

### 9.1 What is parallelised

One kernel: for each candidate palette `b`, observer `m` and palette entry `e`, apply an optional CAT16 white-point adaptation, the observer's colour-vision matrix, convert to CIELAB (D65), then compute CIEDE2000 for each colour pair [native/README.md "Kernel", reported]. Work scales with candidates x observers x pairs and every distance is independent. The live correction solver does **not** call this kernel; speedups are speedups of the kernel, not of the application [native/README.md; viewer/src/pagp/Story.tsx; verified/reported].

**Backends.** Sequential C++20 reference (defines the correct answer); ARM NEON (two doubles per register; libm calls such as `cbrt`, `atan2`, `cos` stay scalar; "not fully vectorised"); OpenMP (static, guided, forced variants; `collapse(2)` loops, output position depends only on indices); Metal (double-float arithmetic in shaders because MSL has no 64-bit float, safe math mandatory, flagged pairs recomputed on one CPU thread); hybrid CPU + GPU (a fraction of candidates to Metal, the rest to a CPU backend). NEON and OpenMP are not combined [native/README.md, reported; file names `native/src/*`, `native/metal/kernel.metal` verified by listing]. Build flags: `-O2 -ffp-contract=off -fno-fast-math` [bench/results/pagp_gpu/20261203-002429/env.json, verified].

**Tolerances** (written before the kernel existed): DE00 1e-9; near-neutral DE00 1e-5 (chroma below 1e-6); Lab 1e-10; constants 1e-15; Sharma 5e-5 [native/tolerances.py, verified].

### 9.2 Verification

| Check | Result | Source |
|---|---|---|
| `native.verify`: 14 workloads x (12 CPU + 9 GPU/hybrid configurations) | 294 runs, passed | bench/results/pagp_verify/20261202-194633-verify, via data.json `verification`: `runs: 294, passed: true` [verified] |
| CPU backends vs sequential | bit-identical (max difference 0) | native/README.md [reported] |
| GPU and hybrid vs sequential | within about 2.5e-11 DE00 (README); gate in the 2026-12-03 session: worst GPU-path difference 9.68e-12 (tuning, 99 workload/configuration pairs) and 9.16e-12 (held-out, 108 pairs) | report.txt [verified]; README [reported] |
| Gate before every timing | A backend is timed only after it passes; the timed output must equal the checked output | docs/PAGP_DEMO.md [reported] |
| Race detection | none: ThreadSanitizer crashes with this toolchain; evidence is the partitioning argument and repeated byte comparisons | native/README.md [reported] |

### 9.3 Benchmark method

`python -m bench.pagp_gpu`: seed 20261201, 3 rounds, each round a separate process with seeded interleaving; sizes tiny (20/100 warm-up/measured), small (15/60), medium (3/15), large (2/5) [env.json, verified]. Phase 1 runs **tuning** workloads (the `day150_*` slices, `syn_large`) and derives the hybrid policy from them; phase 2 runs **held-out** workloads (`toy_b6`, `night_b1`, `night_b6`, `night_b27`, `night_all`, `day384_*`, `fog_all`) [report.txt, session rows `set` field; verified]. Workloads are recorded from the app's **traffic simulation stream** (day, night, fog) and a toy scene, plus one seeded synthetic set; they are not recorded from the Industrial, Railway or Hospital scenes [data.json `workloads`, verified]. Large "all" workloads are concatenations of solver batches, not one live solver call.

**Machine.** Apple M1, `MacBookAir10,1`, 4 performance + 4 efficiency cores, 8 GB (8,589,934,592 bytes), macOS 27.2.1, Apple clang 21.0.0 [env.json, verified]. The benchmark uses 10 OpenMP threads, which is more than the 8 cores of this chip. One CPU-only result shows 8 static threads about equal to 10 guided (night_all 5.01x vs 5.13x) [data.json, verified].

### 9.4 Runs and timings

| Session [data.json, verified] | When | Power | Low Power Mode | Load before / after | Flag |
|---|---|---|---|---|---|
| `pagp_gpu/20261202-043634` (old) | 2026-12-02 04:36-04:42 | AC, 100% | **on** | 3.16 / 7.13 | provisional: "Low Power Mode was on" |
| `pagp_cpu` (CPU only) | 2026-12-03 00:18-00:24 | AC, 100% | off | 10.6 / 3.36 | not flagged |
| `pagp_gpu/20261203-002429` (rerun) | 2026-12-03 00:24:29-00:28:08 | AC, 100% | off | 2.90 / **13.12** | not flagged |

[data.json `sessions[].conditions`, verified; env.json for the rerun, verified.] The rerun ran with Low Power Mode off on AC power, but the load average rose to 13.1 by the end, and the process list at the end shows a "Siri AI" process at 108% CPU and another Python process at 55% [env.json `after.busiest`, verified]. The machine was therefore not idle. `provisional: false` in the export reflects only the Low Power Mode test. A third partial session `20261202-045612` was excluded: no summary or env file (it died on a full disk) [data.json `excluded`, verified; docs/PAGP.md, reported].

**Speedup vs sequential, median ms (speedup)** [data.json, verified], held-out largest workload `night_all` (3,828,370 distances) and the tuning workload `syn_large` (4,128,768):

| Workload / backend | Old session (LPM on, 12-02) | Rerun (LPM off, 12-03) |
|---|---|---|
| night_all sequential | 943.4 | 579.8 |
| night_all NEON | 710.9 (1.33x) | 438.6 (1.32x) |
| night_all OpenMP 10 guided | 204.8 (4.61x) | 114.3 (5.07x) |
| night_all Metal | 79.8 (11.82x) | 56.0 (10.35x) |
| night_all hybrid-75 | 79.2 (11.91x) | 37.2 (15.60x) |
| night_all hybrid-policy | 132.7 (7.11x) | 37.5 (15.45x) |
| syn_large sequential | 1104.2 | 683.7 |
| syn_large hybrid-75 | 112.4 (9.83x) | 42.6 (16.07x) |
| syn_large Metal | 113.5 (9.73x) | 66.6 (10.26x) |

[viewer/public/pagp/data.json, verified.] CPU-only session (no GPU): night_all sequential 580.7 ms, best OpenMP 10 guided 113.2 ms (5.13x); syn_large 683.7 ms and 128.8 ms (5.31x) [data.json, verified].

Smaller held-out workloads in the rerun, speedup of the best of NEON / OpenMP-10-guided / Metal / hybrid-75 / hybrid-policy: `toy_b6` (36 distances) 1.19x (NEON; Metal is 0.01x); `night_b1` (6,370) 2.72x (hybrid-policy); `day384_b27` (22,545) 3.90x (OpenMP); `night_b6` (38,220) 4.41x; `night_b27` (171,990) 10.51x (hybrid-policy); `fog_all` (354,590) 5.0x (OpenMP; Metal 2.77x); `day384_all` (501,835) 7.17x (hybrid-policy) [data.json, verified]. Small workloads (a few thousand distances or fewer) are faster on CPU: on `day150_b1` (642 distances) Metal is 0.19x [report.txt, verified]. The hybrid policy chosen from tuning data in the rerun is threshold 24,514 distances, GPU fraction 0.75 (the old session chose 2,724 and 0.5), so the policy depends on the session [data.json `policy`, verified].

**The provisional old session and why.** It was recorded with Low Power Mode on and while tests ran (load 7.1 after) [conditions, verified]. In it the sequential kernel took 943 ms where the same code took 580 ms in the rerun (1.63x slower). The old numbers are retained as history and carry the PROVISIONAL banner.

**Repeat-check variation.** `pagp_gpu_repeat/20261203-002825` (8 processes per identical setting, Low Power Mode off, AC): max/min of process medians: night_b6 OpenMP 10 guided 1.08, Metal 1.21, hybrid-90 1.26, hybrid-100 1.09; night_all 1.07, 1.03, 1.01, 1.08 [data.json `repeats`, verified]. The earlier check (2026-11-29, Low Power Mode on) gave 1.14-1.79x and identical settings varied up to about 2x [native/README.md, docs/HANDOFF.md, reported; that result folder is not in the repo]. So differences between backends below about 1.3x are within run-to-run variation on this machine.

### 9.5 Dashboard and live panel

`#/pagp` (seven tabs: Overview, Compare backends, Performance charts, Workloads, GPU & hybrid, Correctness, Architecture [viewer/src/pagp/Dashboard.tsx, verified]) reads `viewer/public/pagp/data.json` (git-ignored; written by `python -m bench.pagp_report export`). The live PAGP panel in `#/sim/<id>` (valid ids are the registered scenes `toy`, `traffic` and `dashboard` [adapters/threejs/scenes/registry.ts, verified]; the screenshot `artifacts/final-validation/page_sim_road.png` for `#/sim/road` shows the message "unknown scene road" and no 3D view [verified by viewing the image], although REPORT.md says `#/sim/road` was opened) sends a copy of the viewer frame to `bench/pagp_live.py` (:8010), which runs the kernel on that frame; one round, 5 calls, memory only, with a correctness gate; it holds `/correct` requests while a job runs [docs/PAGP_DEMO.md, reported]. Isolation is best-effort, not guaranteed (page reload, other tabs, override, ungated `/status`, orphan processes) [docs/PAGP_DEMO.md; docs/HANDOFF.md, reported].

### 9.6 Limitations

One machine; one session per condition with 3 rounds; the rerun was not idle (load 13.1); no memory, power or utilisation measurements; no Metal-unavailable fallback numbers; the old repeat check is not in the repo; the Overview tab says "10 threads (this Mac: 4 performance + 6 effici..." while `env.json` records 4 + 4 [Story.tsx, env.json, verified]; `native/README.md` lines 91 and 283 and `docs/HANDOFF.md` mention an "M4 MacBook Air" while every saved session records an M1 [verified: the grep matches and env.json]; REPORT.md says this was noted and not edited. Timings must be quoted with their conditions.

## 10. Human study

**Workflow** (route `#/study`, visible only with `?dev=1`): intro, consent, anonymous code with group (CVD or Normal colour vision) and optional self-reported category, practice block, main blocks (scene x condition, balanced Latin square, seeded), per question a fixed view with 2-5 numbered markers, answer by click, confidence 1-5, 60 s limit, "I can't tell" recorded as missing; results page with Wilson 95% intervals and strict accuracy; CSV and JSON export; "Delete all local data" [docs/STUDY_PROTOCOL.md; viewer/src/devTools.ts `DEV_ROUTES`; verified read]. Conditions: uncorrected, corrected (v2 path), plus an optional simulated pair for normal-vision controls, kept as a separate analysis slice. Consent text and ethics approval: a formal run needs the researcher to confirm ethics approval; "pilot" runs are labelled PILOT everywhere [STUDY_PROTOCOL.md, verified read].

**Status.** Framework only. A scripted browser walk (intro to export to delete) passed in headless Chromium; export gave `pages/export_participants.csv` with `pilot=true`; scripted answers are not data and nothing was kept [docs/TEST_RESULTS.md, reported; the CSV file exists, verified]. The road question bank has 40 questions (signal_colour 7, danger 7, attention 12, pair 14) [PROGRESS.md, reported].

**No participant data exists in the repository, so no effectiveness claim is supported.** The "90% accuracy" figure in the protocol is "a research target, not a result" [STUDY_PROTOCOL.md, verified read]. No ethics approval record: NOT FOUND IN REPO. Limitations listed by the protocol itself: synthetic scenes, self-set category, one activity profile for all questions, uncontrolled display calibration, questions derived from the same labels the system uses.

## 11. Novelty and contributions

Each row gives what the repo implements, what the alternatives are, the evidence in the repo, and the status. Known alternatives named: the Machado 2009 simulation, global Daltonization-style colour transforms (also described in docs/SPEC.md sec. 2 as "one fixed transform to a whole image"), and Viénot/Brettel simulation (used here as a cross-check). No head-to-head comparison against a published Daltonization method exists in the repo, so no "state-of-the-art" claim is made. The only baseline run is the repo's own `global_dalt` arm in `solver_compare`.

| # | Contribution | What is new here | Difference from alternatives | Evidence in repo | Status |
|---|---|---|---|---|---|
| 1 | Activity-aware priority engine with safety floors | Per-object P from activity relevance, time to contact, state change, CVD risk, plus floors 0.6/0.8 for warning/critical lamps and approaching movers | Global transforms treat all pixels equally | Formula in PRIORITY.md; 10,676 samples with 0 formula mismatches and 0 P below F; UI top-1 equals engine top-1 in 28/28 runs [TEST_RESULTS.md, reported] | Implemented and checked against its own formula. Weights are hand-set; no human evidence that the ranking helps. |
| 2 | Observer-conditioned, hue-locked palette correction with non-colour cues | Constrained per-entry optimisation with a 15 degree hue lock for safety colours, protection set, rollback, rendered-level measurement, and tags/shapes where colour cannot work | Daltonization remaps hue globally; here hue of safety colours is deliberately held | Sections 5.2-5.4: robust 0 to 10 of 3-27 key pairs at severity 1.0 per run; lamp red/green mostly left to cues; "improved separation on screen is not demonstrated" [HANDOFF.md, reported] | Implemented. On-screen gain **claimed but not evidenced**; simulated model-space numbers only. |
| 3 | Four-view comparison including corrected-no-simulation | Panel 4 shows corrected colours without the observer model, so a real CVD viewer sees the real effect without double simulation | Typical tools show original and simulated only | Panel list in engine.ts [verified]; four-panel script runs [REPORT.md, reported] | Implemented. Value for users unevaluated; panel-D pixel checks inconclusive [REPORT.md, reported]. |
| 4 | Authored-label examples slot | `labels.json` supplies class and role per mesh; exact, skips CLIP; report of authored / by-name / uncertain counts | Pure name or vision-model labelling | examples.ts; phase5 results; city_street 168/65/115 [verified] | Implemented. A convenience, not a research claim. |
| 5 | PAGP acceleration with bit-exact CPU check | NEON, OpenMP, Metal double-float, hybrid CPU+GPU for CIEDE2000, with correctness gate before timing | Sequential Python/C++ | 294 verification runs; speedups in section 9.4 | Implemented and evidenced on one M1; not connected to the live solver. |
| 6 | Calibration with bias-corrected display and honest outcomes | Bayesian EIG test with "No deficiency detected" and top-2 types | Fixed-plate tests (not compared) | Phase 1 harness (156 synthetic observers) | Implemented; accuracy on people **not evidenced** (circular design). |
| 7 | K1-K5 solver research (learned amortised solver, robust correction, lighting-aware, budgeted allocation, stability) | See SCOPE.md | `global_dalt`, greedy, uniform, round-robin baselines inside the repo | docs/RESULTS.md tables, PROGRESS.md entries | Mixed: K2 negative; K5 black-box missing; K1/K4 positive on synthetic and traffic data only; these sit behind `/correct`, not the default viewer path. |

Dropped: any claim of accessibility benefit for people, any accuracy claim for CLIP or SceneAct on real scenes, and any claim that PAGP speeds up the application, because the repo has no evidence for them.

## 12. Experiments and results

### 12.1 Verification and tests

| Check | Result | Date / conditions | Source |
|---|---|---|---|
| Machado matrices vs colour-science | max error 0, 33 cases | 2026-12-03 | phase3/machado_vitest.json [verified] |
| Machado GLSL on 8-bit swatches | max error 0/255; negative control 46/255 | 2026-12-03 | phase3/glsl_vs_machado.json [verified] |
| CIEDE2000 Sharma | 33 of 34 pairs, max error 4.95e-5 (TS) | 2026-12-03 | phase3/sharma_ts.json [verified] |
| `native.verify` | 294 runs pass | 2026-12-02 19:46 | data.json [verified] |
| tsc | clean | after last change | PROGRESS_F.md [reported] |
| vitest | 563 pass, 6 skipped, 74 files (REPORT.md); later 571 pass (PROGRESS_F.md). Earlier: 512 pass 5 skipped (12-02); 201 (11-30) | 2026-11-30 to 12-03 | REPORT.md, TEST_RESULTS.md, HANDOFF.md [reported] |
| pytest | 696 passed, 2 skipped, 1 xfailed in 336 s plus 33 `test_pagp_live` (12-02); 649 passed, 2 skipped, 1 xfailed (11-30). After F changes only `core_hash`, `sharma`, `manual_profile` were rerun: 16 pass | | TEST_RESULTS.md, HANDOFF.md, REPORT.md [reported] |
| Frozen core hash | `tests/test_core_hash.py` hashes every Python file in core/, protocol/, calibration/, learning/ plus `tables.json`, `learned.onnx`, `mlp.npz`; passes | after F changes | CODEMAP.md [reported]; REPORT.md [reported] |

Not rerun here: no test was run for this document, so none of the counts above is re-verified.

### 12.2 Label stability (look pass does not touch labels)

Recomputed from `artifacts/final-validation/look/shots.json` (same logic as `scripts/f_look_stability.py`): for 15 scene x observer pairs (5 scenes x 3 observer settings), registered object ids, base and emissive colours, names, transforms and labels are identical between the original and the look-pass version; registered counts road 104, industrial 436, railway 496, hospital 451, city_street 348; added decor meshes: road 10, industrial 5, railway 7, hospital 5, city_street 0 [verified]. The reported "PASS" line of the script itself is NOT FOUND IN REPO.

### 12.3 Upload and examples

| Test | Result | Source |
|---|---|---|
| Examples card "Your scene" and report | 3 authored / 2 by name / 1 uncertain; opens in 2.6 s; four panels; deutan 0.7: 1 object changed, 3 cues | phase5/results.json [verified] |
| Same file through upload | 6 meshes, labels.json applied to 3 of 6, same counts | phase5/results.json [verified] |
| Malformed inputs | 4 bad examples `labels.json`, 2 bad upload `labels.json`, fake/empty .glb, .txt: each gives a specific message | REPORT.md Phase 5 [reported] |
| Shipped GLBs through the upload path (load + analysis) | airport 59.6 s, hospital 48.8 s, industrial 102.8 s, railway 93.0 s; supermarket timed out at 180 s, cause unverified | phase5/results.json [verified] |
| city_street examples card | report in 0.2 s; scene opens in 1.5 s; walk moves 8.89 m; upload analysis 35-52 s (over a 15 s budget) | city_street/results.json [verified: report_s 0.2, examples_open_s 1.5, moved 8.89]; analysis time [reported] |
| city_street four panels (deutan 0.7) | 122 clear, 0 robust, 6 cue, 5 unresolved, 10 unchecked; 9 changed, 9 cues; mean absolute difference vs panel A: B 4.96, C 2.35, D 4.21 | city_street/results.json [verified] |

### 12.4 Frame rate (headless Chromium, one 8 s window each, M1)

| Scene | Realistic on | Realistic off | Source |
|---|---|---|---|
| Road | 56.0 | 54.8 | artifacts/final-validation/phase6_fps.json [verified] |
| Industrial | 35.2 | 33.8 | same [verified] |
| Railway | 23.9 | 17.6 | same [verified] |
| Hospital | 8.6 | 9.1 | same [verified]; a later profile gives 10.2 on and 9.8 off with 451 meshes and 65,336 triangles drawn (off) vs 44,208 (on), `followup_fps.json` [verified] |

Hospital's low frame rate is CPU in the correction (shadow-visibility raycasts and mask medians, about 91 ms per frame), not rendering: with the simulation frozen it ran at 61 fps [PROGRESS_F.md, reported]. After two exact speed-ups it ran at about 37 fps with the simulation paused [PROGRESS_F.md, reported]; the log `look/fps_after.log` ends in a connection error (no server), so this number has no result file in the repo (NOT FOUND IN REPO). city_street: 50.2 fps with realistic off and the simulation paused [city_street/results.json, verified].

### 12.5 Solver, learning and benchmark records (older, synthetic and traffic data)

Reported in docs/RESULTS.md (generated 2026-11-30 from earlier CSVs; "Nothing was rerun"): K2 negative; K5 black-box missing; dashboard held-out scene had no critical pair in recorded runs so transfer of colour separation is untested; budgets are wall-clock so results are not bit-reproducible [RESULTS.md Limitations, reported]. Examples: learned solver raw success 0.988-0.994 vs exact 0.991-0.999, tier success 1.000 with fallback 2.75% [PROGRESS.md, reported]; importance MLP held-out Spearman 0.61 vs rules 0.39 [reported]; stability ablation: event-driven updates cut flicker excess 25 -> 0.8 with critical success 0.997 -> 0.974 [PROGRESS.md, reported]. These were not re-read file by file in this task.

### 12.6 Evaluation of the Enhanced corrector (Track A frozen, Track B development)

Added 2026-12-04; nothing above is changed. Simulation and model-observer proxies only: **no human study**, no demonstrated benefit to people with CVD. Protocol and the frozen hypotheses H1-H8 (Track A): `docs/EVALUATION.md` (frozen copy `eval/PREREG_FROZEN.md`). Extended evaluation with development methods B1-B7, baselines X1-X6, hypotheses T1-T10, and every number with its source CSV: `docs/RESULTS_FULL.md` (pre-registration `docs/EVALUATION_V2_PREREG.md`, frozen copy `eval_v2/PREREG_V2_FROZEN.md`). Folder guides: `eval/README.md`, `eval_v2/README.md`. The frozen correction formulas in this document are not affected by Track B; Track B methods are offline Python and are not part of the app.

## 13. Methodology and reproducibility

All commands run from the repository root. Sources: README.md, docs/USER_GUIDE.md, docs/PAGP_DEMO.md, scripts docstrings [verified read].

**Start the app.**

    scripts/start.sh                                   # :8000 (extras.profile_app) + :5173 (Vite)
    # or, two terminals:
    source .venv/bin/activate && uvicorn extras.profile_app:app --port 8000
    cd viewer && npm run dev

**Tests** (not run for this document).

    source .venv/bin/activate && pytest -q             # PAGP tests build the native kernel; need Xcode tools and libomp
    cd viewer && npx tsc --noEmit && npm test && npm run build
    PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/live_check.py
    PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers .venv/bin/python scripts/final_validation.py priority|cvd

**PAGP rerun.**

    make -C native
    .venv/bin/python -m native.verify
    .venv/bin/python -m bench.pagp_gpu                 # new timestamped folder in bench/results/pagp_gpu/
    .venv/bin/python -m bench.pagp_report export       # writes viewer/public/pagp/data.json
    .venv/bin/python -m bench.pagp_gpu --repeat-check  # repeat variation
    .venv/bin/python -m bench.pagp_cpu                 # overwrites bench/results/pagp_cpu/: copy it first
    .venv/bin/python -m bench.pagp_report demo         # exports, starts the live service (:8010) and the viewer

Run it with Low Power Mode off, on AC power, with nothing else running (the 2026-12-03 rerun was not idle, section 9.4). The run writes about 1 GB of scratch into `work/`; a full disk killed an earlier run [docs/PAGP.md, reported].

**Build scenes.**

    .venv/bin/python scripts/make_test_example.py [--force]    # examples/test/
    .venv/bin/python scripts/make_city_street.py [--force]     # examples/city_street/

Both refuse to overwrite without `--force`; numpy and scipy only [script docstrings, verified]. City_street uses `default_rng(7)` [make_city_street.py, verified].

**Other.** Calibration harness: `.venv/bin/python scripts/f_calib_harness.py [--seeds N] [--out DIR]` (seeds cut to 2); benchmarks: `python -m bench run --config solver_compare --seed 0`, `... calibration_recovery`, `python -m bench.ablation`, `python -m bench.metric_report` (results to `bench/results/`, git-ignored) [README.md, reported].

**Environment.**

| Item | Value | Source |
|---|---|---|
| Machine | Apple M1 MacBook Air (`MacBookAir10,1`), 8 GB, macOS 27.2.1 | env.json [verified] |
| Python (the `.venv`) | 3.12.6 (framework build); README says "last tested with Python 3.11.16" | `.venv/pyvenv.cfg` [verified]; README.md [reported] |
| Node | README: 22.21.1 last tested, browser scripts need 22+; `node -v` on this machine during this task printed v26.13.1 | README.md [reported]; shell [verified] |
| Python packages (installed in `.venv`) | numpy 2.5.5, scipy 1.18.1, colour-science 0.4.7, fastapi 0.165.0, uvicorn 0.54.0, pydantic 2.14.4, torch 2.15.0, onnx 1.23.2, onnxruntime 1.32.0, pytest 9.2.0, transformers 5.25.0, playwright 1.65.2, opencv-python 5.1.0.95, pandas 3.1.1 | `pip list` in `.venv` [verified] |
| Python lock file | `requirements.txt` lists package names without versions; no lock file: NOT FOUND IN REPO | requirements.txt [verified] |
| Viewer packages (locked) | three 0.170.0, react 18.3.1, react-dom 18.3.1, vite 5.4.21, vitest 2.1.9, typescript 5.9.3, @huggingface/transformers 4.3.2, @dimforge/rapier3d-compat 0.21.0 | viewer/package-lock.json [verified] |
| Native toolchain | Apple clang 21.0.0, flags `-O2 -ffp-contract=off -fno-fast-math`, OpenMP via Homebrew libomp, Metal framework | env.json [verified] |
| Required untracked file | `core/allocator/learned.onnx` is git-ignored; the frozen-core hash tests need the exact file (sha256 b3205987e9f4...c5, identical to `learning/artifacts/sv_learned.onnx`) | README.md [reported]; shasum [verified] |

**Determinism.** Benchmark and harness runs are seeded (PAGP seed 20261201; city_street seed 7). The browser corrector runs are not fully deterministic: with the world paused, a repeat of the same run is identical in 18 of 24 cases; cause not established [REPORT.md, reported]. Solver budgets are wall-clock [RESULTS.md, reported].

## 14. Limitations and threats to validity

1. **No human validation.** No participant has used the system. Calibration accuracy, correction benefit and cue usefulness for real CVD users are unmeasured (section 10). [section 10; no participant data in the repo, verified by listing]
2. **Circular calibration validation.** The synthetic observers use the same Machado model family as the estimator and corrector; results show model consistency. Only 2 seeds; severity 1.0 never inside the 90% interval; severity-0 observers never return zero (mean 0.17 clean, 0.24 noisy); strong severity biased low by about 0.13 even after the display fix; the display fix was fitted on the same synthetic family (section 4.3). [REPORT.md, reported; phase1/summary.json, verified]
3. **Calibration cannot output normal vision directly** and cannot reliably separate protan from deutan when mild or noisy [REPORT.md, reported; phase1 summary, verified].
4. **Sensitivity and per-channel values do not reach the viewer** corrector or simulation; only type and severity do. [REPORT.md; ManualObserver.tsx; verified/reported]
5. **Red/green lamps are mostly not recoloured.** Hue lock limits lit safety lamps to 15 degrees; the corrector separates them by lightness and chroma and otherwise relies on cue tags. Off or off-screen lamps are never corrected, so the highest-priority lamp can be absent from the pairs the corrector protects (section 5.4). [REPORT.md Lamp trace, reported]
6. **Unresolved pairs remain in every scene.** At severity 1.0 per run: Road 5-10 unresolved of 23-25 key pairs, Industrial 6-10, Railway 9-13, Hospital 2-11; Industrial and Railway key lists are capped at 20 pairs (section 5.4). Counts differ between three records of the same scenes. [phase3/base.json, verified; REPORT.md, reported]
7. **Robust label exists only at severity 1.0.** Below that, colour passes are "unchecked", so statements about robust separation cover only the strongest severity. [CORRECTION_V2.md sec. A; base.json; verified]
8. **On-screen improvement is not demonstrated.** "Improved green/red and vehicle-lamp separation on screen is not demonstrated, and some readings are worse." Model-space gains must not be presented as screen gains [docs/HANDOFF.md, reported]. Panel-D and strength-slider pixel checks were inconclusive (noise floor about 2 of 255 equals the effect).
9. **Lamp assist is unevaluated** (pooled DE00 38.4 -> 39.2; 27 of 60 pairs worse; no human test). [lamp_table.md, verified]
10. **Lighting is not neutral.** Realistic lighting changes corrector inputs (24 of 24 paused runs differ). Default is ON since the look pass; earlier validation ran with it OFF and those results are not guaranteed with it ON. [REPORT.md, reported; prefs.tsx, verified]
11. **Determinism is 18 of 24**, not 24 of 24. [REPORT.md, reported]
12. **Slow GLB loads.** Upload-path load plus analysis took 49-103 s for four shipped scenes; supermarket exceeded 180 s; city_street 35-52 s. Library first opening of real GLBs is slow ("the first time can take a minute; the result is saved"). [phase5/results.json and city_street/results.json, verified; Library.tsx text, verified]
13. **Tag layout.** Cue tags may be shortened, clustered in the corrected panel, or hidden when no space exists; at four panels each panel is narrower, so camera aspect, visible pairs and cue placement differ from the earlier three-panel layout [PROGRESS.md "Phase A+B", reported].
14. **Road is a procedural stand-in** of boxes (no road GLB); its buildings, cars and markings look geometric whatever the lighting. All library GLBs are fictional procedural scenes, not real-world captures; descriptive node names make labelling easier than for arbitrary uploads. [CGVR.md, PROGRESS_F.md, reported]
15. **Labelling is weak without authored labels.** CLIP got 0 of 279 classes on unseen scenes; labeller v1 has not been scored; one wrong cluster representative mislabels its whole cluster (copied labels are not checked) [FREEZE.md, reported]. SceneAct was trained and validated on synthetic data only and is not live.
16. **Priority weights are hand-set**, written by the author who also wrote the activity library; no evaluation on people. [PRIORITY.md, ACTIVITY_KEY.md, verified read]
17. **PAGP.** One machine; the rerun not idle (load 13.1); no memory or power data; speedups are for the kernel only; policy parameters differ per session; M1 versus M4 documentation mismatch not fixed; 10 threads on an 8-core chip; isolation of the live panel is best-effort. [section 9; data.json and env.json, verified]
18. **Documentation inconsistencies found:** Python 3.11.16 (README) vs 3.12.6 (venv); "M4" in native/README.md and HANDOFF.md vs M1 data; "6 efficiency cores" in the PAGP Overview text vs 4 in env.json; the `severity 0 not guarded` defect in FINAL_PROJECT_AUDIT.md was later fixed (Phase A+B), but USER_GUIDE.md still says "the correction engine is not guarded for it" and still lists Airport and Supermarket as library scenes, which are dev-only after the demo cut [USER_GUIDE.md, verified read; Library.tsx, verified].
19. **Single-author, single-run evidence.** Most browser results are one run each on one machine (headless Chromium with Metal). [REPORT.md header, reported]
20. **Frozen components.** Colour correction, priority formula, cue rules and core are frozen by decision; further tuning ends the freeze (FREEZE.md hashes). The freeze limits what can be improved, not what was measured. [FREEZE.md, HANDOFF.md, reported]

## 15. Project timeline and history

Dates come from document headings, saved-file dates in RESULTS.md and file listings; most PROGRESS.md entries carry no date, so their order is the order in the file.

| When | What | Source |
|---|---|---|
| Up to 2026-11-23 | Protocol, perception, synthetic generator, Three.js adapter and server, solver (exact, K1 reference), lighting (SH, CAT16), calibration, app flow, posterior-robust option (negative result), temporal stability, importance and allocator, learned solver (ONNX tier). Saved CSVs dated 2026-11-22 and 2026-11-23 | PROGRESS.md; RESULTS.md [reported] |
| 2026-11-27 | Learned solver trained and exported (`learned.onnx` file dated 27 Nov); results table saved 2026-11-27 15:54 | RESULTS.md [reported]; file listing [verified] |
| After 2026-11-27 and before PAGP, in file order (dates not recorded) | Dynamic simulation (traffic physics), held-out dashboard scene and transfer test (K5, censored), pipeline integrity fixes, stale-colour stabiliser fix, shell redesign, simulation screen, Play mode, CVD correction fixes, observer isolation, safety-lamp priority, gate experiments, shader clipping parity restored (colour-correction component frozen) | PROGRESS.md [reported] |
| 2026-11-29 | PAGP stages 1-3: sequential kernel, OpenMP and NEON, Metal and hybrid; first benchmark sessions (Low Power Mode on) | native/README.md [reported] |
| 2026-11-30 | PAGP study page, live panel, audit fixes and isolation fixes; v1.1 and v1.2 planning (upload, labeller, Explore); core performance change approved; latest checks recorded in HANDOFF | PROGRESS.md; HANDOFF.md [reported] |
| 2026-11-30 to 12-01 | Upload (E1), roles and Explore (E2), crop labeller and evaluation (E3), cue rules written and frozen (2026-12-01), labeller tiers | PROGRESS.md; FREEZE.md [reported] |
| 2026-12-01 | Six environments in one live app (viewer only) | PROGRESS.md [reported] |
| 2026-12-02 | Scenes cut to six plus three awaiting-model cards; correction v2 (frozen) and v2.1 (gate stopped); finalise correction; human-evaluation mode; Kaggle artifact integration; final audit, release validation (696 pytest, 512 vitest); demo cut A+B (backend default `extras.profile_app`, severity-0 guard, fourth panel) and C (hide behind `?dev=1`, archive) | PROGRESS.md; TEST_RESULTS.md; archive/MANIFEST.md [reported] |
| 2026-12-03 | Final validation F1-F7: calibration harness, typed-values chain, Machado/GLSL/Sharma checks, corrector sweep (52 runs), upload slots UI, Realistic lighting setting, lamp assist, city_street example, look pass and speed-ups; PAGP quiet rerun (00:18-00:28) and export (00:29:05) | PROGRESS_F.md; REPORT.md; data.json `generated` [reported/verified] |

**A-to-F stabilisation.** The files describe: A+B (backend default, severity-0 guard, fourth panel), C (hide and archive for the demo), then final validation F1-F7 (calibration accuracy, typed values, CVD correctness, colour in scenes, upload and examples, realistic look, documentation). Phases named "D" and "E" in a series with A, B, C and F: NOT FOUND IN REPO. The letters a to i also name the acceptance checks of `scripts/live_check.py` and the screenshot prefixes in `artifacts/final-validation/` (a: original to experience; b: library; c, d, e, g: road flow; f, h: industrial lamp stepping; i: lamp pair) [docs/CGVR.md; file names; reported/verified].

Recent commits (titles only, from the session context, dates not read): "Complete PAGP integration and isolation validation", "play mode: movement, missions, per-scene actions; handoff doc", "ui-2a: simulation screen", "ui-2b: timeline, environment, effects", "ui-1 + ui-2a: shell and simulation screen" [git log excerpt supplied by the environment, reported]. Git was not run.

## 16. Glossary and references

| Term | Meaning |
|---|---|
| CVD | Colour vision deficiency |
| protan / deutan / tritan | Reduced long-wavelength (red), medium-wavelength (green), short-wavelength (blue) cone sensitivity |
| severity | Strength of the deficiency in the model, 0 (typical) to 1 (strongest) |
| CIEDE2000 (DE00) | Standard colour-difference formula; here kL = kC = kH = 1 |
| Machado 2009 | Physiologically based CVD simulation with matrices per type and severity |
| hue lock | Safety colours may change hue by at most 15 degrees |
| cue | Non-colour tag, shape or text that distinguishes a pair colour cannot |
| robust | Pair separated by colour and confirmed by a second simulation model (severity 1.0 only) |
| cue-assisted | Pair not separated by colour but both objects carry a cue tag |
| unresolved | Neither colour change nor cue could separate the pair under the rules |
| floor | Minimum priority of a safety-critical object (0.6 warning, 0.8 critical); 0 for normal |
| activity | Task chosen by the user that sets object relevance (A) |
| observer | The colour-vision model (type, severity) used to simulate and correct |
| key pair | A confusable object pair in view selected for correction |
| PAGP | Parallel algorithms and processing: the kernel benchmark study |
| NEON / OpenMP / Metal / hybrid | ARM SIMD, multicore threads, Apple GPU, CPU+GPU split |

References. Only works named in the repository files read, or certain to exist; details (volume, pages) are marked "verify citation".
- Machado, G. M., Oliveira, M. M., Fernandes, L. A. F. (2009). A physiologically-based model for simulation of color vision deficiency. IEEE Trans. Visualization and Computer Graphics. Named in `viewer/src/cvd.ts`, CORRECTION_V2.md. Verify citation (volume, pages).
- Viénot, F., Brettel, H., Mollon, J. D. (1999). Digital video colourmaps for checking the legibility of displays by dichromats. Color Research & Application. Named as "Vienot 1999" in CORRECTION_V2.md. Verify citation.
- Brettel, H., Viénot, F., Mollon, J. D. (1997). Computerized simulation of color appearance for dichromats. JOSA A. Named as "Brettel 1997". Verify citation.
- Sharma, G., Wu, W., Dalal, E. N. (2005). The CIEDE2000 color-difference formula: implementation notes, supplementary test data, and mathematical observations. Color Research & Application. Named as "Sharma/Wu/Dalal" in REPORT.md. Verify citation.
- Watson, A. B. (2017). QUEST+: a general multidimensional Bayesian adaptive psychometric method. Journal of Vision. The code says "QUEST+ style" (calibration/bayes.py). Verify citation.
- Radford, A. et al. (2021). Learning transferable visual models from natural language supervision (CLIP). Model used: `Xenova/clip-vit-base-patch32` (prompts.json). Verify citation.
- Sentence-transformers `all-MiniLM-L6-v2` (Reimers and Gurevych 2019; Wang et al. 2020 for MiniLM). Named in AI_PIPELINE.md. Verify citation.
- CAT16 chromatic adaptation (Li et al. 2017, CIECAM16 work). Named in native/README.md. Verify citation.
- DaltonLens reference implementation (`libDaltonLens.c`), named as the source of cross-check constants in CORRECTION_V2.md. Verify source.

## 17. Gaps to fill

| # | Item | What would settle it |
|---|---|---|
| 1 | Any human result: calibration accuracy, correction effect, cue usefulness (NOT FOUND IN REPO) | Run `#/study` with participants after ethics approval; calibration with real people |
| 2 | Ethics approval record (NOT FOUND IN REPO) | The institution's approval document |
| 4 | Road real GLB (stand-in only) | Add `viewer/public/scenes/road.glb` |
| 5 | M4 vs M1 wording in `native/README.md` (lines 91, 283) and `docs/HANDOFF.md`; "6 efficiency cores" text in PAGP Overview | Edit the text to match `env.json` (M1, 4P + 4E); note which sessions used which machine |
| 6 | PAGP quiet rerun not idle (load 13.1) [verified] | Rerun on an idle machine with Low Power Mode off, record `after.busiest` |
| 7 | PAGP 10 threads on 8 cores | Repeat with 8 threads as the maximum, compare |
| 8 | Old repeat-check result 20261129-181442 not in repo | Restore the folder or drop the 1.14-1.79x figure |
| 9 | PAGP memory, power, utilisation, Metal-unavailable fallback | New measurements |
| 10 | Python version: README 3.11.16 vs venv 3.12.6; Node 22.21.1 vs local v26.13.1 | Update README or pin versions; add a Python lock file |
| 11 | Python lock file (NOT FOUND IN REPO) | `pip freeze` into a lock file |
| 12 | Test counts re-verified in this document (none) [unverified] | Run `pytest -q`, `npx vitest run`, `npx tsc --noEmit` and record the totals with the date |
| 13 | Latest full pytest count after the F-phase changes (only 16 tests rerun) | Full pytest run |
| 14 | `scripts/f_look_stability.py` PASS line (not stored); `look/fps_after.log` is an error log; hospital 37 fps result file (NOT FOUND IN REPO) | Rerun with servers up and store the output |
| 15 | Meaning of the `worsened` field in `phase3/base.json` (values up to 406) [unverified] | Read `scripts/f_phase3c.py`, document the unit |
| 16 | Three disagreeing unresolved-pair records per scene | Fixed-view reruns with the world paused; one canonical table |
| 17 | 24 of 24 determinism not reached (18/24) | Fixed-step simulation clock and repeat |
| 18 | Strength slider mechanism and its effect (pixel checks inconclusive) | Read `engine.ts` strength handling; a deterministic measurement |
| 19 | Supermarket upload analysis timeout (>180 s) [unverified cause] | Profile the analysis for that scene |
| 20 | Scenes 11-13 and the CLIP 0/279 result (scenes outside the repo) | Provide the scenes and rerun `scripts/frozen_score.py` |
| 21 | SceneAct accuracy on real scenes; live inference | Port the feature builder, cache MiniLM, rerun the notebook (AI_PIPELINE.md steps) |
| 22 | `run.log` vs `run_metadata.json` mismatch for CLIP evidence in the Kaggle export | Rerun the patched notebook on Kaggle |
| 23 | Labeller v1 accuracy (not scored) | Score on unseen held-out scenes |
| 24 | Priority weight validity | Evaluate with participants or an independent key |
| 25 | Other courses besides CGVR and PAGP (NOT FOUND IN REPO) | State them if any |
| 26 | Phases "D" and "E" of the A-to-F series (NOT FOUND IN REPO) | Add the phase names to PROGRESS.md |
| 27 | Dates of most PROGRESS.md entries and git commit dates | `git log --date=iso` (not run here) |
| 28 | K2 posteriors are synthetic, K5 black-box missing, dashboard transfer censored | Real calibration posteriors; implement black-box front end |
| 29 | Lamp assist benefit | Human test; temporal metric |
| 30 | Whether a wider hue window helps lamp pairs [unverified] | Controlled comparison with a 25-30 degree window (would end the freeze) |
| 31 | Upload `labels.json` `role` handling documented in USER_GUIDE | Update USER_GUIDE after F-phase fix |
| 32 | Tritan Machado approximation | Compare against Brettel at tritan (cross-check exists at severity 1.0 only) |
| 33 | REPORT.md Phase 7 says `#/sim/road` was opened and screenshotted, but the image shows "unknown scene road"; `#/sim` ids are toy, traffic, dashboard [verified] | Rerun the page check with `#/sim/traffic` and keep the screenshot |
