#!/usr/bin/env bash
# sequential V5 pipeline; stops if a stage exits non-zero (load gate / servers). NEVER runs git.
cd "$(dirname "$0")/../../.."; PY=.venv/bin/python; D=docs/final_eval_v5/code; L=docs/final_eval_v5/logs
for st in capture score tritan-capture tritan-score; do $PY $D/drive_v5.py $st >> $L/drive_$st.log 2>&1 || { echo "STAGE $st exit $?" >> $L/status.log; exit 1; }; done
$PY $D/analysis_v5.py conf5 tri5 > $L/analysis_v5.log 2>&1; echo "PIPELINE DONE analysis rc=$?" >> $L/status.log
