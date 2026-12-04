# eval/PROGRESS.md (resume log)
## Phase 0 done 2026-12-03
- docs/EVALUATION.md written; frozen copy eval/PREREG_FROZEN.md, SHA-256 f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd (also eval/PREREG_FROZEN.sha256).
- Do not edit PREREG_FROZEN.md. Later deviations go in docs/EVALUATION.md section "Deviations" with reason.
## Phase 1 in progress
- eval/pwlib.py, capture.py (A/D PNG + exact id buffer via ThreePanels.readLevels, meta.json), observers.py (M1 Machado; M2 Brettel in Stockman-Sharpe cone space; population()), colours.py. Capture queue: eval/run_captures.py (resumable; log eval/data/capture.log; stages 1..6).
- Layout: eval/data/<scene>/<kind><sev>/<variant>/cam<az>/{A.png,D.png,ids.npy,names.json,meta.json}. Cameras: orbit azimuth 0..300 step 60, elevation 0.349 rad, radius = scene default (sim.orbit). Size 746x621 (viewport 3400x760).
- B/C are simulated offline from A/D (M1/M2), not screenshots; verification vs rendered B/C pane pending.
- Modules written (untested at scale): objects.py, metrics.py, conditions.py (C1,C4 daltonise,C5 hill-climb,C6 random), enh.py (port for ablations), evaluate.py (cell cache eval/results/cells/*.json), stats.py (Wilcoxon+Holm+clustered bootstrap, verdicts), population.py, robustness.py, stability.py. Smoke test OK on road deutan0.5 cam0.
- Clarification fixed BEFORE any result (phase-5 design): headline task accuracy = colour-only (no cue credit, CUE_P=0.95 cue reading is an assumption, reported only as *_acc_cue supplementary).

## STOPPED by user 2026-12-03 (all background jobs killed; servers stopped; no files deleted)
### Done
- Phase 0: docs/EVALUATION.md + frozen eval/PREREG_FROZEN.md (sha eval/PREREG_FROZEN.sha256).
- Phase 1 harness: pwlib.py, capture.py, observers.py (M1 Machado, M2 Brettel/Stockman-Sharpe, population()), colours.py, objects.py; harness_check.py run (results/harness_check.json: rendered B/C panes vs offline sim within ~0.7-1.6/255, floor 0.55, effect 2.6-3.9; consistent, not exact).
- Written, smoke-tested on road only: metrics.py, conditions.py (C1,C4,C5,C6), enh.py (ablation port), evaluate.py, stats.py. Written, NEVER RUN: population.py, robustness.py, stability.py, figures.py, labelling.ts (ran once, agreement is a vocabulary-mismatch proxy -> treat labelling as unverified), run_all.sh, RELATED_WORK_CANDIDATES.md.
- Captures complete (6 cameras, standard+enhanced): road, city_street, test at deutan/protan 0.5 and 0.7 (stage 1 = 24 jobs); industrial deutan0.5, deutan0.7 (both variants), industrial protan0.5 standard.
### Partial / incomplete
- industrial protan0.5 enhanced: 1/6 cameras (cam0 only). Rerun redoes it (capture.run skips only when all 6 exist).
- Not started: industrial protan0.7; hospital, railway (stage 2); sev 0.3/1.0 (stage 3); tritan (stage 4); sev 0 sanity (stage 5); shipped-settings run (stage 6).
- Stage 1 metrics (evaluate.py --ablate, 72 cells): only 29 cell JSONs exist in eval/results/cells (road 24 complete, city_street 5). Killed mid-run; test scene, rest of city_street not evaluated. Cached JSONs for finished cells are reusable.
- Stats, figures, tables, population, robustness, stability, perf run, final docs/EVALUATION.md section 10: not done. No H1-H8 verdict exists yet. Requirements lock (eval/requirements.lock) not written. Pre-reg clarification not yet written into docs/EVALUATION.md: headline task accuracy = colour-only.
- Known flaws to fix on resume: most cells have only 1-3 confusable pairs (rates noisy; pooled counts robust_n etc. exist); capture ran concurrently with evaluation so solve_s timings are load-contaminated (redo performance alone).
### Resume commands (from repo root)
1. scripts/start.sh &   (wait for :5173 and :8000)
2. export PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers
   nohup .venv/bin/python eval/run_captures.py 2 3 4 5 6 > eval/data/capture2.log 2>&1 &   (resumable; stage 1 already complete; "1" can be skipped)
3. cd eval && nohup ../.venv/bin/python evaluate.py --ablate --scenes road,city_street,test --kinds deutan,protan --sevs 0.5,0.7 --workers 4 > results/eval_stage1.log 2>&1 &   (resumes: cached cells skipped)
4. then: ../.venv/bin/python population.py; robustness.py; stats.py; figures.py; (cd ../viewer && npx vite-node ../eval/labelling.ts); .venv/bin/python eval/stability.py
5. .venv/bin/pip freeze > eval/requirements.lock; finish docs/EVALUATION.md section 10; list H1-H8 verdicts from results/verdicts.csv.
## Resume 2026-12-03
- Servers up via scripts/start.sh; pwlib init: sv.dev=1, __svPause=true, realistic=false, originalGeometry=true (non-shipped). Capture integrity: 175 cams checked, all readable except industrial protan0.5 enhanced cam60-300 (missing; known). No half-written files elsewhere; 33 cached cells all valid JSON.
- Stage 1 metrics+ablations complete: 72/72 cells in eval/results/cells (log results/eval_stage1b.log).
- Stats/figures/tables written on stage-1 only (1 test scene) then superseded. Bug fixed in stats.py (pandas Series `.diff` method shadowed the `diff` field -> r["diff"]); no metric/threshold change.
- Captures: stage 2 done for industrial, hospital; railway slow (~35 min per job under load, ~3 min/camera). Evaluation of industrial+hospital done: 120 cells total (results/eval_stage2.log).
- eval/addendum.py written (A7 [was mislabelled C7], illuminant, contrast, PAGP table); smoke-run on stage-1 cells only.
## Final 2026-12-03
- Done: stage 1 (72 cells) + industrial/hospital/tritan/railway-deutan0.5/shipped = 222 cell files; stats, population, robustness, figures, tables, addendum (A7 [was mislabelled C7], illuminant, contrast, PAGP table), sanity_sev0, docs/EVALUATION.md sections 10-11, eval/REFERENCES_MAP.md. API: addendum.run(scenes,kinds,sevs); sanity0.py; run_captures_cut.py.
- Cut: railway (40 min/job) only deutan0.5; sev 0.3/1.0 skipped; tritan 0.5/0.7 only.
- Not run: stability.py, labelling.ts rerun, quiet performance rerun, requirements.lock.
- Servers stopped at end.
- Correction: C7 renamed A7_flat_supplied_priority everywhere (not supplied01). supplied01 baseline: not implemented, needs the paper. Bib saved eval/refs/supplied.bib; REFERENCES_MAP.md rewritten.
- PAGP table: eval/pagp_table.py -> results/pagp_table.md, pagp_table_full.csv, pagp_verify_summary.csv (saved sessions only; no new timing).
- Contrast (inspired by kim2024localcontrast) done: addendum2.py contrast -> results/layered_contrast*.csv. Illuminant grid running.
- Illuminant grid done: addendum2.py illuminant -> results/illuminant_grid*.csv. docs/EVALUATION.md sections 12-14 + Deviation 7 written. PREREG hash:
eval/PREREG_FROZEN.md: OK
