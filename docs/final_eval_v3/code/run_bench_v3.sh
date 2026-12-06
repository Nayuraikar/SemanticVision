#!/usr/bin/env bash
# CONFIRMATORY bench runs (PREREG_V3 5.2): 12 fresh seeds 31001..31012, config files unchanged (only seed and n-seeds overridden). Run on an idle machine; load logged.
cd "$(dirname "$0")/../../.."
export PYTHONHASHSEED=0
D=docs/final_eval_v3
for n in k3_ablation metric_disagreement stability_ablation solver_compare allocator_quality calibration_recovery profile_error allocator_scaling; do
  s=$(date +%s); echo "### $n start $(date -Iseconds) load: $(uptime | sed 's/.*load averages*: //')"
  timeout 1800 .venv/bin/python -m bench run --config bench/configs/$n.json --seed 31001 --n-seeds 12 --out $D/data/bench/$n > $D/logs/bench_$n.log 2>&1
  echo "### $n exit $? wall $(( $(date +%s)-s ))s"
done
