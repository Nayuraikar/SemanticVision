# 04 Methodology: pre-registration process

A pre-registration (prereg) is a markdown file written before the corresponding data were produced, frozen by a SHA-256 in a sibling `.sha256` file, and never edited afterwards; deviations go to a DEVIATIONS file (e.g. `docs/final_eval_v3/PREREG_V3.md` header; `PREREG_V3_2.md` header). Hash verification: `15_appendices/prereg_hashes.md` (all 8 verified OK; two from repo root). Dates are as logged (mixed time zones). Outcomes are copied from FM section 3 and the per-campaign results files; criteria that I could not check against the source are marked.

## Chronology (FM section 3)
| # | stage | prereg file | sha256 (full) | frozen (as logged) |
|---|---|---|---|---|
| 1 | v1 Track A | `eval/PREREG_FROZEN.md` | f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd | "written 2026-12-03 before any result" (file header) |
| 2 | v2 Track B | `eval_v2/PREREG_V2_FROZEN.md` | daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd | "written 2026-12-03 before any Track B result" (header); git tag `prereg-v2` exists (FM; not read) |
| 3 | v3 | `docs/final_eval_v3/PREREG_V3.md` | 471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b | `docs/final_eval_v3/logs/prereg_frozen_at.txt`: 2026-12-05T10:57:46Z and 2026-12-05T12:03:57Z (which belongs to V3 vs V3_1 is not labelled; consistency item 2) |
| 4 | v3.1 | `PREREG_V3_1.md` | 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 | frozen AFTER the v3 confirmatory run (D4) |
| 5 | v3.2 | `v3_2/PREREG_V3_2.md` | 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 | 2026-12-05T21:24:52+05:30 (FM) before scoring g22-g27 |
| 6 | v3.3 ext (VirtualCity) | `PREREG_V3_3_EXT.md` | ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 | 2026-12-05T20:08:41Z (FM) |
| 7 | v3.3 N1-N3 | `v3_3/PREREG_V3_3.md` | 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493 | 2026-12-06T02:11:47+05:30 (FM) before g28-g33 generated |
| 8 | V4 | `docs/final_eval_v4/PREREG_V4.md` | 9962797dcf61c390029588e4f49ed8079f31904a64c7542f11dc1341f9e56a01 | 2026-12-06T11:45:01 (no tz; `docs/final_eval_v4/logs/prereg_frozen_at.txt`); 60-minute run from 11:42:22 |
No prereg was written for `final_eval` (2026-12-05 fresh bench/PAGP/WebGL/server run): EXPLORATORY.
Time-zone note: converting the logged stamps to UTC gives the order v3 10:57Z / 12:03Z (2026-12-05), v3_2 21:24:52+05:30 = 15:54:52Z, v3_3_ext 20:08:41Z, v3_3 2026-12-06T02:11:47+05:30 = 2026-12-05T20:41:47Z, consistent with the chronology above (conversion arithmetic done here, not stated in a source file).

## 1. v1 Track A (`eval/PREREG_FROZEN.md`)
Hypotheses H1-H8 (first five read): H1 Enhanced separates more confusable pairs than C2 and C1 (robust-separation rate; held if positive paired difference vs both, Holm p < 0.05, CI excludes 0); H2 Tier 1 unchanged (held if = 0 in every cell; partly if = 0 in >= 90%); H3 bounded fidelity cost (mean SSIM >= 0.90, p5 cell SSIM >= 0.85, naturalness violation <= 5%, C3 SSIM no more than 0.05 below C2); H4 holds under unused observer model M2 and 200-observer population; H5 held-out scenes gain >= 50% of dev gain. H6-H8 text: not read in this build (NOT FOUND here). Outcomes of v1 Track A: NOT FOUND in the files read (FM section 3, 16 item 4); NOT-RESCORED.

