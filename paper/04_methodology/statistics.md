# 04 Methodology: statistical procedures

Sources: `docs/final_eval_v3/code/stats_v3.py` (S3), `docs/final_eval_v3/v3_2/code/lib32.py` (L32), `PREREG_V3.md` section 7, `PREREG_V3_2.md` sections 6, 8, 10, `PREREG_V3_3.md` section 3, `eval_v2/PREREG_V2_FROZEN.md` section 9, `PREREG_V4.md` section 3.

## Common constants
`RNG_SEED, NBOOT = 31337, 10000` (`stats_v3.py:3`); `KEY = ["scene","cam","kind","sev"]; NB, SEED = 10000, 31337` (`lib32.py:6`). v2 used seed 20261203 (population, bootstrap, scene generator master; PREREG_V2 section 9). Random-recolouring seeds: 31001-31003 (v3), 31001-31010 (v3_2, v3_3), 31001-31003 (V4). Bench seeds 31001-31012 (12 seeds).

## Procedures
| procedure | definition | file:line |
|---|---|---|
| Scene-cluster bootstrap CI | resample scenes with replacement (all cameras and observers of a scene kept), 10,000 replicates, `np.random.default_rng(31337)`, percentile 2.5 / 97.5; mean = sum of scene sums / sum of scene counts. One resample matrix is shared by every quantity (`Boot` class) | `stats_v3.py:11-14`; `lib32.py` `Boot` |
| Bench CI (seed = unit) | paired percentile bootstrap over seeds, 10,000, rng 31337 | `stats_v3.py:15-16` |
| Paired Wilcoxon | on per-cell differences, zero differences dropped and counted, two-sided unless one-sided stated; non-inferiority via shifted differences (`shift = -null`) | `stats_v3.py:17-29` |
| Holm | step-down: sorted p, `adj = min(1, max(running, (m - rank) * p))` | `stats_v3.py:4-7` |
| Cliff's delta (paired) | `(#d>0 - #d<0)/n` | `stats_v3.py:8` |
| Cohen's d_z | `mean(d)/sd(d)` | `stats_v3.py:10` |
| Scenes-agree count | number of scenes whose mean difference has the sign of the overall mean | `stats_v3.py:28` |
| Mixed model (v3_2 R4) | `d ~ 1` with scene random intercept, statsmodels MixedLM, REML, Wald 95% CI; plus cluster-robust OLS (CR1, cluster = scene, `use_correction=True`, t with G-1 df) | `lib32.py:49-57` |
| Leave-one-scene-out | drop each scene, re-estimate mean and cluster CI; "survives" = same sign and CI excludes 0 in EVERY drop | `lib32.py:42-48` |
| Pareto, hypervolume | `dominated(X, Y)` maximise both; `hv(P, ref)` 2-D hypervolume; P_dom = share of bootstrap replicates in which a method is dominated; "robustly dominated" if >= 0.95, "robustly non-dominated" if <= 0.05 | `lib32.py:30-41`; PV32 4.2 |

## "Supported" rule and correction families
- v3 (PREREG_V3 section 7): supported only if ALL: Holm-adjusted p < 0.05 in the family, the cluster-bootstrap CI excludes the null (0, or -0.02 for H6), and the sign agrees in at least 5 of 6 scenes. Families: F1 = {H1..H8} (8 tests); F2 = the 5.1 ablation arms vs full (7 arms); per-experiment families for bench; alpha 0.05.
- v3_2 R4 (PV32 section 6.2): contrast supported iff both models' CIs exclude 0 AND Holm p < 0.05 (mixed model) AND LOSO survives; Holm over the contrast family per metric. Main contrasts: B1-C3, B1-C2, B1-KUHN08, B1-MO10, B1-DALT_ER, B1-C6mean, B1-HUEROT on R_HO, kendall_sub, F, composite pass.
- v3_3 (PV33): headline stratum protan+deutan, severities pooled; tau between method rankings 2000 resamples, only for all-severity pooled rows (D25(d)); criteria evaluated per stratum and regime (D25(c)).
- V4 (PV4 section 3): paired difference d_cell = pass_A - pass_B; estimate = mean over cells; scene-cluster-robust OLS intercept (CR1, t with G-1 df) for H0: diff <= 0.05; one-sided p; Holm over 10 tests (B1 and B6 vs Enhanced, Kuhn08, M&O10, random, identity), alpha 0.05; also 95% cluster-robust CI, mixed-model CI, LOSO. Labels: superior (Holm-rejected), TIE (90% CI inside +/-0.05), inconclusive. With G = 5 the df = 4; actual G = 1, so everything is NOT ESTIMABLE (V4R).
- v2 (PREREG_V2 section 9): scene-clustered bootstrap 10,000, seed 20261203; mixed-effects model; paired Wilcoxon with Holm over ALL reported comparisons; Friedman with Nemenyi; rank-biserial r and Cohen's d.
- Power: from rescored v3_2, `docs/final_eval_v4/code/power_v4.py`; `docs/final_eval_v4/data/power_composite.csv`; scene SD of paired worst-case composite differences: B1-comparators 0.078 (mean diff 0.104), B6-comparators 0.110 (mean diff 0.340); scenes needed at delta_sup 0.05, Holm-worst alpha 0.005: B1 arms 32 (80%) / 39 (90%); B6 arms 6 / 7; B1-B6 non-inferiority at 0.15: 25 / 31; power with 24 scenes 0.61 for B1 arms (PV4 section 5; V4R section 1).

## Exclusion rules (PREREG_V3 section 10)
1. A cell with `n_pairs == 0` is excluded from every R-based and J metric (counted per scene and observer); stays in constraint counts. 2. A capture that fails twice removes that cell for ALL conditions (listwise). 3. A condition that errors on a cell is recorded missing for that cell. 4. No outlier removal, no seed dropped or re-drawn, no re-run after seeing results except an identical re-run after an infrastructure crash (logged). 5. 5-minute rule (CLAUDE.md): a step exceeding 5 minutes is cut once, never re-engineered.

## Known weakness stated by the sources
Six clusters: cluster CIs are rough (CC); Wilcoxon p is anti-conservative because cells of a scene are correlated (PREREG_V3 section 7); rescored values are exploratory because the data had been seen (CN).
