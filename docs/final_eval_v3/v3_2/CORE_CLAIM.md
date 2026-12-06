# CORE_CLAIM (V3.2). Source: CONFIRMATORY-V3.2 data, scenes g22-g27 (6 scenes, 87 protan+deutan cells with complete data), simulated observers only, no human data.

## The single claim the data supports
**Among the methods tested, B1 is the only one that separates confusable object pairs well above both the uncorrected baseline and the shipped/published baselines under simulators it was not optimised on (held-out R_HO = mean of Brettel 1997 and Viénot 1999 simulations; protan and deutan), while changing no Tier-1 object and violating no naturalness constraint. Random recolouring also separates pairs (R_HO 0.81), so the separation advantage over chance is modest (+0.19 R, CI 0.11 to 0.25); the real difference is that B1 reaches that separation inside the constraints, at a cost in rank-order preservation (Kendall 0.55 vs 0.65-0.66 for Standard/Enhanced) and a small SSIM cost against Standard (-0.014).** B6 (a repository method, not B1) reaches the same separation with better preservation and a higher composite pass rate (0.70 vs 0.48), so "B1 is the best method" is NOT supported; "B1-style constrained search solves the separation problem under held-out simulators" is.
Scope limits that belong to the claim: protan and deutan only; tritan is separate (S_BRE yes, R_cc 0.50 [0.12, 0.82]; Viénot-style M2 no, R_cc -0.76 [-1.57, -0.17], i.e. below random); synthetic scenes from one generator; model observers only.

## The exact table that supports it (CONFIRMATORY-V3.2; R_cc = (R - R_random)/(1 - R_random), ceiling 1.0, random = mean of 10 seeds)
| method | R_HO | R_cc [95% scene-cluster CI] | composite pass | Kendall | SSIM | dE00 from original | Tier-1 changed/cell |
|---|---|---|---|---|---|---|---|
| identity | 0.140 | -3.42 [-5.65, -2.17] | 0.10 | 0.732 | 1.000 | 0.0 | 0.00 |
| random | 0.806 | 0.00 [0.00, 0.00] | 0.00 | 0.104 | 0.899 | 23.6 | 3.33 |
| hue_rot | 0.229 | -2.96 [-4.81, -1.92] | 0.00 | 0.743 | 0.966 | 18.6 | 2.94 |
| Kuhn08 | 0.293 | -2.64 [-3.61, -2.16] | 0.00 | 0.741 | 0.988 | 7.7 | 3.33 |
| M&O10 | 0.464 | -1.76 [-2.31, -1.11] | 0.00 | 0.654 | 0.966 | 12.5 | 2.29 |
| err_shift | 0.347 | -2.36 [-3.66, -1.67] | 0.01 | 0.698 | 0.979 | 4.5 | 2.02 |
| Standard | 0.318 | -2.51 [-4.51, -1.34] | 0.14 | 0.657 | 0.987 | 1.9 | 0.37 |
| Enhanced | 0.343 | -2.38 [-4.29, -1.33] | 0.16 | 0.652 | 0.982 | 2.5 | 0.34 |
| B1 | 0.991 | 0.95 [0.82, 1.00] | 0.48 | 0.552 | 0.972 | 4.9 | 0.00 |
| B3 | 0.975 | 0.87 [0.68, 0.96] | 0.47 | 0.532 | 0.963 | 6.5 | 0.00 |
| B6 | 0.986 | 0.93 [0.82, 0.98] | 0.70 | 0.649 | 0.981 | 4.0 | 0.00 |

Contrasts on R_HO (B1 minus comparator; mixed model with scene random intercept, cluster-robust OLS, leave-one-scene-out; all survive):
| contrast (R_HO) | diff | mixed-model 95% CI | cluster-robust 95% CI | LOSO survives | supported |
|---|---|---|---|---|---|
| B1-Enhanced | 0.648 | [0.562, 0.727] | [0.538, 0.758] | True | True |
| B1-Standard | 0.673 | [0.594, 0.748] | [0.580, 0.767] | True | True |
| B1-Kuhn08 | 0.698 | [0.581, 0.875] | [0.492, 0.904] | True | True |
| B1-M&O10 | 0.527 | [0.229, 0.775] | [0.171, 0.883] | True | True |
| B1-err_shift | 0.644 | [0.480, 0.761] | [0.473, 0.815] | True | True |
| B1-random | 0.185 | [0.106, 0.251] | [0.085, 0.286] | True | True |
| B1-hue_rot | 0.762 | [0.658, 0.831] | [0.680, 0.843] | True | True |

