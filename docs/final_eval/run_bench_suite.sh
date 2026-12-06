#!/usr/bin/env bash
# Stage 3: python -m bench run for every registered experiment, seed 0 (config default n_seeds), output to docs/final_eval/data/bench
cd "$(dirname "$0")/../.."
export PYTHONHASHSEED=0
for n in solver_compare k3_ablation calibration_recovery stability_ablation allocator_quality allocator_scaling allocator_bandit allocator_predictor profile_error observer_gap metric_disagreement importance_eval traffic_census traffic_replay transfer; do
  s=$(date +%s); echo "### $n start $(date -Iseconds)"
  timeout 1500 .venv/bin/python -m bench run --config bench/configs/$n.json --seed 0 --out docs/final_eval/data/bench/$n > docs/final_eval/logs/bench_$n.log 2>&1
  echo "### $n exit $? wall $(( $(date +%s)-s ))s"
done
