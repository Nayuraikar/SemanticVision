# BASELINE_COMPARISON
All numbers are **measured by our own experiments** on the same scenes (v3.3 g28-g33), observers and metrics (Table T04, BASELINE_RESULTS.csv). No number from any original paper is compared here (different data/protocols; no paper reports this setting).

| Method | Reference | Implementation status | Evidence |
|---|---|---|---|
| Identity | - | exact | own |
| Random | - | control (random object colours, Oklab L within 0.25) | own |
| Kuhn08 | Kuhn, Oliveira, Fernandes, TVCG 14(6) 2008 | **adapted**: palette-level mass-spring step (objects as palette, 500 iterations, plane angles, b* switch), image quantisation/reconstruction steps replaced; Verlet step/damping untuned. Only the abstract and author page were read this session; the PDF was fetched but not text-extractable here, so **fidelity to the paper is unverified** | own |
| M&O10 | Machado & Oliveira, CGF 29(3), EuroVis 2010 | **partial reproduction** at image level (Gaussian pairing, principal contrast direction, projection, rotation to dichromat plane, sign continuity over views). Author tutorial confirms the L*a*b* rotation angles (-11.47, -8.10, 46.37 deg) and PCA-based projection; the full paper was not readable (10 MB limit) | own |
| Error-shift daltonisation | Fidaner et al. 2005 (transform not stated in source) | **approximation under its own name** (matrix not from a paper) | own |
| Standard / Enhanced | SemanticVision shipped correctors | own methods, captured from the running app | own |
| B1 / B6 | SemanticVision experimental/research variants | own methods (reference Python) | own |
| B3 | own (CMA-ES) | implemented, **not reproducible** (cma seed 0 -> time-based); excluded | -- |
| Rasche 2005, Huang 2007, 2018+ learning methods | literature | **not implemented** (no reproducible text/code/weights); qualitative literature comparison only | -- |

## Measured results (protan+deutan: R_HO; tritan: R_S_BRE; Kendall; mean [95% CI over 6 scenes])
See TABLES/T04_baseline_comparison.md and T03. Headline (PD, severities pooled): identity 0.169, random 0.845, Kuhn08 0.270, M&O10 0.391, error-shift 0.321, Standard 0.282, Enhanced 0.352, **B1 0.951**, **B6 0.969**. Preservation (Kendall): identity 0.721, Enhanced 0.624, Standard 0.673, M&O10 0.689, Kuhn08 0.587, B6 0.511, B1 0.425, random 0.175.
Reading: B1/B6 separate far more than all published/shipped baselines (B1 - Enhanced = +0.600 [0.567, 0.636], 6/6 scenes) but preserve inter-object relationships less (Kendall -0.200 vs Enhanced), and random recolouring already reaches 0.845 on separation alone, so **separation R by itself cannot rank methods**; the informative comparison is separation together with preservation/distortion (Fig. 8) and false correction (Fig. 9). Tritan: no method beats random under S_BRE (B1 R_cc 0.045 [-0.51, 0.42]); under M2 B1 is below random (R_cc -1.48).
Runtime (Table T09, M1, not idle): Kuhn08 6 ms, error-shift 18 ms, M&O10 148 ms, B1 171 ms, B6 1272 ms per view.
