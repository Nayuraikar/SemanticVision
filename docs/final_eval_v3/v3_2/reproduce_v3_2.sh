#!/usr/bin/env bash
# Reproduces V3.2 (PREREG_V3_2). Seeds: new scenes 20261203+i (i=22..27), random recolouring 31001-31010, B1/RS/plate seed 31001, bootstrap rng 31337, PAGP harness seed 20261129. NEVER runs git.
# Needs .venv, node, Playwright chromium_headless_shell-1254 (D3), symlinks examples/v3fresh_g22..27 (D11; user-approved, removed after the confirmatory run) and, for R4 WebGL, vite :5173 + profile_app :8000 + collector :5199.
set -u; cd "$(dirname "$0")/../../.."; PY=.venv/bin/python; C=docs/final_eval_v3/v3_2/code; L=docs/final_eval_v3/v3_2/logs; export PYTHONHASHSEED=0
shasum -a 256 -c docs/final_eval_v3/v3_2/PREREG_V3_2.sha256
# R1-R3, R6: scenes g22-g27 (CONFIRMATORY-V3.2), g16-g21 (EXPLORATORY-V3.2)
$PY $C/gen_v32_scenes.py docs/final_eval_v3/v3_2/scenes/out > $L/gen_v32.log 2>&1
(cd viewer && npm run dev > ../$L/srv_vite.log 2>&1 &); $PY -m uvicorn extras.profile_app:app --port 8000 --log-level warning > $L/srv_profile_app.log 2>&1 &
sleep 12; $PY $C/capture_v32.py g22,g23,g24,g25,g26,g27 > $L/capture_v32.log 2>&1
$PY $C/run_v32.py --scenes g22,g23,g24,g25,g26,g27 --tag conf32 --workers 4 > $L/run_conf32.log 2>&1
$PY $C/run_v32.py --scenes g16,g17,g18,g19,g20,g21 --tag expl --workers 4 > $L/run_expl.log 2>&1
for a in "conf32 conf32" "expl expl" "pool conf32,expl"; do set -- $a; $PY $C/analysis_v32.py $1 $2 > $L/analysis_$1.log 2>&1; $PY $C/make_v32.py $1 > $L/make_$1.log 2>&1; done
# R5
$PY $C/sim_validation.py > $L/R5_sim_validation.log 2>&1; $PY $C/power_v32.py > $L/R5_power.log 2>&1
# R7
$PY $C/rescore_v2_sev1.py > $L/R7_rescore.log 2>&1
# R4 WebGL built-in scenes (needs the three servers; collector: node docs/final_eval_v3/code/webgl_collect_v3.mjs 5199)
for k in deutan protan tritan; do $PY $C/webgl_drive_v32.py v32_$k $k > $L/webgl_v32_$k.log 2>&1; done
# R8 (idle machine, load < 1.5)
$PY $C/pagp_v32.py > $L/pagp_v32.log 2>&1
$PY -m pytest -q $C/test_v32.py
