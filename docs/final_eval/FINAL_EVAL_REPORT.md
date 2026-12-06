# SemanticVision: final evaluation report (2026-12-05)

Machine: MacBook Air M1 (4P+4E cores, 8 GB), macOS 27.2.1, Python 3.12.6, Node 26.13.1, Playwright chromium 1255 (ANGLE Metal). Env log: `logs/stage0_env.log`. No git was run. No frozen file or hash was modified. Everything below was written under `docs/final_eval/`.

**Provenance rule.** "Fresh" = produced by a command run in this session (command and log are in the evidence column; the full command list is `reproduce.sh`). "Previously reported" = quoted from older docs and shown only for comparison.
**Two exceptions are stored rows, not fresh scores.** T1-T10 are recomputed this session from the stored per-cell rows in `eval_v2/results/rows` (written 2026-12-03/04). The TEST split was **not** re-scored, because `eval_v2/results/TEST_RUN_DONE` blocks it and I did not bypass the guard. Say so if you want a TEST re-score; it needs your decision.

**Load caveats.** The bench suite started while the tail of pytest and `native.verify` were still running, so the wall-clock-budgeted experiments (`solver_compare`, `traffic_replay`, `transfer`) differ from the previous run (`data/bench_vs_previous.csv`). The PAGP GPU run started with a 1-minute load average of about 10 left over from the CPU run (`pagp_gpu_fresh/*/report.txt`). Latency numbers are therefore indicative, not clean.

## a. Summary table

