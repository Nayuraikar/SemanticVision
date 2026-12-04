# Test results 2026-12-02 (Apple M1 MacBook Air, 8 GB, macOS 27.2.1; disk 0.3-2.3 GB free, fluctuating)

| Command | Result |
|---|---|
| `viewer: npx tsc --noEmit` | PASS |
| `viewer: npx vitest run` | PASS 512 passed, 5 skipped (63 files; 4 skipped) |
| `viewer: npm run build` | PASS (7.3 s; chunk > 500 kB warning only) |
| `pytest tests --ignore=tests/test_pagp_live.py` | PASS 696 passed, 2 skipped, 1 xfailed, 336 s |
| `pytest tests/test_pagp_live.py` | PASS 33 |
| `python -m native.verify` | PASS 294 runs (CPU bit-identical; GPU/hybrid dE00 <= ~2.5e-11 vs seq) |
| AI checkpoint load (`tests/test_sceneact_load.py`, `test_clip_compat.py`) | in the pytest run above (PASS) |
| `scripts/live_check.py --only b cdeg fh items i controls` | cdeg, fh, items, i, controls PASS; `b` failed on two stale assertions (expected a stand-in badge/preview on real-GLB cards), assertions corrected (`live_check.py`), rerun PASS |
| earlier this session: `live_check.py --only a previews shots` | PASS |
| `scripts/final_validation.py priority` (6 scenes, 28 activity runs) | ran, 0 console errors, 10,676 object-activity samples: formula mismatches 0, P < F 0; table `artifacts/final-validation/priority/PRIORITY_TABLE.md` |
| `scripts/final_validation.py cvd` (road, industrial × 9 observers) | ran, 0 console errors; `docs/CVD_CORRECTION.md` |
| `scripts/final_pages.py` (#/pagp, #/integration, #/study, #/study/results, #/welcome + study walk) | ran, 0 console/page errors, 0 HTTP >= 400 |
| Backend startup | uvicorn :8000 serving `/profiles`, `/correct` during all browser runs |
| `python -m bench.pagp_gpu` quiet rerun | **BLOCKED** (disk; see PAGP.md) |
| Live SceneAct inference | **BLOCKED** (weights + feature builder; see AI_PIPELINE.md) |
| Road real GLB | **BLOCKED** (none exists) |

## Priority engine (browser, real GLBs, protan 1.0)
Activity chip click → `rankedFor` recompute → ranking, tags, UI. Per activity: A, T, S, V, F, P, rank for every object in `priority/runtime_protan1.0.json`; table `PRIORITY_TABLE.md` lists top-3 per activity. Results:
- A is activity dependent: objects whose A differs between activities: road 108/112, airport 260/260, supermarket 477/485, industrial 436/436, hospital 439/451 (railway in table).
- Top-12 overlap between different activities is 0-5 of 12 in airport, supermarket, industrial (except pairs explained below), so rankings are task-dependent.
- Floors: industrial "Inspect a fault" and "Free explore" top-12 are all F = 0.80 (lit red annunciators, critical floor) and hospital alarm lamps 0.80/0.60; road/railway movers 0.60. With floors binding, the top scores are identical by design (PRIORITY.md); ordering below the floor still follows A. Industrial Inspect/Free overlap 12/12 for that reason; Airport Board-a-flight vs Free explore 12/12 because the same green lamps are A=1 vs 0.5 (uniform scaling).
- UI top-1 id equals engine top-1 id in every activity run (28/28). Solver tag count after each activity is non-zero (12; supermarket and railway "Free explore" 5). Not verified: pixel-level equality of every displayed score (<= 0.005 timing skew was seen in the earlier stand-in run).
- Examples: Industrial "Monitor machinery" top = `valve_10_indicator_green` (A 1.00, S 0.94, P 0.588); "Operate equipment" top = `valve_17_handle_red` (interactive, P 0.555); Railway "Navigate the station" top = `mezz_sign_b_badge_line_13_teal` (wayfinding, P 0.526); "Board a train" top = `platform_edge_lamp_west_01`.
- Oddity (not changed, mapping is frozen content): Supermarket "Find a product" top-3 are `category_band_*_bakery_brown` objects with role `structure_decor` at A = 1.0 (matched by name keyword "category").

## Human study (browser, pilot, deleted afterwards)
Scripted walk in headless Chromium: intro → consent → details (category protan; pilot default ON) → scene preparation (~minutes, 4 scenes) → practice intro → 2 practice trials → review → main: 4 answered (1 skipped via "I can't tell", 3 option + confidence 3) → Stop → keep → results page showed 1 participant, 4 trials → CSV export downloaded (`pages/export_participants.csv`: pilot=true, condition order uncorrected,corrected, bank hash, seed) → "Delete all local data" → page shows 0 participants / "No participant data stored". The 4 trials came from the road scene; prompts seen: pedestrian, GREEN light, warns of danger ×3 (targets not compared), traffic signal vs bark (2 options). Scripted answers are not data; nothing was kept. Not tested in browser: corrected-condition rendering through Stage.tsx per scene beyond the first block, JSON export, other three scenes' questions (railway/industrial/supermarket banks were built during preparation but not inspected), CVD-participant native rendering. Needs real participants + ethics approval for any accuracy claim: **no accuracy result exists**.

## Browser evidence
`artifacts/final-validation/`: 57 screenshots from the earlier session plus `priority/*.png` (28), `cvd/*.png` (18), `pages/*.png`, `*_run.log`, raw JSON. Only `net::ERR_ABORTED` (navigation-cancelled `/profiles`, GLB, data.json fetches) appeared; no failed (4xx/5xx) requests, console errors, React/page errors. The first attempt of two scripts failed on the observer gate (stored observer present; script fixed to set it explicitly via `#/observer`), and one early priority run failed once on gate timing: scripting issues, not app errors.
