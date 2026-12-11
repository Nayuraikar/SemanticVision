# CGVR Research Analysis

**Status:** evidence-backed research chapter, updated 2026-12-11. This repository uses “CGVR” as the colour vision deficiency research component of SemanticVision. It is an accessibility research prototype, not a diagnostic system. The existing [`CGVR.md`](CGVR.md) remains the scene-library validation report; this chapter does not replace it.

The authoritative numerical records are [`RESULTS_FULL.md`](RESULTS_FULL.md), [`paper/09_results_other_components.md`](../paper/09_results_other_components.md), and the versioned evaluations in `docs/final_eval_v3/`, `docs/final_eval_v4/`, and `docs/final_eval_v5/`. This document summarizes rather than silently overwriting their protocol-specific conclusions. “Improvement” below means improvement on the named simulated metric under the stated experiment, not a demonstrated benefit to CVD users.

## 1. Introduction

SemanticVision investigates whether an observer-conditioned correction pipeline can improve access to colour-coded information in dynamic 3D scenes while controlling changes to scene colours, preserving selected objects, and respecting a computation budget. Its code implements simulation, perception, correction, calibration, importance estimation, allocation, and rendering as separate stages. PAGP is a separate parallel-computing study and is not part of the CGVR correction evidence.

## 2. Problem statement

Given an observer model and a scene snapshot, identify nearby or task-relevant object colours that become difficult to distinguish under simulated CVD, select feasible palette changes, check the rendered/object-level result, and use non-colour cues for unresolved pairs where supported. A colour simulator estimates an appearance transformation; a correction method changes colours to address a task. The two are not interchangeable.

## 3. Motivation

Colour-coded indicators, paths, hazards, and status objects can carry task meaning in a 3D scene. Isolated patch distances do not represent all of scene context: illumination, object size, adjacency, labels, task priority, and view influence the system’s decisions. The project therefore measures simulated pair separation, preservation, task proxies, solver feasibility, and runtime as distinct outcomes. No study with CVD participants has evaluated this prototype’s correction benefit.

## 4. Background on CVD

The implementation represents protan, deutan, and tritan observer classes, with severity where supported by a simulator. CVD is heterogeneous; anomalous trichromacy and dichromacy are not a single response profile. A simulated observer is a computational condition, not a clinical assessment or a substitute for lived-experience validation.

## 5. Existing CVD simulation approaches

The runtime observer path uses a Machado-style severity matrix model. `core/perception/cvd.py` also implements Vienot and Brettel-style transforms. The evaluation has separate simulator conditions: M1 is Machado; M2 uses independent Vienot constants for protan/deutan and a Brettel/Vienot tritan approximation; M3 is a Brettel projection in cone space. The method-specific support differs: do not imply all three models have the same tritan validity or severity behavior. `docs/PROGRESS.md` records unresolved constant/projection details, and the audit in [`paper/01_background_related_work.md`](../paper/01_background_related_work.md) records verified and unverified portions of baseline fidelity.

The code applies transforms to linear RGB. Machado matrices provide severity interpolation for all three types. Vienot is available in code and used by offline evaluation, but the tritan path is approximate. Brettel is also implemented; below full severity it blends with identity. Exact algorithmic caveats are retained in `docs/PROGRESS.md`, `docs/EVALUATION.md`, and the frozen protocol.

## 6. Existing CVD correction approaches

Prior correction approaches include saliency-aware recolouring, contrast enhancement with naturalness constraints, error redistribution, hue shifts, and optimization-based recolouring. SemanticVision evaluates several baselines and methodological approximations. Fidelity labels matter: a palette-level adaptation is not a full reproduction of an image-level method. The audited baseline status is in [`paper/01_background_related_work.md`](../paper/01_background_related_work.md) and [`paper/04_methodology/baselines.md`](../paper/04_methodology/baselines.md) where present.

## 7. IEEE Access literature review

