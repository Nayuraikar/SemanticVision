# 00 Abstract and contributions

Source for all text and numbers in this file: `docs/final_eval_v4/FINAL_MASTER.md` section 14 and sections 1, 4, 5 (FM), `docs/final_eval_v4/CORRECTION_NOTICE.md` section 3 (CN). Rescored values are EXPLORATORY-RESCORED. No human data exist.

## Abstract (supported claims only; copied from FM section 14)
People with colour-vision deficiency can lose the distinction between objects that differ only in colour. We study object-level palette recolouring in dynamic 3D scenes, with a safety tier (Tier-1) that is never altered, and evaluate it with simulated observers only; no human data exist. On synthetic scenes from one generator, with simulators held out from the optimiser, constrained-search recolouring (B1) separates confusable pairs far more than shipped and published baselines (rescored R_cc 0.68, 95% CI 0.55-0.79; baselines negative), changes no Tier-1 object, and its rendered separation tracks solver predictions in real WebGL (r = 0.986). Two controls qualify this: random recolouring already reaches held-out separation 0.84, and every constrained method pays in rank-order preservation (B1 Kendall 0.44). A sibling method (B6) preserves more and passes the composite more often (0.57 vs 0.26). Transfer across simulators holds for protan and deutan (ratio 0.97) but not tritan (0.13, CI includes 0). An id-buffer misalignment found after the main evaluation lowered headline separation from 0.95 to 0.68; we report both. Findings are exploratory after rescoring, and a pre-registered replication on richer scenes was incomplete.

Number provenance for the abstract (value | file):
| value | source file |
|---|---|
| B1 R_cc 0.676 [0.554, 0.794], n = 139 cells, 6 scenes g22-g27 | CN section 3; `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| random R_HO 0.835 | `docs/final_eval_v4/RESCORE_REPORT.md` (R1 PD table); `docs/final_eval_v4/data/rescore_v32_R1_PD.csv` |
| B1 Kendall 0.439 (abstract: 0.44) | CN section 3 |
| composite B6 0.568, B1 0.259 (abstract: 0.57, 0.26) | CN section 3; RR |
| WebGL rendered-vs-predicted r 0.986 | `docs/final_eval_v3/PAPER_RESULTS.md` section 6 |
| PD transfer ratio 0.974 (abstract: 0.97) | CN section 3 |
| tritan transfer ratio 0.125, CI [-0.167, 0.401] (abstract: 0.13) | CN section 3 |
| old B1 R_cc 0.954 [0.816, 1.000] | `docs/final_eval_v3/v3_2/CORE_CLAIM.md`; CN section 3 |
NOTE: the abstract rounds to two decimals; the three-decimal values are the ones in the tables. Rounding was done by the FINAL_MASTER author, not here.

## Contributions (supported only; FM section 14)
1. Object-level constrained recolouring (B1, with siblings B3, B6) with Tier-1 protection, and an evaluation protocol with random, identity and wrong-observer controls. Components: `03_components/b1.md`, `b3_b6_variants.md`; protocol: `04_methodology/`.
2. A measured weakness of the separation metric: random R_HO 0.835 (RR); AUC of B1 vs wrong observer 0.539 (old, NC) / 0.583 [0.569, 0.597] (rescored, `docs/final_eval_v4/data/rescored/v33_analysis/n1_auc.csv`). See `05_validation.md`, `08_results_robustness_generalisation.md`.
3. Simulator transfer: protan+deutan 0.974 vs tritan 0.125 (CN). See 08.
4. Real-WebGL rendered-vs-predicted validation and integrity-guard behaviour, including the guard's failure to detect a missing correction (authored fault caught 0 of 9). See `10_results_system_rendering.md`, `03_components/integrity_guard.md`.
5. A documented measurement-bug correction (id buffer flip, D27) with old-vs-rescored tables. See `06_id_buffer_correction.md`.
6. PAGP parallel colour-difference kernel study (separate engineering section, not part of the perceptual claim). See `11_results_pagp.md`.

## What is NOT claimed (must stay with the abstract)
- No human benefit, legibility or preference was measured (FM section 10, UNTESTED).
- B1 is not the best separator after correction: B3 R_cc 0.820, B6 0.848 > B1 0.676 (RR).
- The V4 pre-registered primary claim is NOT SUPPORTED (G = 1 scene, not estimable; V4R section 2).
- N1 and N2 are not supported as pre-registered (NC; unchanged on rescore, CN section 4).
- Tritan: simulator-dependent; M2 (Viénot-style tritan approximation) is below random (-0.832).
- v1 Track A, v2 Track A/B and B1 parameter tuning were not rescored (CN section 4).
- Simulated observers only; 6 synthetic scenes (g22-g27) from one generator; kernel timings not on an idle machine.
