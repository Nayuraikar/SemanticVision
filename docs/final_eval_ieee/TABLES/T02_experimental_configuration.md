**Table 2. Frozen experimental configuration**

| item | value |
|---|---|
| Test family | g28-g33 (6 generated scenes, 6 themes), D27-corrected loader |
| Observers | protan, deutan, tritan x severity 0.4/0.7/1.0 (simulated only; no human data) |
| Optimiser model (B1/B6) | M1 = Machado 2009 matrices |
| Held-out scoring simulators | PD: S_BRE (Brettel/Stockman-Sharpe), S_VIE (Vienot); TRI: S_BRE and M2 (Vienot-style approximation), reported separately |
| Pair definition | adjacent/near visible pairs, typical dE2000 >= 10, simulated dE2000 < 12 under M1/M2/M3, not both Tier-1; T = 12 dE2000 |
| Methods | identity, random(10 seeds), Kuhn08, M&O10, error-shift, Standard, Enhanced, B1, B6 (B3 excluded: non-reproducible) |
| Hyperparameters | repository-frozen (best_params.json); no tuning here |
| Seeds | random 31001-31010; MO10 20261231; bootstrap 20270601; permutation 20270602; ablation 20270603 |
| Unit / aggregation | scene; per-scene mean of cells; 95% percentile bootstrap (10 000) over scenes |
| Paired test | exact two-sided sign-flip permutation on scene differences (min attainable p = 0.031 at n = 6); Holm within metric family |
| Prespecified confirmatory contrast | B1 vs Enhanced, R_HO, protan+deutan |
| Frozen config sha256 | 523c827eaa1e29bd9d1ae24fa4c82001b3ab9fab2fb9d8eaefb455a4ee17eded |