The verified 2020+ IEEE Access set located for this focused review contains two relevant studies, not 10–15: Li et al. (2020) recolour images to preserve saliency, and Cwierz et al. (2021) validate a VR colour-vision test against its physical counterpart. The latter informs display and calibration validity, but it is not a correction technique. The nearest selected work on personalized contrast/naturalness correction is Zhu et al. (2022), published in *IEEE Transactions on Multimedia*, not IEEE Access. Full comparison and links are in [`paper/CGVR/literature_review.md`](../paper/CGVR/literature_review.md); verified BibTeX is in [`paper/CGVR/references.bib`](../paper/CGVR/references.bib).

No unsupported paper count has been filled with generic colour-science or unrelated IEEE Access papers. Older foundational simulation and colour difference papers are labeled as such.

## 8. Comparative literature analysis

| Research | Year / venue | Main problem and method | CVD model / metric | Optimisation / evaluation | Limits relative to CGVR |
|---|---|---|---|---|---|
| Li et al., “Saliency Consistency-Based Image Re-Colorization for Color Blindness” | 2020, IEEE Access | Reference-image/co-saliency guided image recolouring | Simulator details and exact objective metrics are not reported in the accessible abstract | Objective comparisons and subjective evaluation with green-blind participants; numerical effect and sample size not reported in abstract | Image saliency, not dynamic 3D object meaning or budgeted correction |
| Cwierz et al., “On the Validity of Virtual Reality Applications…” | 2021, IEEE Access | Virtual FM-100 Hue test against physical test | CVD group included; no correction simulator | 17 normal and 3 CVD observers; comparable functionality and diagnosis, with a scale/HMD difficulty difference | Validity of VR test apparatus, not recolouring |
| Zhu & Mao, CVD recolouring survey | 2021, *The Visual Computer* | Taxonomy and synthesis of correction and evaluation | Reviews multiple approaches | Summarizes contrast/naturalness measures and subjective evaluation | A survey, not a new intervention; methodologies are heterogeneous |
| Zhu et al., personalized recolouring | 2022, IEEE Transactions on Multimedia | Degree-adaptable image recolouring balancing contrast and naturalness | Severity-dependent CVD model; exact numerical comparisons are in the article | Constrained optimization, quantitative comparisons, 14 CVD volunteers | Stronger human evidence than CGVR; image-domain, not scene-level 3D |
| Machado et al., severity simulation | 2009, IEEE TVCG | Physiologically based simulation | Protan, deutan, tritan with severity | Experimental validation with CVD and normal groups | Simulation validation does not establish correction benefit |
| SemanticVision CGVR | Current repository | Observer-conditioned, lighting-aware object palette correction | Machado runtime; offline evaluation includes independent Vienot/Brettel-derived scoring; CIEDE2000 and CAM16-UCS | Coordinate descent; optional offline NSGA-II front; MCKP allocation. Seeded simulations and model-observer tasks | No human correction study; generalisation and semantic preservation remain unresolved |

The detailed matrix marks missing evidence as “Not reported” and does not directly rank values from incomparable tasks: [`paper/CGVR/paper_comparison.csv`](../paper/CGVR/paper_comparison.csv).

## 9. Research gaps

The gap matrix distinguishes cross-study synthesis from project investigations and author-stated limitations: [`paper/CGVR/research_gap_matrix.csv`](../paper/CGVR/research_gap_matrix.csv).

- **Simulation versus correction:** simulation papers model altered appearance; correction papers modify it. CGVR evaluates correction under multiple simulated observers, but has no human benefit endpoint.
- **Separation versus meaning/preservation:** contrast improvement can alter other colours. The project measures preservation, selected-object protection, scene/task proxies, and pair separation; those controls do not prove that people retain the intended interpretation.
- **Metric and viewing condition:** CIEDE2000 and CAM16-UCS can produce different pair decisions. The code measures disagreement and context effects, but has no observer-fitted validation establishing which metric is preferable for this task.
- **CVD type and severity:** the model family supports differing types, but evidence is not uniform across models; tritan transfer and calibration type recovery are weak or unresolved.
- **Complex 3D context:** scene roles, lighting, views, and dynamics are evaluated, but scenes are largely procedural/author-authored and no controlled CVD user study tests task completion.
- **Budget and reproducibility:** MCKP evaluates resource-constrained tier selection, but real-time transfer can skip work and wall-clock results vary by machine.
- **Calibration:** simulated recovery improves probe prediction with more trials, but this is not validated on real observers or calibrated displays.

