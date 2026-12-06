#!/usr/bin/env bash
# waits for the v32 rescore, then v33 and v3 (g16-g21, tag conf) with single-threaded BLAS to avoid oversubscription
cd "$(dirname "$0")/../../.."; L=docs/final_eval_v4/logs; P=.venv/bin/python; C=docs/final_eval_v4/code
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1
until grep -q V32DONE $L/rescore_v32.log; do sleep 15; done
$P $C/rescore_flip.py v33 --workers 7 > $L/rescore_v33.log 2>&1; echo V33DONE >> $L/rescore_v33.log
$P $C/rescore_flip.py v3 --workers 7 > $L/rescore_v3.log 2>&1; echo V3DONE >> $L/rescore_v3.log
