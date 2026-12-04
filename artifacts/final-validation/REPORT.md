# Final validation report (phases 1-7)
Labels: **[V]** verified by a run/test against an independent reference or direct observation; **[U]** unverified or inconclusive. Single runs, headless Chromium (Metal) on Apple M1, scripted (scripts/f_*.py). Nothing here is a diagnosis; calibration results are estimates.
Gates after the last change: tsc clean; vitest 563 pass / 6 skipped (74 files); pytest test_core_hash + test_sharma_ciede2000 + test_manual_profile 16 pass. core/, protocol/, calibration/, learning/, native/, PRIORITY.md, FREEZE.md untouched.

## Phase 1 - calibration accuracy (artifacts/final-validation/phase1/)
Harness: 156 synthetic observers (type x severity 0/.25/.5/.75/1 x threshold scale .7/1/1.5 x clean/noisy x 2 seeds). Observer is independent of the estimator (colour-science Machado2009 + CIEDE2000, probit response, own threshold law; noisy = 15% random answers, 25% threshold jitter, wide slider noise). Sample is small (2 seeds); runtime ~12 min (over the 5-min rule, kept, not re-engineered).
- Severity bias [V]: clean -0.04 to -0.19 (mean abs 0.12-0.2) rising with severity; noisy -0.25 to -0.40 at severity 1.0. Severity 1.0 is never inside the 90% interval (boundary); for severity < 1 coverage 96% clean, 87% noisy.
- Type misclassification (severity >= 0.5) [V]: 7% clean, 19% noisy, almost all protan<->deutan; tritan 100% correct at >= 0.5; at severity 0.25 type is correct only ~50% (protan/deutan).
- Normal vision [V]: severity-0 observers come back with mean severity 0.17 (clean) / 0.24 (noisy); "typical" probability 0.29 / 0.15. The test cannot return zero.
- Trials: 12-19 for strong deficiency, 40-50 (cap) for mild.
- Fix (viewer only): summary page now shows caveats (typical vision cannot be ruled out, protan/deutan not separable, strong severity tends to be under-estimated) - calibLib.caveats, tested.