Explicitly stated author limitations include the lack of a human study and use of synthetic scenes/model-observer proxies. The broader novelty ledger also identifies untested human validation, tritan validity, large-scene/scene-view generalisation, and some offline methods as open issues. We do not claim a first.

## 10. Research objectives

1. Detect object-pair confusability under observer and viewing conditions.
2. Find feasible palette changes balancing simulated separation against colour change/preservation constraints.
3. Verify results in scene/object context and retain unresolved cues for escalation.
4. Estimate observer parameters by adaptive calibration and allocate limited solve time.
5. Evaluate these mechanisms separately using seeded simulation and independent scoring models where available.

## 11. Proposed CGVR architecture (implemented path)

```text
scene snapshot + lighting + object metadata + observer/profile
                         │
             lit colours and view geometry
                         │
     CVD simulation → perceptual pair distances / graph
        Machado runtime; offline M1/M2/M3 scoring
                         │
     priority and feasible palette problem (Lab / ΔE00)
                         │
 coordinate descent + constraint projection + verification
                ┌────────┴─────────┐
        unresolved pairs      corrected palette
        non-colour cues        → light/albedo overrides
                └────────┬─────────┘
          MCKP tier allocation and temporal stabiliser
                         │
                Three.js scene renderer
```

This is a conceptual flow from the implementation, not a claim that every experiment uses the live path. Track B algorithms, baseline implementations, and NSGA-II are offline experiments and must not be described as shipped runtime components.

## 12. CVD simulation methodology

`core/perception/cvd.py` exposes Machado, Vienot, Brettel, and a dispatcher. RGB is linearized before matrix/cone transforms. Training observer samples use Machado with sampled severity; held-out evaluation samples use Brettel or Vienot families with severities and observer-parameter jitter as specified in each frozen protocol. Model labels and shared-simulator circularity are defined in [`docs/EVALUATION.md`](EVALUATION.md) and `eval_v2/PREREG_V2_FROZEN.md`. The simulation implementation tests are correctness checks, not human validation.

## 13. Perceptual colour evaluation

`core/perception/color.py` implements sRGB/linear RGB/XYZ/Lab, CAT16 adaptation, CAM16-UCS, and CIEDE2000. The runtime objective and most reported separation thresholds use CIEDE2000. CAM16-UCS is an alternative for comparison and contributes to lighting-aware pair detection; it is not a second independent human outcome. The `metric_disagreement` experiment measured pair-decision disagreement of 0.4% in emissive, 0.0% mixed, and 0.5% reflective synthetic conditions (12 seeds). These rates are conditional on the generated data and chosen thresholds. They do not prove metric equivalence.

## 14. Optimisation methodology

The live solver in `core/solver/solver.py` uses Lab-space grid initialization and coordinate descent. Candidate colours are projected to per-entry ΔE00 bounds and gamut/scene constraints; the system rechecks pair feasibility and can retry with increased penalties before exposing unresolved pairs to cue assignment. The objective includes separation, deviation/naturalness and configured constraints. The solver checks a wall-clock deadline and reserves time for verification. Exact objective terms and defaults are in `core/solver/problem.py` and `core/solver/solver.py`.

`bench/pareto.py` has an **optional offline NSGA-II** script with two objectives: maximize soft-min pair separation and minimize mean colour deviation. The code defaults to population 40 and 40 generations, with blend crossover and Gaussian mutation; these are script defaults, not settings for the live corrector. No canonical NSGA-II result artifact was found in the repository. Do not claim a completed NSGA-II benchmark or convergence result. Differential evolution is an offline reference in solver code; it is not the live optimizer.

## 15. Calibration methodology

The calibration UI chooses same/different or slider stimuli from a pool using expected information gain over a particle posterior. It estimates mixture weights/effective severity, sensitivity parameters, and background terms. Default configuration in `calibration/session.py`: 1,200 particles, at least 12 and at most 50 trials, target normalized 90% posterior width 0.4. These defaults describe the implementation, not a calibrated clinical test. Calibration is explicitly not diagnosis.

## 16. Experimental setup