| # | Feature | Metric | Baseline | Fresh result | Verdict | Evidence |
|---|---|---|---|---|---|---|
| 1.1 | pytest (756 tests) | pass/fail/skip/xfail | n/a | 752 pass, 1 fail, 2 skip, 1 xfail (321 s) | FAIL (1 env/test defect) | `logs/pytest_all.log`, `data/pytest_all.xml` |
| 1.2 | eval_v2/tests | pass | n/a | 20/20 | PASS | `logs/pytest_eval_v2.log` |
| 1.3 | vitest | pass | n/a | 714 pass, 8 skip, 0 fail (88 files, 5 skipped) | PASS | `logs/vitest.log` |
| 1.4 | `tsc --noEmit` / `npm run build` | exit code | 0 | **exit 2** (`look.test.ts(9,71)` TS2345). `vite build` alone exits 0 | FAIL | `logs/tsc.log`, `logs/vite_build.log`, `logs/vite_build_only.log` |
| 1.5 | Playwright e2e | n/a | n/a | No Playwright test suite exists in `viewer/`. Playwright is used only by scripts, which I ran as the WebGL and Play drivers (rows 7.x and 8.x) | N/A | n/a |
| 1 | Perception | Machado/Sharma/CVD sim tests; CIEDE2000 vs CAM16 disagreement | n/a | Tests pass (inside 1.1). Disagreement 0.54% reflective, 0.68% emissive (20 seeds) | PASS (sim correctness); CAM16 check weak | `logs/bench_metric_disagreement.log` |
| 2 | Lighting model (K3) | F1 pooled over 6 lights, albedo -> SH-L2 | albedo-only | 0.622 -> 0.701 (sh2), 0.820 (sh2_full); Holm p = 0.029 and 0.0003; 20 seeds | SUPPORTED (smaller than the ".61 -> .85" claim) | `data/k3_lighting_holm.csv` |
| 3 | Solver | min dE00, success rate vs global daltonisation | global_dalt 4.16 / 0.27 | CD 9.16 / 0.98, DE 9.58 / 0.98; Holm p = 0.0012 and 0.0068; 16 held-out seeds | PASS | `data/paired_holm_solver_compare.csv` |
| 3b | NSGA-II / CSP | n/a | n/a | NSGA-II not exercised: no `bench/configs` entry (`bench/pareto.py` is optional and was not run). CSP cue assignment: only `cue_unresolved = 0` and `infeasible_train = 0` in solver_compare | UNTESTED / partial | `logs/bench_solver_compare.log` |
| 4a | Allocator (K4) | weighted success at equal budget | greedy / uniform / round-robin | MCKP (DP, Lagrangian) **does not beat greedy** (f0.15: 0.904/0.907 vs 0.911). It beats round-robin and, at 15% budget, uniform. All Holm p > 0.28 (n = 8 seeds, min Wilcoxon p = 0.0078) | NOT SUPPORTED as claimed (underpowered) | `data/k4_equal_budget_holm.csv` |
| 4b | Learned ONNX tier (K1) | relative optimality gap, latency, fallback | exact solver | Gap 0.05-0.26, ORT 2.4-2.7 ms vs ~1017 ms exact (about 400x), fallback 0-6%, violations 0, 1.19 MB, 163k params | SUPPORTED (small-n) | `logs/learned_report.log`, `data/learned/` |
| 5a | Stabiliser | flicker vs none | none = 85.3 | combined 51.3 (-34, Holm p = 0.0096). crit_success_final -0.064 (raw p = 0.028, Holm 0.39), latency +191 ms | PARTIAL: flicker down, latency cost | `data/paired_holm_stability_ablation.csv` |
| 5b | Lamp-state task 2 | n/a | n/a | not implemented in `eval_v2/tasks.py` | UNTESTED | section 11 |
| 6 | Calibration (K-calib) | pred_err, posterior width at 40 trials | random@40 | EIG 0.042 / 0.464 vs random 0.055 / 0.610 (t-test p = 0.034, 0.0013; 4 seeds, no Wilcoxon possible). **kind accuracy 0.33 (EIG) vs 0.29 (random)**, i.e. near chance | PARTIAL: parameter fit improves, CVD type is not recovered | `logs/bench_calibration_recovery.log` |
| 7a | B1 Python/TS parity | fixtures matching | n/a | TS vs **committed** fixtures: pass. TS vs **freshly regenerated** reference: **4 failures, 49 pass** | **FAIL** (committed fixtures stale vs current reference) | `logs/vitest_b1_parity_fresh_reference.log`, `logs/b1_fixture_diff.log` |
| 7b | B1 real WebGL (Apple M1, Metal) | rendered R_all; Tier-1 changes | Standard / Enhanced | mean B1 0.368, Enhanced 0.088, Standard 0.000 (18 cells, n = 1 each). Tier-1 changes 0 / 0 / 0 | B1 better; single-run | `data/webgl_final/cells_final.csv` |
| 7c | INTEGRITY_DE refusals | B1 cells refused | 5/8 (previous, Intel GPU) | **0/6** refused | improved; see caveat | `logs/webgl_summary.log` |
| 8a | Play mode, physics | enters Play, frame time, console errors | n/a | Play entered in road, dashboard and toy; frame p50 16.6 ms, p95 17.5-19.7 ms; 0 console errors. Movement not verified through the camera (null in Play) | PASS (smoke only) | `data/play_smoke.json` |
| 8b | Held-out dashboard | critical pairs exist? | n/a | **n_critical = 0 in all 3 dashboard conditions x 8 seeds**; pair metrics undefined (censored); task_success 1.0 including uncorrected 1.0 | no benefit demonstrable | `logs/transfer_censoring.log` |
| 9 | Server `/correct` | latency p50/p95, req/s | n/a | 4 objects: 7.6 / 9.4 ms cold, 4.0 / 4.8 warm; 100 objects: 79 / 114 ms cold, 60 / 96 warm (12.7 req/s) | measured | `data/server_latency.csv` |
| 10a | PAGP correctness | max abs dE00 vs sequential | <= 1e-9 | PASS 294 runs; Metal/hybrid <= 2.5e-11, CPU bit-identical | PASS | `logs/pagp_native_verify.log` |
| 10b | PAGP speed | speedup vs sequential C++ | 1.0 | NEON median 1.25x; OpenMP-10 median 2.43x (max 3.71x; efficiency <= 0.37); Metal median 2.33x; hybrid-policy median 4.10x. Speed vs the Python reference was **not** measured | PASS (correct, modest) | `data/pagp_cpu_fresh/summary.csv`, `data/pagp_gpu_fresh/` |
| 11 | Eval v2 open items | n/a | n/a | see section 11 | mostly NOT RUN | below |
| T1-T10 | Track B (stored rows) | see section c | n/a | T1-T6, T9, T10 hold; **T7 fails**; **T8 partly** | see c | `data/verdicts_t1_t10_recomputed.csv` |

