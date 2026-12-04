#!/bin/sh
# Part 2: corrector comparison original vs look (world paused, fixed dt), then fps (look, realistic off/on)
cd "$(dirname "$0")/.." && export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers
L=artifacts/final-validation/phase3
.venv/bin/python scripts/f_phase3c.py --pause --tag lkOrig --prefs '{"originalGeometry": true, "realistic": false}' --sevs 0.5 1.0 > $L/lkOrig.log 2>&1
.venv/bin/python scripts/f_phase3c.py --pause --tag lkLook --prefs '{"originalGeometry": false, "realistic": false}' --sevs 0.5 1.0 > $L/lkLook.log 2>&1
.venv/bin/python scripts/f_look_fps.py after > artifacts/final-validation/look/fps_after.log 2>&1
