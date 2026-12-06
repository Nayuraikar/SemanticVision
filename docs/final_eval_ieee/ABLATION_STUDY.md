# ABLATION_STUDY (protan+deutan, severities 0.4/1.0 pooled per scene, 6 scenes; tables: TABLES/T05, ABLATION_RESULTS.csv; Figs 7, 7b)
## Which components exist (verified in code)
Real, independently switchable in the offline B1 implementation (eval_v2/methods/b1.py + constraints.py): displacement cost (lam), Tier-1 protection (view.tier1), naturalness classes (view.nat), placement order (degree vs area), perceptual argmax (replaced by random feasible choice), candidate grid, chroma boost, passes, score cap, lightness/hue budgets (DL, HUE), assumed observer (kind, severity). Enhanced: only via the **eval-side port** (eval_v2/ablate_port.py): priority order, Tier-1 lock, naturalness cap, visible-object filter, limits, thresholds, strength, severity.
**Not ablatable here (no implementation or not exercised by static captured scenes): time-to-contact, state-change information, object-role classifier, CVD-risk weighting.** Those live only in engine-free core/ (stabiliser, importance, allocator, CVaR) and were not run in this protocol; their older synthetic-bench results are separate and not pooled.
All differences below are n=6 scene-level paired; exact sign-flip p has minimum 0.031 and **no difference survives Holm over the variant family** (min Holm 0.56). "No evidence" is not "no effect".

## B1 (real implementation), full R_HO 0.954; difference from full [scenes lower/higher]
| variant | dR_HO | dKendall | P(Tier-1 changed) | reading |
|---|---|---|---|---|
| random_select (no perceptual optimisation) | -0.190 (6/0 lower) | -0.178 | 0 | largest single effect; optimisation, not the candidate grid alone, drives separation |
| cap12 (score cap 21 -> 12) | -0.169 (6/0) | +0.212 | 0 | |
| coarse_grid (3x3) | -0.059 (6/0) | -0.091 | 0 | |
| wrong_observer (kind swapped) | -0.029 (6/0) | +0.006 | 0 | observer knowledge matters, but swapped-kind B1 still reaches 0.925 |
| severity_misspecified_0.7 | -0.018 (5/1) | -0.003 | 0 | |
| lam0 (no displacement cost) | +0.021 (0/6 lower) | **-0.153** | 0 | separation gained at the cost of relationship preservation |
| no_tier1 / no_semantic | +0.021 (0/6 lower) | -0.002 | **0.465 / 0.437** | removing Tier-1 protection buys +0.021 R but changes Tier-1 objects in ~46% of cells: the semantic protection costs little separation |
| no_nat | +0.001 | -0.006 | 0 | no measurable effect of naturalness classes on R |
| order_area (priority by area) | -0.005 | -0.005 | 0 | no evidence priority ordering matters |
| DLx0.5 / DLx2 / HUE45 / HUE180 / cap30 / no_cboost / single_pass | -0.004 .. -0.013 | | 0 | budgets in this range change R by about 1 point |
Tritan (S_BRE): full 0.922; cap12 -0.262, random_select -0.138, severity_misspecified -0.122; others within 0.05.
## Enhanced port (full port R_HO 0.619; shipped C3 measured 0.369 - the port is NOT the shipped corrector, conclusions apply to the port)
strength 25/50/75% -> -0.314/-0.166/-0.068 (monotone, 6/0 lower); limits x0.25/x0.5 -0.204/-0.095; lightcap 0.1 -0.099; threshold 20 -0.051; no_visible_filter -0.057 (2/4); no_priority +0.039 (4/2, n.s.); no_naturalness +0.023 (n.s.); no_tier1_lock +0.058 (5/1; Tier-1 changed in 65% of cells); fixed severity 0.5 +0.056 (n.s.).
## Component contribution (what the data do and do not show)
Demonstrated by consistent direction in 6/6 scenes (raw p=0.031, power-limited): perceptual optimisation, candidate-grid resolution, score cap/correction strength and displacement cost (as a separation/preservation trade-off). Tier-1 protection: a measurable constraint (prevents Tier-1 change) with small R cost. Not demonstrated: priority ordering, naturalness classes, budgets within x0.5-x2 (differences <= 0.02 and inconsistent in sign).
