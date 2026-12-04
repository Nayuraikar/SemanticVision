#!/usr/bin/env bash
# Regenerates every Track B table and figure from the captured data. Requires: servers via scripts/start.sh ONLY for the capture steps (marked), .venv, eval_v2/requirements.lock installed.
# Seeds: 20261203 (master); trial seeds 20261203 + round. Pre-registration: eval_v2/PREREG_V2_FROZEN.md (sha256 in eval_v2/PREREG_V2_FROZEN.sha256).
set -euo pipefail
cd "$(dirname "$0")/.."
PY=.venv/bin/python; W=${WORKERS:-3}
shasum -a 256 -c eval_v2/PREREG_V2_FROZEN.sha256 || { echo "FROZEN PRE-REGISTRATION CHANGED"; exit 1; }
# 0. scenes (deterministic) -- and, with servers up (scripts/start.sh): captures
$PY eval_v2/scenes/gen.py
# export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers; $PY eval_v2/run_captures_v2.py G1 G4 G2 G5 G3      # needs servers; resumable
# 1. model observers (DEV only): train + calibrate before any corrected condition is scored
[ -f eval_v2/results/tasks/models.pkl ] || $PY eval_v2/train_tasks.py
# 2. Track A (frozen algorithms, extended coverage) on every split + baselines; heavy fidelity on DEV for the ranking
DEVS=road,industrial,g01,g02,g03,g04,g05,g06,g07; VALS=city_street,test,g08,g09,g10,g11; TESTS=hospital,railway,g12,g13,g14,g15
$PY eval_v2/run_eval.py --scenes $DEVS --kinds deutan,protan,tritan --sevs 0.5,0.7 --conds C0,C1,C2,C3,C4,C5,C6s0 --tag trackA_dev_heavy --heavy --workers $W
$PY eval_v2/run_eval.py --scenes $DEVS --kinds deutan,protan,tritan --sevs 0.5,0.7 --conds X1,X2,X3,X4,X5,X6 --tag base_dev --workers $W
$PY eval_v2/task_eval.py --scenes $DEVS --conds C0,C1,C2,C3,C4,C5 --tag task_dev --workers $W
$PY eval_v2/weakness_ranking.py                 # writes results/weakness_ranking.csv BEFORE any Track B method runs
# 3. improvement loop (<= 20 trials per method, DEV, M1): rounds fixed in the pre-registration
for r in "1 B1" "2 B2" "3 B3" "4 B4" "5 B6" "6 B7"; do set -- $r; $PY eval_v2/tune.py $2 $1 --trials 20; done
# 4. VAL selection, TEST once, ablations, population, robustness, tasks, info, performance, stats, figures, tables, RESULTS_FULL.md
$PY eval_v2/final.py select; [ -f eval_v2/results/TEST_RUN_DONE ] || $PY eval_v2/final.py test; $PY eval_v2/final.py abl
T=$TESTS; $PY eval_v2/population.py --scenes $T --conds C0,C2,C3,C4,B1,B6,B3,X3,X6 --tag pop_test --cams 0,180 --workers 2
$PY eval_v2/robustness.py --scenes $T --conds B1,B6,B3,X3,X6 --tag rob --cams 0,180
$PY eval_v2/info.py --conds C0,C2,C3,B1,B6,B3,X3 --tag info; $PY eval_v2/perf.py --scenes hospital,g12 --conds B1,B6,B3,X3,X6 --tag perf   # perf: run on an idle machine
$PY eval_v2/report.py; $PY eval_v2/figs.py
