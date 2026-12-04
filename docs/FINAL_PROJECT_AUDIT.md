# Final project audit (2026-12-02): continuation and release validation

Method: tests run, files read and browser runs inspected this session. Git was not run (CLAUDE.md); nothing committed. Evidence: TEST_RESULTS.md, CGVR.md, CVD_CORRECTION.md, PAGP.md, AI_PIPELINE.md, ARCHITECTURE.md (flowcharts), `artifacts/final-validation/`.

## Acceptance table
| Area | Result | Status |
|---|---|---|
| Viewer builds and runs | tsc clean, vitest 512 pass, `vite build` pass, dev servers 5173/8000 | verified |
| Scenes | 5 real GLBs parse and load (airport, supermarket, industrial, railway, hospital); Road = built-in stand-in (no GLB exists, badge shown); theatre/ATC/substation disabled | verified; Road BLOCKED (no asset) |
| Identification | roles mapped for 260-496 objects per scene via the live registry; no per-object human review | partial |
| Activities -> priority | click recomputes ranking; A differs for 96-100% of objects between activities; UI top-1 = engine top-1 in 28/28 runs | verified |
| Priority task-dependence / safety | formula mismatches 0 and P < F 0 over 10,676 samples; floors bind where specified (explained in TEST_RESULTS) | verified |
| CVD profiles/severities | protan/deutan/tritan x 0/0.5/1.0 on road + industrial, 0 console errors; other scenes protan 1.0 only | partial |
| Correction rendered | rendered-level readback, cues drawn, panels differ per observer; many industrial pairs remain unresolved | verified, with limits |
| PAGP | verify PASS; data.json from real session matches CSV; page shows provisional banner; quiet rerun BLOCKED (disk) | partial |
| AI | offline snapshot clearly labelled; checkpoint loads; live inference BLOCKED; run.log/metadata mismatch still open | offline |
| Study | browser walk end to end (pilot), export + delete verified; no participants, no accuracy claim | framework verified |
| Browser | priority 28 runs, cvd 18 runs, pages, live_check b..i all PASS; no console/page/HTTP errors | verified |
| Documentation | ARCHITECTURE (8 flowcharts), CGVR, CVD_CORRECTION, AI_PIPELINE, USER_GUIDE, TEST_RESULTS, PAGP, this file, PROGRESS | done |
| Git | not touched | - |

## Defects found
1. `scripts/live_check.py` check `b` asserted a stand-in badge and shipped preview on every card: false once real GLBs exist. Assertion corrected (badge iff no real file; honest "preview after first opening" note allowed). PASS afterwards.
2. **Severity 0 observer is not a no-op** (open, documented): correction still recolours/cues low-contrast pairs. Not changed (specs cover 0.5/1.0; a guard would leave the UI at "Waiting for the first correction").
3. Observer gate in scripts: a stored observer can suppress the setup screen; the new scripts set the observer explicitly via `#/observer`.
4. Disk exhaustion (0.3-2.3 GB free) blocks the PAGP rerun and previously broke pytest; leftover scratch cannot be deleted by me (delete denied).
5. Unchanged earlier defects: AI run.log/run_metadata inconsistency; corrected_materials colours differ from shipped GLB; priority roles for some objects look odd (supermarket "category_band" decor at A = 1.0).
No defect found in the priority formula, activity wiring, floors, or solver tags.

## Repairs and files
Modified: `scripts/live_check.py`, `docs/PAGP.md`, `docs/TEST_RESULTS.md`, `docs/FINAL_PROJECT_AUDIT.md`, `docs/PROGRESS.md`. Created: `scripts/final_validation.py`, `scripts/final_pages.py`, `docs/ARCHITECTURE.md`, `docs/CGVR.md`, `docs/CVD_CORRECTION.md`, `docs/AI_PIPELINE.md`, `docs/USER_GUIDE.md`, `artifacts/final-validation/{priority,cvd,pages}/`. App source, core/, formulas, floors, correction specs: unchanged.

## Remaining limitations
Road real GLB; quiet PAGP timings; live SceneAct inference and Kaggle rerun; achromatopsia (not implemented); no human results; scenes are fictional procedural GLBs, not real-world; simulated dE00 only; profile sweep limited to two scenes; old `artifacts/priority-playwright/` (stand-in run) and `.profile/` remain (delete manually).
