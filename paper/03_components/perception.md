# Component: perception (`core/perception/`)

## Purpose
Simulate colour-vision deficiency (CVD) on linear sRGB, convert colours to perceptual spaces, and give pair distances D(i,j) = dE(CVD(Ci), CVD(Cj)) used by the solver, the confusion graph, and the lighting model (`core/perception/distance.py:1`).

## Inputs and outputs
- `machado(rgb_lin, kind, severity=1.0, clip=True)`: `rgb_lin` array (..., 3) float, linear sRGB; `kind` in {protan, deutan, tritan}; `severity` float in [0, 1]; returns array same shape (`cvd.py:29`).
- `vienot(rgb_lin, kind, clip=True)` (`cvd.py:53`), `brettel(rgb_lin, kind, clip=True)` (`cvd.py:97`), `simulate(rgb_lin, model, kind, severity)` dispatcher (`cvd.py:109`).
- `ciede2000(lab1, lab2, kL, kC, kH)` (`color.py:102`), `xyz_to_cam16ucs` (`color.py:141`), `cam16ucs_distance` (`color.py:178`), `cat16_adapt` (`color.py:75`), `linear_to_lab` (`color.py:98`).
- `pair_distance(ci, cj, space="de2000", **kw)`, `pair_matrix(colors, ...)` (`distance.py:35`, `:39`).

## Algorithm as implemented
1. Machado 2009: `machado_matrix` takes the published matrices at severity steps of 0.1 (table `core/perception/_machado_table.py`) and interpolates linearly: `x = severity*10; i = min(floor(x), 9); f = x - i; M = (1-f)*tab[i] + f*tab[i+1]` (`cvd.py:18-26`). Applied as a 3x3 on linear RGB.
2. Viénot 1999: RGB-to-LMS matrix `VIENOT_RGB2LMS` (rows `[17.8824, 43.5161, 4.11935]`, `[3.45565, 27.1554, 3.86714]`, `[0.0299566, 0.184309, 1.46709]`, `cvd.py:36-38`); missing-cone row `VIENOT_COEF` protan `(0, [0, 2.02344, -2.52581])`, deutan `(1, [0.494207, 0, 1.24827])`, tritan `(2, [-0.395913, 0.801109, 0])` (`cvd.py:38-42`); matrix = `inv(RGB2LMS) @ S @ RGB2LMS` (`cvd.py:45-50`).
3. Brettel 1997: anchors `_ANCHORS` protan/deutan (475, 575) nm, tritan (485, 660) nm (`cvd.py:58`); two half-plane projection in LMS (`_brettel_params` `cvd.py:69`, `brettel_matrices` `:84`).
4. Distances: CIEDE2000 default; CAM16-UCS available (`color.py:138` `SURROUND = {"average": (1.0, 0.69, 1.0), "dim": (0.9, 0.59, 0.9), "dark": (0.8, 0.525, 0.8)}`).
5. Evaluation-side simulators are separate Python code (not this module): M1/M2/M3 in `eval_v2/observers2.py`, S_BRE/S_VIE/S_MAC in `docs/final_eval_v3/code/sims_v3.py`; see `04_methodology/observers_simulators.md`.

## Key parameters and constants
| name | value | file:line |
|---|---|---|
| Viénot copunctal rows | see algorithm 2 | `core/perception/cvd.py:38-42` |
| Brettel anchors (nm) | 475/575, 485/660 | `core/perception/cvd.py:58` |
| CAM16 surround | average (1.0, 0.69, 1.0) | `core/perception/color.py:138` |
| Machado severity grid | 0.1 steps, linear interpolation | `core/perception/cvd.py:18-26` |

## Complexity / runtime
NOT FOUND for the module in isolation. The PAGP kernel (`11_results_pagp.md`) times the CIEDE2000 pair-distance workload: about 152 ns per distance sequential (PR section 5).

## Dependencies
numpy; `core/perception/_machado_table.py`; colour-science only in evaluation code, not here.

## Tests covering it
`tests/test_perception.py` (15 test functions), `tests/test_sharma_ciede2000.py` (1), `tests/test_cvd_correction.py` (4), `viewer/src/cvd.test.ts` (4), `viewer/src/sharma.test.ts` (1), `viewer/src/machadoIndependent.test.ts` (1). Counts are `grep` counts of test definitions at build time, not pass counts. Full-suite result (FE section a): pytest 752 pass, 1 fail (`test_clip_compat`, unrelated), 2 skip, 1 xfail; vitest 714 pass, 8 skip, 0 fail.

## Known limitations
- No ground truth against physiological data exists (FE section b.1).
- Viénot constants and copunctal points could not be verified against the paper (RV R5).
- Tritan: Viénot-style tritan row is "an approximation", not a published tritan model (`eval_v2/observers2.py:1-3`).
- CIEDE2000 vs CAM16-UCS disagree on 0.4% of pair decisions (v3 bench, CONFIRMATORY-VALID, PR section 2); other runs: `15_appendices/consistency_items.md` item 18.

## Results in the paper that depend on it
All separation results (07, 08) if the evaluation-side M1 shares Machado with this module (M1 is "the corrector's own simulator", PR section 8); CAM16 vs dE2000 disagreement (09).
