# Component: server (`core/server.py`)

## Purpose
FastAPI service. `/correct`: Snapshot -> Overrides (real solver, signature-cached); `/observers`; dev-only `/gt` ground-truth sink (`core/server.py:1`).

## Inputs and outputs
- Request: protocol `Snapshot` (pydantic, `protocol/models`); response `Overrides`. Observer table via `observer_table()` (`server.py:56`), solver observers via `solver_observers` (`:60`).
- `signature(snap, extra)` computes a cache key; colours rounded to 3 decimals (`server.py:68`; `SAME_RGB = 1e-3` in the stabiliser).
- `Corrector(resolve_every=0, max_cache=64, robust="point", allocate=True, ...)` with `__call__(snap, observer, posterior)` (`server.py:155-209`); `StabSessions` (`:240`).
- Image buffers for `/gt`: `BUFFERS = {"instance": 4, "class": 4, "state": 4, "color": 4}` bytes/pixel; `MAX_PIXELS = 4096*4096` (`server.py:35-37`).

## Algorithm as implemented
Snapshot -> `Scene.from_snapshot` -> `solve()` (`server.py:96`) with live config `LIVE_CFG = dict(retries=1, grid=3, sweeps=1, max_iter=20)` (`:49`), optional robust mode over `POSTERIOR_M = 6` posterior samples ("latency scales ~M", `:79-80`; `ROBUST_MODES = ("point", "cvar", "worst")`), allocator on by default, product gate at the API only (`solver.md`). Cue parameters `CUE_PARAMS` (`:50`). CORS origins `DEV_ORIGINS` = localhost:5173, 127.0.0.1:5173 (`:33`).

## Key parameters
| name | value | file:line |
|---|---|---|
| LIVE_CFG | retries 1, grid 3, sweeps 1, max_iter 20 | `core/server.py:49` |
| POSTERIOR_M | 6 | `core/server.py:79-80` |
| max_cache | 64 | `core/server.py:159` |
| MAX_PIXELS | 16 777 216 | `core/server.py:35` |

## Complexity / runtime (recorded; EXPLORATORY; FE row 9; `docs/final_eval/data/server_latency.csv`)
Real HTTP to `core.server:app` (`docs/final_eval/data/server_latency.csv`). 4 objects: p50/p95 7.594/9.443 ms cold sequential, 3.997/4.816 ms warm sequential. 100 objects: 79.015/114.435 ms cold sequential (12.655 req/s), 60.100/96.324 ms warm sequential (14.935 req/s); with 4 clients 13.193 req/s, with 8 clients 13.103 req/s (p95 903.025 ms): effectively serial.

## Tests
`tests/test_server.py` (8 test functions), `tests/test_protocol.py` (12), `tests/test_profiles_list.py` (1), `tests/test_core_hash.py` (core hash freeze). Definition counts at build time.

## Known limitations
Effectively serial under concurrent load; latency measured on the M1 laptop with the load caveat of FE header (bench tail still running).

## Results in the paper that depend on it
Server latency figure and table in `10_results_system_rendering.md`; figure `figures/10_server_correct_latency_final_eval.png`.
