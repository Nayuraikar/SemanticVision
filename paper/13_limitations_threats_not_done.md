# 13 Limitations, threats to validity, not done

Source: `docs/final_eval_v4/FINAL_MASTER.md` sections 6, 11, 12 (FM). Weak results sit beside the claims they qualify (also in 07-11).

## 13.1 Weak results (kept beside the claims they qualify)
- Random recolouring reaches R_HO 0.835: separation alone has a high floor (07 7.1).
- B1 is not the best separator (B3 0.820, B6 0.848 > B1 0.676) and pays in Kendall 0.439 and composite 0.259.
- Tritan: transfer ratio 0.125, CI [-0.167, 0.401] includes 0; M2 below random (-0.832) (08.1-08.2).
- Displacement cost now costs separation (R_cc 0.676 -> 0.847 without it) (09.7).
- Wrong-observer margin small: +0.034 R; AUC vs wrong observer 0.539 (old), 0.583 (rescored).
- Authored-fault catch 0 of 9: the guard does not detect a missing correction (10.3).
- No B1 component helps R_all; calibration does not recover observer kind; shadows no effect; allocator MCKP no gain over greedy (09).
- 6 scenes, one generator: wide CIs; most pre-V4 magnitudes were measured on misaligned masks (06).
- v1/v2 and B1 tuning not rescored. V4: 1 scene, nothing estimable.
- Kernel timings disagree across runs and were not on an idle machine (11.1).

## 13.2 Threats to validity
- Simulated observers only; simulators share lineage (Machado, Viénot, Brettel); no human study (`docs/STUDY_PROTOCOL.md` is a power-based protocol; no participants).
- Synthetic scenes from one generator (g16-g33); V4 scenes also ours ("NOT independent, NOT external", PV4 header); 6-scene CIs rough; one external scene, single view with pairs only in camera 0, all objects labelled uncertain, Tier-1 not evaluated (D22).
- Tritan: simulators disagree (inter-simulator dE00 8.06 vs 2.27, NC); M2 unvalidated.
- Composite thresholds (Kendall >= 0.5, SSIM >= 0.95, R >= 0.5) were round numbers chosen after seeing g16-g21 means; V4 thresholds derived from rescored v3_2.
- Misaligned masks affected every pre-V4 offline number; rescored values are exploratory (data already seen).
- One machine (M1 MacBook Air, fanless); PAGP load not idle (v3 run 1.9-5.5, v3_2 re-run 2.69-4.27); V4 capture under load 70-330 (D31, D33).
- V4 incomplete: s02-s05 not captured; G = 1.
- Held-out simulators share lineage with M1; matched-preservation sweeps use our own alpha interpolation.
- Baselines are re-implementations; Rasche, Huang, 2018+ not reproduced; Viénot constants unverified.
- R can be satisfied by random colouring; B1 optimises under M1, which is in the headline R_all (held-out added post hoc, D5).
- WebGL path is one engine (headless Chromium, ANGLE Metal); built-in scenes not run.
- Authorship not recorded; no LICENSE file at the repo root; VirtualCity licence LicenseRef-3DRT-Testing text not in repo, renders licence-unclear and not published (D23); Sponza licence unclear (D19).

## 13.3 Not done and why
- Five built-in WebGL scenes (industrial, railway, hospital, airport, supermarket): cells never settle in the harness window (industrial 429 s/cell); 44 of 45 unsettled; no re-engineering allowed (D10, D17).
- Sponza: no object names, interior camera path unsupported, licence unclear (D19). Other external scenes: none supplied.
- Rasche, Huang, Flatla/Gutwin, 2018+ methods, Swin, InnoColor, Hue4U, DaltonGAN: not reproducible.
- Viénot constants and copunctal verification.
- UNRESOLVED (the only unresolved consistency item, `15_appendices/consistency_items.md` item 16): the repository files contradict each other on whether Brettel 1997 was read in full or only as an abstract; only the anchor constants are confirmed (against the abstract).
- Weak scaling in the v3 harness (reported only in v3_2); idle-machine PAGP; PAGP in V4 (load 8.49/50.40/84.26, D33).
- Time-budget sweep; LOSO re-tuning; NSGA-II/CSP at object level; Lamp-state task 2; K5 black-box/self-labelling; illuminant re-render; supplied01 baseline; B5, B8; cue augmentation.
- Plate test: uninformative (D18). Human study: NOT DONE.
- V4: s02-s05 capture; tritan; severity sweep; Task B CLIP/pretrained detector; threshold-based discriminability; PAGP re-run (D30-D33).
- Rescoring of v1, v2 (incl. B1 tuning), v3 extras, v3.3 ext.
- TEST-split re-score (needs a user decision).
- Tests for ext scripts (gen_ext_labels, capture_ext, run_ext, analysis_ext).
- VirtualCity results are not in PAPER_RESULTS.md, tables or figures.