The evidence spans several protocols; sample sizes must not be pooled:

- Original Track A H1–H8 and later coverage extensions: frozen conditions, authored captures, multiple simulator and image/task metrics.
- Track B T1–T10: offline experimental methods, DEV/VAL/TEST split and a one-time locked TEST evaluation; no B5 implementation.
- Core method experiments: seeded synthetic scenes and held-out simulated observers for solver, lighting, metric, calibration, importance, allocator, learned tier, stability, and transfer.
- Rendering checks: procedural scenes and real-WebGL/browser validation checks; these verify execution or image output, not user effectiveness.
- Scene-library checks: see [`CGVR.md`](CGVR.md), with five procedural GLBs and one traffic stand-in; the GLBs are fictional generated scenes.

Raw image and array captures are partly git-ignored. Stored rows/CSV sidecars support the documented analyses, but some image-level recomputation is unavailable in a clean checkout. The test-run lock in `eval_v2/results/TEST_RUN_DONE` prevents rerunning the locked final TEST analysis.

## 17. Experiment-by-experiment results

The detailed row-level index of configured benchmark experiments, frozen evaluation families, and explicitly unmeasured methods is [`paper/CGVR/experiment_inventory.csv`](../paper/CGVR/experiment_inventory.csv). The table below gives the main quantified outcomes; exact definitions, uncertainty intervals, and verdicts stay in the linked source reports. `Not measured` means there is no result to report, not a zero effect.