Constraint-side contrasts (B1 minus comparator): vs Enhanced: Kendall -0.100 (CI crosses 0: not supported), SSIM -0.009 (not supported), composite +0.32 (not supported, CIs include 0); vs Standard: Kendall -0.105 (supported), SSIM -0.014 (supported), composite +0.35 (not supported); vs Kuhn08: Kendall -0.188 (supported), composite +0.48 (supported). Files: data/conf32/R4_contrasts_PD.csv, tables/r4_contrasts_conf32.tex.

## Results that bear on the claim (must stay in the paper)
- R1 table above and the V2 controls (identity, random, wrong observer, B1 vs Enhanced all pass in protan+deutan; wrong-observer margin is tiny, +0.011 R, CI 0.002-0.024) and the explicit statement that random recolouring scores R_HO 0.81.
- Pareto (R2): B1 on the front on Kendall, SSIM and -dE axes but not robustly (P_dominated 0.34 on Kendall; B6 nearly dominates); B3 dominated; matched-preservation comparison: B1 beats the Kuhn08/M&O10 strength sweeps at matched dE-from-original (diff +4.1, +4.2 R_cc) but NOT testable at matched Kendall (B1's Kendall 0.55 is below every sweep point; no extrapolation).
- Cross-simulator matrix (R3): protan+deutan transfer holds (ratio 0.91 [0.83, 0.95]); B1 optimised under S_BRE/S_VIE drops to 0.70-0.71 R_cc under M1/S_MAC; tritan transfer does NOT hold (0.07 [-0.71, 0.44]) and M2-tritan fails.
- Component table (R6): displacement cost buys preservation (without it composite 0.18 vs 0.48, Kendall 0.37 vs 0.55) at no separation cost; B1's search beats time-matched random search (R_cc +0.29, CI 0.10 to 0.49; composite +0.33).
- Failures that qualify the claim: tritan under M2, B6 matching/exceeding B1, the Kendall cost, the built-in WebGL scenes that did not settle (see REVIEWER_RESPONSE.md R4), the uninformative plate test, no human validation, no external scenes.

## Results that do not bear on the claim (may go to limitations or an appendix)
- The legacy R_all (M1,M2,M3 pooled) numbers and the v3/v3.1 hypothesis verdicts H1-H8 as headline (superseded by the held-out R_HO metrics; keep as appendix).
- Hue-rotation / err-shift / Kuhn08 / M&O10 parameter detail beyond their rows in the table and the sweep curves.
- Distance-metric (CAM16, dE76) and simulation-model swaps inside B1 (v3.1 exploratory), L-BFGS B3 detail.
- PAGP kernel speedups (engineering result; not part of the perceptual claim).
Nothing is marked removable that qualifies the claim: the Kendall/SSIM costs, tritan failure, B6 comparison, random-recolouring baseline and the unsettled WebGL cells all qualify it and stay.

## V3.3 addendum (CONFIRMATORY-V3.3, g28-g33; see v3_3/NOVELTY_CLAIMS.md)
- Replication on new scenes: B1 R_cc 0.946 [0.85, 1.00] (protan+deutan held-out; V3.2: 0.95), random R_HO 0.835, B6 composite 0.607 > B1 0.518. The core claim stands; its scope limits (protan/deutan, synthetic, model observers) are unchanged.
- Novelty claims: N1 (random beats published methods on separation-only metrics) NOT SUPPORTED as preregistered (composite tie 0 vs 0); narrower form supported (random > best published on R by +0.52, on mean pair dE by +9.5; not above B1/B3/B6 on R). N2 (sweep above published at matched preservation) NOT SUPPORTED as preregistered (7 of 9 testable combinations; Kendall axis CIs include 0 for Kuhn08, Standard); the curve is a plateau-then-cliff with the knee at B1's default. N3 transfer failure SUPPORTED (tritan ratio 0.16 vs 0.82); tritan explanation by disagreement only partly (supported only without M2).