## 2. v2 Track B (`eval_v2/PREREG_V2_FROZEN.md`)
Hypotheses T1-T10 (criteria copied from section 8 of the file; outcome from FE section c, recomputed from stored rows, TEST split not re-scored):
| T | criterion (summary) | outcome (FE section c) |
|---|---|---|
| T1 | best B separates more than Standard, Enhanced AND daltonisation; CI lower > 0, Holm < 0.05 | held: +0.306 / +0.312 / +0.391, Holm p < 1e-11 (5 test scenes) |
| T2 | Tier 1 changed = 0 in every cell | held: 0 of 576 cells |
| T3 | mean SSIM >= 0.90, p5 >= 0.85, pixel dE00 <= 5.0, violations <= 5%, SSIM no more than 0.05 below Enhanced | held: SSIM 0.987, p5 0.955, pixel dE00 0.88, violations 0 |
| T4 | gain over C0 under M2 and M3, sign agrees with M1 | held: 0.631 (M2), 0.740 (M3) |
| T5 | 200 observers: mean gain > 0, p5 >= 0, worst >= -0.05 | held: mean 0.736, p5 0.452, worst 0.404 |
| T6 | task accuracy improves at each of 5 noise levels, 3 model observers | held (CNN top-noise gain 0.078) |
| T7 | confusable-subset Kendall of best B exceeds Enhanced and Standard | FAILED: vs Enhanced -0.121 (CI -0.165 to -0.074), vs Standard -0.095 |
| T8 | each component contributes (full - ablated J CI lower > 0 on VAL) | PARTLY: 3 of 4; `no_chroma_boost` dJ 0.0019 (CI -0.0026 to 0.0090) does not |
| T9 | stability under perturbations | held (22 conditions, 0.95 retained gain; real-illuminant part not run) |
| T10 | p95 solve time <= 1000 ms per cell | held: p95 0.090 s (Python offline) |
Severity-format bug fix (R7 in V3.2): rescoring 180 missing TEST rows changed no verdict (T1 +0.306 -> +0.384 vs Standard, +0.312 -> +0.335 vs Enhanced, n 135 -> 203; T3 held; T4 held; T7 failed -0.121 -> -0.113, n 124 -> 188) (`docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` R7; `v3_2/data/v2_verdicts_before_after.csv`). NOT-RESCORED for the id bug; B1 tuning on misaligned masks.

## 3. v3 (PREREG_V3 section 1; outcomes PR section 1; labelled CONFIRMATORY-ON-MISALIGNED-MASKS, rescored in CN)
| id | hypothesis | outcome old | outcome rescored |
|---|---|---|---|
| H1 | B1 > Enhanced on R_all | supported +0.692 [0.597, 0.750] | supported +0.669 [0.639, 0.700] |
| H2 | B1 > Standard on R_all | supported +0.732 [0.645, 0.806] | supported +0.732 [0.695, 0.772] |
| H3 | B1 > Kuhn08 on R_all | supported +0.440 [0.333, 0.540] | supported 0.500 [0.384, 0.617] |
| H4 | B1 > M&O10 on R_all | supported +0.434 [0.336, 0.544] | supported +0.428 [0.316, 0.565] |
| H5 | B1 > error-shift on R_all | supported +0.690 [0.624, 0.766] | supported 0.587 [0.553, 0.626] |
| H6 | SSIM non-inferior to Enhanced (margin -0.02) | supported -0.0003 [-0.009, 0.009] | NOT supported -0.012 [-0.024, 0.001] |
| H7 | Kendall differs from Enhanced (two-sided) | B1 significantly WORSE -0.195 [-0.253, -0.121] | -0.220 [-0.258, -0.183] (still a cost) |
| H8 | fewer Tier-1 changes than Enhanced | supported 0 vs 0.236 (-0.236 [-0.361, -0.120]) | 0 vs 0.347 (-0.347 [-0.398, -0.287]) |
Sources: PR section 1, CN sections 3-4, FM 5a/5b. v3.1 addendum: V1-V5 validation, cross-family ablation (EXPLORATORY-V3.1), PAGP (CONFIRMATORY-V3.1; criteria in `11_results_pagp.md`); V2 criteria (ii) for R_all and (iii) FAILED (D8).

