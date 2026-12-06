# STATISTICAL_ANALYSIS
Unit: scene (n=6 family P; n=12 pooled exploratory). Aggregation: per-scene mean over cells (PD: 216 cells, TRI: 108), CI = percentile bootstrap over scenes (10 000, seed 20270601), paired test = exact two-sided sign-flip permutation on scene differences (seed 20270602 only used for n>14), effect = mean difference, Hedges dz, k scenes positive/negative, multiplicity = Holm within metric family. Files: data/contrasts_scene_level.csv, contrasts_pooled_exploratory.csv, rcc.csv, TABLES/T10.
## Power statement
With n=6 the smallest attainable two-sided p is 2/64 = 0.03125. A Holm family of >=2 contrasts can therefore **never** reach 0.05; only a single prespecified contrast can. Consequently:
- **Confirmatory (single prespecified contrast)**: B1 vs Enhanced on R_HO, PD: difference +0.600 [95% CI 0.567, 0.636], 6/6 scenes, exact p = 0.031, dz = 10.6 (huge because the between-scene spread is tiny). Supported on this simulated, six-scene evidence only.
- All other contrasts: reported with raw p and Holm, **no significance claims** (Holm within metric 0.594). Direction consistency (6/6) is descriptive.
- Exploratory pooled replication (v3.3+v3.2, n=12, severities 0.4/1.0): B1-Enhanced PD +0.642 [0.601, 0.681] 12/12 (p<0.001, exact p = 2/4096 order), B1-Kuhn08 +0.681, B1-M&O10 +0.510; tritan S_BRE: B1-Enhanced +0.391, B1-Kuhn08 +0.519, B1-M&O10 +0.383. v3.2 scenes were seen earlier, so these are exploratory.
- Tritan, B1 vs random: S_BRE +0.006 [-0.055, 0.055] p=0.875 (no evidence of difference); M2 -0.194 [-0.268, -0.122] (random better, 0/6).
- R_cc (chance-corrected, ratio of means; random = 0, ceiling 1): PD B1 0.685 [0.617, 0.759], B6 0.802 [0.649, 0.894], Enhanced -3.19, identity -4.37; TRI S_BRE B1 0.045 [-0.51, 0.42], B6 -0.62; TRI M2 B1 -1.48.
- Object-level and CAM16 summaries use scene means over 6 scenes (CIs only; no tests). dE2000 and CAM16-UCS gains agree: Spearman 0.993 (cell x method, n=828), 1.00 (method means, n=8).
- Pixels, objects and cells are never treated as independent samples.
