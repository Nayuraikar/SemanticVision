# Phase 3E report: real-WebGL validation of the integrated B1

Evidence levels used throughout: **[unit]** vitest/pytest; **[stand-in]** Phase 3/3D software renderer; **[WebGL]** the app's real Three.js renderer (ANGLE / Intel Iris Xe, WebGL2, float render targets) driven in the in-app browser; **[offline]** numbers quoted from eval_v2 (not re-run); **[missing]** not measured.
No code of B1, Standard, Enhanced, Tier-1 or the protection policy was changed. INTEGRITY_DE stays 6. No git.

## Verdict
**Phase 3 cannot be declared complete.** On real WebGL B1 colours reach the materials exactly and Tier-1 is never touched, but the render-integrity threshold (INTEGRITY_DE = 6) is **unreliable**: it fires on ordinary glossy/small objects whose colour is correct, and the resulting refusal removes B1 in 5 of 8 measured cells. B1 was still active at the end in only 2 of 8.

## Stage A: inspection
Read CLAUDE.md, PHASE3_B1_REPORT, PHASE3D report, PROGRESS, b1Protection.ts, paletteCorrectorB1.ts, engine.ts, correction.ts, panels.ts (rtOrig/rtCorr, `show`, `readLevels`), rendered.ts, tier1.ts. Real pipeline: two render passes (original/corrected albedo from the palette), half-float readback of both + object-id pass, 3x3-eroded mask medians, then solve -> cache -> materials. Existing tools: offline `eval_v2` (needs absent captures), stand-in eval. Nothing existing could render real WebGL, so a harness was added (evaluation code only; no corrector imports it): `viewer/src/live/webglEval.ts`, `webglStress.ts`, `imageMetrics.ts` (+ test), `scripts/webgl_collect.mjs`, `scripts/webgl_phase3e_summary.py`, `eval_v2/image_parity.py`.

## Stage B: real baselines
Harness is observe-only (it reads engine, materials and render targets; the only writes are the explicit tamper tests). Settings recorded in `extras/results/webgl_phase3e/rows/context_road.jsonl`:
tone mapping none (0), exposure 1, output sRGB, shadow map on (type 2), antialias **false** (render targets are not multisampled), pixel ratio 1.396, HemisphereLight 1.3 + one shadow-casting DirectionalLight 3, environment map present, FOV 65.2, camera (-6.2,1.85,11), tile 1207x923. Road: 104 scene objects, 53-78 in view, all 140 materials MeshStandardMaterial (roughness 0.08-0.7).
Scenes run: **road** (DEV), **city_street** (VAL), **test** (VAL), **g09** (VAL) with deutan 1 / protan 0.5 / tritan 1 where noted; **g08, g10** gave incomplete triples and were dropped. TEST split untouched. Observers: typed profiles from the local profile server. Per cell captured: uncorrected frame, id buffer (readLevels), corrected frame, per-object rendered medians; PNGs in `png/` (30 files, before/after per variant, road and city_street deutan 1, plus a pilot).
**[missing]** The five real GLB scenes (airport, supermarket, industrial, railway, hospital) need a vision-model download and were not run. Offline captures (A.png/ids.npy) are absent, so offline B1 cannot be re-run and rendered numbers are **not comparable** with offline tables. Context was recorded for road only. The antialias flag means AA-edge behaviour was not exercised.

