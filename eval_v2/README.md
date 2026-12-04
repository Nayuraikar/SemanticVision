# eval_v2: Track A (frozen) and Track B (development) evaluation

Simulation-only evaluation of the SemanticVision colour correction. Full results, tables and the T1–T10 verdicts: `docs/RESULTS_FULL.md`. Nothing here replaces that document; no numbers are repeated in this README.

- **Track A (frozen):** conditions C0–C6 (none, cues-only, Standard v2, Enhanced, published daltonisation, unconstrained optimisation, random) and ablations A1–A6, with the original hypotheses H1–H8 (`eval/PREREG_FROZEN.md`) reported unchanged.
- **Track B (development):** new methods B1–B7 plus baselines X1–X6, pre-registered in `eval_v2/PREREG_V2_FROZEN.md` (hash in `PREREG_V2_FROZEN.sha256`). Tuned on DEV scenes, selected on VAL, scored once on TEST.
- **Layout:** `scenes/` generator for synthetic scenes; `methods/`, `baselines/` algorithms; `run_eval.py`, `tune.py`, `final.py`, `report.py`, `figs.py` pipeline; `tests/` pytest; `results/` CSVs, figures, tables, trial log; `diagnose_h2/` the read-only H2 diagnosis; `PROGRESS.md` run log.

## Run
```
.venv/bin/pip install -r eval_v2/requirements.lock
bash eval_v2/run_all.sh        # checks the frozen hash, regenerates tables and figures from stored captures
.venv/bin/python -m pytest eval_v2/tests -q
```
Captures need the servers (`scripts/start.sh`) and `eval_v2/run_captures_v2.py` (commented in `run_all.sh`). Raw capture PNG/NPY files are not in the repository (see `.gitignore`); without them, only the stored CSV/JSON results can be inspected, not recomputed. Re-running the TEST step is blocked by the `results/TEST_RUN_DONE` lock.

## Non-claims
Simulation and model-observer proxies only. **No human study.** Results do not show the method helps real people. Generated scenes are synthetic. M1 shares the corrector's simulator. Track B methods are offline Python, not shipped in the app. Not run or unverified items are listed in `docs/RESULTS_FULL.md` section 10.

## Track A vs Track B
- Track A (frozen): C0-C6 and ablations A1-A6, hypotheses H1-H8 from `eval/PREREG_FROZEN.md`, re-reported unchanged (including failures) on more scenes; the Enhanced and Standard algorithms are not re-tuned. Cross-check: `docs/RESULTS_FULL.md` section 4.
- Track B (development): new methods B1-B7 (B5 not built), baselines X1-X6, hypotheses T1-T10 (`docs/EVALUATION_V2_PREREG.md`, frozen copy `PREREG_V2_FROZEN.md`). Tuned on DEV, selected on VAL, scored once on TEST. Section 5 of `docs/RESULTS_FULL.md`.
- Scenes: 6 original (`road`, `industrial`, `city_street`, `test`, `hospital`, `railway`; see `results/csv/scenes.csv`) and 15 generated scenes `g01..g15`. DEV/VAL/TEST split is in `splits.py`.

## File map
| Path | Purpose |
|---|---|
| `scenes/gen.py` | Deterministic synthetic-scene generator. Master seed 20261203; scene i uses seed 20261203+i. Output in `scenes/out/`, examples in `examples/gen_g01..g15`. |
| `capture_v2.py`, `run_captures_v2.py` | Capture wrapper and queue stages G1-G7 (needs servers; resumable). |
| `cells.py`, `observers2.py`, `constraints.py`, `metrics2.py`, `splits.py` | Core library: cell loading, observer models M1/M2/M3, hard constraints and repair, metrics, split definitions. |
| `methods/b1.py ... b7.py`, `methods/common.py`, `methods/optim.py` | Track B methods and shared problem/optimiser code. |
| `baselines/x1.py ... x6.py` | Baselines (palette-level approximations). |
| `run_eval.py`, `collect.py` | Scoring harness (stores rows in `results/rows/`) and row collection. |
| `tune.py` | Improvement loop (max 20 trials per method; logs `results/trial_log.csv`, writes `best_params.json`). |
| `final.py` | VAL selection, single TEST run (lock `results/TEST_RUN_DONE`), component ablations. |
| `tasks.py`, `train_tasks.py`, `task_eval.py` | Model-observer tasks (models trained on DEV C0/C6 only). |
| `ablate.py`, `ablate_port.py` | Enhanced ablation grid (eval-side reimplementation, approximation). |
| `population.py`, `robustness.py`, `illum.py`, `info.py`, `perf.py` | Observer population, perturbations, illuminant re-render (not run), information content, performance. |
| `stats2.py`, `verdicts.py`, `weakness_ranking.py`, `report.py`, `figs.py`, `mdutil.py` | Statistics, T1-T10 verdicts, weakness ranking, report and figures. |
| `diagnose_h2/` | Read-only H2 diagnosis: `H2_DIAGNOSIS.md`, `classification.csv`, `cells_changed.csv`, `h2_recompute.json`, scripts. |
| `tests/` | pytest tests (`pytest eval_v2/tests -q`). |
| `results/csv/` | Tables used in `docs/RESULTS_FULL.md` (e.g. `test_conditions.csv`, `verdicts_t1_t10.csv`, `trial_counts.csv`, `weakness_ranking.csv`, `metric_audit.csv`). Also `results/verdicts_v2.csv`, `results/trial_log.csv`, `results/figures/`, `results/tables/` (LaTeX). |
| `data/` | Captures (PNG/NPY git-ignored; JSON sidecars kept). |
| `PROGRESS.md`, `run_all.sh`, `requirements.lock` | Run log, regeneration script, pinned versions. |
| `REFERENCES_MAP.md`, `RELATED_WORK_CANDIDATES.md` | Which statements need a citation; candidate related work. Entries are unverified until checked. |

See also: [docs/RESULTS_FULL.md](../docs/RESULTS_FULL.md), [REFERENCES_MAP.md](REFERENCES_MAP.md), [RELATED_WORK_CANDIDATES.md](RELATED_WORK_CANDIDATES.md), [requirements.lock](requirements.lock), [diagnose_h2/H2_DIAGNOSIS.md](diagnose_h2/H2_DIAGNOSIS.md).