| Experiment / question | Conditions, baseline, metrics | Actual result and interpretation | Limitations / source |
|---|---|---|---|
| Perception implementation checks | Machado/Vienot/Brettel transforms, Sharma CIEDE2000 pairs, CAM16/CAT16 unit and parity checks | Numerical/code parity checks pass as recorded; these establish implementation consistency only | Published constants/certain tritan paths remain unverified; `docs/PROGRESS.md`, `tests/` |
| Lighting K3 | 12 seeds; albedo vs SH-L2, shadows, CAT16; confusion-pair F1 | SH-L2 0.631→0.736 (+0.105, 95% CI [0.057,0.156], Holm p=.007); CAT16 adds +0.075 [0.055,0.099], p=.003; shadow marginal effects not significant; full 0.800 | Synthetic renderer and observer models; no human or real-illuminant validation. `paper/09_results_other_components.md` §9.1 |
| Metric disagreement | 12 seeds; CIEDE2000 vs CAM16-UCS confusable decisions | 0.4% emissive, 0.0% mixed, 0.5% reflective disagreement | Limited to generated pair distributions/thresholds; not a perceptual equivalence test. §9.2 |
| Coordinate-descent solver | Held-out generated conditions; no correction, global/local daltonisation, Kuhn 2008 approximation; min ΔE00, success, deviation, naturalness, runtime | v3 bench, 10 seeds: min ΔE00 8.953 vs 4.338 global daltonisation (+4.615), success .906 vs .324 (+.581); not significant vs a distinct DE baseline on key metrics (see paired table) | Small simulated scenes; baseline fidelity varies. §9.3 |
| Lighting-aware live correction and scene rendering | Track A C0–C6; Standard/Enhanced and other conditions; M1/M2/M3, R_all, SSIM, task AUC, fidelity, time | On TEST, C3 Enhanced R_all .404 and R_M2 .552 vs C0 .000/.273; C3 SSIM .979. C3 does not establish universal superiority; frozen hypotheses include failures | Shared M1 circularity, proxy metrics; see full table and H1–H8. `RESULTS_FULL.md` §§4,6 |
| Track A hypotheses H1–H8 | Frozen protocol, unchanged verdicts | H1 failed; H2 failed; H3 held; H4 partly; H5 partly; H6 failed; H7 mixed/partial; H8 failed | Preserve frozen verdicts; `RESULTS_FULL.md` §4.1 |
| Track B methods and baselines | DEV tune, VAL selection, one locked TEST; C0–C6, B1–B7, X1–X6; B5 not implemented | Full per-condition values and T1–T10 verdicts in `RESULTS_FULL.md` §5. No single aggregate score is appropriate. B1/T1 etc. have scope-specific outcomes and caveats | Offline methods, approximated baselines, limited TEST and seeded scenes; frozen records are authoritative |
| Enhanced ablation grid | 105 cells/14 scenes, eval-side approximate port; R_M1/M2/M3, R_all, Kendall, SSIM, naturalness, J | Removing naturalness raised separation but degraded preservation: port J_M1M2 .735 full vs .766 without naturalness; difference -0.031, scene-cluster CI [-.072,-.004], Holm p=.007 | This is an approximate eval reimplementation, not a code-level ablation of shipped solver. `RESULTS_FULL.md` §4.3 |
| Solver method/optimization comparison | Coordinate descent, differential evolution, baselines; held-out solver experiments | Coordinate descent provides the live default. DE is an offline comparator. No verified NSGA-II output found | Do not claim NSGA-II convergence or improvement. `paper/09_results_other_components.md` §9.3; `bench/pareto.py` |
| Calibration recovery | Four seeds × six held-out simulated Brettel/Vienot observers; prior, adaptive EIG, random stimuli; probe prediction error/log-k error/posterior width/type accuracy | Four-seed run: .107 prior → .066 at 10 → .050 at 20 → .041 at 40 trials; random at 40 .055. The independent v3 12-seed run gives .105 → .064 → .057 → .044; random at 40 .051. Type accuracy remains near chance in both; mean stopping ~38 trials and mild profiles often hit max trials | Two runs, not pooled or substituted. Simulated observers only; real calibration/display validity untested. `paper/data/final_eval__data__bench__calibration_recovery__calibration_recovery_summary.csv`; `paper/data/final_eval_v3__data__bench__calibration_recovery__calibration_recovery_summary.csv`; `paper/09...` §9.6 |
| Profile error / posterior robust correction | Five seeds × three held-out true observers; point vs CVaR/worst under profile errors | Robust settings did not improve the general profile-error case; correct-profile CVaR/worst reduce min ΔE00 vs point by ~0.98/~1.39 while success stays ~.996 | Synthetic posterior samples; robust tail can be over-conservative. `docs/PROGRESS.md`; `paper/09...` |
| Importance estimator | 12 seeds, held-out scenes; MLP vs rules; Spearman and top-20 overlap | Spearman .61 vs .39, top-20 .63 vs .25 (p<1e-7 per progress log) | Labels and MLP use same synthetic task/generator assumptions. `docs/PROGRESS.md` §importance |
| MCKP allocator quality | Held-out seeded tasks, equal budgets; DP/Lagrangian vs greedy/uniform/round-robin; weighted success/min ΔE00 | At budget fraction .3, real solver n=30/8 seeds: Lagrangian weighted success .947 vs greedy .744, uniform .722, RR .804; at .6 uniform .960 ≈ Lagrangian .955. n=50/4 seeds comparisons not significant after Holm | Advantage depends on budget/workload; tight budgets can tie greedy; `docs/PROGRESS.md`; `paper/09...` §9.4 |
| MCKP scaling | Synthetic workloads from measured tier rows; benefit/cost quality, LP bound, time | Lagrangian overhead about 0.2–0.5 ms at 50 items and 35–43 ms at 5,000; DP about 266 ms at 5,000 | At 5,000 items, overhead can consume or exceed small frame budgets. `paper/data` allocator scaling outputs and progress log |
| Online bandit allocation | Static measured MCKP vs LinUCB under changing gain | Under gain shift, achieved .84 vs .46 of oracle; no-shift results are in stored tables | Synthetic sequential workloads; not user outcomes. `docs/PROGRESS.md`; `paper/09...` |
| Entry predictor | Predict scene entries ahead; recall/precision/lead time | Recall .89, precision .76, lead .75 s | Synthetic streams; not a correction benefit measure. `docs/PROGRESS.md` |
| Learned tier | Small training run, held-out observer/scene splits, exact solver and no-correction comparisons; success/runtime | Raw model success .988/.994/.986/.993 across four reported splits; verified tier 1.000 with 2.75% fallback; median ~5 ms vs 1,000 ms exact budget | Exact target is budget-limited; training synthetic, asset/model ignored in Git, some split leakage caveats. `docs/PROGRESS.md` learned solver phase |
| Temporal stability | 14 valid seeds/16; raw frame solve vs event-driven, EMA, hysteresis, slew, combined; flicker, critical success, latency | Flicker excess 25 raw → 0.8 event-driven / 4.6 combined; critical success .997 raw vs .974 event / .727 combined; latency ~1 ms vs 14 / 186 ms | Combined stability trades success and latency; two seeds skipped; lighter solver and simulated compute. `docs/PROGRESS.md` K4 |
| Traffic replay / transfer | Six seeds, day/night/fog/rain; held-out observers; correction success, latency, censoring | Critical hazard pairs are sparse and about half of pair-observer cells are censored in some environments; resolved-pair latency and first display are reported in progress | No ranking is justified under heavy censoring; fog handling incomplete. `docs/PROGRESS.md` traffic phases |
| Dashboard transfer | 8 primary seeds, 40 ms; 6 secondary seeds, 500 ms | Dashboard contained no critical pairs in all primary/secondary cells, so separation and success gaps are undefined. At 40 ms the allocator skipped all groups; 500 ms included tier use | Transfer benefit is untested, and all-skip colour round-trip artifact noted. `docs/PROGRESS.md` K5 |
| Scene library/browser validation | Scripted checks, five procedural GLBs plus road stand-in; ΔE00 lamp pair and UI checks | PASS checks in `CGVR.md`; railway lamp pair ΔE00 29.0→32.3, second model 34.5 in one scripted run | Evidence of rendering/interaction only; one run per check, no CVD-user test, scenes fictional/procedural. `CGVR.md` |
| Human correction study | No participants in correction study | Not measured | Draft protocol only: `docs/STUDY_PROTOCOL.md` |

