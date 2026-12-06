# 05 Validation (without human subjects)

All items are simulated-observer checks; none is validation against people. Criteria are those pre-registered in `docs/final_eval_v3/PREREG_V3_1.md` section 3 (V1-V5) and `PREREG_V3_2.md` sections 3 and 7 (V2 re-run, simulator validation, plate test). Source of numbers: PR = `docs/final_eval_v3/PAPER_RESULTS.md` section 3 and 6; RR = `docs/final_eval_v4/RESCORE_REPORT.md`; RV = `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md`; NC = `v3_3/NOVELTY_CLAIMS.md`. Labels: V1-V4 on v3 data = EXPLORATORY-V3.1 (NOT-RESCORED unless noted); V5 = CONFIRMATORY, UNAFFECTED-BY-ID-BUG.

## V1 Simulator validity (PR section 3; EXPLORATORY-V3.1; data `docs/final_eval_v3/v3_2/data/R5_sim_validation.csv`, `paper/data/final_eval_v3__v3_2__data__R5_sim_validation.csv`)
| check | criterion | value | n | result |
|---|---|---|---|---|
| (a) M1 vs colour-science `matrix_cvd_Machado2009` | max abs diff < 1e-9 | 0.0 | 3 kinds x 5 severities | pass, "near-tautological" (M1 is that call) |
| (b) S_VIE vs Viénot Table II DAC | mean dE2000 < 1.0 if table machine-readable | not testable (table not extracted) | | not testable |
| (c) S_BRE vs colour-science Brettel-style M3, 3000 seeded colours | mean dE2000 < 1.0 (protan, deutan) | 0.77 (protan), 0.70 (deutan); tritan 4.49 (reported only; S_BRE vs M1 7.0, vs M2 29.2) | 3000 | pass (protan, deutan) |
| (d) printed constants vs code | equal to printed digits where text readable | Machado matrices "not verifiable against the paper text" in v3; Viénot and Kuhn constants compared with constants as read (circular); Viénot constants UNVERIFIED | | partial |
| V3.2 R5(a) Machado matrices sev 1.0 and 0.5 vs authors' page table | max abs diff < 1e-4 | max abs diff 0 | | pass (RV R5) |
| V3.2 R5(b) Brettel anchors 575/475, 660/485 nm vs published abstract | constants equal | equal | | pass (RV R5; PV32 7.1b) |
| V3.2 R5(c) confusion-line test | change < 20% of random-direction change (median over 500 colours) | passes for S_BRE, S_VIE, M1, M2; tritan M1 0.16 | 500 | pass, internal consistency (not independent data) |
| Viénot 1999 constants and copunctal xy (Wyszecki and Stiles) | | could not be obtained | | UNVERIFIED (RV R5) |
Fit residual of the XYZ-to-LMS map used for S_BRE: 2.5% relative (PR section 3).

## V2 Metric validity (v3 data; R_all; EXPLORATORY-V3.1; `docs/final_eval_v3/data/V2_controls.csv`)
| criterion | value | n | result |
|---|---|---|---|
| (i) positive control above identity, R_all | 0.870 vs 0; Brettel R 0.957 vs 0.180; Holm p < 1e-4 | 156 cells | pass |
| (ii) right observer above wrong observer | R_all +0.044 [0.000, 0.088], Holm .35, d_z 0.14 | 156 | **FAIL** on R_all; Brettel R +0.073 [0.040, 0.116], Holm .0014, d_z 0.28: pass |
| (iii) composite J_all of random below identity | 0.613 vs 0.604 | | **FAIL** |
| (iv) Kendall of random below identity | 0.098 vs 0.819 | | pass |
Sensitivity |d_z| >= 0.5 (B1 vs random): R_all 0.30 (**not sensitive**), Brettel R 0.64, J_all 1.88, Kendall 1.03, SSIM 4.67. PR's conclusion (copied): "R alone cannot distinguish a correct correction from a random or wrong-observer one; the composite and the Tier-1/naturalness counters do the discriminating." Random recolouring scores R_all 0.776-0.816 (3 seeds); B1 beats it by +0.094 [0.035, 0.144] on R_all (PR section 1 caveat 2).

