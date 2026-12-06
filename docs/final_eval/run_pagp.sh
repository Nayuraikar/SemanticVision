#!/usr/bin/env bash
# PAGP speed runs redirected into docs/final_eval/data (no write to bench/results). Run on an idle machine.
cd "$(dirname "$0")/../.."
.venv/bin/python -c "
from pathlib import Path; import sys, bench.pagp_cpu as m
m.OUT = Path('docs/final_eval/data/pagp_cpu_fresh'); sys.exit(m.main([]))" > docs/final_eval/logs/pagp_cpu_full.log 2>&1; echo "cpu exit $?" >> docs/final_eval/logs/pagp_cpu_full.log
echo finished > docs/final_eval/logs/pagp_cpu_done.flag