## b. Per-feature sections

### Stage 1: test suites
- **pytest**, one failure: `tests/test_clip_compat.py::test_projected_normalised_and_old_path_fails`. The test calls `image_features(m, p, [img, img[::-1]])`. `img[::-1]` is a negatively strided numpy view. transformers 5.25.0's torchvision backend does `torch.from_numpy(image)` and raises "At least one stride in the given numpy array is negative". It is a test-input or dependency-version defect, and the product path is not shown to be broken (a `.copy()` would fix the test). The xfail is the documented shadow-model mismatch. Skips are one "run importance_report" and one "release build only". Slowest tests are 22 s.
- **tsc**: one error in a test file (`CanvasRenderingContext2D` vs `GPUCanvasContext`). The test passes at runtime. `npm run build` fails only because it chains `tsc` first.
- PAGP tests ran (Apple Silicon) and are part of the 752 passes. The core-hash test ran and passed (`core/allocator/learned.onnx` is present).

### 1. Perception
Correctness is test-based (Machado, Sharma CIEDE2000 and the CVD exports all pass in the full pytest). `metric_disagreement` (20 seeds, fresh): CIEDE2000 vs CAM16 disagree on 0.54% of reflective pairs and 0.68% of emissive pairs (95% CI 0.34-1.03%). The difference between them is not significant (Wilcoxon p = 0.93). The SPEC's concern that CIEDE2000 misjudges emissive small fields is **not borne out in this synthetic set**. `observer_gap`: held-out observers have a lower confusable rate than train (0.030 vs 0.056, p = 0.057, 5 seeds), so there is no evidence of a harder held-out set. Not measured: CVD simulation accuracy against a physiological ground truth (none exists), and confusion-graph quality beyond the K3 F1.

### 2. Lighting model
F1 over 6 lights x 20 seeds (`k3_ablation`, seed 0): albedo 0.622, sh2 0.701, sh2_shadow 0.751, sh2_cat16 0.763, sh2_full 0.820. Pooled paired Wilcoxon, Holm over 4 tests: p = 0.029, 0.004, 0.007, 0.0003. Per-light, Holm over 28 tests: night (all rungs) and street (full, shadow) hold. Day, dusk, fog and tinted mostly do not, and dusk sh2 is below albedo (-0.05, n.s.). **Previously reported:** ".61 -> .85". The fresh pooled result is .62 -> .82. The direction and size roughly reproduce, and the run is bit-identical to the committed bench CSV (`bench_vs_previous.csv`, max diff 0). The ".85" figure appears to be a subset or a different aggregation.

### 3. Solver
16 held-out seeds. Coordinate descent: min dE00 9.16 [8.59, 9.74], success 0.98, 310 ms. DE reference: 9.58, 0.98, 1265 ms. Global daltonisation: 4.16, 0.27. Local daltonisation and Kuhn 2008 are not significantly different from global daltonisation. CD vs global daltonisation: +5.0 dE, Holm p = 0.0012. CD is within about 0.4 dE of the DE reference at 4x less time. Cue/CSP: `cue_unresolved = 0`. NSGA-II/Pareto: not run.

