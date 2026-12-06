# 12 Novelty claims, claims ledger and reviewer-concern matrix

Source: `docs/final_eval_v4/FINAL_MASTER.md` sections 7, 9, 10 (FM), `docs/final_eval_v3/v3_3/NOVELTY_CLAIMS.md` (NC), `docs/final_eval_v4/RESCORE_REPORT.md` / CORRECTED_NUMBERS (CN), `docs/final_eval_v3/v3_3/LITERATURE_NOVELTY.md` (LN), `docs/final_eval_v3/v3_2/REVIEWER_RESPONSE.md` (RV). Literature search was shallow (2026-12-06); absence of a hit is not proof of absence. No verdict below is reworded from fail to pass.

## 12.1 Novelty claims
| claim | pre-registered verdict (PV) | rescored verdict (RS) | literature (LIT) | what it does NOT show |
|---|---|---|---|---|
| N1 random recolouring beats published methods on separation-only metrics | NOT SUPPORTED as pre-registered (criterion c: composite tie 0.000 vs 0.000); a, b, d pass (+0.52 [0.39, 0.55]; +9.5 [3.5, 15.1]; AUC 0.979 [0.961, 0.994]) | UNCHANGED not supported; R +0.454, mean dE +14.2, c still 0 vs 0; TRI M2 criterion d now passes | novel to our knowledge; CVD-MET and 2021 survey unread | random is below B1/B3/B6 on R; claim concerns four palette/image-level reproductions, not original pipelines; not human perception |
| N2 sweep traces a trade-off above published at matched preservation | NOT SUPPORTED as pre-registered (7 of 9 testable; Kuhn08 and Standard fail on Kendall); plateau then cliff | UNCHANGED in pre-registered form; Kendall axis Kuhn08 +2.77 [0.69, 4.25], Standard +0.63 [0.30, 1.31] now supported, M&O10 -0.50 [-1.55, 2.10] fails; plateau CHANGED to graded trade-off | partly anticipated (trade-off is the standard framing; only the object-level Tier-1-protected sweep/front is ours) | baselines barely separate (R_cc -3 to -4) so "above them" is an easy bar; B6 also on the front; no extrapolation |
| N3 simulator dependence (tritan) | transfer failure SUPPORTED (0.82 vs 0.16); explanation "partly" (residual +0.18 [0.12, 0.23]); secondary supported only without M2 | UNCHANGED transfer failure (0.774 vs 0.022); explanation partly (+0.141 [0.083, 0.245]); secondary CHANGED to not supported | partly anticipated (model differences known; transfer failure not quantified in sources read) | which simulator is correct; that M2 is wrong; causal direction |
| (a) object-level correction | n/a | n/a | not claimed novel as an idea (Hue4U verified per-pixel; patents unverified) | only our evaluation protocol |
| (b) safety-priority (Tier-1) tier | n/a | n/a | patent snippets only, unverified | |
| (e) rendering-in-the-loop WebGL validation | n/a | UNAFFECTED | not found by shallow search | not a novelty verdict |

Literature sources UNVERIFIED (to be read by hand, LN): L4 CVD-MET (Optics Express 2022; handle 10481/77737; title, authors, DOI unverified); L5 survey of CVD recolouring evaluation (Springer s00371-021-02240-0, 2021); L6 Vision-Transformer CVD adaptation (WACV 2025); L7 Luque et al. 2013 and DaltonLens notebook; L8 Unity VisionUtility / Unreal forum; L9 Capilla et al. 2004; L10 behavioural daltonization evaluation; patents US 9398844, 10565872, 12430816, 11657545 (claims unread); R7: Rasche 2005, Huang 2007, Fidaner 2005 (full text unreadable), Flatla and Gutwin CHI 2012 (DOI found was a different paper), 2018+ methods. VERIFIED: L1 Hue4U (arXiv:2509.06776), L2 Machado 2009 (project page), L3 CVDLoss (arXiv:2603.09832).

