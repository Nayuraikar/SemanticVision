# 02 System overview

Source: FM section 2 (`docs/final_eval_v4/FINAL_MASTER.md`), `docs/ARCHITECTURE.md` (via FM), `README.md`, FE header (`docs/final_eval/FINAL_EVAL_REPORT.md`), directory listing of the repository at build time. Per-component detail: `03_components/`.

## Stack (FM section 2; FE header)
Python (app tested 3.11.16; eval `.venv` 3.12.6), FastAPI/uvicorn core server on :8000 (via `extras.profile_app`), Node (app tested 22.21.1; evaluation machine 26.13.1), Vite + React + Three.js viewer on :5173, pydantic protocol + JSON schemas, C++17 / ARM NEON / OpenMP / Metal native kernel, ONNX learned allocator tier (`core/allocator/learned.onnx`, git-ignored), colour-science, pytest, vitest, Playwright `chromium_headless_shell-1254` (D3 in `docs/final_eval_v3/DEVIATIONS.md`; Playwright wanted 1255). Hardware for all timings: one MacBook Air M1, 4 performance + 4 efficiency cores, 8 GB, fanless (PR section 5).

## Components
| component | where | role / status |
|---|---|---|
| Protocol | `protocol/` | snapshot/override schemas v1.0 |
| Core solver server | `core/` (hash-frozen, `tests/test_core_hash.py`) | `/correct`: palette solve (coordinate descent; DE reference), gate, allocator |
| Perception | `core/perception/` | Machado/Viénot/Brettel simulators, CIEDE2000, CAM16-UCS, CAT16 |
| Lighting | `core/lighting/` | SH-L2 irradiance, CAT16, shadow state |
| Calibration | `calibration/` | EIG probing for observer profile |
| Stabiliser | `core/stabiliser/` | flicker control: EMA, hysteresis, slew, event-driven, combined |
| Allocator + learned tier | `core/allocator/` | greedy/DP/Lagrangian MCKP, bandit, ONNX tier |
| Corrections v2/v2.1 (Standard, Enhanced) | `viewer/src/live/paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts` | shipped app corrections |
| B1 variant | `viewer/src/live/paletteCorrectorB1.ts`, `eval_v2/methods/b1.py` | object-level constrained search with Tier-1 lock |
| Integrity guard | `viewer/src/live/b1Protection.ts` (`INTEGRITY_DE = 6`, line 12) | refuses/rolls back wrong renders |
| PAGP | `native/`, `bench/pagp_*.py`, `viewer/src/pagp/` | CIEDE2000 kernel benchmark; not called by the live solver |
| SceneAct (AI) | `kaggle/`, `extras/sceneact` | offline; live inference blocked (ARCHITECTURE.md) |
| Study framework | `viewer/src/study`, `docs/STUDY_PROTOCOL.md` | no participants run |
| Evaluation | `eval/` (v1 Track A), `eval_v2/` (Track B), `docs/final_eval*/` | simulated-observer harness |

## Data flow (evaluation path, from the code)
1. A scene (GLB with `labels.json`) is opened by the viewer; the capture driver (`eval/capture.py`, `eval/pwlib.py`) renders six orbit views and saves `A.png`, `D.png` and `ids.npy` per view (A = original, D = corrected-by-app; ids = per-pixel object id).
2. Offline loaders (`eval/objects.py` Cell, `eval_v2/metrics2.py` View) compute per-object median colours and confusable pairs from A and ids.
3. Offline methods (B1, B3, B6, baselines) output one colour per object; the scorer (`eval_v2/metrics2.py:cell_scores`) computes R, Kendall, SSIM, Tier-1 and naturalness counts.
4. Analysis scripts (`docs/final_eval_v3/v3_2/code/lib32.py` and per-campaign `analysis_*.py`) aggregate with a scene-cluster bootstrap.
The id-buffer orientation bug (D27) sits between steps 1 and 2: see `06_id_buffer_correction.md`.

## Who built what
NOT RECORDED in any file read (FM section 2). Equal authorship is assumed; this package attributes nothing to individuals. Authors: to be completed.
