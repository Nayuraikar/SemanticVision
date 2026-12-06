#!/usr/bin/env bash
# CONFIRMATORY-V3.1 PAGP benchmarks (PREREG_V3_1 s.6, D7). Idle machine only. Outputs under docs/final_eval_v3/data/pagp_*.
cd "$(dirname "$0")/../../.."
D=docs/final_eval_v3
echo "start $(date -Iseconds) load: $(uptime)"; pmset -g therm; pmset -g batt | head -2
.venv/bin/python -m native.verify > $D/logs/pagp_verify.log 2>&1; echo "verify exit $?"
.venv/bin/python -c "
from pathlib import Path; import sys, bench.pagp_cpu as m
m.ROUNDS = 5; m.OUT = Path('$D/data/pagp_cpu_v3'); sys.exit(m.main([]))" > $D/logs/pagp_cpu_v3.log 2>&1; echo "cpu exit $?"; pmset -g therm
sleep 120
.venv/bin/python -c "
from pathlib import Path; import sys, bench.pagp_gpu as m
m.ROUNDS = 7; m.OUT = Path('$D/data/pagp_gpu_v3'); sys.exit(m.main([]))" > $D/logs/pagp_gpu_v3.log 2>&1; echo "gpu exit $?"; pmset -g therm
echo "end $(date -Iseconds) load: $(uptime)"
