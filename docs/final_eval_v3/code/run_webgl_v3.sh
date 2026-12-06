#!/usr/bin/env bash
# CONFIRMATORY Phase E / A2 campaign. Needs vite :5173, profile_app :8000, collector :5199 (webgl_collect_v3.mjs). Repeat-major order so partial runs hold complete repeats.
cd "$(dirname "$0")/../../.."; L=docs/final_eval_v3/logs
# CUT (CLAUDE.md 5-minute rule, DEVIATIONS D10): industrial, railway, hospital, airport, supermarket not run (industrial took 429 s per cell and did not settle)
SC=("road|Road" "city_street|Your scene: city_street")
for i in 16 17 18 19 20 21; do SC+=("v3fresh_g$i|Your scene: v3fresh_g$i"); done
OB=("deutan|1" "protan|0.5" "tritan|1")
spec=""; for s in "${SC[@]}"; do for o in "${OB[@]}"; do spec="$spec,${s}|${o}"; done; done; spec=${spec#,}
tspec=$(echo "$spec" | tr "," "\n" | grep -E "^(road|city_street|v3fresh_g16|v3fresh_g18|v3fresh_g21)\|" | paste -sd, -)
for rep in 1 2 3; do echo "### matrix run$rep $(date -Iseconds)"; .venv/bin/python docs/final_eval_v3/code/webgl_drive_v3.py matrix run$rep "$spec" > $L/webgl_matrix_run$rep.log 2>&1; echo "exit $?"; done
echo "### tamper $(date -Iseconds)"; .venv/bin/python docs/final_eval_v3/code/webgl_drive_v3.py tamper t1 "$tspec" > $L/webgl_tamper.log 2>&1; echo "exit $?"
echo "### end $(date -Iseconds)"