### 4. Allocator and learned tier
Equal-budget solvers (8 seeds): f0.15 weighted success is uniform 0.051, round-robin 0.418, greedy 0.911, DP 0.904, Lagrangian 0.907, full 0.961. At f0.3 and f0.6 uniform equals or slightly exceeds MCKP. **MCKP does not beat greedy at any budget**, contradicting the K4 phrase "beats uniform, round-robin and greedy". With n = 8, nothing can pass Holm over 36 tests. The honest reading is that MCKP beats the naive baselines only at low budget, and is untested vs greedy at adequate power. Bandit: +0.131 under distribution shift (Holm sig.). Kalman predictor: recall 0.89 vs 0. Learned ONNX (`bench.learned_report`, scale small, 80 samples per split): relative gap 0.155 (train), 0.097 (held-out observers), 0.054 (held-out scenes). Fallback rate 0.00-0.06. `tier rel` goes negative on held-out splits, meaning the deployed tier beats the exact reference there, from the verification step and not from the network alone. Quality vs time budget: a separate budget sweep is covered by `allocator_quality` only.

### 5. Stabiliser
14 seeds. Flicker none 85.3, EMA 56.6, hysteresis 70.7, slew 70.1, event-driven 59.5 (excess 38.0 -> 9.3 for EMA), combined 51.3. Costs: EMA latency +215 ms with critical-success -0.077. Combined +191 ms. Hysteresis, slew and event-driven keep critical success within noise.

### 6. Calibration
4 seeds only (config default), so Wilcoxon is undefined. EIG beats random at equal trials on posterior width at 20-40 trials (t-test). Predictive error 0.107 -> 0.041. Log-k error 0.257 -> 0.122. **CVD kind accuracy stays at 0.29-0.38 throughout, so the calibration does not recover observer type.** Simulation-only (no humans).

### 7. B1 variant
- **Parity.** `eval_v2/b1_parity.py` regenerates deterministically (two runs byte-identical). It differs from the **committed** fixtures in 19 of 20 files, with differences in colours (up to 1.0), objective (0.022), Kendall (0.0065) and `sim_after` (up to 14.8). The TS port passes against the committed fixtures (104/106 vitest, 2 skipped) but fails 4 of 53 parity checks against the fresh reference (`alt_g02_protan0.7` colour off by 1.0, three metric checks off by up to 0.0065). Conclusion: the committed fixtures are stale relative to the current Python reference or environment, so the "parity 18/18" claim does not hold today. A tie-flip or version drift is the likely cause, unconfirmed.
- **Real WebGL** (Apple M1 Metal, float render targets, 18 cells, one run each, TEST untouched): rendered R_all, mean over six scene/observer triples: Standard 0.000, Enhanced 0.088, B1 0.368. B1 per triple is 0.689 (city deutan), 0 (city protan 0.5), 0.059 (city tritan), 0.854 (road deutan), 0 (road protan 0.5), 0.607 (road tritan). Tier-1 changes are 0 for all three variants (**previously reported:** Standard and Enhanced changed Tier-1; here the strict rendered measure shows none). SSIM B1 0.993 and Kendall B1 0.675 vs Standard 0.773, so relationship preservation is worse. Solve time B1 83 ms vs Enhanced 373 ms. Protan 0.5 gives no correction in any variant. Standard and Enhanced still end in a rollback-rejected state (1 rejection and 5-21 rollbacks per cell).
- **INTEGRITY_DE** (City street VAL capture, bracket predictor): B1 was refused in **0/6** cells (previously 5/8). The harness-side metric (legacy point predictor, `integrity_over`) still flags objects above 6 dE in 4 B1 cells (max 15.5), but the engine acted on none. That is the false-positive pattern 3F described, now neutralised. It also means the guard has not been shown to catch a real failure in this run (no injected-fault run, since the stress harness was not re-run).

### 8. Play, physics, held-out dashboard
Play smoke is above. Vitest covers movement, missions and physics (all pass). Held-out dashboard: `transfer` (8 seeds) gives `n_critical = 0` and `no_critical = 1.0` for dim, glare and normal in every seed, so every critical-pair metric is censored. Task success is 1.0 for both corrected and uncorrected, so a ceiling. Traffic night and rain have 37.5% and 50% of seeds with no critical pair. The dashboard result therefore shows no regression but cannot show benefit. Pipeline total about 91 ms on dashboards, 139-164 ms on traffic.

