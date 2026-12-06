#!/usr/bin/env bash
# re-run capture for a scene group until the stop time (resumable; failed captures are retried). usage: retry_capture.sh "s01,s04" logname
cd "$(dirname "$0")/../../.."; STOP=${STOP_EPOCH:?}; grp=$1; n=$2
while pgrep -f "capture_v4.py $grp " >/dev/null; do sleep 5; done
while [ $(date +%s) -lt $STOP ]; do .venv/bin/python docs/final_eval_v4/code/capture_v4.py $grp --sevs 1.0 --kinds protan,deutan >> docs/final_eval_v4/logs/capture_$n.log 2>&1; [ $(grep -cE "ERR" docs/final_eval_v4/logs/capture_$n.log) -eq 0 ] && break; sed -i '' '/ERR/d' docs/final_eval_v4/logs/capture_$n.log 2>/dev/null; done
