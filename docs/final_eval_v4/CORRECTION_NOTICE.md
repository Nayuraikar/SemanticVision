# CORRECTION NOTICE (D27): id buffer vertically flipped against the rendered images in the offline evaluation

Status 2026-12-06. Rescored numbers are EXPLORATORY-RESCORED (same scoring code, same scenes, same seeds, data already seen). Every pre-V4 number below the heading "OLD" was **measured on misaligned masks**. No frozen file, hash, baseline or old output was edited; the fix is a V4-side loader.

## 1. What the bug was
- `eval/pwlib.read_levels` flips the `before`/`after` float images (`[::-1]`) to top-down but returns the id buffer untouched (`ids_flip=True` is set and never read). `viewer/src/panels.ts readLevels` reads all three buffers bottom-up. The saved `A.png`/`D.png` are therefore top-down and `ids.npy` is bottom-up.
- Every offline consumer pairs `ids` with `A`/`D` unflipped: `eval/objects.py` (`Cell`, `medians`), `eval/metrics.py`, `eval_v2/*` (View, pairs, recolour, Tier-1 check, SSIM masks), and all v3/v3.2/v3.3 runners through them. Effect: the per-object median colours, the confusable-pair lists, the recolour mask, the Tier-1 changed check, and the per-object fidelity were taken from the vertically mirrored mask.
- Consumers of `ids.npy`: only `eval/capture.py` (writer), `eval/objects.py`, `eval_v2/illum.py`, `eval_v2/b1_parity.py`, and V4 code. In-browser code (webglEval.ts, the corrector) uses before/after/ids all in the same raw bottom-up order and is consistent.

## 2. How it was found and verified
- Found while testing V4 task observers on a pilot render: legend-swatch medians returned sky colour. Then checked independently on three old captures from different scenes (v2 g01, v3_2 g22, v3_3 g28; cam0 deutan enhanced): `code/diag_flip.py`, `diagnostics/flip_diagnostic.json`, overlays `diagnostics/*_overlay_{raw,flipped}.png`.
- Within-object colour std raw vs flipped: 0.100 vs 0.044 (v2), 0.105 vs 0.044 (v3_2), 0.096 vs 0.040 (v3_3). Chromaticity error against the authored GLB base colour: 0.358 vs 0.025, 0.444 vs 0.028, 0.256 vs 0.024. Overlays: raw masks sit upside down against the objects.
- Downstream check (this turn): WebGL rendered-vs-predicted (V5, r = 0.986): **no**, does not read ids.npy (browser-side, consistent orientation); INTEGRITY_DE: **no** (same browser-side path, analysis_webgl.py reads jsonl rows); PAGP harness (bench/pagp_*, native/, pagp_v32.py): **no** (kernel/solver benchmarks, no captures). None of the three needed a rescore.
- Tests: no pytest or vitest test encodes the unflipped convention. pytest: tests/ and eval_v2/tests/ and test_v3/test_v32/test_v33 never load captures or `ids.npy`; vitest `renderedMedian.test.ts`, `paletteCorrectorV2.test.ts`, `tier1Lock.test.ts`, `standIn.testkit.ts` build synthetic ids/before/after in one shared orientation (convention-agnostic). Nothing edited.

## 3. Size of the effect on the headline numbers (OLD -> RESCORED)
Protan+deutan, held-out simulators (S_BRE, S_VIE), 95% scene-cluster CI. Number of cells with pairs rises (v3_2 87 -> 139, v3_3 168 -> 216) because correct masks yield more valid pairs.

