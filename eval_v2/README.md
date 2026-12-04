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