## Stage C: variants as rendered (24 cells = 8 scene/observer triples; complete triples only; 1207x923 only)
| scene | observer | variant | solver R_all | rendered R_all | Kendall | SSIM | Tier-1 changed (material/rendered) | solve ms | rejections | rollbacks | objects overridden at end |
|---|---|---|---|---|---|---|---|---|---|---|---|
| city_street | deutan 1 | b1 | 1.00 | 0.77 | 0.69 | 0.99 | 0/0 | 254 | 1 | 1 | 23 |
| city_street | deutan 1 | enhanced | 0.83 | 0.39 | 0.70 | 1.00 | 5/5 | 2036 | 0 | 4 | 57 |
| city_street | deutan 1 | standard | 0.00 | 0.00 | 0.84 | 1.00 | 5/5 | 1874 | 0 | 9 | 5 |
| city_street | protan 0.5 | b1 | 0.00 | 0.00 | 0.92 | 1.00 | 0/0 | 154 | 0 | 0 | 0 |
| city_street | protan 0.5 | enhanced | 0.00 | 0.00 | 0.92 | 1.00 | 11/7 | 1653 | 0 | 2 | 11 |
| city_street | protan 0.5 | standard | 0.00 | 0.00 | 0.92 | 1.00 | 6/2 | 680 | 0 | 2 | 6 |
| city_street | tritan 1 | b1 | 0.08 | 0.04 | 0.88 | 1.00 | 0/0 | 182 | 1 | 1 | 3 |
| city_street | tritan 1 | enhanced | 0.02 | 0.17 | 0.85 | 0.99 | 1/1 | 939 | 0 | 10 | 42 |
| city_street | tritan 1 | standard | 0.02 | 0.00 | 0.88 | 1.00 | 6/6 | 1002 | 0 | 7 | 15 |
| g09 | deutan 1 | b1 | 0.00 | 0.00 | n/a | 1.00 | 0/0 | 172 | 1 | 1 | 0 |
| g09 | deutan 1 | enhanced | 0.40 | 0.00 | n/a | 0.99 | 0/0 | 70 | 0 | 6 | 2 |
| g09 | deutan 1 | standard | 0.00 | 0.00 | n/a | 1.00 | 0/0 | 21 | 1 | 7 | 0 |
| road | deutan 1 | b1 | 0.00 | 0.00 | 0.59 | 1.00 | 0/0 | 235 | 1 | 3 | 0 |
| road | deutan 1 | enhanced | 0.25 | 0.31 | 0.40 | 1.00 | 0/0 | 2049 | 1 | 11 | 9 |
| road | deutan 1 | standard | 0.00 | 0.00 | 0.48 | 1.00 | 0/0 | 2245 | 1 | 13 | 0 |
| road | protan 0.5 | b1 | 0.00 | 0.00 | 0.71 | 1.00 | 0/0 | 153 | 0 | 2 | 0 |
| road | protan 0.5 | enhanced | 0.00 | 0.00 | 0.70 | 1.00 | 0/0 | 656 | 1 | 7 | 0 |
| road | protan 0.5 | standard | 0.00 | 0.00 | 0.70 | 1.00 | 0/0 | 577 | 1 | 6 | 0 |
| road | tritan 1 | b1 | 0.00 | 0.00 | 0.79 | 1.00 | 0/0 | 206 | 1 | 2 | 0 |
| road | tritan 1 | enhanced | 0.21 | 0.15 | 0.78 | 1.00 | 0/0 | 1012 | 1 | 3 | 11 |
| road | tritan 1 | standard | 0.00 | 0.00 | 0.79 | 1.00 | 0/0 | 362 | 1 | 15 | 0 |
| test | deutan 1 | b1 | n/a | n/a | n/a | 1.00 | 0/0 | 3 | 0 | 0 | 0 |
| test | deutan 1 | enhanced | n/a | n/a | n/a | 0.98 | 2/2 | 158 | 0 | 0 | 2 |
| test | deutan 1 | standard | n/a | n/a | n/a | 0.98 | 2/2 | 380 | 0 | 0 | 2 |

Rendered R_all counts pairs resolved in the real id masks (M1/M2/M3 in the CSV `webgl_combined.csv`); solver R_all is the solver's own view. Means over the 8 triples: solver R_all Standard 0.003 / Enhanced 0.245 / B1 0.154; rendered R_all 0.000 / 0.145 / 0.115; rendered Kendall 0.770 / 0.728 / 0.763; SSIM 0.997 / 0.993 / 0.999; local-contrast ldr_diff 0.032 / 0.088 / 0.002 (ratio 0.99 / 1.03 / 1.00, reversal 0.011 / 0.013 / 0.000); solve ms 893 / 1072 / 170; frame ms about 18-20 for all. Uncorrected rendered Kendall 0.771. Per kind/scene/split tables: `webgl_combined_summary.csv`.
Findings **[WebGL]**:
- B1 solver invoked every cell (pairs from ids, `b1.pairsFrom`), colours reach `material.color`/emissive exactly: max |material - shown| 0.003 (B1) vs 0.10-0.11 (Standard/Enhanced, blend fade). Invalid material values: 0 in all cells. Untouched-object material diff 0.
- Tier-1 under B1: 0 material and 0 rendered changes in every cell and every stress run. Standard/Enhanced change Tier-1 objects in the cells with Tier-1 objects present (e.g. city_street 5/5, 11/7, 6/6, 1/1; test 2/2), as known.
- SSIM and local contrast: B1 changes the image least (SSIM 0.999). No new local-contrast reversal under B1.
- Rendered R_all is below solver R_all for B1 in city_street deutan 1 (1.00 -> 0.77): lighting/shading differences between predicted and rendered colours. Rendered effect is real but partial.
- Most cells show R_all 0 for every variant (low severity, few resolvable pairs, or a refusal); so the **means are dominated by city_street deutan 1** and are not a ranking. n = 8 triples, one render each; no variance estimate.
- Antialiased edges, dynamic lighting changes, shadows/reflections moving were not separately controlled. Shading/specular error is visible only through the integrity numbers below.
- Stale colours: variant switching (standard>b1>standard>enhanced>b1>standard on road tritan 0.5) ended each stage with B1 colours only inside B1 (`b1ColoursOutsideB1` 0, B1 overrides not in solve 0, solve not drawn 0), 0 shared colours with the previous variant except Enhanced re-using Standard's (20 of 21, same algorithm family). Final B1 stage: 2 overrides, Tier-1 0.

