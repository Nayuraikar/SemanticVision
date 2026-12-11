# SemanticVision

Observer-conditioned, lighting-aware colour correction for dynamic 3D scenes.
Accessibility research tool, not a diagnostic tool.

## Prerequisites

- Python and Node.js. The app was last tested with Python 3.11.16 and Node 22.21.1 (the browser check scripts need Node 22+). The evaluation in `eval_v2/` was run in a `.venv` with Python 3.12.6 and the versions pinned in `eval_v2/requirements.lock`; this machine's Node is v26.13.1 (`viewer/package.json` has no `engines` field, `scripts/start.sh` pins nothing). Root `requirements.txt` is unpinned.
- `core/allocator/learned.onnx` is **git-ignored**. Copy the exact file from an existing checkout. Without it the
  allocator uses a stand-in tier, and the frozen-core hash tests (`tests/test_core_hash.py`, and one test in
  `tests/test_pagp_live.py`) do not match. The hash is of the exact bytes, so do not expect a retrained model to pass.
- PAGP only: an Apple Silicon Mac, Xcode Command Line Tools (`/usr/bin/clang++`; Metal needs the macOS 15 SDK or
  later) and Homebrew `libomp` (`brew install libomp`). Tested on one M1 machine (MacBook Air, 8 GB). The correction app does not need
  these. Some PAGP tests build the native kernel, so the full `pytest -q` is expected to fail without the toolchain
  (not tried on another system).

## Setup

    git clone https://github.com/Nayuraikar/SemanticVision.git
    cd SemanticVision
    python3 -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    cd viewer && npm install && cd ..

## Run the app (from the repo root)

One command starts the correction server (:8000), live PAGP service (:8010), and viewer (:5173):

    scripts/start.sh

Or start three terminals. Terminal 1 (**not** `core.server:app`: it cannot save typed observers):

    source .venv/bin/activate
    uvicorn extras.profile_app:app --port 8000

Terminal 2:

    .venv/bin/python -m bench.pagp_live --port 8010

Terminal 3:
    cd viewer && npm run dev

