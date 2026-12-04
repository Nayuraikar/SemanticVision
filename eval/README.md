# eval/: original evaluation (Track A, frozen)

Simulation-only evaluation of the Enhanced two-tier corrector against conditions C0-C6 with the pre-registered hypotheses H1-H8. Protocol: [docs/EVALUATION.md](../docs/EVALUATION.md); frozen copy [PREREG_FROZEN.md](PREREG_FROZEN.md) (hash in `PREREG_FROZEN.sha256`; do not edit). Results of the extended runs: [docs/RESULTS_FULL.md](../docs/RESULTS_FULL.md). **No human study.**

## Files
- Capture: `capture.py` (per scene, observer, variant, six cameras), `run_captures.py` / `run_captures_cut.py` (queues; the cut queue records what was skipped), `pwlib.py` (Playwright helpers), `harness_check.py` (rendered panes vs offline simulation), `stability.py`, `sanity0.py` (severity 0).
- Library: `objects.py` (cells), `observers.py` (M1/M2), `colours.py`, `metrics.py`, `conditions.py` (C1, C4, C5, C6), `enh.py` (eval-side port of the Enhanced pass for ablations), `labelling.ts`.
- Analysis: `evaluate.py` (per-cell scoring), `stats.py`, `population.py`, `robustness.py`, `addendum.py`, `addendum2.py` (illuminant grid, diagonal-gain approximation, not a re-render), `pagp_table.py`, `figures.py`.
- `baselines/` (empty at check time), `refs/supplied.bib` (bibliography file; entries unverified), `REFERENCES_MAP.md`, `RELATED_WORK_CANDIDATES.md`, `PROGRESS.md` (resume log).
- `data/`: captured images, id buffers and sidecars per scene (PNG/NPY git-ignored). `results/`: CSVs, `cells/`, `figures/`, logs.

## Run
    bash eval/run_all.sh [--capture] [--ablate]    # --capture needs scripts/start.sh running; checks the frozen hash first
Needs `.venv` and `eval/data`. Capture takes hours on an M1 (see the script header).