There are also evaluation-specific experiments, ablations, Track B methods, model-observer tasks, simulator transfer analyses, illuminant perturbations, performance probes, and rendering checks in versioned directories. They are not collapsed into the table above; consult source reports for exact conditions. Explicitly not run or unverified: real-illuminant re-render, leave-one-scene-out tuning, supplied01, some lamp/temporal tasks, calibrated display evaluation, human correction study, and a reproducible NSGA-II output.

Existing research visualisations with recorded source data include the lighting ablation F1 plot ([paper figure](../paper/figures/09_v3_lighting_ablation_F1.png)), Track B preservation trade-offs ([R versus SSIM](../eval_v2/results/figures/pareto_R_vs_SSIM.png), [R versus Kendall](../eval_v2/results/figures/pareto_R_vs_kendall.png)), and the wider result set indexed in [`paper/14_figure_index.md`](../paper/14_figure_index.md). I did not make a new chart from summary values where cell-level plotting data was not confirmed.

There is no existing CGVR research-results dashboard: the viewer's `study/Dashboard.tsx` presents participant study data, and the correction study has not run. Adding fabricated literature/result figures there would misrepresent an empty human-study interface. The chapter, experiment inventory, and visualisations are linked from the repository's documentation indexes instead.

## 18. Comparison against published research

CGVR shares broad aims with image recolouring work but differs in unit and system constraints: object palettes and pairs are evaluated within 3D scenes, views and lighting; the runtime uses per-object importance and MCKP tiers. The literature includes methods with actual CVD-user evaluation (e.g. Li et al. and Zhu et al.), whereas CGVR evidence is simulation/model-observer based. Published metrics and CGVR scores are not combined because they use different images, observers, protocols, and dependent variables.

## 19. Research contribution matrix

