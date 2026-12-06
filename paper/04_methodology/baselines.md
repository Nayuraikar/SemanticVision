# 04 Methodology: baselines

Sources: `docs/final_eval_v3/code/baselines_v3.py`, `docs/final_eval_v3/RELATED_WORK.md` (RW), `docs/final_eval_v3/v3_2/R7_BASELINES.md` (R7), `PREREG_V3.md` section 4, `PREREG_V3_2.md` section 1, FM section 8.
Fidelity vocabulary is copied from the sources: reproduced / approximation / not reproduced.

| method (id in code) | fidelity | what was changed from the paper | code |
|---|---|---|---|
| Identity C0 | exact | none | `PREREG_V3.md` section 4 |
| Standard C2, Enhanced C3 | the app's shipped corrections (own code), captured from the running app | not baselines from literature | `viewer/src/live/paletteCorrectorV2.ts`, `paletteCorrectorEnhanced.ts` |
| Random recolouring C6 (`C6s31001..C6s31010`, 10 seeds in v3_2/v3_3; 3 seeds in v3 and V4) | control | each object colour replaced by a random colour with Oklab L within 0.25 and chroma kept (`eval/PREREG_FROZEN.md` section 0) | `lib32.py:6` RAND |
| Kuhn 2008 (`KUHN08`) | reproduced, palette-level core | Mass-spring step reproduced: Lab, plane angles `THETA_FIG = {"protan": -11.48, "deutan": -8.11, "tritan": 46.37}` deg (`baselines_v3.py:15`), mass 1/‖q - Dq‖, complete spring graph, rest length = Lab distance, b* sign switch tau = 15, 500 iterations. The paper does not give the Verlet time step or damping: fixed once and untuned. Image quantisation and reconstruction steps (1 and 3) replaced by palette = objects | `baselines_v3.py:22` `kuhn08` |
| Machado and Oliveira 2010 (`MO10`) | reproduced at image level (partial) | Gaussian pairing, contrast-loss direction v_ab = principal eigenvector of M^T M, projection on (L*, v_ab) plane, rotation to dichromat plane, v_ab sign continuity across the six camera views in order (not video). Dichromat model only; applied unchanged for severities 0.4 and 1.0 (no severity parameter in paper) | `baselines_v3.py:41,54,56` |
| Error-shift daltonisation (`DALT_ER`) | approximation under its own name ("common daltonize, matrix not from the paper") | error = original - Viénot-simulated original, redistributed with `SHIFT = [[0,0,0],[0.7,1,0],[0.7,0,1]]` (`baselines_v3.py:63`); Fidaner et al. 2005 report does not state the transform | `baselines_v3.py:64` `dalt_er` |
| Global hue rotation (`HUEROT` = X1) | approximation, NOT Huang 2007 | rotation chosen to maximise summed simulated pair distance; written from memory in v2 | `eval_v2/baselines/x1..x6` |
| Rasche 2005, Huang 2007, Flatla and Gutwin SSMRecolor | not reproduced | no fetchable text/code (R7) | none |
| Swin 2023, InnoColor/DALT-NET, Hue4U 2025, Zhu/DaltonGAN, 2018+ methods | not reproduced | licence / weights / matrix / verification (RW R10-R13; R7) | none |
| Legacy X1-X6 (v2) | approximations written from memory, EXPLORATORY only | | `eval_v2/baselines/` |
| B1, B3, B6, RS (random search, time-matched to B1 in the same cell), B1 ablations | own methods | see `03_components/b1.md`, `b3_b6_variants.md` | `eval_v2/methods/` |
| Wrong-observer B1 | control | B1 optimised for kind WRONG[kind] (protan->deutan, deutan->protan, tritan->deutan), scored under the true observer | `PREREG_V3_3.md` section 2 |

"Published methods" in N1/N2 statements = Kuhn08, M&O10, Standard, Enhanced; `err_shift` and `hue_rot` are reference baselines, not "published" (PREREG_V3_3 section 2).
Runtime per call (single process, Track S mean): B1 0.08 s per cell, M&O10 0.25 s, Kuhn 0.02 s, random search not faster (PR section 4; `docs/final_eval_v3/data/conf_conditions.csv`).
Strength-sweep baselines (v3_2 R2): KUHN08 and MO10 alpha in {0.25, 0.5, 0.75, 1} (own CIELab interpolation between original and method colour; NOT a published naturalness parameter), KUHN08 tau in {0, 15, 30, 60} (PREREG_V3_2 section 1, 4.3).