### 9. Server
Real HTTP to `core.server:app`, cold means the first object's albedo is jittered each request. Cold-vs-warm gaps of 3.6 to 19 ms suggest the signature cache may absorb part of the "cold" jitter, so cold is a lower bound. Concurrency does not scale: 100 objects gives 13.2 req/s at 4 clients and 13.1 at 8, with p95 903 ms (the server is effectively serial). Full table: `data/server_latency.csv`.

### 10. PAGP
Correct to 2.5e-11. OpenMP-10 gets 2.4x median (efficiency 0.22-0.37 on 4P+4E cores). Metal alone is slower than CPU below about 11.5k distances (tuning crossover threshold 11556, fraction 0.9 chosen by the rule). Hybrid-policy 4.10x median, and 19.8x on the largest held-out workload. Not measured: CPU/GPU utilisation, memory, P99 frame time.

### 11. Eval v2 open items
| Item | Status | Reason |
|---|---|---|
| Illuminant re-renders | Not run | `illum.py` writes into `eval_v2/data` and includes TEST scene g12 |
| Leave-one-scene-out CV | Cannot run | No code |
| supplied01 baseline | Cannot run | Needs the paper at `eval_v2/refs/supplied01.*` |
| B5, B8 | Cannot run | No method files (`eval_v2/methods` stops at B1-B4, B6, B7) |
| Cue augmentation | Cannot run | No code |
| Shipped-settings run | Not run | `eval/run_all.sh` writes into frozen `eval/results` |
| Lamp-state task 2 | Cannot run | Not in `eval_v2/tasks.py`; only the `test_lamp_gate` unit tests exist |
| Temporal stability | Covered | `stability_ablation` (bench), not the Track A `eval/stability.py` |

## c. Claims vs evidence

