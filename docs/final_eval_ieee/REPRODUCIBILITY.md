# REPRODUCIBILITY
Environment: /Users/nayana/Downloads/SemanticVision/.venv (Python 3.12.6; numpy 2.5.5, scipy 1.18.1, pandas 3.1.1, colour-science 0.4.7, scikit-image 0.26.0, matplotlib 3.11.2, cma 4.6.0). Hardware: Apple M1, 8 GB, macOS 27.2.1 (arm64). Set `OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1` (otherwise BLAS oversubscription).
Hashes: config/manifest.json (sha256 of rescored row sets v33/v32/v3, capture trees g28-g33, code files incl. best_params.json); config/frozen_config.sha256.
Run from docs/final_eval_ieee with `../../.venv/bin/python`:
1. `code/make_manifest.py` (hashes)
2. `code/collect_objcolours.py g28,g29,g30,g31,g32,g33 5` (g28 pickles were copied from docs/final_eval_v5/quick3/data; ~140 s)
3. `code/build_results.py`; `code/analysis_sens.py`; `code/analysis_objects.py` (~50 s)
4. `code/ablate_final.py --scenes g28,...,g33 --workers 6` (B1, ~8 min) and `... --port` (~7 min); `code/analysis_ablation.py`
5. `code/timing.py` (~9 min, run on an idle machine)
6. `code/qualitative.py`; `code/make_figures.py`; `code/make_tables.py`; root CSVs are concatenations (see MASTER_REPORT).
Tests: `.venv/bin/python -m pytest docs/final_eval_ieee/code/test_ieee_eval.py` (9 pass).
Determinism: all methods seeded and deterministic except B3 (excluded). Wall-clock numbers vary. Captures (docs/final_eval_v3/v3_3/data/captures) are inputs, not regenerated. Figure source data: FIGURES/data/*.csv.
