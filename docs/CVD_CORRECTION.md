# CVD simulation and correction: what was tested (2026-12-02)

Frozen specs are unchanged: `docs/CORRECTION.md`, `CORRECTION_V2.md`, `CORRECTION_V2_1.md`. Path under test: v2.1 (default), Machado simulation (`viewer/src/cvd.ts`), all numbers are **simulated ΔE00**, one run per cell, activity = the scene's default (road: cross the road), paused-view not enforced. Raw: `artifacts/final-validation/cvd/runtime_*.json`, table `CVD_TABLE.md`, screenshots `cvd/<scene>_<kind>_<severity>.png`. Script: `scripts/final_validation.py cvd`.

## Supported
Protan, deutan, tritan (Machado matrices, severity 0..1; the correction specs cover 0.5 and 1.0). Achromatopsia/monochromacy: **not implemented, not claimed**.
**No claim of ≥90% (or any) human accessibility is made.** Everything here is a model-space/rendered ΔE00 measurement; human accuracy needs the study (`#/study`), which has had no participants.

## Matrix tested (browser, real engine, observer typed on the setup screen)
Scenes: road (stand-in), industrial (real GLB). Observers: protan/deutan/tritan × severity 0, 0.5, 1.0 = 9 each. Other real scenes (airport, supermarket, railway, hospital) were opened with protan 1.0 only (priority run, live_check `a`, `i` on railway) and not swept across profiles.

| scene | kind | sev | key pairs | colour | cue | unresolved | model-dep. | cues drawn | min ΔE00 after |
|---|---|---|---|---|---|---|---|---|---|
| road | protan | 0.0 | 20 | 6 | 4 | 10 | 0 | 11 | 6.0 |
| road | protan | 0.5 | 22 | 6 | 12 | 4 | 0 | 10 | 5.6 |
| road | protan | 1.0 | 26 | 10 | 11 | 3 | 2 | 8 | 2.6 |
| road | deutan | 0.0 | 20 | 1 | 9 | 10 | 0 | 10 | 5.8 |
| road | deutan | 0.5 | 22 | 2 | 20 | 0 | 0 | 10 | 5.6 |
| road | deutan | 1.0 | 23 | 2 | 17 | 4 | 0 | 9 | 3.0 |
| road | tritan | 0.0 | 20 | 0 | 10 | 10 | 0 | 10 | 5.5 |
| road | tritan | 0.5 | 20 | 7 | 11 | 2 | 0 | 10 | 9.2 |
| road | tritan | 1.0 | 22 | 2 | 14 | 6 | 0 | 9 | 5.7 |
| industrial | protan | 0.0 | 20 | 0 | 3 | 17 | 0 | 9 | 10.8 |
| industrial | protan | 0.5 | 21 | 0 | 5 | 16 | 0 | 10 | 8.8 |
| industrial | protan | 1.0 | 22 | 7 | 6 | 9 | 0 | 10 | 1.6 |
| industrial | deutan | 0.0 | 20 | 0 | 3 | 17 | 0 | 11 | 15.5 |
| industrial | deutan | 0.5 | 22 | 0 | 3 | 19 | 0 | 9 | 14.0 |
| industrial | deutan | 1.0 | 20 | 5 | 5 | 10 | 0 | 8 | 11.9 |
| industrial | tritan | 0.0 | 20 | 0 | 5 | 15 | 0 | 9 | 10.8 |
| industrial | tritan | 0.5 | 20 | 0 | 3 | 17 | 0 | 8 | 15.6 |
| industrial | tritan | 1.0 | 21 | 7 | 2 | 9 | 3 | 9 | 4.8 |

(Outcomes: colour = separated by recolouring; cue = a non-colour cue tag assigned; unresolved = neither; model-dependent = holds under Machado but not the second simulation. Rollbacks 0 in every cell. Counts vary between runs because traffic/state change; the severity-0 road row was 5-6 colour across two runs.)

## What was verified
- **Observer reaches the engine**: the engine's solve cache key includes `observerId|path|kind|severity` (`engine.ts`); outcomes differ by kind/severity as above; rendered panels differ (mean abs pixel diff, 0-255: industrial protan-1 vs deutan-1 16.5, vs tritan-1 18.4, vs protan-0 4.5; road 3.0 / 5.5 / 3.4, lower because most of the road frame is unchanged scenery). Top bar shows the saved profile.
- **Rendered, not only computed**: the "after" values come from reading the rendered Corrected level (`rendered.ts`, `ThreePanels.readLevels`); live_check `i` reads a lit red/green lamp pair from rendered pixels (railway 29.0 → 32.3 ΔE00, cue STOP/GO drawn, 4/61 pixels).
- **Cues drawn**: `cues` (placed, `cuesOmitted`, `cueDrops`) counted per cell above (8-11 on screen). Cues skipped for decor/surface by rule (v2.1).
- Protected-pair/hue/shift constraints, rollback: enforced inside the frozen solver/corrector and covered by the vitest suites (`paletteCorrectorV2`, `v21`, `evaluateV2`, `live`); not re-derived here.
- Priority V uses the same observer simulation (V in priority table is 0.00-0.5 depending on pairs).
- Console: 0 errors across the sweep.

## Findings and limitations
1. **Severity 0 is not a no-op** (defect, not repaired): Machado at 0 is the identity, yet the engine still lists "key pairs" (low ΔE00 for normal vision, e.g. 6.2 / 10.3) and recolours/cues them (road protan 0: 6 recoloured, 11 cues). The frozen specs define 0.5 and 1.0 only. A guard (skip the solve when severity = 0) was not added because the viewer would then sit on "Waiting for the first correction" (no `reply`). Suggested fix: guard + explicit "normal vision: no correction" status.
2. Industrial stays mostly **unresolved** (7-9 at severity 1): pairs of non-taggable decor and hue-locked safety lamps (unchanged v2.1 rule, documented in PROGRESS).
3. Min ΔE00 after is as low as 1.6-3.0 at severity 1 (protan/deutan): some pairs remain confusable; the engine reports them as unresolved/cue rather than claiming a fix.
4. Severity 0.5 results are not cross-checked by a second model (spec).
5. Other scenes/profiles, textured GLBs, and `clinician_assessed` observers are untested here. Everything is simulated; no human data.
