# Evaluation of Enhanced (two-tier) colour correction — protocol and pre-registration

Status: PHASE 0 PRE-REGISTRATION (written 2026-12-03 before any result was produced). Sections after "Phase 8 results" are filled later.
Everything is **simulation only**: no human study. Observer models and image metrics are proxies.

## 0. Systems and conditions
| id | condition | definition |
|---|---|---|
| C0 | none | corrected image D = original A |
| C1 | cues-only | D = A; a non-colour cue is assumed on every pair that is confusable in C0 and has both objects visible (eval-side upper bound for cues; an approximation of the app's cue placement) |
| C2 | Standard v2 | app, `correctionVariant = standard` (docs/CORRECTION_V2.md, V2_1.md) |
| C3 | Enhanced | app, `correctionVariant = enhanced` (viewer/src/live/paletteCorrectorEnhanced.ts; docs/PROJECT_DESCRIPTION.md 5.3) |
| C4 | published daltonisation | independent implementation in eval/baselines/ (Vienot 1999 style error redistribution; not the app) |
| C5 | unconstrained optimisation | per-object recolouring maximising pair dE00 under M1 simulation, no meaning, hue or naturalness constraint (upper bound; scored under M2 as well as M1, flagged as optimised for M1) |
| C6 | random recolouring | null: each object colour replaced by a random colour with Oklab L within 0.25 and chroma kept, 10 seeds |
Ablations of C3 (one rule off): A1 no priority ordering, A2 no Tier 1 lock, A3 hue window x0.5 and x2, A4 no naturalness cap, A5 no visible-set filter, A6 step limit x0.5 and x2. The app has no switches for these; they are eval-side reimplementations (approximations) and are labelled so.

## 1. Fixed settings
Realistic lighting OFF, Original geometry ON (all headline numbers). One supplementary run with shipped settings (realistic ON, original geometry OFF). Sim paused (`?dev=1`, `__svPause`); reads only after the "Correcting..." state clears (`__live.reply` present, then 2.5 s settle). Servers via scripts/start.sh. Python .venv, versions in eval/requirements.lock.

## 2. Observer models (metric-audit)
- **M1** = the repo's Machado 2009 (viewer/src/cvd.ts; verified equal to colour-science Machado2009). This is the corrector's own simulator: every metric computed under M1 shares the corrector's simulator and is *not independent evidence* for C2/C3/C5.
- **M2** = independent: Vienot 1999 (protan/deutan) and Brettel/Vienot tritan approximation, fixed published LMS constants, severity by linear blend with identity. Not used by the corrector. Headline accessibility numbers are reported under M2 (and M1 alongside, marked "shared").
- Metrics independent of any simulator: all A-vs-D fidelity metrics, Tier 1 changed, naturalness, stability, performance.
- Metrics using a simulator: separability, relationship preservation, neighbouring dE00 gain, confusion area, distinguishable colours, MI, task accuracy, composite.

## 3. Thresholds (cited)
- Confusable pair (typical-vision): CIEDE2000 >= 10 between object median colours in A (PAIR_TYP = 10, docs/PRIORITY.md V; paletteCorrectorV2.ts).
- Separated: simulated dE00 >= 12 (TARGET_MIN, docs/CORRECTION_V2.md). **robust** = >= 12 under M1 and M2; **cue-assisted** = not robust, a cue exists (C1 rule or app cue tag) on one of the objects; **unresolved** = otherwise. Sweep 6-20 reported, rankings compared.
- Tier 1 changed: object median sRGB of A vs D differs by dE00 > 1.0 (render noise floor). Tier definition: eval-side Python port of `isTier1` (lamp, role status_indicator|wayfinding, or class matches emergency|sign|signal|traffic light|brake...).
- Naturalness (Tier-2 constrained classes): vegetation hue must stay in 85-175 deg (Oklab h) or within 5 deg of original ("green or yellow"); sky, road, ground, building, wall, floor etc.: hue change < 10 deg and Oklab L change < 0.25 (chromatic objects only, chroma >= 0.02).
- Psychometric curve (expected discrimination): p = 1 - exp(-(dE00/tau)^beta)... Weibull with tau = 6 (midpoint-ish), beta = 2; hand-set, **verify citation** (generic detection-theory Weibull; no fitted data).

## 4. Hypotheses and decision rules (fixed now)
Unit = cell (scene x camera x observer). Primary test: test scenes, observers protan/deutan/tritan severity 0.5, 0.7, 1.0 (sev 0 reported as sanity, excluded from gains), M2 for accessibility metrics.
- H1 Enhanced separates more confusable pairs than C2 and C1. Metric: robust-separation rate. held: positive paired difference vs both, Holm p < 0.05, 95% CI excludes 0. partly: vs one. failed: none/negative. inconclusive: < 10 test cells.
- H2 Enhanced leaves Tier 1 unchanged. Metric: Tier 1 objects changed (count). held: = 0 in every cell; partly: = 0 in >= 90% of cells; failed otherwise. (Enhanced Tier 1 = v2's output, which may darken lamps; a failure is expected to be reported, not hidden.)
- H3 Fidelity/naturalness cost bounded. Bound: mean SSIM(A,D) >= 0.90 AND 5th-percentile cell SSIM >= 0.85 AND naturalness violation rate (Tier-2 constrained objects) <= 5% AND C3 SSIM no more than 0.05 below C2.
- H4 Gains hold under an unused observer model: C3 minus C0 robust-rate > 0 under M2 (CI excludes 0), same sign vs C2 as under M1; and under the 200-observer population (reported mean, p5, worst).
- H5 Held-out scenes: test gain (C3-C0 on H1 metric) positive with CI excluding 0 and >= 50% of the dev gain; report gap.
- H6 Model-observer task accuracy for critical states: C3 > C0 and C3 > C2, Holm p < 0.05.
- H7 Each rule contributes: composite J(full) > J(ablated) with CI excluding 0 for each ablation. held: all; partly: some; failed: none. Reimplemented ablations are approximations.
- H8 Relationship preservation: Spearman(pairwise dE00 in A, in C) for C3 > C2, Holm p < 0.05, under M2.

## 5. Headline metric set (fixed; everything else supplementary)
1) Relationship preservation (Spearman A vs C, H8). 2) Neighbouring-region dE00 gain (mean over confusable pairs of dE00_C(after) - dE00_B(before), under M2). 3) SSIM(A,D) and S-CIELAB(A,D) (fidelity). 4) Tier 1 changed. 5) Task accuracy.

