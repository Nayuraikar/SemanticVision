#!/usr/bin/env bash
# One command: correction server (:8000), PAGP live service (:8010), and viewer (:5173).
# Refuses to start if either API port is taken.
set -euo pipefail
cd "$(dirname "$0")/.."
PY=.venv/bin/python
[ -x "$PY" ] || { echo "no .venv: python3 -m venv .venv && .venv/bin/pip install -r requirements.txt" >&2; exit 1; }
if lsof -nP -iTCP:8000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "port 8000 is in use. Stop that server first (lsof -nP -iTCP:8000 -sTCP:LISTEN)." >&2; exit 1
fi
if lsof -nP -iTCP:8010 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "port 8010 is in use. Stop that PAGP service first (lsof -nP -iTCP:8010 -sTCP:LISTEN)." >&2; exit 1
fi
trap 'kill 0' EXIT INT TERM
"$PY" -m uvicorn extras.profile_app:app --port 8000 &
"$PY" -m bench.pagp_live --port 8010 &
(cd viewer && npm run dev) &
wait
