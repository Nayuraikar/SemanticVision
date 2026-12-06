#!/usr/bin/env bash
# Reproduces every number in PAPER_RESULTS.md. Run from anywhere; idle machine for the PAGP and WebGL steps. Seeds: scenes 31001.., bench 31001..31012, bootstrap rng 31337, PAGP harness seed 20261129.
# Needs .venv, node, the Playwright chromium_headless_shell-1254 build (DEVIATIONS D3) and the six fresh-scene symlinks examples/v3fresh_g16..21 (D2). NEVER runs git.
set -u; cd "$(dirname "$0")/../.."; PY=.venv/bin/python; C=docs/final_eval_v3/code; L=docs/final_eval_v3/logs; export PYTHONHASHSEED=0
# 0. pre-registration integrity
shasum -a 256 -c docs/final_eval_v3/PREREG_V3.sha256 2>/dev/null || (cd docs/final_eval_v3 && shasum -a 256 PREREG_V3.md PREREG_V3_1.md)
# A. diagnosis and test fixes
$PY $C/a1_diagnose.py > $L/A1_rerun.log 2>&1; $PY -m pytest -q tests/test_clip_compat.py > $L/A3_pytest.log 2>&1; (cd viewer && npx vitest run src/live/look.test.ts > ../$L/A3_vitest.log 2>&1)
# B. simulator checks and V1
$PY $C/b_sim_checks.py > $L/B_sim_checks.log 2>&1; $PY $C/v1_check.py > $L/V1_check.log 2>&1
# fresh scenes: generation and capture (servers: vite :5173 in viewer/, extras.profile_app :8000)
$PY $C/gen_fresh_scenes.py > $L/gen_fresh.log 2>&1
(cd viewer && npm run dev > ../$L/srv_vite.log 2>&1 &); $PY -m uvicorn extras.profile_app:app --port 8000 --log-level warning > $L/srv_profile_app.log 2>&1 &
sleep 10; $PY $C/capture_v3.py g16,g17,g18,g19,g20,g21 > $L/capture_v3_rerun.log 2>&1
# Confirmatory Track S (PREREG_V3) and analyses
$PY $C/run_v3.py --scenes g16,g17,g18,g19,g20,g21 --tag conf --workers 3 > $L/conf_run.log 2>&1
$PY $C/analysis_conf.py > $L/conf_analysis.log 2>&1; $PY $C/analysis_ablation.py conf > $L/conf_ablation.log 2>&1
# Exploratory-V3.1 Track S (PREREG_V3_1)
$PY $C/run_v3x.py --tag v3x --workers 3 > $L/v3x_run.log 2>&1; $PY $C/sweep_v3.py --tag sweep --workers 3 > $L/sweep_run.log 2>&1
$PY $C/analysis_v3x.py > $L/v3x_analysis.log 2>&1; $PY $C/failure_analysis.py > $L/failure_analysis.log 2>&1
# Bench (12 seeds) and analysis
bash $C/run_bench_v3.sh > $L/bench_suite_v3.log 2>&1; $PY $C/analysis_bench.py > $L/bench_analysis.log 2>&1
# Real WebGL (collector :5199), then analysis
node $C/webgl_collect_v3.mjs 5199 > $L/srv_collect.log 2>&1 &
bash $C/run_webgl_v3.sh > $L/webgl_suite_v3.log 2>&1; $PY $C/analysis_webgl.py > $L/webgl_analysis.log 2>&1
pkill -f "viewer.*vite"; pkill -f extras.profile_app; pkill -f webgl_collect_v3
# PAGP (idle machine)
bash $C/run_pagp_v3.sh > $L/pagp_suite_v3.log 2>&1; $PY $C/analysis_pagp.py > $L/pagp_analysis.log 2>&1
# Numbers register, tables and figures
$PY $C/numbers_so_far.py > $L/numbers_so_far.log 2>&1; $PY $C/make_paper.py > $L/make_paper.log 2>&1
