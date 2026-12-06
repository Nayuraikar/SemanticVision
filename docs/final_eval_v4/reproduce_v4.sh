#!/usr/bin/env bash
# Reproduces V4 (PREREG_V4: 5 scenes, protan+deutan, sev 1.0, 3 cameras, 3 random seeds). Seeds: scenes 20270100+j (j=1..5), random 31001-31003, B1 31001. NEVER runs git.
# Needs .venv, Playwright chromium_headless_shell-1254 (D3), vite :5173 + profile_app :8000, examples/v4rich_s01..s05 symlinks (removed afterwards). Ids are flipped by code/fliploader.py (D27).
set -u; cd "$(dirname "$0")/../.."; PY=.venv/bin/python; C=docs/final_eval_v4/code; L=docs/final_eval_v4/logs; export PYTHONHASHSEED=0
(cd docs/final_eval_v4 && shasum -a 256 -c PREREG_V4.sha256 && shasum -a 256 -c data/code_hashes_pre.txt)
$PY $C/gen_v4_scenes.py docs/final_eval_v4/scenes/out --ids 1,2,3,4,5 > $L/gen_v4.log 2>&1
for i in 01 02 03 04 05; do ln -sfn ../docs/final_eval_v4/scenes/out/s$i examples/v4rich_s$i; done
(cd viewer && npm run dev > ../$L/srv_vite.log 2>&1 &); $PY -m uvicorn extras.profile_app:app --port 8000 --log-level warning > $L/srv_profile_app.log 2>&1 &
sleep 15
for grp in "s01,s04" "s02,s05" "s03"; do $PY $C/capture_v4.py $grp --sevs 1.0 --kinds protan,deutan > $L/capture_${grp//,/_}.log 2>&1 & done; wait %3 %4 %5 2>/dev/null
for s in s01 s02 s03 s04 s05; do $PY $C/run_v4.py --scenes $s --kinds protan,deutan --sevs 1.0 --workers 2 --tag conf4 >> $L/run_conf4.log 2>&1; done
$PY $C/analysis_v4.py conf4 > $L/analysis_v4.log 2>&1
for i in 01 02 03 04 05; do rm examples/v4rich_s$i; done; pkill -f "uvicorn extras.profile_app"; pkill -f "npm run dev"
