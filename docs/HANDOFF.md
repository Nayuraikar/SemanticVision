# SemanticVision handoff

History and per-phase API notes: `docs/PROGRESS.md`. Setup and running the app: root `README.md`.

## Two components, kept separate

| | Colour correction (the application) | PAGP study |
|---|---|---|
| State | **FROZEN**: no further gate, solver or shader tuning | kernel stages 1 to 3, study page, live panel and its fix stages 1 to 3, isolation fix done |
| Code | `core/`, `calibration/`, `learning/`, `protocol/`, `adapters/`, viewer simulation | `native/`, `bench/pagp_*.py`, `viewer/src/pagp/` |
| Run | `scripts/start.sh` starts solver server + viewer | also starts `bench.pagp_live`; **PAGP** button in a scene |
| Connection | does not call PAGP | gets copies of viewer frames in its own process; calls unmodified Python colour code and solver to build and check workloads |

## Latest checks (2026-11-30, M4 MacBook Air)
`bench.pagp_report tests` (`bench/results/pagp_tests/20261130-004031/`): full Python 649 passed, 2 skipped, 1 expected
failure; of these PAGP 386 passed, 1 skipped; vitest 201 passed. `tsc` and `vite build` pass (chunk-size warning).
Headless Chrome with the real services: stage 1 19/19, stage 2 18/18, **stage 3 incomplete** (9 checks passed, then a
missing checkbox; cause not confirmed; see `docs/PAGP_DEMO.md`). A/B/C unchanged, also against the pre-fix capture.
Temporary scripts (not in the repository): hang/kill/restart/override 9/9, override before sending 8/8. Browser
outputs are not kept. No benchmark session was run (browser checks make short live runs; nothing is saved).

## Live panel limits
Isolation is **best-effort, not guaranteed**, also with one tab and no override: a dropped `/correct`, an unanswered
check before sending, a late request, the ungated system commands of `/status` or leftover processes can still
overlap. A reload, another tab or client, or an override can too. The full list and the controlled-demo conditions are
in `docs/PAGP_DEMO.md`; closing them needs server-side coordination, which is not approved. Live times are one-round
spot checks taken while the 3D view draws. Calibrated-profile observers, Safari, Firefox, native dropdown menus and
Play-mode runs are not browser-tested.

## Colour correction: what to know before quoting it
Its limits are recorded in the PROGRESS.md entry "shader clipping parity RESTORED ... COMPONENT FROZEN": the restored
shader clamp is a display-correctness fix; improved green/red and vehicle-lamp separation **on screen** is not
demonstrated, and some readings are worse. Do not present model-space gains as screen gains.

## PAGP: where things are
- `docs/PAGP_DEMO.md`: demo script, methodology, reproduction, limitations.
- `native/README.md`: kernel, file formats, backends, tolerances, full benchmark write-up.
- Live panel: `viewer/src/pagp/{LivePanel,Recorded,RunStatus}.tsx`, `frames.ts` (identity, staleness), `runner.ts`,
  `memory.ts`, `gate.ts` and `settle.ts` (when corrections are held and released), `liveClient.ts`;
  wiring in `App.tsx`; service `bench/pagp_live.py`; tests `viewer/src/pagp/live.test.tsx`, `tests/test_pagp_live.py`.
- Study page: `viewer/src/pagp/` (`data.ts` selectors and derived values, `charts.tsx`, one file per tab group),
  tests `viewer/src/pagp/pagp.test.tsx` and `tests/test_pagp_dashboard.py`.
- Data: `bench/pagp_report.py export` -> `viewer/public/pagp/data.json` (git-ignored).
- Results under `bench/results/` are **git-ignored**: copy them separately to move or archive them.

## Things that will bite
- `exportSnapshot` drains scene events: never call it a second time for PAGP; copy the solver's snapshot.
- Never put a timeout abort on `/describe` or `/run`, or release the gate on elapsed time: see `pagp/settle.ts`.
- The run and the solver gate are page-wide singletons (`pagp/runner.ts`), not panel or screen state; keep them so.
- Raise `API_VERSION` (service and `liveClient.ts`) when the service reply changes, and restart the service.
- The solver stops at a time budget: keep any PAGP work behind `SolverGate`.
- All PAGP timings are provisional: Low Power Mode was on in every saved session and repeat check. The benchmark
  sessions ran on battery; the second repeat check ran on AC power. Identical settings varied up to about 2x.
- `bench.pagp_cpu` overwrites `bench/results/pagp_cpu/`; copy it first. GPU runs use new timestamped folders.
- A test forbids the word of the held-out scene "dashboard" anywhere in `bench/`, `core/`, `learning/` and
  `calibration/` text files: that is why the exporter is `bench/pagp_report.py`.
- Setting descriptions in the page come from the current benchmark scripts; old sessions do not record them.
- Do not change `native/tolerances.py` or build with fast math.
- `viewer/index.html` styles `#root` dark inline; the study page overrides it in `pagp.css`.

## Open work
Rerun benchmarks on AC power with Low Power Mode off; explain the run-to-run variation; parallel CPU fallback;
utilisation and power measurements; SPEC section 9 quality-at-equal-budget. Having the live solver USE a PAGP backend is
not approved and not started.