## 6. Composite objective (weights fixed now; each term in [0,1])
J = 0.35 R + 0.25 F + 0.20 P + 0.10 N + 0.10 T, with R = robust-separation rate (M2), F = SSIM(A,D) whole image, P = max(0, Spearman A vs C under M2), N = 1 - naturalness violation rate, T = 1 - share of Tier 1 objects changed. Computed for every condition incl. C5, C6. No weight is tuned.

## 7. Scenes, cameras, observers, seeds
- Development: Road, Industrial. Test (held out, not inspected before the settings were frozen): Hospital, Railway, city_street. Sanity: examples/test. Six fixed cameras per scene (orbit azimuth 0,60,...,300 deg at fixed elevation 20 deg and distance factor 1.0 of the app's default framing; exact values logged). Note: Road is a stand-in of boxes (docs/PROGRESS.md), not a real asset.
- Grid: protan, deutan, tritan x severity 0, 0.3, 0.5, 0.7, 1.0. Population: 200 synthetic observers (type uniform, severity U(0.2,1), cone-shift U(0,1) -> LMS mixing perturbation, documented in eval/observers.py), seed 20261203. Corrector runs at the nearest grid observer; scoring under the true population observer. Report mean, 5th percentile, worst case.
- All random seeds: 20261203 (population, bootstrap); 0-9 (C6 and perturbations).
- Time box: if short, order is Phase 0-1; C0-C3 + ablations on Road, city_street, examples/test at deutan/protan 0.5, 0.7; then metrics, stats, figures, document; then remaining scenes/observers. What was actually run is stated in section 9.

## 8. Statistics plan
Scene-clustered bootstrap (10,000 resamples, seed 20261203) for CIs of paired differences; paired Wilcoxon signed-rank across cells; Holm correction over ALL comparisons reported; effect size = rank-biserial r (Cohen's d for continuous diffs); report negative results. Caveat fixed now: only 3 test scenes, so scene-clustered CIs are wide; with fewer than 5 clusters the bootstrap is reported as indicative only. Metric-agreement table: Spearman across metrics of the condition rankings.

## 9. Claims and non-claims (pre-registered)
Claims: only simulated, model-space, image-metric results under the stated scenes/observers. Non-claims: no human accessibility; no claim for real users; M1 is not independent of the corrector; model observer and image metrics are proxies; reimplemented ablations are approximations; C1/C4/C5 are eval-side implementations; Road is a stand-in.

## 10. Phase 8 results
All numbers: seeded scripted runs (eval/*.py, PYTHONHASHSEED=0, seed 20261203); tables in eval/results/*.csv, figures in eval/results/figures. Simulated, model-space, image-metric results only. Hypotheses in section 4 are unchanged; deviations are listed in section 11.

**Coverage actually run (time-cut, see section 11).** 222 cell files: 6 cameras x {road, city_street, test, industrial, hospital} x {deutan, protan, tritan} x sev {0.5, 0.7} (+ railway deutan0.5 only) + 36 shipped-settings cells (road, city_street, test; deutan/protan 0.7). Severities 0.3 and 1.0 NOT captured (H-rules name 1.0: unverified). Test split = city_street, hospital, railway(deutan0.5 only). Hospital has no confusable pairs under the robust-separation definition in any cell, so it contributes NaN to separation metrics: separation-based test statistics rest on 2 scene clusters (city_street, railway) -> bootstrap CIs are degenerate/indicative only (`ci_note` in comparisons_all.csv), Holm p-values from cell-level Wilcoxon (cells are not independent).

**Verdicts (decision rules applied mechanically, eval/results/verdicts.csv).** H1 failed (C3-C2 robust +0.049, CI lower bound 0.000, Holm p=1; C3-C1 +0.160, Holm p=0.021, CI lower bound 0.000, n=40, 2 scene clusters). H2 failed (Tier-1 unchanged in 61.5% of 78 cells; mean count 1.51, max 8). H3 held (SSIM 0.995, p5 0.976, naturalness violations 1.1%). H4 partly (C3-C0 +0.160 under M2, Holm p=0.030, CI lower bound 0.000; population below). H5 partly (test gain 0.160 vs dev 0.232 = 69%, but CI lower bound 0). H6 failed (critical-state accuracy identical across C0/C2/C3, n=12, one scene; task is nearly uninformative here). H7 partly (see below). H8 failed (Spearman C3 0.987 vs C2 0.987, diff 0.0000).

**Results against the method.** (1) C4 Daltonise-style baseline separates more confusable pairs than Enhanced (test robust 0.239 vs 0.160 pooled; M2); the unconstrained optimiser C5 and the random null C6 separate far more but at large SSIM/naturalness/relationship cost (C6 Spearman 0.40-0.67). (2) Enhanced on railway deutan0.5: robust rate 0.000 in all 6 cameras (no gain over C0). (3) Enhanced changes Tier-1 objects more than Standard (mean count 3.7 dev, 1.5 test vs 1.4/1.1 for C2). (4) Ablation port: removing priority ordering (A1) and removing the naturalness cap (A4) raise the composite J, i.e. those rules do not help J in the eval-side port; removing the visible-filter (A5) lowers separation but J(full)-J(A5) is positive; hue limit (A3) has no effect. (5) Eval-side port with externally supplied flat priority (A7) separates far more pairs than the shipped Enhanced (see Addendum; A7 is an ablation of our own corrector, not a literature baseline) -- port is an approximation, so this may not transfer to the app. (6) Shipped settings (realistic lighting ON, original geometry OFF; road, city_street, test deutan/protan 0.7): C3 vs C2 robust 0.229 vs 0.187, Tier-1 changed 2.64 vs 1.28, SSIM 0.969 vs 0.982.

**Observers.** Population (109 of 200 synthetic observers had >=1 confusable pair and are scored): separated rate C0 0.000, C2 0.140, C3 0.239; p5 0.064 (C2) vs 0.068 (C3); worst 0.060 vs 0.063. Spearman mean C3 0.960 vs C2 0.968. Sev 0 sanity (90 cells, Enhanced only): max object dE00(A,D)=0, pixels changed 0 -> passes. Tritan: only simulated through M1/M2 shift/approximation models; C4's tritan matrix is ad hoc.

**Robustness (eval/results/robustness.csv, all cells; offline approximations, not re-renders).** Separated rate M2 nominal / gamma2.2 / brightness x0.8 / x1.2: C0 0.199/0.267/0.119/0.312; C2 0.299/0.357/0.218/0.400; C3 0.331/0.379/0.245/0.442. Ordering C3>C2>C0 held in every perturbation tested.

**Addendum.** A7 "Enhanced with flat supplied priority (ablation)" = eval port of our own Enhanced with a flat externally supplied priority (Tier-1 1.0, others 0.5; no pixel-area term). It was previously mislabelled C7 / "supplied01 approximation"; see section 11, item 6. It is NOT supplied01 and no literature baseline (supplied01) is implemented: "not implemented, needs the paper". Pooled over 252 cells: A7 robust 0.591 (nominal illuminant, M2 0.652) vs C3 0.331; mean Tier-1 changed 0.71. Optimised under M1 in the port: M1 numbers are not held-out; M2 numbers are. Illuminant robustness (diagonal channel gains: warm A (1,0.82,0.55), cool (0.93,1,1.15), dim 0.6; approximation, correction fixed): M2 separated rate warm/cool/dim -- C0 0.242/0.213/0.051, C2 0.299/0.300/0.146, C3 0.309/0.338/0.158, A7 0.558/0.693/0.547. Contrast preservation (D vs A, 1.0 = preserved; RMS / gradient / Michelson): C2 1.002/1.001/1.029, C3 1.015/1.020/1.031, A7 1.027/1.101/1.028 -> contrast is preserved or slightly raised by all. PAGP reporting table: eval/results/pagp_table.csv (taken from saved sessions bench/results/pagp_gpu, not re-timed; PAGP is not part of the correction evaluation).

**Unverified / not done.** Severities 0.3 and 1.0; railway except deutan0.5; stability.py (not run); labelling agreement (labelling.json from an earlier run, vocabulary-mismatch proxy -> unverified); solve-time performance (capture-time `solve_s` was measured under load -> unverified; no quiet rerun); requirements lock not written; rendered B/C panes agree with offline simulation only within ~0.7-1.6/255 (harness_check.json). CUE_P=0.95 cue-reading is an assumption (supplementary only). No human data.

## 11. Deviations (logged; nothing in sections 0-9 edited, PREREG_FROZEN.md sha unchanged)
1. Pre-registration clarification made before any result: headline task accuracy is colour-only (no cue credit); cue-credit variant reported only as supplementary.
2. Time cut (CLAUDE.md rule): railway capture took ~35-40 min per job; only railway deutan0.5 captured. Severities 0.3/1.0 skipped; tritan captured at 0.5/0.7 only on 5 scenes. Shipped-settings run limited to road, city_street, test. Queue in eval/run_captures_cut.py.
3. stats.py bug fix (pandas Series `.diff` shadowed the `diff` field, crashing verdicts); no threshold, rule or metric changed.
4. Verdict rules applied mechanically even though test scenes yield only 2 clusters with separation data; CIs flagged indicative.
5. Addendum A7 / illuminant / contrast / PAGP table (eval/addendum.py) are outside the frozen hypotheses; reported descriptively, not as hypothesis tests.
6. Correction (user, after the addendum run): the condition earlier labelled "C7 / supplied01 approximation" was a flat-priority variant of our own Enhanced corrector, not the method of supplied01 (Personalized Image Recoloring for Color Vision Deficiency Compensation, IEEE Trans. Multimedia, 2022). Renamed everywhere (eval/addendum.py, addendum_rows.csv, contrast*.csv, illuminant.csv, log_addendum.txt, this document) to "A7 Enhanced with flat supplied priority (ablation)" (id A7_flat_supplied_priority). Numbers unchanged. The real supplied01 baseline is not implemented, needs the paper. Earlier statement that C7 was "after supplied01" is withdrawn.

## 12. Illuminant grid (addendum; motivation: vrsnak2023illumination, han2024colorconstancy; verify citation)
**Diagonal-gain approximation, not a re-render.** The correction computed for the nominal scene is relit by per-channel linear-sRGB gains; the corrector is not re-run under the new light, and the app was not re-rendered. Grid (my choice, not from a paper): colour temperature 2700, 4000, 5000, 6500, 8000 K (Planckian chromaticity via colour-science "Kang 2002", gains relative to D65, max channel = 1) x intensity 0.4, 0.7, 1.0. Code eval/addendum2.py; outputs eval/results/illuminant_grid.csv and illuminant_grid_rows.csv. 102 cells (deutan/protan/tritan, sev 0.5/0.7, all scenes with captures) that have >= 1 confusable pair; descriptive means, no hypothesis tests. The earlier 3-gain illuminant table in section 10 is superseded by this grid.

M2 means over the whole grid (M1 within 0.02 on separation; flip rates higher under M1):

| condition | sep. nominal | sep. relit | flip (nominal-separated pairs lost) | confusable pairs nominal -> relit (mean) | overlap with nominal pairs | Tier-1 changed (relit) | nb_gain | distinguishable colours |
|---|---|---|---|---|---|---|---|---|
| C0 none | 0.133 | 0.101 | 0.576 | 22.3 -> 63.6 | 0.556 | 0 | 0 | 4.80 |
| C2 Standard | 0.260 | 0.157 | 0.529 | same | same | 1.80 | 0.164 | 4.84 |
| C3 Enhanced | 0.329 | 0.196 | 0.500 | same | same | 3.63 | 0.586 | 4.92 |
| A7 flat supplied priority (ablation) | 0.657 | 0.470 | 0.313 | same | same | 1.80 | 2.74 | 6.14 |

Extremes (M2): at 2700 K / intensity 0.4 separated rate C0 0.038, C2 0.037, C3 0.055, A7 0.220 (flip 0.80-0.86 for C0/C2/C3; 218 confusable pairs, 34% overlap with nominal). At 6500 K / 1.0: C0 0.187, C2 0.292, C3 0.340, A7 0.672. Separation of every condition falls with lower intensity and warm light; C3 is above C0 and C2 at all 15 grid points (smallest margin at 2700 K / 0.4: 0.055 vs 0.037). The set of confusable pairs itself changes under relighting (about 64% more pairs, only ~56% overlap with the nominal set), so a correction tuned for the nominal pairs does not cover the pairs that appear under other light. Tier-1 "changed" counts are the nominal correction's changes (invariant under diagonal gains up to dE00 threshold effects); they are not improved by relighting. Unverified: whether real re-rendered lighting (including the app's Realistic lighting) behaves like diagonal gains.

## 13. Layered local-contrast difference (addendum; "inspired by" kim2024localcontrast; verify citation)
Not a reimplementation: I have not read that paper's loss; the measure is my own construction in the spirit of a layered (band-pass) difference. Luminance Y; Gaussian layers sigma 1, 2, 4, 8 px; band_s = layer_{s-1} - layer_s. Per band: relative band difference mean|band(D)-band(A)| / mean|band(A)| (ldr_diff), band-energy ratio (ratio; 1 = preserved), and sign-reversal share where |band(A)| > 1% of luminance range (reversal). Averages over the four bands. Code eval/addendum2.py; eval/results/layered_contrast.csv and layered_contrast_rows.csv; all cells with captures (C5 hill-climb, C6 seed 0 included). Descriptive.

| condition | ldr_diff mean (sd) | ratio mean (sd) | reversal mean (sd) |
|---|---|---|---|
| C2 Standard | 0.064 (0.098) | 0.996 (0.046) | 0.012 (0.028) |
| C3 Enhanced | 0.095 (0.125) | 1.017 (0.072) | 0.014 (0.030) |
| A7 flat supplied priority (ablation) | 0.201 (0.224) | 1.061 (0.132) | 0.011 (0.012) |
| C4 Daltonise-style | 0.229 (0.351) | 1.035 (0.126) | 0.035 (0.089) |
| C5 unconstrained | 0.587 (0.930) | 1.461 (0.829) | 0.029 (0.038) |
| C6 random (seed 0) | 0.615 (0.429) | 1.374 (0.394) | 0.031 (0.020) |

Reading: Standard preserves local contrast best, Enhanced slightly less (about 1.5x Standard's relative band difference), still far below C4/C5/C6. This is a result against Enhanced relative to Standard on this measure, though small in absolute terms. No threshold for "acceptable" was pre-registered; none is claimed.

## 14. PAGP reporting table (addendum; saved sessions only)
Source: bench/results/pagp_gpu sessions 20261202-043634 and 20261203-002429 (summary.csv, env.json), bit-exactness from bench/results/pagp_verify/20261202-194633-verify. No new timing was run; no numbers from other papers are used or compared (supplied07-15 and lombardo2024crowd are context for the reporting style only; verify citation). Machine: Apple M1 (4 + 4 cores), 8 GB, macOS 27.2.1, clang -O2 with -ffp-contract=off. Samples: 300 (tiny), 45 (medium), 15 (large) per row as saved. Caveats: both sessions were measured with other processes running (2026-12-02 session under load with low-power mode on per docs/PAGP.md; the 2026-12-03 session shows load average rising to 13 and a busy Python process in env.json) -> treat as indicative; the second session's absolute times are lower than the first for the same workload (e.g. night_all seq 943 ms vs 580 ms), so run-to-run variation is large and speedups should not be read finer than about +-30%. Quiet rerun not done (unverified). Parallel efficiency = speedup / threads, saved only for OpenMP configs; "thr" is threads actually used (policy may use 1 on small work). Throughput = distances / median. Scaling with workload size: speedup of the parallel/GPU backends rises with distances (on workloads of about 1-6k distances the GPU/hybrid backends are not faster than CPU; Metal/hybrid lead on the largest workloads night_b27, night_all and syn_large; on fog_all Metal and OpenMP are about tied in session 1), as visible in the rows. Selected workloads only; full table in eval/results/pagp_table_full.csv.

Session `20261202-043634` (median ms; speedup vs seq; parallel efficiency = speedup/threads, saved for OpenMP configs only; throughput in M distances/s; max |dE00 - seq|)

| workload | distances | config | thr | median ms | speedup | eff. | Mdist/s | max abs dE00 vs seq |
|---|---|---|---|---|---|---|---|---|
| day150_b1 | 642 | seq | 1 | 0.165 | 1.00 |  | 3.9 | 0.0e+00 |
| day150_b1 | 642 | neon | 1 | 0.110 | 1.50 |  | 5.8 | 0.0e+00 |
| day150_b1 | 642 | omp4-static | 1 | 0.168 | 0.98 |  | 3.8 | 0.0e+00 |
| day150_b1 | 642 | omp10-guided | 1 | 0.166 | 0.99 |  | 3.9 | 0.0e+00 |
| day150_b1 | 642 | metal | 1 | 0.387 | 0.43 |  | 1.7 | 1.3e-12 |
| day150_b1 | 642 | hybrid-75 | 0 | 0.384 | 0.43 |  | 1.7 | 1.3e-12 |
| day150_b6 | 3852 | seq | 1 | 0.876 | 1.00 |  | 4.4 | 0.0e+00 |
| day150_b6 | 3852 | neon | 1 | 0.652 | 1.34 |  | 5.9 | 0.0e+00 |
| day150_b6 | 3852 | omp4-static | 4 | 0.396 | 2.21 | 0.55 | 9.7 | 0.0e+00 |
| day150_b6 | 3852 | omp10-guided | 10 | 0.399 | 2.19 | 0.22 | 9.7 | 0.0e+00 |
| day150_b6 | 3852 | metal | 1 | 0.663 | 1.32 |  | 5.8 | 1.3e-12 |
| day150_b6 | 3852 | hybrid-75 | 1 | 0.533 | 1.64 |  | 7.2 | 1.3e-12 |
| night_b1 | 6370 | seq | 1 | 1.538 | 1.00 |  | 4.1 | 0.0e+00 |
| night_b1 | 6370 | neon | 1 | 1.167 | 1.32 |  | 5.5 | 0.0e+00 |
| night_b1 | 6370 | omp4-static | 4 | 0.436 | 3.53 | 0.88 | 14.6 | 0.0e+00 |
| night_b1 | 6370 | omp10-guided | 10 | 0.465 | 3.31 | 0.33 | 13.7 | 0.0e+00 |
| night_b1 | 6370 | metal | 1 | 0.892 | 1.73 |  | 7.1 | 2.2e-12 |
| night_b1 | 6370 | hybrid-75 | 0 | 0.902 | 1.70 |  | 7.1 | 2.2e-12 |
| night_b1 | 6370 | hybrid-policy | 0 | 0.955 | 1.61 |  | 6.7 | 2.2e-12 |
| day150_b27 | 17334 | seq | 1 | 3.920 | 1.00 |  | 4.4 | 0.0e+00 |
| day150_b27 | 17334 | neon | 1 | 3.304 | 1.19 |  | 5.2 | 0.0e+00 |
| day150_b27 | 17334 | omp4-static | 4 | 1.536 | 2.55 | 0.64 | 11.3 | 0.0e+00 |
| day150_b27 | 17334 | omp10-guided | 10 | 0.972 | 4.03 | 0.40 | 17.8 | 0.0e+00 |
| day150_b27 | 17334 | metal | 1 | 1.362 | 2.88 |  | 12.7 | 1.3e-12 |
| day150_b27 | 17334 | hybrid-75 | 10 | 1.137 | 3.45 |  | 15.2 | 1.3e-12 |
| night_b27 | 171990 | seq | 1 | 42.183 | 1.00 |  | 4.1 | 0.0e+00 |
| night_b27 | 171990 | neon | 1 | 31.404 | 1.34 |  | 5.5 | 0.0e+00 |
| night_b27 | 171990 | omp4-static | 4 | 13.961 | 3.02 | 0.76 | 12.3 | 0.0e+00 |
| night_b27 | 171990 | omp10-guided | 10 | 6.665 | 6.33 | 0.63 | 25.8 | 0.0e+00 |
| night_b27 | 171990 | metal | 1 | 3.521 | 11.98 |  | 48.8 | 2.2e-12 |
| night_b27 | 171990 | hybrid-75 | 10 | 3.170 | 13.31 |  | 54.3 | 2.2e-12 |
| night_b27 | 171990 | hybrid-policy | 10 | 3.719 | 11.34 |  | 46.3 | 2.2e-12 |
| fog_all | 354590 | seq | 1 | 83.097 | 1.00 |  | 4.3 | 0.0e+00 |
| fog_all | 354590 | neon | 1 | 62.280 | 1.33 |  | 5.7 | 0.0e+00 |
| fog_all | 354590 | omp4-static | 4 | 23.443 | 3.54 | 0.89 | 15.1 | 0.0e+00 |
| fog_all | 354590 | omp10-guided | 10 | 20.847 | 3.99 | 0.40 | 17.0 | 0.0e+00 |
| fog_all | 354590 | metal | 1 | 21.306 | 3.90 |  | 16.6 | 9.2e-12 |
| fog_all | 354590 | hybrid-75 | 10 | 16.216 | 5.12 |  | 21.9 | 9.2e-12 |
| fog_all | 354590 | hybrid-policy | 10 | 13.284 | 6.26 |  | 26.7 | 9.2e-12 |
| day150_all | 385842 | seq | 1 | 88.000 | 1.00 |  | 4.4 | 0.0e+00 |
| day150_all | 385842 | neon | 1 | 65.621 | 1.34 |  | 5.9 | 0.0e+00 |
| day150_all | 385842 | omp4-static | 4 | 33.232 | 2.65 | 0.66 | 11.6 | 0.0e+00 |
| day150_all | 385842 | omp10-guided | 10 | 18.149 | 4.85 | 0.48 | 21.3 | 0.0e+00 |
| day150_all | 385842 | metal | 1 | 7.916 | 11.12 |  | 48.7 | 1.4e-12 |
| day150_all | 385842 | hybrid-75 | 10 | 7.598 | 11.58 |  | 50.8 | 1.3e-12 |
| night_all | 3828370 | seq | 1 | 943.380 | 1.00 |  | 4.1 | 0.0e+00 |
| night_all | 3828370 | neon | 1 | 710.887 | 1.33 |  | 5.4 | 0.0e+00 |
| night_all | 3828370 | omp4-static | 4 | 325.406 | 2.90 | 0.72 | 11.8 | 0.0e+00 |
| night_all | 3828370 | omp10-guided | 10 | 204.800 | 4.61 | 0.46 | 18.7 | 0.0e+00 |
| night_all | 3828370 | metal | 1 | 79.825 | 11.82 |  | 48.0 | 2.3e-12 |
| night_all | 3828370 | hybrid-75 | 10 | 79.204 | 11.91 |  | 48.3 | 2.3e-12 |
| night_all | 3828370 | hybrid-policy | 10 | 132.749 | 7.11 |  | 28.8 | 2.3e-12 |
| syn_large | 4128768 | seq | 1 | 1104.236 | 1.00 |  | 3.7 | 0.0e+00 |
| syn_large | 4128768 | neon | 1 | 852.450 | 1.30 |  | 4.8 | 0.0e+00 |
| syn_large | 4128768 | omp4-static | 4 | 381.637 | 2.89 | 0.72 | 10.8 | 0.0e+00 |
| syn_large | 4128768 | omp10-guided | 10 | 244.658 | 4.51 | 0.45 | 16.9 | 0.0e+00 |
| syn_large | 4128768 | metal | 1 | 113.451 | 9.73 |  | 36.4 | 9.7e-12 |
| syn_large | 4128768 | hybrid-75 | 10 | 112.384 | 9.83 |  | 36.7 | 8.8e-12 |

Session `20261203-002429` (median ms; speedup vs seq; parallel efficiency = speedup/threads, saved for OpenMP configs only; throughput in M distances/s; max |dE00 - seq|)

| workload | distances | config | thr | median ms | speedup | eff. | Mdist/s | max abs dE00 vs seq |
|---|---|---|---|---|---|---|---|---|
| day150_b1 | 642 | seq | 1 | 0.090 | 1.00 |  | 7.1 | 0.0e+00 |
| day150_b1 | 642 | neon | 1 | 0.068 | 1.33 |  | 9.4 | 0.0e+00 |
| day150_b1 | 642 | omp4-static | 1 | 0.092 | 0.98 |  | 7.0 | 0.0e+00 |
| day150_b1 | 642 | omp10-guided | 1 | 0.092 | 0.99 |  | 7.0 | 0.0e+00 |
| day150_b1 | 642 | metal | 1 | 0.469 | 0.19 |  | 1.4 | 1.3e-12 |
| day150_b1 | 642 | hybrid-75 | 0 | 0.478 | 0.19 |  | 1.3 | 1.3e-12 |
| day150_b6 | 3852 | seq | 1 | 0.542 | 1.00 |  | 7.1 | 0.0e+00 |
| day150_b6 | 3852 | neon | 1 | 0.404 | 1.34 |  | 9.5 | 0.0e+00 |
| day150_b6 | 3852 | omp4-static | 4 | 0.181 | 2.99 | 0.75 | 21.2 | 0.0e+00 |
| day150_b6 | 3852 | omp10-guided | 10 | 0.260 | 2.09 | 0.21 | 14.8 | 0.0e+00 |
| day150_b6 | 3852 | metal | 1 | 0.749 | 0.72 |  | 5.1 | 1.3e-12 |
| day150_b6 | 3852 | hybrid-75 | 1 | 0.518 | 1.05 |  | 7.4 | 1.3e-12 |
| night_b1 | 6370 | seq | 1 | 0.960 | 1.00 |  | 6.6 | 0.0e+00 |
| night_b1 | 6370 | neon | 1 | 0.726 | 1.32 |  | 8.8 | 0.0e+00 |
| night_b1 | 6370 | omp4-static | 4 | 0.303 | 3.17 | 0.79 | 21.0 | 0.0e+00 |
| night_b1 | 6370 | omp10-guided | 10 | 0.365 | 2.63 | 0.26 | 17.4 | 0.0e+00 |
| night_b1 | 6370 | metal | 1 | 0.909 | 1.06 |  | 7.0 | 2.2e-12 |
| night_b1 | 6370 | hybrid-75 | 0 | 0.894 | 1.07 |  | 7.1 | 2.2e-12 |
| night_b1 | 6370 | hybrid-policy | 10 | 0.353 | 2.72 |  | 18.0 | 0.0e+00 |
| day150_b27 | 17334 | seq | 1 | 2.434 | 1.00 |  | 7.1 | 0.0e+00 |
| day150_b27 | 17334 | neon | 1 | 1.818 | 1.34 |  | 9.5 | 0.0e+00 |
| day150_b27 | 17334 | omp4-static | 4 | 0.718 | 3.39 | 0.85 | 24.1 | 0.0e+00 |
| day150_b27 | 17334 | omp10-guided | 10 | 0.652 | 3.73 | 0.37 | 26.6 | 0.0e+00 |
| day150_b27 | 17334 | metal | 1 | 1.217 | 2.00 |  | 14.2 | 1.3e-12 |
| day150_b27 | 17334 | hybrid-75 | 10 | 1.154 | 2.11 |  | 15.0 | 1.3e-12 |
| night_b27 | 171990 | seq | 1 | 25.783 | 1.00 |  | 6.7 | 0.0e+00 |
| night_b27 | 171990 | neon | 1 | 19.551 | 1.32 |  | 8.8 | 0.0e+00 |
| night_b27 | 171990 | omp4-static | 4 | 6.940 | 3.72 | 0.93 | 24.8 | 0.0e+00 |
| night_b27 | 171990 | omp10-guided | 10 | 5.102 | 5.05 | 0.51 | 33.7 | 0.0e+00 |
| night_b27 | 171990 | metal | 1 | 3.017 | 8.55 |  | 57.0 | 2.2e-12 |
| night_b27 | 171990 | hybrid-75 | 10 | 2.693 | 9.57 |  | 63.9 | 2.2e-12 |
| night_b27 | 171990 | hybrid-policy | 10 | 2.453 | 10.51 |  | 70.1 | 2.2e-12 |
| fog_all | 354590 | seq | 1 | 50.878 | 1.00 |  | 7.0 | 0.0e+00 |
| fog_all | 354590 | neon | 1 | 38.640 | 1.32 |  | 9.2 | 0.0e+00 |
| fog_all | 354590 | omp4-static | 4 | 13.626 | 3.73 | 0.93 | 26.0 | 0.0e+00 |
| fog_all | 354590 | omp10-guided | 10 | 10.230 | 4.97 | 0.50 | 34.7 | 0.0e+00 |
| fog_all | 354590 | metal | 1 | 18.395 | 2.77 |  | 19.3 | 9.2e-12 |
| fog_all | 354590 | hybrid-75 | 10 | 16.329 | 3.12 |  | 21.7 | 9.2e-12 |
| fog_all | 354590 | hybrid-policy | 10 | 15.535 | 3.28 |  | 22.8 | 9.2e-12 |
| day150_all | 385842 | seq | 1 | 54.302 | 1.00 |  | 7.1 | 0.0e+00 |
| day150_all | 385842 | neon | 1 | 40.545 | 1.34 |  | 9.5 | 0.0e+00 |
| day150_all | 385842 | omp4-static | 4 | 14.587 | 3.72 | 0.93 | 26.5 | 0.0e+00 |
| day150_all | 385842 | omp10-guided | 10 | 10.852 | 5.00 | 0.50 | 35.6 | 0.0e+00 |
| day150_all | 385842 | metal | 1 | 6.863 | 7.91 |  | 56.2 | 1.4e-12 |
| day150_all | 385842 | hybrid-75 | 10 | 4.851 | 11.19 |  | 79.5 | 1.3e-12 |
| night_all | 3828370 | seq | 1 | 579.783 | 1.00 |  | 6.6 | 0.0e+00 |
| night_all | 3828370 | neon | 1 | 438.636 | 1.32 |  | 8.7 | 0.0e+00 |
| night_all | 3828370 | omp4-static | 4 | 163.048 | 3.56 | 0.89 | 23.5 | 0.0e+00 |
| night_all | 3828370 | omp10-guided | 10 | 114.331 | 5.07 | 0.51 | 33.5 | 0.0e+00 |
| night_all | 3828370 | metal | 1 | 56.035 | 10.35 |  | 68.3 | 2.3e-12 |
| night_all | 3828370 | hybrid-75 | 10 | 37.166 | 15.60 |  | 103.0 | 2.3e-12 |
| night_all | 3828370 | hybrid-policy | 10 | 37.519 | 15.45 |  | 102.0 | 2.3e-12 |
| syn_large | 4128768 | seq | 1 | 683.660 | 1.00 |  | 6.0 | 0.0e+00 |
| syn_large | 4128768 | neon | 1 | 530.252 | 1.29 |  | 7.8 | 0.0e+00 |
| syn_large | 4128768 | omp4-static | 4 | 184.895 | 3.70 | 0.92 | 22.3 | 0.0e+00 |
| syn_large | 4128768 | omp10-guided | 10 | 127.587 | 5.36 | 0.54 | 32.4 | 0.0e+00 |
| syn_large | 4128768 | metal | 1 | 66.627 | 10.26 |  | 62.0 | 9.7e-12 |
| syn_large | 4128768 | hybrid-75 | 10 | 42.555 | 16.07 |  | 97.0 | 8.8e-12 |

Bit-exactness (verify run 20261202-194633, `bench/results/pagp_verify`): 

| kind | runs | bit-identical to seq | outside tolerance | worst diff vs seq (dE00) | worst diff vs seq (Lab) |
|---|---|---|---|---|---|
| cpu | 168 | 168 | 0 | 0.0e+00 | 0.0e+00 |
| gpu | 126 | 16 | 0 | 2.5e-11 | 1.4e-11 |

Bit-exactness summary reading: CPU backends (seq, NEON, OpenMP) were bit-identical to seq in all 168 verify runs; GPU/hybrid backends were bit-identical in only 16 of 126 runs but within tolerance (outside-tolerance count 0, worst dE00 difference 2.5e-11, worst Lab difference 1.4e-11). Tolerances are those in native/tolerances.py (dE00 1e-9, near-neutral 1e-5, Lab 1e-10 per docs/PAGP.md).

7. Addendum run (sections 12-14): illuminant grid, layered local-contrast measure and PAGP table are outside the frozen hypotheses (descriptive only); the grid values and the contrast bands are my choices and were fixed before the run, no tuning. The earlier section-10 illuminant table (3 gains) is superseded by section 12.

