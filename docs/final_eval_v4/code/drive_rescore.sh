#!/usr/bin/env bash
cd "$(dirname "$0")/../../.."; L=docs/final_eval_v4/logs; P=.venv/bin/python; C=docs/final_eval_v4/code
$P $C/rescore_flip.py v32 --workers 4 > $L/rescore_v32.log 2>&1; echo V32DONE >> $L/rescore_v32.log
$P $C/rescore_flip.py v33 --workers 4 > $L/rescore_v33.log 2>&1; echo V33DONE >> $L/rescore_v33.log
