# 04 Methodology: metrics (exact formulas)

Sources: `eval_v2/metrics2.py` (M2F), `docs/final_eval_v3/v3_2/code/lib32.py` (L32), `docs/final_eval_v3/v3_2/PREREG_V3_2.md` section 2 (PV32), `docs/final_eval_v3/v3_3/PREREG_V3_3.md` section 3 (PV33), `docs/final_eval_v4/PREREG_V4.md` section 3 (PV4). Per cell = scene x camera x kind x severity; P = movable confusable pairs of the cell (`confusable_pairs.md`). All simulated observers; T = `T_MAIN` = 12 dE00.

## Separation R
- Per simulator s: `d_s(pair) = dE00(sim_s(colour_i), sim_s(colour_j))` using the corrected per-object colours `medD`; `R_s = mean(d_s >= 12)` over P (M2F:46-47). `R_all = mean(all three simulators >= 12)` (M2F:48, legacy). `R_any`, `min_de_all` = mean over pairs of min over simulators.
- Held-out R_HO (protan, deutan) = `(R_S_BRE + R_S_VIE)/2` (L32:17; PV32 section 2). Tritan is never pooled: reported per S_BRE and M2 (L32:17; PV32).
- "in-model" = `R_M1` (= `R_S_MAC`).

## Chance-corrected separation R_cc (ceiling and random baseline)
`R_cc(method) = (mean R_method - mean R_rand) / (R_ceil - mean R_rand)` with `R_ceil = 1.0` ("all pairs separated; stated explicitly; no per-cell optimum is used", PV32 section 2). `R_rand` = per-cell mean over the 10 random-recolouring seeds (31001-31010) under the same simulator (v3_2, v3_3); 3 seeds in V4 (C6s31001-31003). Computed as a ratio of group means (strata protan+deutan = headline; tritan per model), not per cell, because the denominator can approach 0 (PV32; L32:29 `rcc(m, r) = (m - r)/(1.0 - r)`). CI: scene-cluster bootstrap in which the resample is applied to numerator and denominator jointly (PV32). Random's own R_cc is 0 by definition; identity's is strongly negative (e.g. -3.42 old, -4.23 rescored).
Random-baseline value: random R_HO 0.806 (old) -> 0.835 (rescored) (RR). "Ceiling" R_ceil = 1.0 is not an empirical optimum.
Variants: V4: per-cell `R_s >= Rrand_s + 0.5*(1 - Rrand_s)`, i.e. R_cc >= 0.5, with `Rrand_s` = mean over the 3 random seeds in the same cell (PV4 section 3). V3_3 transfer ratio uses the "ratio of sums" (D25(a)).

## Composite pass (per cell, binary; all five must hold)
v3_2/v3_3 (L32:19; PV32 section 2; PV33 section 3):
| component | condition | derivation |
|---|---|---|
| (a) separation | R_HO >= 0.5 (tritan: min(R_S_BRE, R_M2) >= 0.5) | round number, chosen after seeing g16-g21 means (disclosed) |
| (b) Tier-1 | `tier1_changed == 0` | hard constraint |
| (c) naturalness | `viol_nat == 0` | hard constraint |
| (d) Kendall | `kendall_sub >= 0.5` | round number, as (a) |
| (e) SSIM | `F >= 0.95` | round number, as (a) |
Sensitivity (EXPLORATORY): Kendall >= 0.3 and 0.7; R threshold 0.3 and 0.7. Reported: fraction of cells passing, with cluster CI. Composite in the FM/RR tables is called "old def." because V4 changes thresholds.
V4 (PV4 section 3): pass = separation (R_cc >= 0.5, per simulator, worst case = min over S_BRE and S_VIE; ensemble variant uses mean R vs mean Rrand) AND `tier1_changed == 0` AND `viol_nat == 0` AND `kendall_sub >= 0.56` AND `F >= 0.96`. Derivation: Kendall 0.56 = 25th percentile (0.5643) and SSIM 0.96 = 10th percentile (0.9699) of rescored v3_2, protan+deutan, Standard and Enhanced pooled (n = 288 cell-method rows). Random contributes its mean pass over the 3 seeds.
Legacy composite J (v2, not the pass): `J = 0.35 R + 0.25 F + 0.20 max(0, K) + 0.10 N + 0.10 T` with N = 1 - naturalness violation rate and T = 1 - Tier-1 share (M2F:81); `J_all` uses `R_all` (M2F:96).

## Kendall (relationship preservation)
`kendall_sub`: over the subset S of objects taking part in at least one confusable pair (needs >= 3 objects), u = pairwise typical-vision dE00 of the ORIGINAL colours, v = pairwise dE00 of the observer-simulated CORRECTED colours; `kendall_sub = kendalltau(u, v)`; also `spearman_sub`, `stress_sub` (Kruskal stress-1 after scaling), `nn_rank_sub` (M2F:52-67). In `cell_scores` the simulator used is `obs3[0]` (the first model of the triple, M2F:91). Kendall and SSIM "favour identity by construction" (PV33 section 4).

## SSIM (F)
`ssim_ab(A, D)`: scikit-image `structural_similarity` on 8-bit images (`to8`), `channel_axis=2`, `data_range=255` (M2F:77-79), between the original capture A and the recoloured image from `recolour(view, medD)`: A pixels scaled per channel by `medD/medA` per object, keeping shading, `clip(.,0,1)` (M2F:69-75). It is NOT SSIM of the app's own D capture for offline methods.

## dE from original
`de_orig_all` = mean dE00 between original and recoloured per-object colour over ALL visible objects (0 for unmoved) (PV32 section 2). `de_orig_moved` = mean over moved objects only (PREREG_V3_1 V4 metric; v3). Values: RR (e.g. B1 4.867 -> 8.131 in v3_2, FM 5b).

## Tier-1 changed and naturalness
Per cell count of Tier-1 objects changed (`metrics2.py:83-87`), `tier1_share = changed / n`, `viol_nat`, `viol_cap`, `viol_nan` (`constraints.py:37-50`). Details and constants: `cameras_tiers_constraints.md`.

## Rescored vs original definition
The formulas are identical before and after rescoring; only the id orientation changed (D27). R1_PD.csv carries the label CONFIRMATORY-V3.2 inside the file, but the values are the EXPLORATORY-RESCORED ones (FM section 17 note).
