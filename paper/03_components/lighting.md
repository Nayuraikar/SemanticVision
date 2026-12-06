# Component: lighting (`core/lighting/`)

## Purpose
Predict the colour a surface appears with under the scene lighting: spherical-harmonic (SH, bands L0-L2) irradiance by surface normal, optional shadow visibility, chromatic adaptation (CAT16), emission added separately (`core/lighting/lit.py:1`, `sh.py:1`).

## Inputs and outputs
- `sh.irradiance(coeffs, n)`: coeffs (9, 3) radiance coefficients, `n` unit normals; returns diffuse irradiance (`sh.py:25`). `sh.project(radiance_fn, n=2048)` projects a radiance function on a Fibonacci sphere (`sh.py:46-53`); `delta_coeffs`, `uniform_coeffs` for point/uniform lights (`sh.py:33,39`).
- `LightField.from_lighting(L)` from the protocol lighting message; `.irradiance(n, p, vis)`, `.dominant_sh(p)`, `.white_rgb()`, `.white_xyz()` (`field.py:26-76`).
- `lit_color(albedo, emissive, E, exposure)` -> lit colour; `rung_colors(field, objs, rung)` returns colours for ablation rungs (`lit.py:21,30`); `shadow_state(vis)` (`lit.py:9`).

## Algorithm as implemented
1. Band index `BAND = [0,1,1,1,2,2,2,2,2]`; band weights `A_L = [1, 2/3, 1/4][BAND]` (`sh.py:6-7`), i.e. the standard cosine-lobe convolution weights.
2. Irradiance E(n) = sum over 9 coefficients of `A_L * c_lm * Y_lm(n)` (`sh.py:25`).
3. Reflected colour = albedo * E; emissive added separately (`lit.py:16-21`).
4. Ablation ladder used by the K3 bench: `albedo` -> `sh2` -> `sh2_shadow` -> `sh2_cat16` -> `sh2_full` (`lit.py:30`; rung names from PREREG_V3 section 5.2).
Exact CAT16 and shadow-classification code paths in `lit.py:48-58`: not read in detail in this build (NOT CONFIRMED FROM CODE beyond signatures).

## Key parameters
| name | value | file:line |
|---|---|---|
| SH band index | [0,1,1,1,2,2,2,2,2] | `core/lighting/sh.py:6` |
| band weights A_L | [1, 2/3, 1/4] | `core/lighting/sh.py:7` |
| Fibonacci sphere samples | 2048 | `core/lighting/sh.py:46,53` |
| CAT16 degree | `cat16_degree(L_A, F=1.0)` | `core/perception/color.py:70` |

## Complexity / runtime
NOT FOUND.

## Dependencies
`core/perception/color.py` (CAT16, XYZ), protocol lighting model.

## Tests
`tests/test_lighting.py` (12 test functions), `tests/test_k3_bench.py` (6). Counts = definitions at build time.

## Known limitations
- Synthetic lighting only; real-illuminant re-render not run (PREREG_V3 section 9; FE section 11: "Illuminant re-renders: Not run").
- Shadows: no effect (see below).

## Results in the paper that depend on it (copied; source in parentheses; all bench-based, CONFIRMATORY-VALID per FM 5e, bench reads no `ids.npy`, not independently verified)
- K3 lighting F1, 12 seeds 31001-31012: SH-L2 vs albedo +0.105 [0.057, 0.156] Holm .007; CAT16 on SH-L2 +0.075 [0.055, 0.099] Holm .003; shadows -0.0004 [-0.042, 0.030] Holm .68 (no effect); whole model +0.169 [0.137, 0.206] Holm .003 (PR section 2; `docs/final_eval_v3/data/bench_contrasts.csv`).
See `09_results_other_components.md`.
