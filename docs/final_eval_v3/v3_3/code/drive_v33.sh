#!/usr/bin/env bash
# waits for each scene's 18 captures (capture_v33.log), then scores it (run_v33.py, tag conf33)
cd "$(dirname "$0")/../../../.."; L=docs/final_eval_v3/v3_3/logs
for s in g28 g29 g30 g31 g32 g33; do
  until [ "$(grep -c "^$s .* ok " $L/capture_v33.log)" -ge 18 ]; do sleep 30; done
  .venv/bin/python docs/final_eval_v3/v3_3/code/run_v33.py --scenes $s --tag conf33 --workers 3 >> $L/run_conf33.log 2>&1
done
echo ALLDONE >> $L/run_conf33.log
