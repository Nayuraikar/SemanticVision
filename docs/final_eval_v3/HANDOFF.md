# HANDOFF: docs/final_eval_v3 (state at 2026-12-06)
Read first: /CLAUDE.md rules (no git, repo root only, .venv python, terse, seeded benches, held-out observers/scenes, <=5 min per bench or cut and note). Spec sections only when named. Read docs/PROGRESS.md (last blocks: "v3 evaluation", "V3.2 addendum"). Simulation/model-observer evidence only; NO human data anywhere.

## 1. Folders
| path | contents |
|---|---|
| PREREG_V3.md, PREREG_V3_1.md, v3_2/PREREG_V3_2.md, PREREG_V3_3_EXT.md (+ .sha256) | frozen pre-registrations (section 2) |
| DEVIATIONS.md | every deviation D1-D23 (section 3); append only |
| PAPER_RESULTS.md, NUMBERS_SO_FAR.md, RELATED_WORK.md, tables/, figures/ | v3 write-up, LaTeX tables, PDF+PNG figures. Do NOT yet contain the VirtualCity results. |
| reproduce_v3.sh | regenerates every number in PAPER_RESULTS.md (needs servers vite :5173 + extras.profile_app :8000, Playwright chromium_headless_shell-1254, symlinks examples/v3fresh_g16..21) |
| code/ (34 files) | v3 code: run_v3/run_v3x, sweep_v3, analysis_*, baselines_v3 (faithful Brettel/Vienot/Kuhn/M&O), sims_v3, stats_v3, gen_fresh_scenes, capture_v3, webgl_*, pagp runners, test_v3.py (4 tests). External-scene code added this session: gen_ext_labels.py, capture_ext.py, pilot_pairs_ext.py, run_ext.py, analysis_ext.py (no tests yet). |
| data/ | v3 rows, captures (g16-g21), bench, WebGL, PAGP CPU/GPU, conf_*.csv, V2_controls.csv, code_hashes_pre.txt |
| scenes/out/ | generated fresh scenes g16-g21 + scenes.json |
| logs/ | all run logs; prereg_frozen_at.txt, prereg_ext_frozen_at.txt |
| v3_2/ | V3.2 addendum: PREREG_V3_2, REVIEWER_RESPONSE.md, CORE_CLAIM.md, R7_BASELINES.md, code/ (run_v32, analysis_v32, lib32, make_v32, pagp_v32, power_v32, sim_validation, plate, test_v32 = 5 tests), data/{captures,rows,conf32,expl,pool,pagp_v32,...}, scenes/out (g22-g27), tables, figures, reproduce_v3_2.sh |
| v3_3_ext/ | EXPLORATORY-EXTERNAL VirtualCity run: data/captures (144 PNG, 106 MB, LICENCE-UNCLEAR renders), data/rows, ext_R1_percam.csv, ext_vs_g22_27.csv, pairs_per_view.csv, ext_all_cameras_pairindependent.csv, pilot_log.json, pilot_pairs.txt, logs/ |
| external_scenes/ | VirtualCity (USED: glTF-Binary/VirtualCity.glb), LICENSES.txt (written this session) |
| ex/ | Sponza dropped here by mistake (should be external_scenes/Sponza). UNUSED, left untouched (D19). A second copy is in glTF-Sample-Assets/ at the repo root. |

## 2. Frozen pre-registrations (SHA-256; all four verified OK on 2026-12-06 with shasum -c)
- PREREG_V3.md   471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b
- PREREG_V3_1.md 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 (frozen AFTER the v3 conf run: D4)
- v3_2/PREREG_V3_2.md 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 (frozen before any g22-g27 scoring)
- PREREG_V3_3_EXT.md ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 (frozen before any VirtualCity capture/scoring)
Never edit these; deviations go to DEVIATIONS.md.

