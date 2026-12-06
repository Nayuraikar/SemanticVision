# 04 Methodology: observers and simulators

Sources: `eval_v2/observers2.py`, `docs/final_eval_v3/code/sims_v3.py`, `docs/final_eval_v3/RELATED_WORK.md` (RW), `docs/final_eval_v3/v3_2/PREREG_V3_2.md` section 7 (PV32), `docs/final_eval_v3/PAPER_RESULTS.md` section 3 (PR), `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` R5 (RV). "Observer" = a simulated colour-vision-deficient viewer; no human data.

## Observer settings used
| campaign | kinds | severities | source |
|---|---|---|---|
| v2 (Track B) | protan, deutan, tritan | 0.3, 0.5, 0.7, 1.0 (+ 0 identity), plus 200 synthetic observers (seed 20261203) and cone-peak shift +/-5 nm (M3) | `eval_v2/PREREG_V2_FROZEN.md` section 2 |
| v3 (g16-g21) | protan, deutan, tritan | 0.4, 1.0 | `docs/final_eval_v3/PREREG_V3.md` section 3 |
| v3_2 (g22-g27) | protan, deutan, tritan | 0.4, 1.0 | `PREREG_V3_2.md` section 1 |
| v3_3 (g28-g33) | protan, deutan, tritan | 0.4, 0.7, 1.0 | `PREREG_V3_3.md` section 1 |
| v4 (s01-s05; only s01 complete) | protan, deutan | 1.0 | `docs/final_eval_v4/PREREG_V4.md` section 1 |
| v3 V3 robustness | protan, deutan, tritan | 0.2, 0.4, 0.6, 0.8, 1.0 (tritan 0.4-1.0) | `PREREG_V3_1.md` section 3 |
| WebGL | deutan 1.0, protan 0.5, tritan 1.0 | | `PREREG_V3.md` section 8 |

## Simulators (name | definition | source citation | verification status)
| name | definition (code) | citation | verification status |
|---|---|---|---|
| M1 | `m1_apply` from `eval/observers.py` (colour-science Machado 2009 matrices); "shares the corrector's simulator" (`eval_v2/observers2.py:1-3`, `Obs.__call__` line 21) | Machado, Oliveira, Fernandes 2009, IEEE TVCG 15(6) | matrices equal the authors' page table, max abs diff 0 (RV R5); check near-tautological (PR section 3 V1a). B1's own model: "in-model" |
| M2 | `m2_vienot(rgb_lin, kind, sev)`: `_M[kind] = inv(V99_RGB2LMS) @ V99[kind] @ V99_RGB2LMS`; output `clip((1-sev)*x + sev*full, 0, 1)` (`observers2.py:9-16`). V99 rows: protan `[0, 2.02344, -2.52581]`, deutan `[0.494207, 0, 1.24827]`, tritan `[-0.395913, 0.801109, 0]` (`:10-11`) | Viénot, Brettel, Mollon 1999 | constants "from memory: verify citation" (`observers2.py:1-3`); tritan is "a Vienot-style approximation", NOT a published tritan model (NC N3). Not verified |
| M3 | Brettel-style projection in Stockman-Sharpe 2-deg cone space from colour-science with cone-peak shift (`eval/observers.m2_apply` relabelled M3; `observers2.py:3,22-23`) | Brettel et al. 1997 (style) | not independently verified |
| S_BRE | `s_bre` (`sims_v3.py:40`): faithful Brettel 1997 algorithm; LMS = Stockman-Sharpe through a least-squares XYZ-to-LMS map (`sims_v3.py:28-33`, `FIT_RESIDUAL` 2.5% relative residual per PR); anchors `_ANCH`: protan/deutan (575, 475), tritan (660, 485) nm (`sims_v3.py:36`) | Brettel, Viénot, Mollon 1997, JOSA A 14(10):2647 | anchors confirmed against the abstract only (R7); full text claimed read in RW R1 (disagreement, see consistency item 16). V1c: dE2000 vs M3 on 3000 seeded colours 0.77 (protan), 0.70 (deutan): pass; tritan 4.49 reported only (PR section 3) |
| S_VIE | `s_vie` (`sims_v3.py:16`): printed constants `V_RGB2LMS`, `V_DICH`, gamut scalings `V_SCALE` protan (0.992052, 0.003974), deutan (0.957237, 0.0213814) (`sims_v3.py:13-15`); protan and deutan only | Viénot et al. 1999 | printed constants used; constants and copunctal points "could not be obtained" later (RV R5): UNVERIFIED |
| S_MAC | `s_mac` (`sims_v3.py:25`) = colour-science Machado | Machado 2009 | identical to M1 to 1e-6 on 1000 seeded colours at every kind/severity; merged into M1 (`PREREG_V3_3.md` section 3; D25(e); `docs/final_eval_v3/v3_3/data/analysis/smac_vs_m1.csv`) |
| core simulators | `core/perception/cvd.py` machado / vienot / brettel | as above | used by the solver, not by evaluation scoring |

## Simulator validation (V1; PR section 3, RV R5, all EXPLORATORY-V3.1 / V3.2; numbers in `05_validation.md`)
(a) M1 vs colour-science: max abs diff 0.0, 3 kinds x 5 severities. (b) Viénot Table II: not testable. (c) S_BRE vs M3: as above. (d) printed constants: Machado matrices verified against the authors' page in V3.2 (max abs diff 0). Viénot constants and copunctal points: UNVERIFIED (RV R5). Confusion-axis invisibility passes for S_BRE, S_VIE, M1, M2 (tritan M1 0.16) (RV R5) (internal consistency check, not independent data, PV32 7.1(c)).

## Which simulators score which claim
- Legacy headline R_all = fraction of confusable pairs separated under ALL of M1, M2, M3 (`eval_v2/metrics2.py:48`). B1 optimises under M1.
- Held-out headline for protan and deutan R_HO = mean(R_S_BRE, R_S_VIE) (`lib32.py:17`, STRATA["PD"]). Tritan is never pooled: reported per model S_BRE and M2 (`lib32.py:17`).
- Inter-simulator disagreement (mean dE2000 between simulated object colours): PD 2.27, tritan 8.06 (NC N3; `docs/final_eval_v3/v3_3/data/analysis/`).
