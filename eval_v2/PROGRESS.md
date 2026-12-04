# eval_v2 PROGRESS (resume log; append after each phase)
Rules: no git; Track A frozen (eval/), Track B new (eval_v2/); Tier 1 from the corrector's rule (see diagnose_h2/diagnose.py `corr_tier1`); log any mismatch with eval-side list as deviation.
## PRE-STEP done 2026-12-03
- H2 diagnosis: MIXED (a 34, b 34, c 232, d 249 of 549 Enhanced-changed Tier-1 obs). Details eval_v2/diagnose_h2/H2_DIAGNOSIS.md. Track A H2 stays FAILED.
## Phase 0 done 2026-12-03
- docs/EVALUATION_V2_PREREG.md frozen to eval_v2/PREREG_V2_FROZEN.md (sha in eval_v2/PREREG_V2_FROZEN.sha256). Do NOT edit; deviations go to docs/RESULTS_FULL.md "Deviations".
- Order deviation: PRE-STEP ran before freeze (logged in the pre-reg).
## Phase 1b/1a (in progress) 2026-12-03
- eval_v2/scenes/gen.py: 15 synthetic scenes (SPEC, SPLIT in file; seeds 20261203+i) -> eval_v2/scenes/out/gNN/{scene.glb,labels.json,manifest.json}, scenes.json. DEVIATION: symlinks examples/gen_gNN -> eval_v2/scenes/out/gNN so the app lists them (only way the app loads a scene; no viewer code touched). No spawn in manifest (spawn forces an inside view; orbit then frames the whole model).
- Capture queue eval_v2/run_captures_v2.py (resumable, log eval_v2/results/capture_v2.log, data eval_v2/data): G1 A-source, G2/G3 Track A on TEST gen scenes, G4 DEV/VAL gen, G5 sev0.
- Servers: scripts/start.sh running (kill at the end).
## Library + methods written 2026-12-03 (smoke-tested on g01)
- eval_v2/{observers2,cells,constraints,metrics2,splits}.py; methods/{common,b1,b2,b3,b4,b6,b7,optim}.py; tests/test_core2.py (4 pass). M1 Machado, M2 Vienot (constants from memory), M3 SS-cone Brettel.
- API: cells.source_cell(scene,cam) -> Cell (corrector Tier1/nat); metrics2.View(cell); View.conf_pairs(obs3); metrics2.cell_scores(view, medD, obs3, F); methods.bX.sample(rng)/run(view, obs, params)->medD.
- Capture queue order restarted to G4 G2 G5 G3 after G1 (DEV Track A first).
## Written (not yet all run) 2026-12-03
- run_eval.py (outputs()/eval_cell; Track A C0-C6 + B*/X* rows -> results/rows/<tag>__*.json), collect.py, tasks.py + train_tasks.py (DONE: results/tasks/{models.pkl,calibration.json}; mid-level C0 accuracy template 0.611, logistic 0.613, cnn 0.599, scales .75/.5/2.0), task_eval.py, baselines/x1..x6 (approximations), tune.py (loop), ablate.py (+ablate_port.py copy), population.py, robustness.py, stats2.py, weakness_ranking.py. pytest eval_v2/tests: 20 pass.
- Track A DEV originals (road, industrial; deutan/protan/tritan 0.5,0.7; C0-C5, C6 x10) scored: tag trackA. DEV gen scenes wait for capture G4 (queue running).
- Known: only 1 confusable pair in many real-scene cells; generated scenes carry 5 pairs per scene (synthetic).
## DEV captures done 2026-12-03 (G1, G4 DEV part). Running: heavy Track A + baselines + tasks on DEV gen scenes (tags trackA_dev_heavy, base_dev, task_dev). Next: weakness_ranking.py (BEFORE any tune.py run), then rounds R1..R6.
- Smoke tests before the ranking (declared): all six Track B families were run once with random params on g01 cam0 (deutan0.5, protan0.7) to check the code; numbers not used for any decision. tune.py has not been run.
- Not run (declared): sev 0.3/1.0 and tritan captures for originals road/industrial/city_street/test/hospital; railway beyond deutan0.5 (Track A cut); queue G3 (TEST gen 0.3/1.0) runs in the background.
## Phase 5 loop started 2026-12-04
- weakness_ranking.csv written (+ notes); rounds_prereg.md written; DEV Track A heavy (240 cells), base_dev (X1-X6), task_dev done. Loop running: tune.py B1..B7 order R1 B1, R2 B2, R3 B3, R4 B4, R5 B6, R6 B7 (logs results/tune_*.log, trial_log.csv, best_params.json).
- Top-5 targets: S-CIELAB, task AUC, neighbour gain M2, R_all, R_M2. DEV C0 task accuracy near chance for logistic (0.511); see notes.
- Harness bug (round 1, before any Track B result was used): repair left Oklab hue up to 90.005 deg from the original on very dark colours (gamut clipping), flagging violations in the tuning check (8 cells in B1 trial 2). Fix: repair works 1 degree inside the caps (constraints.MARGIN_DEG); fuzz test now 10,000 candidates incl. near-black. The first 3 B1 trials are kept in results/trial_log_discarded_harness_bug.csv; the loop restarted from trial 0 with the same seed (20261203 + round). Counted in the forking-paths total as 3 extra trials.
- Runtime limit (CLAUDE.md rule): B4 (MDS stress, L-BFGS-B with finite differences over all near pairs) takes ~2.4-6 s per cell, ~6 min per trial; 20 trials would take >2 h. B4 trial budget cut to 8 (pre-reg allows at most 20); same seed, trials 0-1 of the interrupted run (identical parameters) are kept in results/trial_log_B4_interrupted_partial.csv and re-run in the final log; counted once in the forking-paths total (8 B4 trials) plus 2 repeats noted. No runtime optimisation attempted.
- Rounds done: R1 B1 (20 trials), R2 B2 (20), R3 B3 (20). R4 B4 (8), R5 B6 (20), R6 B7 (20) running. Captures G1-G5 done; G6/G7 (originals sev 0.3/1.0, missing tritan) running.
## VAL selection 2026-12-04: loop done (B1 20, B2 20, B3 20, B4 8, B6 20, B7 20 trials). Shortlist by VAL J_M1M2 (feasible): B1 0.896, B6 0.892, B3 0.883 (B7 0.878, B2 0.877, B4 0.783 not shortlisted). Real corrector C3 on VAL: infeasible (Tier-1 changed in 92/106 cells, 30 nat + 18 cap violations). TEST scoring started once (results/TEST_RUN_DONE lock).
## Final 2026-12-04: TEST scored once (lock results/TEST_RUN_DONE), extras, report.py/figs.py run, RESULTS_FULL.md written. Illum, LOSO CV not run.