## V2 re-run on the V3.2 metric set (protan+deutan, held-out R_HO, g22-g27; criteria PV32 section 3)
| check | old est [CI] (CONFIRMATORY-ON-MISALIGNED-MASKS; n 87) | rescored est [CI] (EXPLORATORY-RESCORED; n 139) | passed old / new |
|---|---|---|---|
| V2a identity R_cc < 0 | -3.423 [-5.649, -2.168] | -4.228 [-4.944, -3.672] | True / True |
| V2b B1 R_cc > 0 | 0.954 [0.816, 1.000] | 0.676 [0.554, 0.794] | True / True |
| V2c B1 > wrong observer (R) | 0.011 [0.002, 0.024] | 0.034 [0.023, 0.044] | True / True |
| V2d composite B1 - random > 0, random <= 0.05 | 0.483 [0.260, 0.747]; random composite 0.0 | 0.259 [0.174, 0.346]; random 0.0 | True / True |
| V2e R_cc(B1) - R_cc(Enhanced) > 0 | 3.332 [2.309, 5.183] | 3.980 [3.743, 4.273] | True / True |
Source: RR "v3_2 V2 controls PD" (OLD and NEW blocks); `paper/data/final_eval_v4__data__rescore_v32_R1_PD.csv`. Tritan: passes under S_BRE, FAILS under M2 (B1 R_cc -0.76 [-1.57, -0.17] old; wrong-observer margin n.s.; RV R1). The file label "CONFIRMATORY-V3.2" inside the rescored table is a leftover; values are EXPLORATORY-RESCORED. The wrong-observer margin (+0.034 R) is small. AUC of B1 vs wrong observer: 0.539 [0.514, 0.562] old; 0.583 [0.569, 0.597] rescored (NC N1; `paper/data/final_eval_v4__data__rescored__v33_analysis__n1_auc.csv`); B1 vs identity 0.979; B1 vs random 0.958 [0.934, 0.978] old, 0.924 [0.873, 0.972] rescored (FM 5c).

## V3 Observer-model robustness (PR section 3; EXPLORATORY-V3.1; `docs/final_eval_v3/data/V3_matched.csv`, `V3_mismatch.csv`, `V3_drop.csv`; NOT-RESCORED)
B1 solved at the true severity exceeds identity under Brettel at all 15 kind x severity cells (pass; Brettel R of B1: deutan 0.96-1.00, protan 0.99-1.00, tritan 0.76-1.00; under M1 the tritan R_all is only 0.50-0.78). Mismatched-observer drop (matched minus mismatched mean R_all): deutan 0.092, protan 0.102, tritan 0.022; solving for a lower severity than the viewer's is the costly direction (deutan solved at 0.2, true 1.0: R 0.63 vs 0.97 matched). Criterion "mismatched below matched" met for every kind.

## V4 Image-level objective metrics (PR section 3; EXPLORATORY-V3.1; v3 data; `docs/final_eval_v3/data/v3x_vs_B1.csv`, `conf_conditions.csv`)
dE2000 from the original over moved objects (mean): B1 15.848 (n = 150), B3 13.442, B6 9.393, M&O10 11.478, random search 17.593, hue rotation 19.132 (n = 147). B1 Tier-1 changes 0, naturalness violations 0, cap violations 0 in 216 cells (V4-constraints: pass; rescored v3: naturalness B1 0.000, Enhanced 0.000, Standard 0.000, M&O10 0.444, Kuhn08 0.463, 216 cells, `paper/data/final_eval_v4__data__rescored__v3root__data__conf_conditions.csv`). Flicker: bench stability table (09).

## V5 Rendered vs predicted (real WebGL; PR section 6; CONFIRMATORY; UNAFFECTED-BY-ID-BUG)
Pass criterion: r >= 0.7 and mean abs difference <= 0.15 for B1: **PASS**. B1: Pearson r 0.986, MAD 0.030 (solver R_all 0.665 vs rendered 0.635, n = 60 cell-repeats with confusable pairs); Enhanced r 0.940, MAD 0.056; Standard r 0.965, MAD 0.025. Between-repeat SD of rendered R_all per cell: B1 0.001, Enhanced 0.007, Standard 0.000. Rendered pixels give a smaller number than solver predictions for every variant (mean -0.025 to -0.05). Scope: 8 scenes (road, city_street, g16-g21) x 3 observers x 3 repeats x 3 variants = 216 rows; built-in scenes not run (D10). Details in `10_results_system_rendering.md`.

## Plate test (model-observer, not clinical; PV32 7.2; V3.2; `paper/data/final_eval_v3__v3_2__data__conf32__R5_plate.csv`)
Sanity criteria: normal vision on original pass rate >= 0.95 AND CVD-on-original <= 0.5 x normal. Result (RV R5): normal 0.92, CVD-on-original 0.84: sensitivity criterion FAILS, test **uninformative** on all variants (D13: first debug run passed 94-100% for uncorrected CVD, a luminance cue; luminance-controlled variant added, EXPLORATORY; D18: both variants fail). B1 minus identity +0.16 [0.07, 0.28] shown but not interpretable.

## Power-based study protocol (R5; `docs/STUDY_PROTOCOL.md`; no participants run)
From measured paired d_z 1.99: n 5; with 50% shrink: 11; plan 14 CVD + 10 controls (RV R5). `docs/final_eval_v3/v3_2/data/R5_power.csv`.

## Summary of what validation does and does not establish
Established (simulator-internal): M1 equals its library source; S_BRE agrees with a Brettel-style model for protan/deutan; V5 rendered agreement. Not established: simulator accuracy against physiology; Viénot constants; tritan models; any human outcome; metric R as a stand-alone discriminator (V2 fails on R_all; random scores R_HO 0.835).
