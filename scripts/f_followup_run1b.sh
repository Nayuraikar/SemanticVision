#!/bin/sh
# followup 1 (second attempt): fixed dt + settle-to-stable. off, off-repeat, on.
cd "$(dirname "$0")/.." && export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers
for t in "qOff:false" "qOff2:false" "qOn:true"; do
  .venv/bin/python scripts/f_phase3c.py --pause --tag "${t%%:*}" --realistic "${t##*:}" --sevs 0.5 1.0 > artifacts/final-validation/phase3/${t%%:*}.log 2>&1
done