| Dimension | Status | Evidence and boundary |
|---|---|---|
| CVD simulation | Demonstrated | Machado runtime plus offline M1/M2/M3 evaluation; correctness checks do not establish clinical validity |
| Multiple CVD types/severity | Partially demonstrated | Type/severity conditions exist; support and confidence vary by model, particularly tritan |
| CIEDE2000 and CAM16-UCS | Demonstrated | Implemented and used; disagreement measured; neither human-validated for this task |
| Scene-aware object correction | Demonstrated in simulation | Solver, pair verification, roles and task proxies in code and seeded experiments |
| Lighting-aware colour processing | Demonstrated in simulation | K3 ablation found SH-L2 and CAT16 F1 gains; shadow effect not significant |
| Coordinate descent | Demonstrated | Runtime optimizer; comparison results are experiment-specific |
| NSGA-II | Implemented, evaluation not demonstrated | Optional `bench/pareto.py`; no stored canonical result/convergence evidence |
| MCKP resource allocation | Demonstrated in benchmark and runtime code | Equal-budget gains on selected workload; conditions where it ties or misses budget are documented |
| Calibration | Partially demonstrated | Simulated recovery benchmark; not validated on real observers/display |
| Complex dynamic 3D evaluation | Partially demonstrated | Procedural scenes and streams plus browser/render checks; one external-scene audit is not general proof |
| Human-centred correction benefit | Not demonstrated | No CVD participant correction study |

## 20. Novelty and contributions

| Candidate contribution | What prior work already establishes | What the implementation adds and evidence | What remains unproven |
|---|---|---|---|
| Integrated observer/lighting-aware 3D correction | CVD simulators and image-level correction are established | Integrates scene snapshots, object groups, lighting, observer models and correction checks; synthetic and browser experiments | No evidence it improves real-user task performance or arbitrary scenes |
| Dual perceptual evaluation | CIEDE2000 and CAM16-UCS are established metrics | Measures pair-decision disagreement and uses both in context pipeline | Metric validity for CVD scene tasks remains unvalidated |
| Budgeted MCKP correction tiers | Knapsack optimization is established generally | Integrates measured tier costs/benefits with correction group planning; equal-budget synthetic comparisons | Gains are workload-dependent; tight live budget may skip all corrections |
| Adaptive observer calibration | Bayesian/adaptive psychophysics is established | EIG stimulus flow and recovery experiment | Only simulated responses; type identification weak for mild profiles |
| NSGA-II correction trade-off | NSGA-II is established and is implemented by this repository script | A code path defines separation-versus-deviation Pareto objective | No archived experiment results; do not claim a validated contribution |
| Scene-level accessibility evidence | Existing CVD work includes image and visualization evaluations | Adds dynamic scene, role, task, lighting and object-pair measures | Controlled CVD-user evaluation and semantic correctness remain open |

These are scoped implementation contributions, not a claim of first-ever work, state-of-the-art performance, or superiority to all published methods.

## 21. Limitations

- No human correction study; all user-benefit implications remain unproven.
- Most scenes/observers are synthetic; authored GLBs are fictional/procedural.
- Simulator constants, tritan approximations, baseline fidelity, and simulator transfer have known limitations.
- CIEDE2000/CAM16 thresholds and observer psychophysics include hand-set assumptions; metric agreement does not substitute for perceptual validation.
- Some paper-style baselines are approximations or offline implementations, not faithful full-image reproductions.
- Some evaluation assets are ignored; a fresh checkout may not reproduce all image-derived metrics.
- Wall-clock solver/allocator timing depends on hardware and contention; low budgets can cause all-skip behavior.
- The optional NSGA-II script lacks a canonical results artifact.
- Calibration has not been evaluated on CVD observers or calibrated displays.

## 22. Conclusion

The repository contains a substantial, multi-stage CVD simulation and correction research prototype with quantitative simulation evidence across scene, lighting, optimization, calibration, stability, and allocation experiments. Its strongest defensible claims concern implementation behavior and named model-observer outcomes under explicit conditions. The project does not establish real-user benefit, clinical validity, universal scene generalisation, or NSGA-II effectiveness. Two directly relevant 2020+ IEEE Access studies were verifiable; the smaller set is retained rather than padded with unrelated papers.

## 23. References

See [`paper/CGVR/references.bib`](../paper/CGVR/references.bib) and the paper comparison artifacts. IEEE Access records are Li et al. (2020), DOI [10.1109/ACCESS.2020.2993300](https://doi.org/10.1109/ACCESS.2020.2993300), and Cwierz et al. (2021), DOI [10.1109/ACCESS.2021.3118438](https://doi.org/10.1109/ACCESS.2021.3118438). Other selected work and source links are in [`paper/CGVR/literature_review.md`](../paper/CGVR/literature_review.md).