Open the URL Vite prints (http://localhost:5173).
Dev tools (study, integration, eval-labeller, guided, Play mode, Explore diagnostics, extra scene cards, v1/old
correction paths) are hidden by default. One switch turns them all on: open the app once with `?dev=1`
(remembered; `?dev=0` turns it off) or start the viewer with `VITE_DEV_TOOLS=1`. See `viewer/src/devTools.ts`.
Flow: Welcome -> calibrate or pick a preset observer -> pick a scene -> four-panel view (A original, B simulated CVD, C corrected as seen, D corrected without simulation).

## PAGP performance study

A parallel-computing study of the colour-difference kernel (sequential C++, ARM NEON, OpenMP, Metal, hybrid). The
correction solver does not use this kernel. The viewer's **PAGP** panel runs it on copies of live frames through a
separate local service, started automatically by `scripts/start.sh`. The native kernel builds when the service starts;
its status reports exactly which backends are available on this machine. To start the service separately:

    make -C native                                # build the kernel
    .venv/bin/python -m bench.pagp_live --port 8010

In `#/sim`, open **PAGP**; in
`#/explore`, proceed to **Experience** and open **PAGP live performance** (or press P). Benchmark results are
git-ignored, so a fresh clone shows no recorded numbers until you run the
benchmarks. Steps, isolation rules and limitations: `docs/PAGP_DEMO.md`; kernel and benchmarks: `native/README.md`.

## Tests

    source .venv/bin/activate && pytest -q
    cd viewer && npm test && npm run build

## Benchmarks (results go to bench/results/)

    python -m bench run --config solver_compare --seed 0
    python -m bench run --config calibration_recovery --seed 0
    python -m bench.ablation
    python -m bench.metric_report

Configs live in bench/configs/.

## Where things are

- docs/SPEC.md: project spec
- docs/PROGRESS.md: what is done, APIs, known gaps (read this first)
- CLAUDE.md: rules for Claude Code (never runs git, terse, tests required)
- docs/HANDOFF.md: current state of both components; docs/PAGP_DEMO.md and native/README.md: PAGP
- core/ (perception, lighting, solver, server), calibration/, learning/, adapters/, native/, viewer/, bench/, tests/

## Status

"Implemented" means built and tested, not that a research claim holds. Results, including negative ones (for example
posterior-robust correction did not beat point-estimate correction), and known gaps are in `docs/PROGRESS.md`.

- **Implemented:** protocol, perception, synthetic generator and replay, Three.js adapter and viewer, solver, lighting
  model, calibration, app flow with Watch and Play modes, posterior-robust option, temporal stability, importance and
  budgeted allocation, learned solver, traffic physics scene and a held-out second scene.
- **PAGP:** kernel (five backends), benchmarks, report page and live panel. All timings are provisional.
- **Colour-correction component:** frozen. On-screen improvement for green/red and vehicle-lamp separation is not
  demonstrated (`docs/HANDOFF.md`).
- **Not implemented:** black-box and self-labelling perception (`blackbox/` is empty), so there is no white-box versus
  black-box comparison.
- **No record of completion:** the full evaluation and write-up (SPEC build plan, phase 12).

## Evaluation

CGVR research chapter and experiment-by-experiment evidence: [docs/CGVR_RESEARCH.md](docs/CGVR_RESEARCH.md). The focused publication comparison and references are indexed in [paper/CGVR](paper/CGVR/README.md); the existing [docs/CGVR.md](docs/CGVR.md) remains the scene-library validation report.

The Enhanced two-tier colour corrector was evaluated in simulation only: image metrics, CVD simulation under three observer models, and model-observer tasks on real and synthetic scenes. **There was no human study**, and nothing here shows a benefit to people with colour-vision deficiency. Track A (frozen hypotheses H1-H8) and Track B (new development methods, hypotheses T1-T10) are reported separately. Start with [eval_v2/README.md](eval_v2/README.md); all numbers, with the CSV each comes from, are in [docs/RESULTS_FULL.md](docs/RESULTS_FULL.md). The original evaluation is described in [eval/README.md](eval/README.md); a docs index is in [docs/INDEX.md](docs/INDEX.md).

## Repository map

Described from the folder contents; nothing was run to write this table.

| Folder | Holds |
|---|---|
| [core/](core/) | Python correction core: perception, lighting, solver, allocator, gate, stabiliser, server. No engine imports. |
| [protocol/](protocol/) | Snapshot/override data models, JSON schemas, TypeScript generation. |
| [calibration/](calibration/) | Observer calibration (Bayesian model, stimuli, session). |
| [learning/](learning/) | Learned allocator/perception: data, training, export; Kaggle training script. |
| [native/](native/) | PAGP native kernel (C++, NEON, OpenMP, Metal), harness and verification ([README](native/README.md)). |
| [viewer/](viewer/) | Vite + React + Three.js app (source in `viewer/src`). |
| [adapters/](adapters/) | Engine adapters: `synthetic/`, `threejs/`, `unity/` (unity contents unverified). |
| [scripts/](scripts/) | `start.sh` (server + viewer) and many validation, diagnosis and report scripts. |
| [examples/](examples/) | Scene packages (`scene.glb`, labels, manifest): `test`, `city_street`, generated `gen_g01..gen_g15`, `_template`. |
| [eval/](eval/) | Original (Track A, frozen) evaluation: code, results, captures ([README](eval/README.md)). |
| [eval_v2/](eval_v2/) | Extended evaluation: Track A on more scenes, Track B methods, baselines, statistics ([README](eval_v2/README.md)). |
| [docs/](docs/) | Specs, frozen rules, evaluation and results documents ([INDEX](docs/INDEX.md)). |
| [bench/](bench/) | Benchmarks, reports and plots for the solver, allocator and PAGP (`bench/results/` is git-ignored). |
| [extras/](extras/) | `profile_app.py` (the server `scripts/start.sh` runs), exploration code, saved result files, CLIP check cache (git-ignored). |
| [archive/](archive/) | Files moved out for the demo cut, nothing deleted ([MANIFEST](archive/MANIFEST.md)). |
| [artifacts/](artifacts/) | Screenshots and logs from validation runs (`final-validation/`). |
| [tests/](tests/) | pytest suite and fixtures for the Python side. |
| [blackbox/](blackbox/) | Empty placeholder (no black-box perception implemented). |
| [kaggle/](kaggle/) | Kaggle notebook and exported outputs zip (contents unverified). |

## Setup and run

- Python: 3.11 originally; the evaluation environment is Python 3.12.6 (`eval_v2/requirements.lock`). Node: 22.21.1 originally, v26.13.1 on the evaluation machine. Mismatch with the old README: it named only 3.11 and 22.21.1.
- `scripts/start.sh` runs `extras.profile_app:app` on :8000 and the viewer (`npm run dev`) on :5173; it refuses to start if :8000 is in use and needs `.venv`.
- Open a scene: open http://localhost:5173, add `?dev=1` once for dev tools (the Vite port is the default; use the URL Vite prints), then Welcome, choose an observer, pick a scene. The evaluation captured scenes with the simulation paused (`?dev=1`, `__svPause`).

## Reproducing results

    .venv/bin/pip install -r eval_v2/requirements.lock
    bash eval_v2/run_all.sh        # Track B pipeline: hash check, scenes, scoring, tables, figures
    bash eval/run_all.sh           # Track A pipeline (--capture needs the servers)

Needs the `.venv`, the stored captures, and (for captures only) `scripts/start.sh` plus Playwright browsers. The raw capture images and arrays (`*.png`, `*.npy` under `eval/data` and `eval_v2/data`) are git-ignored; the capture `*.json` sidecars, the per-cell result rows (`eval_v2/results/rows`, `eval/results/cells`) and all CSVs, figures and tables are not ignored (checked against `.gitignore`). A clone therefore reproduces the tables, figures and `docs/RESULTS_FULL.md` from stored rows and CSVs (`eval_v2/report.py`, `eval_v2/figs.py`); re-scoring from images needs the raw captures, which are not in the repository. Re-running the TEST step is blocked by `eval_v2/results/TEST_RUN_DONE`. Whether a clean clone reproduces every number was not tested.

## Frozen items

- `eval/PREREG_FROZEN.md` (hash in `eval/PREREG_FROZEN.sha256`) and `eval_v2/PREREG_V2_FROZEN.md` (hash in `eval_v2/PREREG_V2_FROZEN.sha256`). Verify from the repo root:

        shasum -a 256 -c eval/PREREG_FROZEN.sha256
        shasum -a 256 -c eval_v2/PREREG_V2_FROZEN.sha256

- Also frozen by project rule: `docs/FREEZE.md`, `docs/PRIORITY.md`, `docs/CORRECTION*.md`.

## Known gaps

Illuminant re-renders not run; leave-one-scene-out cross-validation not run; supplied01 not implemented (needs the paper); B5, B8 and cue augmentation not run; shipped-settings run not done; lamp-state task 2 and temporal stability not run; citations and the Vienot constants unverified; the performance run was not fully idle. Details: `docs/RESULTS_FULL.md` section 10.

## Claims and non-claims

Claims: simulated model-space, image-metric and model-observer results under the stated scenes and observers. Non-claims (from `docs/RESULTS_FULL.md`): no human study; simulation and model-observer proxies only; Enhanced and Track B methods are not shown to help real people; synthetic scenes are synthetic; M1 shares the corrector's simulator; Track B methods are offline Python, not shipped in the app.
