# Appendix G: glossary
| term | meaning |
|---|---|
| CVD | colour vision deficiency (protan, deutan, tritan; severity 0 to 1) |
| Confusable pair | two objects with typical-vision dE00 >= 10 (PAIR_TYP) and simulated dE00 < 12 (T_MAIN) under at least one model |
| dE00 | CIEDE2000 colour difference |
| M1 | Machado 2009 simulator (colour-science matrices); S_MAC is the same model (merged into M1) |
| M2 | Viénot-style simulator; tritan version is an approximation, not a published tritan model |
| M3 | Brettel-style simulator with Stockman-Sharpe cones |
| S_BRE, S_VIE | held-out simulators (Brettel-style, Viénot-style) used for R_HO; S_VIE has no tritan |
| R | separation rate: share of confusable pairs with simulated dE00 >= 12 after correction |
| R_all | R requiring all three simulators (legacy v2/v3 headline; includes M1) |
| R_HO | held-out R = mean(R_S_BRE, R_S_VIE) (protan, deutan) |
| R_cc | chance-corrected R = (R - R_rand)/(1 - R_rand), ceiling 1.0 explicit, ratio of group means |
| R_rand | R of random recolouring (10 seeds v3_2/v3_3; 3 in V4) |
| Composite (pass) | per cell: R_HO >= 0.5, Tier-1 changed 0, naturalness violations 0, Kendall >= 0.5, SSIM >= 0.95 (V4: R_cc >= 0.5, Kendall 0.56, SSIM 0.96) |
| Tier-1 | safety-critical object classes that must not change colour |
| Naturalness | constraints on colour classes (e.g. vegetation) preventing implausible colours |
| Kendall (kendall_sub) | rank correlation of pairwise typical dE00 (original) vs simulated dE00 (corrected) over confusable-subset objects |
| SSIM (F) | structural similarity between the original and recoloured image |
| B1 | greedy maximin object-level search with displacement cost (primary solver) |
| B3 | evolutionary object-level search (CMA-ES, `eval_v2/methods/b3.py:6`, `optim.py:30-35`) |
| B6 | B1 initialisation refined by L-BFGS-B |
| B2, B4, B7 | other method labels used in the v2/v3 benches; see `03_components/b3_b6_variants.md` and `04_methodology/baselines.md` (definitions not repeated here) |
| RS_tm | time-matched random search |
| Standard / Enhanced | the app's shipped corrections |
| Kuhn08, M&O10, DALT_ER, HUEROT | reproduced or approximated published or standard baselines (see 04 baselines) |
| Held-out | scored under a simulator the method did not optimise; held-out scenes used for headline claims |
| LOSO | leave-one-scene-out |
| D27 | id-buffer flip bug: `ids.npy` vertically flipped relative to A/D in offline captures |
| OLD | CONFIRMATORY-ON-MISALIGNED-MASKS values; RESCORED = EXPLORATORY-RESCORED, primary |
| PAGP | parallel CIEDE2000 kernel (NEON, OpenMP, Metal, hybrid) |
| INTEGRITY_DE | bracket guard threshold (6 dE) in the browser integrity check (`03_components/integrity_guard.md`) |
| V1-V5 | validation checks: simulators, metric, observer robustness, image metrics, rendered vs predicted |
| FM, CN, RR, PR, RV, NC, LN | source keys, see README |
| Status labels | CONFIRMATORY-VALID, CONFIRMATORY-ON-MISALIGNED-MASKS, EXPLORATORY-RESCORED, EXPLORATORY, NOT-RESCORED, NOT DONE, UNAFFECTED-BY-ID-BUG (+ V3.1, V3.2, V3.3, EXTERNAL variants) |
