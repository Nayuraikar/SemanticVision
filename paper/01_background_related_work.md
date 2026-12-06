# 01 Background and related work

Source: `docs/final_eval_v3/RELATED_WORK.md` (RW, verification method: bibliographic record found AND paper text read), `docs/final_eval_v3/v3_2/R7_BASELINES.md` (R7), `docs/final_eval_v3/v3_3/LITERATURE_NOVELTY.md` (LN, shallow search, 2026-12-06; absence of a hit is not proof of absence). Status words are copied from those files. This file contains no result numbers.

## Problem statement (as in FM section 1)
Observer-conditioned, lighting-aware colour correction for dynamic 3D scenes. Research tool, not a diagnostic (`README.md`). Confusable pair: two objects that differ in typical vision but whose simulated colour difference is small for a colour-vision-deficient observer (definition: `04_methodology/confusable_pairs.md`).

## Simulators (CVD models)
| reference | verified | used as | faithfulness (RW, R7) |
|---|---|---|---|
| Brettel, Viénot, Mollon 1997, JOSA A 14(10):2647 | anchors 575/475 and 660/485 nm confirmed against the published abstract (R7, RV R5); extent of text read: UNRESOLVED (13 limitations) | S_BRE (`docs/final_eval_v3/code/sims_v3.py` `s_bre`) | algorithm as in paper; NOT the paper's CRT-specific LMS transform: Stockman-Sharpe 2-deg fundamentals through a least-squares XYZ-to-LMS map (RW R1); anchors 475/575 nm (protan, deutan), 485/660 nm (tritan) |
| Viénot, Brettel, Mollon 1999, Color Res. Appl. 24(4):243 | record found | S_VIE (`s_vie`), protan and deutan only (no tritan model in paper) | printed constants used; constants and copunctal points UNVERIFIED (RV R5) |
| Machado, Oliveira, Fernandes 2009, IEEE TVCG 15(6):1291 | record yes; severity matrices not recoverable from extracted text (RW R3) | M1 and S_MAC (colour-science `matrix_cvd_Machado2009`) | matrices equal the authors' project-page table, max abs diff 0 (RV R5); M1 is the same call, so the check is near-tautological (PR section 3) |

## Recolouring baselines
| reference | status | note (RW, R7, PR section 4) |
|---|---|---|
| Kuhn, Oliveira, Fernandes 2008, IEEE TVCG 14(6):1747 | reproduced, palette-level core | mass-spring step as in paper; Verlet step and damping not in paper (fixed once, untuned); quantisation and reconstruction steps replaced by palette = objects |
| Machado, Oliveira 2010, CGF 29(3):933 | reproduced at image level | cross-view sign continuity instead of video |
| Fidaner, Lin, Ozguven 2005 (Stanford PSYCH221 report) | **not reproduced under this name** | report does not state the shift matrix; `DALT_ER` = common daltonize, matrix not from the paper |
| Rasche, Geist, Westall 2005 (CGF 24(3):423) | not reproduced | no fetchable text or code |
| Huang et al. 2007 (IEEE SPL 14(10):711) | not reproduced | `HUEROT` (= X1) is a global hue rotation, NOT Huang 2007 |
| Flatla and Gutwin (CHI 2012) | not reproduced | citation unverified: the DOI found was a different paper (R7) |
| Swin-transformer recolouring (2023), InnoColor/DALT-NET, Hue4U 2025 (arXiv:2509.06776), Zhu et al./DaltonGAN | not reproduced | no licence / external weights / correction matrix not given / unverified (RW R10-R13) |
| 2018+ methods generally | not reproduced | no permissively licensed recolouring code found (R7) |

## Novelty-related literature status (LN; via FM section 7)
VERIFIED: L1 Hue4U (arXiv:2509.06776), L2 Machado 2009 (project page), L3 CVDLoss (arXiv:2603.09832). UNVERIFIED (sources unread or unreadable, to be read by hand): L4 CVD-MET (Optics Express 2022; title, authors, DOI unverified), L5 survey of CVD recolouring evaluation (Springer s00371-021-02240-0), L6 Image Adaptation for CVD Viewers Using Vision Transformers (WACV 2025), L7 Luque et al. 2013 and DaltonLens notebook, L8 Unity VisionUtility / Unreal forum, L9 Capilla et al. 2004, L10 behavioural daltonization evaluation, patents US 9398844, 10565872, 12430816, 11657545 (claims unread).
Verdicts per claim are in `12_novelty_claims_reviewer_matrix.md`.

## Other references named in repository documents
CAM16-UCS, CAT16, Stockman-Sharpe cone fundamentals, spherical-harmonic lighting: "were not re-verified in v3: unverified" (RW). Weibull discrimination curve p = 1 - exp(-(dE00/6)^2): hand-set, "verify citation" (`eval_v2/PREREG_V2_FROZEN.md` section 3; `eval_v2/metrics2.py:9`).
