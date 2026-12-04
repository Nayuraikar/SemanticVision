#!/usr/bin/env bash
# Regenerates every table and figure from the captured data. Capture (needs servers via scripts/start.sh, ~3 h on an M1) is optional: pass --capture.
# usage: eval/run_all.sh [--capture] [--ablate]
set -euo pipefail
cd "$(dirname "$0")/.."
PY=.venv/bin/python
export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers PYTHONHASHSEED=0
[[ " $* " == *" --capture "* ]] && { $PY eval/run_captures.py; $PY eval/stability.py; $PY eval/harness_check.py; }
ABL=""; [[ " $* " == *" --ablate "* ]] && ABL="--ablate"
sha256sum -c eval/PREREG_FROZEN.sha256 2>/dev/null || shasum -a 256 -c eval/PREREG_FROZEN.sha256
$PY eval/evaluate.py $ABL --sevs 0.3,0.5,0.7,1.0 --workers 5
$PY eval/evaluate.py --prefix shipped- --scenes road,city_street,test --kinds deutan,protan --sevs 0.7 --workers 3 || true
$PY eval/population.py
$PY eval/robustness.py
$PY eval/stats.py
$PY eval/figures.py
(cd viewer && npx vite-node ../eval/labelling.ts)
echo "done: eval/results/{*.csv,figures,tables}"