## Phase 2 - typed values (phase2/)
- API [V]: 90/90 type x severity x k x channels combos keep kind and severity (incl. severity 0) in POST /profiles/manual and GET /profiles.
- Boundaries [V]: 20+ invalid cases (severity -0.01/1.01/'abc'/null/''/missing, bad kind, k out of range, channel >= severity/own kind/non-numeric/negative/unknown key, empty/non-JSON body) all 422 with a field-level message. Fixes: UI now shows the server's field messages (was one generic, sometimes wrong sentence) and checks channel boxes client-side; channel step 0.01 (0.05 grid rejected 0.12 natively).
- UI -> top bar -> stored profile [V]: 90/90 (after I fixed two bugs in my own harness that had produced false passes).
- Scene propagation [V]: 15 type x severity cases on road: observer object {kind,severity} and renderer CVD uniform match; 4 panels; v2 corrector solved. Matrix equals colour-science exactly at 0.1 grid; at 0.25/0.75 it differs by 0.0085-0.022 (two different interpolations between the published 0.1 points; which is better is [U]).
- k (sensitivity) and per-channel values do NOT reach the viewer observer ({kind,severity} only): they are stored and used by the server solver path only. Known limitation (UI already says channels are unused).
- "Changing a value changes B and C within seconds" [U]: pixel test inconclusive (scene animates; a reopen control moved B/C by 0.8-0.97 vs 1.2-1.6 for severity/protan changes, 5.7 for tritan). Evidence is the uniform/observer per value (above). Scene reopen to first frame is ~4 s.
- Screenshots [V]: 16 (4 scenes x protan/deutan/tritan 0.7 + severity 0), phase2/*.png.

## Phase 3 - CVD correctness
- 3a simulation [V]: viewer cvd.ts == colour-science Machado2009 for 3 types x severity 0..1 step 0.1 x 24 colours: max error 0 (vitest src/machadoIndependent.test.ts). Real GLSL through ThreePanels on 8-bit swatches: max 0/255 error; negative control (wrong type) 46/255 (scripts/f_glsl_check.py). Caveat: colour-science notes Machado tritan tables are a shift-paradigm approximation.
- 3b CIEDE2000 [V]: Sharma/Wu/Dalal pairs, 33 of 34 (pair 14 excluded in the source data for a hue-angle ambiguity): python core and TS both max error 4.95e-5 (tests added).
- 3c corrector v2, all scenes x 3 types x severity 0/.25/.5/.75/1 (52 runs, no errors; phase3/base.json, `scripts/f_phase3_report.py base`): robust/cue/unresolved at severity 1.0 - road protan 0/14/9, deutan 3/17/5, tritan 4/8/10; industrial 5/5/10, 4/10/9, 8/2/6; railway 10/1/9, 8/0/13, 2/5/11; hospital 1/0/11, 1/0/2, 1/0/11. Lower severities are mostly unresolved/cue, robust ~0.
  (i) severity 0 = identity [V]: no pairs, 0 changed objects, 0 cues, banner shown, all scenes.
  (ii) corrected materials differ [V where correction ran]: moved objects 1-54 at severity >= 0.5 in most runs; 0 in some (hospital .25/.5, industrial protan .5, tritan .25/.5) - correction was not applied/needed, not forced.
  (iii) panel D differs from A [U]: pixel noise floor (~2/255, animation) equals the effect; use moved-object counts. (iv) strength slider 0/100 [U]: same limitation; earlier live_check `controls` not rerun.
- 3d monotonicity: violations flagged in 6 of 12 scene/type series (road protan/tritan 27->23, 24->23; industrial tritan 21->20; hospital all three, e.g. 10->9->3). Caveat: key-pair sets depend on view and moving objects; industrial/railway are capped at 20 key pairs. So not evidence of a formula fault, not cleared either [U].
- 3e unresolved honestly: unresolved remains high (road 5-10, industrial 6-13, railway 9-19, hospital 2-11 at severity >=0.75): lamp hue lock keeps red/green signal lamps unchanged and relies on cue tags; no thresholds were tuned.

## Phase 4 - colour in scenes (phase4/table_base.md)
Table for lamps/signals/signs/indicators and top-priority objects (deutan 0.75, protan 1.0, tritan 1.0; original, simulated, corrected, corrected-simulated, worst-pair dE00 before/after) [V, simulation recomputed with colour-science]. Reading: red/green signal lamps are not recoloured (e.g. road sig_N_red #ff4942 seen as #b8923b, pair dE00 9.6 -> 9.7, unresolved; sig_E_green 13.3 -> 15.4 cue); non-safety objects move more. Same camera/state in four panels: [V] visually on 16 screenshots and by construction (one scene, one camera, same viewport); my edge-correlation metric was unreliable (outline boxes dominate) [U].

## Phase 5 - upload and examples (phase5/results.json)
- Examples slot [V]: card "Your scene" appears; report 3 authored / 2 by name / 1 uncertain; four panels; deutan 0.7 corrected (1 changed, 3 cues). Same file through upload [V]: 6 meshes, labels.json applied (3 of 6), same counts.
- Malformed input [V]: 4 bad examples labels.json, 2 bad upload labels.json, fake/empty .glb, .txt: each gives a named, specific message.
- Shipped GLBs through upload (load+analysis, local model): airport 60 s, hospital 49 s, industrial 103 s, railway 93 s; supermarket timed out at 180 s [U cause]. Road has no GLB.
- Finding: upload labels.json ignores `role` (examples slot requires it).
- UI [V]: two clear slots (GLB required / labels.json optional), drag and drop, file name and size, status/error text, wrong-slot hints, labels.json how-to; a labels.json picked first is applied after the GLB loads. Existing loader kept. 10 new vitest tests.

## Phase 6 - realistic look (live/realistic.ts, setting "Realistic lighting"; Default ON since the 2026-12-03 look pass (viewer/src/ui/prefs.tsx). Earlier validation ran with it OFF; corrector results measured with it OFF are not guaranteed to hold with it ON (24/24 paused runs differed). For measurements, switch Realistic lighting off.)
Soft shadows from the scene's directional light(s), procedural sky (background + ambient light, intensity 0.35), subtle procedural bump on large flat surfaces. Same scene and lights for all panels; base colours, labels, priorities, corrector untouched; off restores everything. ACES not used: tone mapping would sit between the colours the corrector measures and what is displayed. No fog/AO added.
- Prove-unchanged [U, NOT achieved]: of 24 runs (0.5/1.0) only 2 are identical to baseline (counts+changed). But a repeat with the setting off is also identical in only 4/24 (mean |d unresolved| 2.0, |d changed| 5.6); realistic vs baseline 2.9 / 8.2. Cause: correction measures rendered colours, which shadows/ambient light change; plus run-to-run variance. Differences are modestly above noise; not tested for significance.
- fps (headless, one 8 s window each) realistic on/off: road 56/55, industrial 35/34, railway 24/18, hospital 8.6/9.1. Hospital is slow either way (451 meshes); on a real display fps may differ.
- Needs real assets: Road is a stand-in of boxes (no GLB), so buildings/vehicles/road markings look geometric regardless of lighting. CC0 options: Kenney City Kit (Roads / Suburban / Commercial) and Car Kit; Quaternius Ultimate Modular/City packs; Poly Haven CC0 PBR textures and HDRIs (road asphalt, concrete) for real ground/sky. [Suggestions, not tested.]

## Phase 7
- Updated: live_check.py (four panels, 4-way alignment), ship_smoke.py, final_validation.py (cvd mode checks four panels), USER_GUIDE.md and README.md ("four panels"). Scripts not rerun end to end except where listed [U].
- native/README.md M4 mentions (not edited): line 91 ("M4 MacBook Air (4P+6E)" benchmark conditions) and line 283 ("Build and run (M4 Mac...)"). This machine is an M1.
- #/pagp and #/sim/road opened and screenshotted (page_pagp.png, page_sim_road.png); no PROVISIONAL banner appeared [V] (expected only for the old session). `#/sim` without a scene id redirects to the observer page.

## Known limitations
Calibration under-estimates strong severity and cannot return normal vision; protan/deutan hard to separate when mild or noisy. k and channels do not reach the viewer corrector. Robust colour separation of red/green signal lamps is not achieved (hue lock): they rely on cue tags. Pixel-based checks of panel D, strength slider, same-camera were inconclusive. Realistic lighting changes rendered colours and so the measured pairs; not provably neutral. Road is a stand-in; supermarket upload analysis exceeded 180 s. Phase 1 uses 2 seeds.

## Lamp trace (read-only, no fixes; scripts/f_lamp_trace.py, data followup3_trace_*.json, followup3_road_calc.txt)
Deutan 0.7, world paused (dev hooks), observer simulation = colour-science Machado2009, CIEDE2000 = colour-science. Colours = linear sRGB as rendered [verified: measured from the live app].

**Industrial (default mode "whole")** [verified]
- Top-priority red lamp `annunciator_panel_1_lamp_10_red` (priority 0.80) is not on screen in the default view: no box, not measured. The corrector only judges objects measured on screen, so it was never part of any pair. Constraint: `view.visible` filter, viewer/src/live/paletteCorrectorV2.ts:86 and :90 (set built at viewer/src/live/engine.ts:132 from rendered.ts, `MIN_PIXELS = 4`, viewer/src/live/rendered.ts:5). viewer/, not core/.
- Visible "red" and "green" lamps are `valve_21_indicator_red` and `valve_20_indicator_green`; both are OFF in this scene state (state `off`, dim). original red [0.037 0.007 0.006], green [0.011 0.037 0.016]; simulated red [0.021 0.014 0.006], green [0.029 0.030 0.016]; corrected = original (no change). dE00 original 35.7, simulated 8.3, corrected-as-seen 8.3. They are not a pair: both have meaning `status_indicator|off`, so `meaningOf(x) === meaningOf(y)` skips them (paletteCorrectorV2.ts:83; meaningOf :29). No lamp-lamp row exists in this scene (0 of 84 rows). Each is paired with surroundings (cue / unresolved / clear rows).
- Verdict: **by-design limit, not a bug** (the corrector corrects lit lamps on screen; off lamps carry no signal). It is still a gap for the product: the highest-priority lamp can be off screen, so "top-priority" in the ranking and "what the corrector protects" differ [verified].

**Road, "Whole scene"** [verified]
- Top red `sig_N_red` / top green `sig_N_green` (small on screen, 9 and 8 px). red original [0.214 0.036 0.034], simulated [0.118 0.077 0.032], corrected [0.092 0.021 0.021] (darkened), seen [0.054 0.037 0.020]. green original = simulated source [0.056 1.0 0.477], simulated [0.667 0.764 0.499], corrected = original. dE00: original 77.9, simulated before 48.8, after 62.2. Already above the target (25), so the constraint was not binding; the red was darkened (lightness split) by `separateLamps` (pairs.ts:96, engine.ts:181).
- Red/green at the E signal: simulated 40.9 -> 51.5 (red unchanged, green off and darkened).
- Where it stops: red vs amber, lit red against an unlit amber (`sig_E_red` vs `sig_E_amber`, palette dE00 11.4 -> 11.4, outcome `cue`). Lit safety colours may move at most `HUE_LIMIT` = 15 degrees of hue (paletteCorrectorV2.ts:9, enforced :175-177 and in the candidate search :214-217) and lit lamps are held near their colour; inside that window the target was not reachable, so the pair gets a shape/text cue (category assigned at :504). viewer/, not core/.
- Verdict: **by-design limit** (hue window of 15 degrees is a deliberate safety rule), unverified whether a wider window would help [U].

## Limitations for the paper
- **Calibration numbers are circular in design [flag].** The synthetic observers use the same Machado model family as the corrector's simulation (the harness uses colour-science Machado2009 + CIEDE2000, independent code, but the same model idea), plus a threshold law and a probit response I chose. Results show consistency with that model, not accuracy on people. No human data. Phase 1 (156 runs, 2 seeds): severity bias -0.1 to -0.2 (MAE 0.12-0.2); protan/deutan confusion 7% (severity >= 0.5, clean), 19% overall misclass at >= 0.25; severity-0 observers never come back as zero (mean estimate 0.17 clean, 0.24 noisy); severity 1.0 is never inside the 90% interval.
- **Inverse mapping and "no deficiency" outcome (fitted on the same synthetic family) [flag].** Fit on clean seeds 0,1; checked on a new seed and a noisier model. Severity MAE 0.195 -> 0.123 (clean, seed 2), 0.174 -> 0.113 (noisy, seed 2), 0.218 -> 0.153 (noisy, seeds 0,1). Strong severities (>= 0.75) remain biased low by about 0.13. "No deficiency" fired for 100% of clean severity-0 observers but 50-67% of noisy ones (very few severity-0 observers: 3 per set). Display only.
- **Red/green lamps are not recoloured by the corrector in most cases.** Lit safety lamps may change hue by at most 15 degrees; the corrector separates them mainly by lightness/chroma and otherwise relies on text/shape cues (Road: 2 of 9 lamp pairs get `cue`). Lamps that are off or off screen are not corrected at all (Industrial trace above).
- **Lamp assist is unevaluated.** The simulated check (lamp_table.md) shows no clear gain: pooled dE00 38.4 -> 39.2 over 60 pairs, 27 of 60 pairs worse; only Road and Railway had lit lamp pairs, none on Industrial or Hospital. No human test; the pulse benefit is temporal and not measured by dE00.
- **Unresolved pairs per scene (paused runs, `unresolved` count from the key-pair report; severity 0.5 / 1.0):**

| scene | protan | deutan | tritan |
|---|---|---|---|
| road | 1 / 0 | 1 / 1 | 1 / 0 |
| industrial | 11 / 10 | 11 / 10 | 12 / 7 |
| railway | 12 / 13 | 18 / 9 | 17 / 14 |
| hospital | 20 / 14 | 12 / 8 | 19 / 12 |

  Unresolved means no colour change and no cue could separate the pair under the rules; industrial and railway key lists are capped at 20 pairs.
- **Realistic lighting is not neutral.** With the world paused, realistic-on differs from realistic-off in 24 of 24 runs (counts or changed objects), against 6 of 24 for an off-vs-off repeat. Realistic lighting is now ON by default (look pass, 2026-12-03); validation runs above used it OFF, so their results are not guaranteed with it ON. Any reported corrector result must state its lighting setting.
- **Determinism is 18/24, not 24/24.** With the world paused, a repeat of the same run is identical in 18 of 24 cases. The rest differ by 1-3 pairs or changed objects; cause not established (the simulation clock follows wall-clock frame deltas and the correction runs asynchronously; a fixed-step attempt was not completed) [U].
- **Observer model:** the viewer uses type and severity only; sensitivity and per-channel values are not part of the simulation or correction (the inputs are now hidden).
- **Performance:** the hospital scene runs at about 9 fps in headless Chromium; the cost is CPU in the correction (shadow-visibility raycasts and mask medians), not rendering; not fixed.
