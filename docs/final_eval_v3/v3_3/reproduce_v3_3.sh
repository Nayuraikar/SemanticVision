#!/usr/bin/env bash
# Reproduces V3.3 (PREREG_V3_3). Seeds: scenes 20261203+i (i=28..33), random 31001-31010, B1 31001, bootstrap 31337. NEVER runs git.
# Needs .venv, node, Playwright chromium_headless_shell-1254 (D3), symlinks examples/v3fresh_g28..33 (D24; removed after the run), vite :5173 + profile_app :8000.
set -u; cd "$(dirname "$0")/../../.."; PY=.venv/bin/python; C=docs/final_eval_v3/v3_3/code; L=docs/final_eval_v3/v3_3/logs; export PYTHONHASHSEED=0
shasum -a 256 -c docs/final_eval_v3/v3_3/PREREG_V3_3.sha256 2>/dev/null || (cd docs/final_eval_v3/v3_3 && shasum -a 256 -c PREREG_V3_3.sha256)
$PY $C/gen_v33_scenes.py docs/final_eval_v3/v3_3/scenes/out > $L/gen_v33.log 2>&1
for i in 28 29 30 31 32 33; do ln -sfn ../docs/final_eval_v3/v3_3/scenes/out/g$i examples/v3fresh_g$i; done
(cd viewer && npm run dev > ../$L/srv_vite.log 2>&1 &); $PY -m uvicorn extras.profile_app:app --port 8000 --log-level warning > $L/srv_profile_app.log 2>&1 &
sleep 15
$C/drive_v33.sh &                                   # waits for captures per scene, scores with run_v33.py (tag conf33)
$PY $C/capture_v33.py g28,g29,g30,g31,g32,g33 > $L/capture_v33.log 2>&1; wait
$PY $C/analysis_v33.py conf33 > $L/analysis_conf33.log 2>&1; $PY $C/make_v33.py > $L/make_v33.log 2>&1
$PY -m pytest -q $C/test_v33.py