## Stage D: INTEGRITY_DE = 6 under real rendering - **UNRELIABLE**
Integrity prediction error (predicted vs measured median, dE00) for objects carrying an override, >=150 px (n = 100, all `plain` MeshStandardMaterial): median 1.06, p90 5.03, p99 13.3, max 13.3; 6 over the threshold. By variant and mask size (`webgl_combined_integrity.csv`): B1 <150 px n=6 max 3.3; 150-1000 px n=8 median 2.2, p90 6.1, max 12.3; >=1000 px n=12 max 5.8. Largest: test lamp_red 24184 px 13.3 (Standard and Enhanced), city_street car_2_side_window_right 491 px 12.7 / 12.3 (Enhanced / B1), road cones 10.5 and 10.3 (Enhanced).
- **False positives (natural cells):** the material colour equals the intended colour (mat_vs_shown <= 0.003), so every flag on a natural cell is a prediction error of the multiplicative-diffuse model (specular and environment reflection on glossy MeshStandardMaterial), not a rendering fault. B1: guard_integrity 2.4 events per cell, 5 of 8 cells refused. One glossy windscreen can refuse the whole candidate (restores 47 objects, road/city cells).
- **Detection works (tamper, road tritan 0.5):** injected wrong colours on 2 objects (authored and swapped, 539-888 px) gave errors 16-34 dE; both detected on the first readback, both restored and not redrawn, rejection reached. A transient fault cleared after 700 ms was recovered: hold -> probe -> corrections returned (2 overrides back, no rejection). Tier-1 injection: detected (guard_tier1 1), victim never drawn, other objects kept.
- **Misses:** none observed with tamper (all injected faults detected); real misses cannot be measured without ground-truth faults beyond these injections. **Thin masks:** objects <150 px are excluded by design (INTEGRITY_MIN_PX); 6 B1 objects below it had error <= 3.3. **Shadowed vs lit, shared vs individual materials, similar colours, camera/visibility changes:** only camera/visibility changes were exercised (stress); other splits not separable from this data: **unvalidated**.
- **Calibration:** none performed and the value 6 is kept as baseline. The error depends on material gloss, so a single global threshold cannot separate fault (>=16 dE) from gloss (up to 13 dE) cleanly except by an eligibility/model change (design change: out of scope). Any future calibration must use DEV only (road, g01-g07); the data here is DEV+VAL and would be contaminated for tuning on VAL.

## Stage E: fair comparison
Same scenes/observers/severities/camera/lighting per triple. Table above; mean values in Stage C. Offline B1 results are kept separate (**[offline]** only, from the Phase 3 report). Unavailable: offline-comparable SSIM/contrast (**[missing]**), M1/M2/M3 beyond the CSV, Kendall for `test`/`g09` (too few objects). Phase 3/3D CSVs untouched.

## Stage F: stress/regression (road, B1 unless stated; `rows/stress*.jsonl`)
- Moving traffic 40 s (tritan 0.5): 44 solves, Tier-1 material and rendered max 0; B1 ended with 0 overrides (guard Tier-1 restores 21, no integrity refusals). Moving 45 s (deutan 1): 63 solves, Tier-1 0, **candidate rejected by integrity** with a held set of dozens of objects; re-solves after refusal produce partial palettes. Standard moving 45 s: Tier-1 max 15 material / 9 rendered.
- Camera movement (4 moves): 0 Tier-1, 0 rollbacks, 0 unexpected rendered changes; rendered R_all 0.20 / 0.14 / 0.19 / 0.13.
- Activity change (free_explore -> walk_pavement): Tier-1 0; overrides unchanged.
- Variant switching: see Stage C.
- Repeated solves / re-solve after refusal: a rejected candidate did not reappear (returned 0, overridden 0 after 1 solve); the hold stayed `rejected` over 20 s.
- Observer and severity change were exercised only by running separate cells under new profiles/severities (re-opening the scene), **not** as a live in-session switch: no in-session claim.
- Rendering/performance failures: first-open flakiness ("experience did not start", fixed by re-click), page reload on every Vite edit (HMR), viewport emulation clearing; rows from those runs kept in `aborted_*`. Only recorded errors: "experience did not start" (4 cells, g08/g10 b1 dropped, road deutan 1 re-run). No invalid (NaN/out-of-range) material values; median frame time 16-26 ms (max frame time not summarised; console/GPU errors not separately audited).

## Evidence produced
- Tests: vitest live+ui+activities **274 passed / 7 skipped / 0 failed** (269+5 imageMetrics), eval_v2 pytest 8 passed / 1 skipped, tsc only the pre-existing look.test.ts(9,71).
- Data: `extras/results/webgl_phase3e/` rows/*.jsonl, png/ (30), webgl_combined(.csv, _summary.csv, _integrity.csv), context_road.jsonl. Reproduce summary: `.venv/Scripts/python scripts/webgl_phase3e_summary.py cells_main+cells_main2 1207x923` (matrix and stress require the viewer on :5173 with `?dev=1` and `node scripts/webgl_collect.mjs`).
- Screenshots to inspect: `png/city_street_deutan1_{standard,enhanced,b1}_{before,after}.png`, `png/road_deutan1_*`.

## Limitations / next
Integrity model (diffuse-multiplicative) is wrong for glossy materials: needs an eligibility rule or gloss-aware prediction, validated on DEV only. B1 initial solve may use box pairs until a re-solve. No GLB scenes, no TEST split, no offline-comparable captures, one run per cell, AA/lighting variations not controlled, moving-scene results are single runs. Phase 4 not started.
