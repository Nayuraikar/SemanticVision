#!/usr/bin/env bash
cd "$(dirname "$0")/../.."
.venv/bin/python -c "
from pathlib import Path; import sys, bench.pagp_gpu as m
m.OUT = Path('docs/final_eval/data/pagp_gpu_fresh'); sys.exit(m.main([]))" > docs/final_eval/logs/pagp_gpu_full.log 2>&1; echo "gpu exit $?" >> docs/final_eval/logs/pagp_gpu_full.log
echo finished > docs/final_eval/logs/pagp_gpu_done.flag
