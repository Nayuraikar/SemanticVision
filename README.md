# SemanticVision

Observer-conditioned, lighting-aware colour correction for dynamic 3D scenes.
Accessibility research tool, not a diagnostic tool.

## Prerequisites

- Python 3.11 and Node.js (last tested with Python 3.11.16 and Node 22.21.1; the browser check scripts need Node 22+).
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

## Run the app (two terminals, from the repo root)

One command (correction server on :8000 plus viewer on :5173):

    scripts/start.sh

Or two terminals. Terminal 1 (**not** `core.server:app`: it cannot save typed observers):

    source .venv/bin/activate
    uvicorn extras.profile_app:app --port 8000

Terminal 2:

    cd viewer && npm run dev

Open the URL Vite prints (http://localhost:5173).
Dev tools (study, integration, eval-labeller, guided, Play mode, Explore diagnostics, extra scene cards, v1/old
correction paths) are hidden by default. One switch turns them all on: open the app once with `?dev=1`
(remembered; `?dev=0` turns it off) or start the viewer with `VITE_DEV_TOOLS=1`. See `viewer/src/devTools.ts`.
Flow: Welcome -> calibrate or pick a preset observer -> pick a scene -> four-panel view (A original, B simulated CVD, C corrected as seen, D corrected without simulation).

## PAGP performance study (optional)

A parallel-computing study of the colour-difference kernel (sequential C++, ARM NEON, OpenMP, Metal, hybrid). The
correction solver does not use this kernel. The viewer's **PAGP** panel runs it on copies of live frames through a
separate local service. With the correction server from Terminal 1 running:

    make -C native                                # build the kernel
    .venv/bin/python -m bench.pagp_report demo    # export saved results, start the PAGP service (:8010) and the viewer

If the viewer is already running, start only `.venv/bin/python -m bench.pagp_live`. Open a scene and press **PAGP**
(or the P key). Benchmark results are git-ignored, so a fresh clone shows no recorded numbers until you run the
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
