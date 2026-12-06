#!/usr/bin/env bash
# scores each scene once its 4 captures (2 kinds x 2 variants) are ok/cached; gives up waiting at the stop time (PREREG_V4 section 1)
cd "$(dirname "$0")/../../.."; L=docs/final_eval_v4/logs; STOP=${STOP_EPOCH:?}
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
cnt() { cat $L/capture_*.log 2>/dev/null | grep -E "^$1 [a-z]+1.0 [a-z]+ (ok|cached) " | awk '{print $1,$2,$3}' | sort -u | wc -l; }
for s in s01 s02 s03 s04 s05; do
  until [ "$(cnt $s)" -ge 4 ]; do [ $(date +%s) -ge $STOP ] && break; sleep 10; done
  if [ "$(cnt $s)" -ge 4 ]; then .venv/bin/python docs/final_eval_v4/code/run_v4.py --scenes $s --kinds protan,deutan --sevs 1.0 --workers 2 --tag conf4 >> $L/run_conf4.log 2>&1; echo "$s scored $(date +%T)" >> $L/drive_v4.log; else echo "$s INCOMPLETE at stop" >> $L/drive_v4.log; fi
done
echo ALLDONE >> $L/drive_v4.log