| quantity | OLD (misaligned) | RESCORED |
|---|---|---|
| v3_2 B1 R_cc | 0.954 [0.816, 1.000] | 0.676 [0.554, 0.794] |
| v3_2 B1 R_HO | 0.991 | 0.946 |
| v3_2 B1 composite (old def.) | 0.483 | 0.259 |
| v3_2 B1 Kendall / SSIM | 0.552 / 0.972 | 0.439 / 0.967 |
| v3_2 B6 R_cc / composite / Kendall | 0.930 / 0.701 / 0.649 | 0.848 / 0.568 / 0.548 |
| v3_2 B3 R_cc | 0.872 | 0.820 |
| v3_2 random R_HO | 0.806 | 0.835 |
| v3_2 Enhanced composite | 0.161 | 0.086 |
| v3_2 Tier-1 changed (B1/B3/B6) | 0 | 0 |
| v3_2 B1 minus wrong-observer (R) | +0.011 [0.002, 0.024] | +0.034 [0.023, 0.044] |
| v3_2 PD transfer ratio | 0.908 [0.833, 0.946] | 0.974 [0.944, 1.025] |
| v3_2 tritan transfer ratio | 0.065 [-0.708, 0.442] | 0.125 [-0.167, 0.401] |
| v3_2 tritan B1 R_cc S_BRE / M2 | 0.501 [0.115, 0.821] / -0.756 | 0.405 [0.107, 0.621] / -0.832 |
| v3_3 B1 R_cc | 0.946 [0.846, 1.000] | 0.685 [0.618, 0.758] |
| v3_3 B1 composite / B6 composite | 0.518 / 0.607 | 0.255 / 0.394 |
| v3_3 B1 Kendall / SSIM | 0.541 / 0.984 | 0.424 / 0.965 |
| v3_3 B1 minus B1-wrong, R_cc | 0.946 vs 0.803 | 0.685 vs 0.546 |
| v3_3 N3 PD ratio vs tritan ratio (common sims) | 0.819 vs 0.163, diff 0.656 [0.524, 0.758] | 0.774 vs 0.022, diff 0.753 [0.580, 0.998] |
| v3 (g16-g21) H1 B1-Enhanced R_all | 0.870 vs 0.179, diff 0.692 [0.597, 0.750] | 0.835 vs 0.166, diff 0.669 [0.639, 0.700] |
| v3 H7 B1-Enhanced Kendall | -0.195 [-0.253, -0.121] | -0.220 [-0.258, -0.183] |

Detail tables: `RESCORE_REPORT.md`, `data/rescored/`.

## 4. Every earlier claim: UNCHANGED / CHANGED / UNTESTED-ON-CORRECT-MASKS
"UNCHANGED" = the verdict (direction and supported/not-supported) is the same on rescored data; numbers may still differ (shown).