## 3. Deviations (one line each; full text in DEVIATIONS.md)
D1 test-only fixes (tests/test_clip_compat.py, viewer look.test.ts), user-approved. D2 symlinks examples/gen_g16..21 (+ amended: examples/v3fresh_g16..21 because the Library hides gen_g\d+). D3 browser build 1254 vs wanted 1255 (executable_path in capture scripts). D4 PREREG_V3 conf run happened before the addendum; V3_1 analyses are EXPLORATORY-V3.1, later-run bench/WebGL/PAGP are CONFIRMATORY(-V3.1). D5 held-out R analysis added after seeing conf (EXPLORATORY). D6 H7 verdict wording: B1 lower Kendall than Enhanced = negative finding. D7 PAGP harness interleaved runs instead of 60 s cool-downs, rounds 5/7, weak scaling UNTESTED. D8 V2 criteria (ii) R_all and (iii) FAILED, reported; distance-metric arms not retuned. D9 idle criterion (load <1.5) unmet for PAGP v3. D10 WebGL scope cut: 8 scenes x 3 obs x 3 repeats; five built-in scenes NOT RUN (industrial 429 s/cell, unsettled). D11 V3.2 addendum frozen; g22-g27 symlinks created then removed. D12 docs/STUDY_PROTOCOL.md edited (outside folder, named by R5). D13 plate test failed sensitivity on a debug cell; luminance-controlled variant added as EXPLORATORY. D14 PAGP compute-bound probe re-specified (arithmetic intensity by pair subsampling), criterion fixed before running. D15 R7 rescoring = TEST-split severity-1.0 C2/C3 only. D16 PAGP v3_2 re-run load 2.69-4.27 (criterion unmet), no re-run. D17 built-in WebGL: 1 repeat, 44/45 cells unsettled, NOT used for any claim. D18 both plate variants uninformative. D19 Sponza not used (no names, interior camera path unsupported, licence unclear). D20 external files created outside the folder (examples/v3ext_virtualcity: symlink + generated labels.json sha256 20096182...ac1 + manifest.json sha256 c1658274...c1c). D21 pilot passed (86 pairs, 3.9 s settle, animation frozen). D22 external run: only camera 0 has confusable pairs. D23 cleanup record.

## 4. Confirmatory vs exploratory
- CONFIRMATORY (PREREG_V3): Track S on g16-g21 hypotheses H1-H8 as registered (headline R_all). Bench x12 seeds, V1-V5, PAGP, real-WebGL runs registered in V3_1 and run after its freeze: CONFIRMATORY-V3.1.
- CONFIRMATORY-V3.2: g22-g27 (v3_2/data/conf32): R_HO, R_cc, V2 controls, composite, Pareto, contrasts; this is the only table CORE_CLAIM.md rests on (B1 R_cc 0.95 protan+deutan; tritan model-dependent: S_BRE yes, M2 below random).
- EXPLORATORY-V3.1 / EXPLORATORY-V3.2: any new analysis of g16-g21 (seen before), D5 held-out R, luminance-controlled plate, expl and pool tables.
- EXPLORATORY-EXTERNAL (n = 1 scene, camera 0 only has pairs, no CIs): VirtualCity, v3_3_ext/. Direction vs g22-g27: B1, B6 agree on R/composite; B3 composite differs; Standard/Enhanced = identity there (dE 0). Tier-1 "not evaluated" (all objects labelled uncertain by rule). No claim may be made from it.

## 5. NOT done (and why)
- Five built-in WebGL scenes (industrial, railway, hospital, airport, supermarket): cells never settle within the harness window; no re-engineering allowed (CLAUDE.md). Cause of unsettling unknown (airport has only 14 visible objects).
- Sponza: unusable (D19). Other external scenes: none supplied.
- Methods not reproduced: Rasche, Huang, 2018+ methods; 4 baselines not reproducible (R7_BASELINES.md). Vienot constants / copunctal points unverified. Tritan S_VIE not applicable.
- Weak scaling, leave-one-scene-out beyond R4, time-budget sweep, NSGA-II/CSP object-level: untested. PAGP timing not on an idle machine (D9, D16).
- Plate test uninformative (D18). No human study (docs/STUDY_PROTOCOL.md is a power-based protocol only).
- VirtualCity: Tier-1 not evaluated; cameras 60-300 have 0 pairs (R, Kendall undefined); cameras/radius not tuned by rule. Unexplained: B1/B3/B6 SSIM 0.92-1.0 with dE_orig 0.0 in zero-pair cameras (not used).
- VirtualCity results are NOT yet in PAPER_RESULTS.md, tables/ or figures/. No VirtualCity image may go into docs outputs until the user has read the licence.
- New scripts (gen_ext_labels, capture_ext, run_ext, analysis_ext) have no pytest tests (CLAUDE.md asks for tests per module).