**Headline T1-T8 (recomputed from stored rows; TEST not re-scored).**
- T1 held: B1 beats Standard v2 (+0.306), Enhanced (+0.312) and daltonise (+0.391), all CI lower bounds > 0 and Holm p < 1e-11 (5 test scenes).
- T2 held: 0 of 576 cells with a Tier-1 change.
- T3 held: SSIM 0.987, p5 0.955, pixel dE00 0.88, naturalness violations 0.
- T4 held: gain over none 0.631 (M2) and 0.740 (M3).
- T5 held: 200 observers, mean gain 0.736, p5 0.452, worst 0.404.
- T6 held (note the CNN's top-noise-level gain is 0.078).
- **T7 FAILED**: Kendall vs Enhanced -0.121 (CI -0.165 to -0.074), vs Standard -0.095. The metric is not saturated (SD 0.26). Real WebGL agrees: B1 Kendall 0.675 vs Standard 0.773.
- **T8 PARTLY**: 3 of 4 components contribute; `no_chroma_boost` dJ = 0.0019 (CI -0.0026 to 0.0090) does not.
- T9 held (22 perturbation conditions, 0.95 retained gain; the real-illuminant part is not run). T10 held (p95 0.090 s, Python offline).
- T8 "partial hold" and T7 "failure" both reproduce from the stored rows.

**Supported:** CD and DE beat the daltonisation baselines (fresh, 16 seeds); the lighting ladder improves F1 (fresh, 20 seeds, Holm); the learned tier is about 400x faster with a small gap and fallback; PAGP correctness; Tier-1 is never changed by B1 (stored rows and fresh real WebGL); flicker is reduced by the stabiliser.
**Not supported or contradicted:** MCKP beating greedy (K4); ".61 -> .85" exactly; B1 parity "18/18" against a freshly regenerated reference; K2 robust > point under profile error (see below); observer-type recovery by calibration.
**K2 (posterior-robust).** `profile_error` (4 seeds): point min dE 9.04 / success 0.97; CVaR 7.62 / 0.97; worst 7.11 / 0.97. Under wide-error observers, point 9.18 / 0.97 vs CVaR 7.08 / 0.83 vs worst 5.46 / 0.54. Robust variants are **not** better than point on any listed arm, so K2 is not supported by this run (n = 4, low power).
**Untested:** any benefit for real people (no human study); K5 black-box/self-labelling gap (`blackbox/` empty, spec says not implemented); illuminant re-render; LOSO; held-out dashboard benefit (no critical pairs exist).

## d. Failures, blockers, limitations
1. `test_clip_compat` fails: negative-stride numpy view vs transformers 5.25.0.
2. `tsc --noEmit` and `npm run build` fail on `look.test.ts:9` (pre-existing, noted in PROGRESS since Phase 1).
3. B1 committed parity fixtures are stale vs the regenerated Python reference; the TS port fails 4 of 53 checks against the fresh reference.
4. TEST split cannot be re-scored (guard `TEST_RUN_DONE`). T-verdicts are stored-row recomputations.
5. Load contamination of wall-clock-budgeted benches and the PAGP GPU run start (see top).
6. Small samples: calibration 4 seeds, profile_error 4, allocator 8, WebGL one run per cell, 2 scenes (road is DEV, city_street is VAL; no TEST). No GPU other than the M1, and previous real-WebGL data came from an Intel Iris Xe.
7. The WebGL harness's `integrity_over` metric is the legacy predictor; the guard's catch rate was not re-tested with injected faults.
8. Server cold latency may include cache hits; concurrency is effectively serial.
9. `bench/results/*` and the profile DB (`bench/logs/profiles.sqlite`, which gained several profiles from my `makeProfile` calls during pilots and probes) were not otherwise changed. A fresh `native/build` rebuild was triggered by `pagp_cpu`.
10. **No human study. Everything here is simulation, model observers and image metrics.**

## e. Fresh scores (out of 10)
| Dimension | Score | Reasoning |
|---|---|---|
| Functionality | 7.0 | 752 of 756 tests and 714 of 722 vitest pass; solver, learned tier, PAGP and B1 work and are measured. Held back by: calibration does not recover observer type, MCKP gives no gain over greedy, robust K2 has no demonstrated gain, concurrent `/correct` is serial, and B1 gives no correction at protan 0.5. |
| Code quality | 6.5 | Strong test discipline and determinism (bench reruns reproduce bit-for-bit). Weak spots: broken `tsc`/build gate, stale committed fixtures, a test that breaks on a dependency bump, core frozen by hash which blocks fixes. |
| Documentation | 8.0 | Extensive pre-registrations, phase reports and known-gaps lists, and honest negative results. Some claims have drifted from the data (.85, parity 18/18). |
| Originality | 7.5 | The combination (observer-conditioned, lighting-aware, budgeted, engine-agnostic) is distinctive. Individual components are known methods. |
| Completeness | 6.0 | K5 black-box/self-labelling not built; several eval-v2 items unrunnable; no human study; dashboard held-out has no critical pairs; NSGA-II not benchmarked. |

## f. Remaining work, by priority
1. Fix the CI gate: `look.test.ts:9` type error and the `img[::-1]` test. Cheap and unblocks `npm run build`.
2. Regenerate or reconcile the B1 parity fixtures and decide which side is authoritative (find the tie-flip or version drift). Re-run vitest.
3. Decide on a TEST re-score. This is your call, because the pre-registration allows TEST once.
4. Raise seeds on K2 (profile_error), calibration and allocator to at least 20 so Holm tests can pass or fail meaningfully. Rerun K4 vs greedy.
5. Find or build a held-out dashboard condition with critical pairs. The current one is at ceiling.
6. Real-WebGL B1: more scenes including a TEST scene via the approved path, repeats per cell, an injected-fault run for the guard, and protan 0.5.
7. Investigate why calibration does not recover observer type, and the Standard/Enhanced rollback-rejected endings in WebGL.
8. Make the server concurrent (or document it as serial). Re-time on an idle machine.
9. Build the K5 labeller comparison and the missing eval-v2 items (illuminant re-render, LOSO, supplied01, lamp-state task 2).
10. A human pilot via ethics approval.