| claim (source) | status | note |
|---|---|---|
| V3 H1 B1 > Enhanced on R_all (v3) | UNCHANGED | diff 0.692 -> 0.669, supported |
| H2 B1 > Standard, H3 > Kuhn08, H4 > M&O10, H5 > err-shift on R_all | UNCHANGED | all supported; H3 diff 0.440 -> 0.500, H5 0.690 -> 0.587 |
| H6 B1 SSIM not worse than Enhanced | CHANGED | supported (diff -0.000) -> not supported (diff -0.012 [-0.024, 0.001]) |
| H7 B1 Kendall lower than Enhanced (negative finding) | UNCHANGED | -0.195 -> -0.220, still supported as a cost |
| H8 B1 fewer Tier-1 changes than Enhanced | UNCHANGED | 0 vs 0.24 -> 0 vs 0.35 |
| V3.2 CORE: B1 separates pairs far above published/shipped baselines, held-out simulators, Tier-1 unchanged | UNCHANGED in direction | R_cc 0.95 -> 0.68; B1-Enhanced R_HO 0.648 -> 0.658 supported |
| V3.2 CORE: "B1 reaches R_cc 0.95" and "B1 is the best separator" | CHANGED | B1 R_cc 0.68 is below B3 0.82 and B6 0.85 |
| V3.2 CORE: random recolouring separates (R_HO 0.81) so B1's margin over chance is modest | UNCHANGED | R_HO 0.835; B1-random diff 0.185 -> 0.112 [0.067, 0.156] |
| V3.2 CORE: B6 has higher composite than B1 | UNCHANGED (stronger) | 0.70 vs 0.48 -> 0.57 vs 0.26 |
| V3.2 contrasts B1-Enhanced/Standard composite not supported | CHANGED | now supported (+0.173 [0.012, 0.334], +0.165 [0.003, 0.328]) |
| V3.2 contrasts B1-Enhanced and B1-M&O10 Kendall not supported | CHANGED | now supported (negative): -0.232, -0.199 |
| V3.2 B1-Kuhn08 SSIM not supported | CHANGED | supported (negative, -0.009 [-0.017, 0.000]) |
| V3.2 B1-M&O10 composite supported | CHANGED | not supported (0.201 [0.001, 0.402], LOSO fails) |
| V3.2 V2 controls (identity R_cc<0, B1 R_cc>0, B1 > wrong observer, composite, B1>Enhanced) | UNCHANGED | all pass; wrong-observer margin larger (0.034) |
| V3.2 cross-simulator transfer holds for protan+deutan, not for tritan | UNCHANGED | PD 0.974, tritan 0.125 (CI includes 0) |
| V3.2 tritan: S_BRE yes, M2 below random | UNCHANGED | 0.405 / -0.832 |
| V3.2 R6 "displacement cost buys preservation at no separation cost" | CHANGED | removing displacement now raises R_cc 0.676 -> 0.847 (B1 minus arm -0.172 [-0.264, -0.109]); separation cost is real |
| V3.2 R6 B1 search beats time-matched random search | UNCHANGED | R_cc +0.293 -> +0.129 [0.035, 0.205] |
| V3.2 R2 B1 beats Kuhn08/M&O10 sweeps at matched dE; matched Kendall untestable | not re-run on the V3.2 sweep (matched sweeps come from v3_3 n2 below) | see N2 |
| V3.3 N1 random beats published on separation-only metrics | UNCHANGED: NOT SUPPORTED as pre-registered | criterion c still 0 vs 0 tie; a, b, d pass (R +0.521 -> +0.454; mean dE +9.5 -> +14.2); TRI M2 criterion d now passes |
| V3.3 N2 sweep above published at matched preservation | UNCHANGED: NOT SUPPORTED (not all combinations) | Kendall-axis Kuhn08, Standard now supported (+2.77 [0.69, 4.25], +0.63 [0.30, 1.31]); M&O10 Kendall -0.50 [-1.55, 2.10] fails |
| V3.3 N2 curve is a plateau then a cliff, knee at default lam | CHANGED | R_cc falls gradually 0.85, 0.83, 0.79, 0.69 (default), 0.26 (2x), -2.34 (4x): a graded trade-off, no plateau |
| V3.3 N3 transfer failure (PD ratio vs tritan ratio) | UNCHANGED: SUPPORTED | diff 0.656 -> 0.753 |
| V3.3 N3 tritan explanation "partly" (with M2) | UNCHANGED | residual +0.177 -> +0.141 [0.083, 0.245] |
| V3.3 N3 secondary "supported without M2" | CHANGED | H3a fails (diff 0.187 [-0.003, 0.475]); explanation not supported |
| V3.3 B1/B6 headline replication (R_cc 0.946, B6 composite > B1) | CHANGED (numbers); B6 > B1 UNCHANGED | 0.685, 0.394 vs 0.255 |
| v2 Track A / Track B results, v2 dev/val/test splits, B1 parameter tuning (eval_v2/tune.py, load_best) | UNTESTED-ON-CORRECT-MASKS | tuned and scored on misaligned masks; v2 not rescored; B1 parameters may not be optimal |
| v1 `eval/` Track A frozen results | UNTESTED-ON-CORRECT-MASKS | same loader; not rescored |
| v3 (g16-g21) v3x extras, A1 diagnoses, ablation B1 table, V3_matched/drop, sweep tag | UNTESTED-ON-CORRECT-MASKS | only tag `conf` (H1-H8) rescored |
| v3.3_ext VirtualCity (n = 1) | UNTESTED-ON-CORRECT-MASKS | camera/pair counts also affected; exploratory anyway |
| WebGL V5 rendered-vs-predicted r = 0.986, INTEGRITY_DE 0/72, swap faults 8/9 | UNCHANGED (not affected) | browser-side; ids not read from ids.npy |
| PAGP speedups and weak scaling | UNCHANGED (not affected) | no captures |
| Simulator validation (sim_validation), plate test, power-based STUDY_PROTOCOL | not examined for ids use; no capture-mask path found | plate test and sim validation are synthetic colour tests |
| Bench x12 seeds (bench/) | not examined; bench code reads no ids.npy | |

## 5. Consequences for V4
- V4 scenes use the corrected loader (`fliploader.install()`), captures stay in harness format.
- Composite thresholds and power inputs must come from the rescored v3_2 data (not yet done; awaiting go-ahead). PREREG_V4.md is not written; no V4 scene has been generated.
