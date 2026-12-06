# MASTER_REPORT
Hardware/runtime: Apple M1 8 GB, macOS 27.2.1, Python 3.12.6; commands in REPRODUCIBILITY.md. Hashes: config/manifest.json. Frozen config sha256: see config/frozen_config.sha256 (frozen before any analysis output of this evaluation; earlier-session results of v3.2/v3.3 were seen, disclosed).
## Experiments executed
| id | what | result file | status |
|---|---|---|---|
| A1 | main evaluation on stored rescored rows, families P (6 scenes) and R (6 scenes, exploratory), strata PD/TRI, severities | RESULTS_MASTER.csv, data/RESULTS_MASTER_P_R.csv, contrasts_*.csv, rcc.csv | done |
| A2 | object-level collection g28-g33 sev 1.0 (FCR, selectivity, CVC, CAM16 vs dE00) | data/RESULTS_OBJECTLEVEL.csv, objectlevel_cells.csv, cvc_objects.csv | done (B3 excluded) |
| A3 | B1 component ablation (real code), 36 jobs | ABLATION_RESULTS.csv | done |
| A4 | Enhanced-port ablation, 12 jobs | ABLATION_RESULTS.csv | done; port != shipped corrector |
| A5 | sensitivity/robustness | data/sens_*.csv | done |
| A6 | timing (3 repeats, 540 method-view timings) | data/timing.csv, timing_env.json | done, machine not idle |
| A7 | statistics, 18 figures, 10 tables, tests (9 pass) | FIGURES/, TABLES/, code/test_ieee_eval.py | done |
## Failed / not completed
- B3 CMA-ES: non-reproducible, excluded (single stored draw in Table 3 only).
- Hue-rotation baseline (Huang07): no frozen implementation; not run. Rasche05 and 2018+ methods: not implemented.
- Kuhn 2008 and Machado & Oliveira 2010 full texts not read (PDF not text-extractable here / 10 MB limit): fidelity of KUHN08/MO10 to the papers is unverified; only abstracts and the authors' tutorial were read.
- Ablations of time-to-contact, state-change, role classifier, CVD-risk weighting: not possible in this pipeline.
- CAM16 separation rate: not reported (no validated CAM16 threshold); only gain agreement. FCR/CVC/selectivity: severity 1.0 only; no tests.
- Rescored CIs for B3/B6 from earlier docs not reused. Image-level Tier-1 (de1 mode) vs object-level exact mode differ between methods; Tier-1 comparison across methods is therefore indicative.
- Tritan: no method shown to beat random under S_BRE; simulator-dependent.
- Human-subject validation: none; not claimed.
## Key results
See IEEE_ACCESS_EXPERIMENTAL_SECTION.md; tables T01-T10; deviations DEVIATIONS_IEEE.md.
## Dataset versions
Family P rows: docs/final_eval_v4/data/rescored/v33/rows (sha in manifest); family R: v32. Captures docs/final_eval_v3/v3_3/data/captures g28-g33 (manifest). Not modified: all existing results and sources.
