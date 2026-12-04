#!/usr/bin/env bash
# One command: correction server (extras.profile_app: core API + typed observers) on :8000, viewer on :5173.
# Refuses to start if :8000 is taken (a plain core.server there cannot save typed observers).
set -euo pipefail
cd "$(dirname "$0")/.."
PY=.venv/bin/python
[ -x "$PY" ] || { echo "no .venv: python3 -m venv .venv && .venv/bin/pip install -r requirements.txt" >&2; exit 1; }
if lsof -nP -iTCP:8000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "port 8000 is in use. Stop that server first (lsof -nP -iTCP:8000 -sTCP:LISTEN)." >&2; exit 1
fi
trap 'kill 0' EXIT INT TERM
"$PY" -m uvicorn extras.profile_app:app --port 8000 &
(cd viewer && npm run dev) &
wait