## 4. v3.2 (PREREG_V3_2 sections 2-8; scenes g22-g27 confirmatory)
V2 controls on the new metrics (section 3 of the file): V2a identity R_cc < 0; V2b B1 R_cc > 0 with CI lower > 0; V2c right observer > wrong observer; V2d random composite pass <= 0.05 and B1 - random > 0; V2e B1 R_cc > Enhanced R_cc. All five PASS for protan+deutan, old and rescored (RR "V2 controls PD"; RV R1); tritan passes under S_BRE and fails under M2. R3 criterion: transfer holds iff ratio >= 0.8 with CI lower >= 0.6: PD 0.908 [0.833, 0.946] old -> 0.974 [0.944, 1.025] rescored (holds); tritan 0.065 -> 0.125 (does not hold). R4: contrast supported iff both models' CIs exclude 0, Holm p < 0.05, LOSO survives; changed verdicts listed in `06_id_buffer_correction.md`. R6: "B1's search beats random search" iff R_cc(B1) - R_cc(RS) > 0 with CI excluding 0 AND composite B1 - RS >= 0: R_cc +0.293 [0.10, 0.49] old -> +0.129 [0.035, 0.205] rescored (CC; CN). R5 plate test: both variants FAIL the sensitivity criterion (uninformative, D18). R8/D14: compute-bound claim criterion (log-log slope >= 0.9 AND traffic < 10% of copy bandwidth): slope 0.97, 4%: SUPPORTED (RV R8). R4 external scenes: NOT DONE at that time (folder absent). R4 WebGL built-in scenes: 44 of 45 cells unsettled.

## 5. v3.3 ext (VirtualCity; PREREG_V3_3_EXT)
Frozen labelling rule; pilot gate (one cell, >= 20 pairs, settle < 120 s): PASS (86 pairs, 3.9 s; D21). n = 1: no CI claimed; "direction agrees" per metric. Outcome (EXPLORATORY-EXTERNAL; NOT-RESCORED): only camera 0 has confusable pairs.

## 6. v3.3 N1-N3 (PREREG_V3_3 sections 4-6; outcomes NC; rescored CN)
| claim | criteria | outcome as pre-registered | rescored |
|---|---|---|---|
| N1 | (a) R_HO(random) - max published > 0 with CI lower > 0; (b) same for mean_HO; (c) composite pass rate random < min of four published; (d) AUC(B1 vs identity, R_HO) > 0.9 (lower CI > 0.5) | a PASS +0.52 [0.39, 0.55]; b PASS +9.5 [3.5, 15.1]; c FAIL 0.000 vs 0.000 (strict rule not relaxed, D26); d PASS 0.979 [0.961, 0.994] => NOT SUPPORTED | UNCHANGED: R +0.454, mean dE +14.2, c 0 vs 0; TRI M2 criterion d now passes (CN) |
| N2 | (i) Kendall(16x) - Kendall(0) > 0 and R_cc(0) - R_cc(16x) > 0 with CI > 0; (ii) hypervolume curve - published > 0 on all three axes; (iii) matched-preservation diff > 0 with CI lower > 0 for every testable pair, >= 6 of 12 testable | (i) +0.26 [0.13, 0.43] and +5.3 [4.1, 6.9] met; (ii) met (+2.36 [1.58, 3.03], +0.79 [0.54, 0.94], +115.6 [78.1, 138.2]); (iii) 7 of 9 testable (not all) => NOT SUPPORTED | UNCHANGED prereg form; Kendall-axis Kuhn08 +2.77 [0.69, 4.25] and Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails |
| N3 | H3a PD ratio - tritan ratio > 0, CI > 0; H3b Spearman(drop, disagreement) > 0, CI lower > 0; H3c tritan more disagreement and tritan residual CI includes 0. Supported iff H3a and H3b (D25(b)); H3c grades the explanation | H3a +0.66 [0.52, 0.76] PASS; H3b 0.41 [0.29, 0.48] PASS; H3c residual +0.18 [0.12, 0.23] excludes 0 => transfer failure SUPPORTED, explanation "partly" | UNCHANGED primary (0.774 vs 0.022, +0.753 [0.580, 0.998]; rho 0.487 [0.397, 0.540]; residual +0.141 [0.083, 0.245]); secondary without M2 CHANGED to not supported (diff 0.187 [-0.003, 0.475]) |

## 7. V4 (PREREG_V4 section 3)
One primary claim: B1 and B6 each exceed Enhanced, Kuhn08, M&O10, random and identity by more than 0.05 in worst-case composite pass rate, paired by cell, scene cluster, Holm over 10. Outcome: not estimable (G = 1), listed NOT SUPPORTED per the rule; descriptive s01: worst-case composite pass 0.00 for every method (V4R section 2). Secondary tests: NOT ESTIMABLE. Deviations D30-D33 (`15_appendices/deviations_log.md`). Stopping rule: capturing stops at minute 38 (12:20:22); analysis uses only scenes with all cells complete; only s01 qualified (D32).
