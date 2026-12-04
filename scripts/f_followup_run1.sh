#!/bin/sh
# followup 1: determinism. off, off-repeat, on (world paused), 4 scenes x 3 kinds x sev 0.5/1.0
cd "$(dirname "$0")/.." && export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers
for t in "pOff:false" "pOff2:false" "pOn:true"; do
  .venv/bin/python scripts/f_phase3c.py --pause --tag "${t%%:*}" --realistic "${t##*:}" --sevs 0.5 1.0 > artifacts/final-validation/phase3/${t%%:*}.log 2>&1
done
