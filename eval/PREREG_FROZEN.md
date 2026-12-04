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
(filled after the runs)