## 12.2 Claims ledger, corrected for the id bug (FM section 10)
**SUPPORTED** (label)
- B1, B3, B6 separate confusable pairs far above Enhanced, Standard, Kuhn08, M&O10, error-shift, hue rotation under held-out simulators, protan+deutan [EXPLORATORY-RESCORED; CONFIRMATORY-ON-MISALIGNED-MASKS originally]. Numbers: 07 Table 7.1.
- B1, B3, B6 change no Tier-1 object (0 before and after) [same].
- Rendered separation tracks solver predictions (r 0.986) [UNAFFECTED-BY-ID-BUG]: 10.1.
- Guard: no false refusal in 72 cell-repeats; swap faults caught 8 of 9 [UNAFFECTED]: 10.3.
- Protan/deutan cross-simulator transfer 0.974; tritan 0.125, CI includes 0 [EXPLORATORY-RESCORED]: 8.1.
- B1 search beats time-matched random search, +0.129 [0.035, 0.205] [EXPLORATORY-RESCORED]: 09 section 9.7.
- Lighting model (SH-L2, CAT16) improves F1; shadows do not [CONFIRMATORY-VALID, bench]: 09 section 9.1.
- PAGP correct; speedups with load caveat [UNAFFECTED]: 11.
**NOT SUPPORTED**
- B1 is the best separator or reaches R_cc 0.95 [CHANGED by D27; now 0.676, B3 0.820, B6 0.848].
- B1 preserves relationships as well as Enhanced (H7, Kendall -0.220); B1 SSIM non-inferior to Enhanced (H6 now fails).
- N1 and N2 as pre-registered [unchanged on rescore]; N3 secondary without M2 [CHANGED].
- V4 primary claim (not estimable, G = 1) [NOT SUPPORTED by rule].
- Each B1 component improves R_all; calibration recovers observer kind; EIG helps kind accuracy; MCKP beats greedy; guard catches missing corrections (0 of 9); R discriminates the wrong observer (AUC 0.54).
**UNTESTED**
- Human legibility or preference; real colour-vision measurements; v1/v2 and B1 tuning on correct masks; external scenes beyond one single view; tritan with a validated simulator; severity sweep; CLIP/pretrained-model observers; richer-scene replication (needs >= 6 scenes for B6 arms, about 32 for B1 arms); NSGA-II/CSP; LOSO re-tuning; time-budget sweep; other GPUs/machines; built-in WebGL scenes.

## 12.3 Reviewer-concern matrix (RV; "after D27" from CN)
| concern | status (RV) | after D27 | evidence |
|---|---|---|---|
| R1 metric (random floor, held-out, chance-corrected) | partly resolved | R_cc 0.68; random 0.835; V2 controls still pass | RV; CN; 05, 07 |
| R2 Pareto / matched preservation | partly resolved | matched-sweep part moved to N2: Kendall axis partly supported; B6 on front | RV; NC; 07.6, 08.4 |
| R3 circularity (held-out, cross-simulator) | partly resolved | PD small circularity (0.974), tritan large (0.125) | RV; 08.1 |
| R4 scenes and inference | unresolved beyond our generator; inference part resolved | external n = 1 single view, NOT-RESCORED; built-in WebGL 44/45 unsettled | RV; D3 D17, D22; 08.8 |
| R5 beyond model observers | partly resolved (no human evidence) | plate test uninformative; simulator validation unaffected | RV R5; D18; 05 |
| R6 components | resolved (claim narrowed) | CHANGED: displacement cost now costs separation | RV; 09.7 |
| R7 baselines | resolved for severity-format bug; baselines unresolved | unchanged | R7; RV; 04 baselines |
| R8 kernel (baselines, weak scaling, compute-bound) | partly resolved | unaffected; idle criterion NOT met | RV R8; 11 |

## 12.4 Baseline fidelity (summary; full text `04_methodology/baselines.md`)
Reproduced: Machado 2009 (matrices max abs diff 0), Brettel 1997 (partial: abstract only, anchors confirmed), Viénot 1999 (constants UNVERIFIED). Approximated: Kuhn 2008 (steps 1 and 3 replaced), M&O 2010, error-shift (not from the report), hue rotation (NOT Huang 2007). Not reproduced: Rasche 2005, Huang 2007, Flatla and Gutwin, Swin 2023, InnoColor/DALT-NET, Hue4U 2025, DaltonGAN, 2018+ methods. Legacy X1-X6: approximations from memory, exploratory.