## 6. Cleanup still pending (user, by hand; nothing was deleted by Claude)
- .e2e-cache/cap_vcity, .e2e-cache/ext_labels (new, 39 + 36 MB; older cap_g* profiles also there).
- examples/gen_g16..gen_g21 (unused) and examples/v3fresh_g16..v3fresh_g21 (only needed for v3 re-runs / reproduce_v3.sh).
- docs/final_eval_v3/ex/ (misplaced Sponza) and glTF-Sample-Assets/ (untracked root copy): keep or delete; licences unresolved.
- v3_3_ext/data/captures (106 MB VirtualCity renders): keep for re-scoring, do not publish or commit before the licence is read.
- Git: nothing committed; user owns it. Uncommitted: D1 test edits, docs/STUDY_PROTOCOL.md, PROGRESS.md, the whole of docs/final_eval_v3/, assets/, examples symlinks.
- No servers are running (vite 5173 and profile_app 8000 stopped).

## 7. Next steps (in order)
1. User reads LicenseRef-3DRT-Testing (text is not in the repo; fetch from the Khronos glTF-Sample-Assets LICENSES folder) and decides on VirtualCity renders/captures. Same for the CRYENGINE text only if Sponza is ever reconsidered.
2. If allowed: add an "External scene (EXPLORATORY-EXTERNAL, n = 1)" paragraph/table to PAPER_RESULTS.md from v3_3_ext/data/ext_vs_g22_27.csv; no figure with scene imagery; state the camera-0-only limitation and Tier-1 not evaluated.
3. Optionally investigate (clearly labelled exploratory, new deviation entry first) why only camera 0 sees the city: the orbit radius/target for a 170 m scene; do not change cameras for the reported run.
4. Add tests for the ext scripts (e.g. labels rule: every id uncertain/neutral; analysis_ext on a tiny fixture) and run: .venv/bin/python -m pytest docs/final_eval_v3/code/test_v3.py docs/final_eval_v3/v3_2/code/test_v32.py -q.
5. Re-verify hashes before any further run: `cd docs/final_eval_v3 && shasum -a 256 -c PREREG_V3.sha256 PREREG_V3_1.sha256 PREREG_V3_3_EXT.sha256 && (cd v3_2 && shasum -a 256 -c PREREG_V3_2.sha256)`.
6. To reproduce the VirtualCity run: recreate examples/v3ext_virtualcity with `python docs/final_eval_v3/code/gen_ext_labels.py` (needs vite + profile_app running, observer set up by the script), then capture_ext.py (full) and run_ext.py --scenes vcity --tag ext --workers 3, then analysis_ext.py; remove the folder, stop servers afterwards.
7. Any new scene or method: new PREREG file frozen by SHA-256 BEFORE scoring; held-out observers/scenes only; log each deviation as D24+.

## 8. V3.3 novelty run (added 2026-12-06; folder v3_3/)
- Files: PREREG_V3_3.md (+ .sha256 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493, verified), LITERATURE_NOVELTY.md, NOVELTY_CLAIMS.md, code/{gen_v33_scenes, capture_v33, run_v33, drive_v33.sh, lib33, analysis_v33, make_v33, test_v33 (4 tests)}, data/{captures g28-g33, rows conf33 (54 files, 10800 rows, 0 errors), analysis/*.csv, verdicts.json}, tables/*.tex, figures PDF+PNG, scenes/out, reproduce_v3_3.sh, logs/.
- Results: CONFIRMATORY-V3.3 (g28-g33, 254 cells). N1 NOT SUPPORTED as preregistered (composite tie 0 vs 0; narrower form supported); N2 NOT SUPPORTED as preregistered (7 of 9 matched comparisons; plateau-then-cliff curve); N3 transfer failure supported, tritan explanation partly (supported only without M2).
- Deviations D24-D26 appended. Symlinks examples/v3fresh_g28..33 removed; vite/profile_app stopped. Hashes of all five prereg files verified OK.
- Not done: most literature sources unverified (fetch failures); no human data; M2 tritan unvalidated approximation; 6 scenes only (wide CIs); VirtualCity renders not used or published.
- User cleanup still pending: v3_3/data/captures (~400 MB, keep for re-scoring), .e2e-cache eval profile, examples/gen_g16..21 and v3fresh_g16..21 (from earlier).
