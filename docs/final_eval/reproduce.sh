#!/usr/bin/env bash
# Every command used in the 2026-12-05 final evaluation (run from the repo root, M1 Mac). Logs -> docs/final_eval/logs, data -> docs/final_eval/data.
# NOT included on purpose: eval_v2/final.py test (blocked by eval_v2/results/TEST_RUN_DONE), eval_v2/report.py (overwrites docs/RESULTS_FULL.md), eval_v2/illum.py (writes eval_v2/data, uses TEST scene g12).
set -u; cd "$(dirname "$0")/../.."; L=docs/final_eval/logs; D=docs/final_eval/data; PY=.venv/bin/python
export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers PYTHONHASHSEED=0
# Stage 0
{ sw_vers; sysctl -n machdep.cpu.brand_string hw.memsize; $PY --version; node --version; $PY -m pip freeze; } > $L/stage0_env.log 2>&1
# Stage 1
$PY -m pytest -q -rfExs --durations=15 --junitxml=$D/pytest_all.xml -p no:cacheprovider > $L/pytest_all.log 2>&1
$PY -m pytest eval_v2/tests -q -p no:cacheprovider > $L/pytest_eval_v2.log 2>&1
(cd viewer && npm test > ../$L/vitest.log 2>&1; npx tsc --noEmit > ../$L/tsc.log 2>&1; npm run build > ../$L/vite_build.log 2>&1; npx vite build --outDir /tmp/sv_dist --emptyOutDir > ../$L/vite_build_only.log 2>&1)
# Stage 2/3: bench suite (seed 0, 15 experiments) + analysis
docs/final_eval/run_bench_suite.sh > $L/bench_suite.log 2>&1
$PY docs/final_eval/analyze_bench.py > $L/analyze_bench.log 2>&1; $PY docs/final_eval/analyze_paired.py > $L/analyze_paired.log 2>&1; $PY docs/final_eval/analyze_alloc.py > $L/analyze_alloc.log 2>&1
$PY docs/final_eval/t_verdicts.py > $L/t_verdicts.log 2>&1            # T1-T10 from STORED rows
$PY -m bench.learned_report --out $D/learned > $L/learned_report.log 2>&1
# PAGP (idle machine)
$PY -m native.verify > $L/pagp_native_verify.log 2>&1
docs/final_eval/run_pagp.sh; docs/final_eval/run_pagp_gpu.sh
# B1
$PY eval_v2/b1_parity.py --out $D/b1_fixtures > $L/b1_parity_regen.log 2>&1
(cd viewer && npx vitest run src/live/paletteCorrectorB1 src/live/b1 src/live/integrity src/live/tier1 > ../$L/vitest_b1_integrity.log 2>&1)
#   fresh-reference parity: temp copy of paletteCorrectorB1.test.ts with DIR=process.env.B1_FIX, run with B1_FIX=$PWD/$D/b1_fixtures, then delete the temp file
# Servers: latency, real WebGL, Play smoke
$PY -m uvicorn core.server:app --port 8765 --log-level warning & sleep 8; $PY docs/final_eval/server_latency.py > $L/server_latency.log 2>&1; pkill -f "uvicorn core.server:app"
(cd viewer && npm run dev > ../$L/vite_dev.log 2>&1 &); $PY -m uvicorn extras.profile_app:app --port 8000 --log-level warning & node docs/final_eval/webgl_collect_final.mjs 5199 &
sleep 8
$PY docs/final_eval/webgl_drive.py cells_final "city_street|Your scene|val|deutan|1,city_street|Your scene|val|protan|0.5,city_street|Your scene|val|tritan|1,road|Road|dev|deutan|1,road|Road|dev|protan|0.5,road|Road|dev|tritan|1" > $L/webgl_cells_final.log 2>&1
#   Play smoke: inline Playwright snippet (see logs/play_smoke.log; result data/play_smoke.json)
pkill -f vite; pkill -f extras.profile_app; pkill -f webgl_collect_final
$PY docs/final_eval/make_figures.py
