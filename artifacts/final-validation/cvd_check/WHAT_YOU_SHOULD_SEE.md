# What you should see in the four panels (CVD correction, current app)

Panels: **A** Original, **B** As I see it (A through the simulation), **C** Corrected (as I see it), **D** Corrected, no simulation.
Two modes, measured twice on every case with the simulation paused: **shipped** = Realistic lighting ON, Original geometry OFF (app defaults); **measurement** = Realistic lighting OFF, Original geometry ON.
All dE are CIEDE2000 from colour-science 0.4.7 (not repo code), on the colours the app reads back from the rendered objects. Scene `test` = examples/test (red/green lamp, orange sign, blue car, grey wall); scope "Whole scene".
Citation keys: **[G]** GUIDE_DATA.md, **[P1]** PART1_tables.md, **[P2]** PART2_road.md, **[P3]** PART3_modes.md, **[V]** VIOLATIONS.md, **[S0]** SEV0_pixels.md; raw numbers in `raw/<mode>_<scene>_<kind>_<sev>_whole.json`. Anything not measured is marked *unverified*.
Measured severities: 0, 0.3, 0.5, 0.7, 1.0 only. Bands: mild = 0.3 (0.2 and 0.4 *unverified*), moderate = 0.5 and 0.7, strong = 1.0 (0.8 and 0.9 *unverified*).

## Rules that explain everything (from the code, cited)
- A pair counts as "separated by colour" when its dE >= target; target = typical dE of the pair clamped to 12..25 (`viewer/src/live/paletteCorrectorV2.ts:7,14`). For the lamp pairs in `test` the target is 25.
- Only **lamps that read RED / ORANGE / AMBER / YELLOW / GREEN** are hue-locked to +-15 deg (`paletteCorrectorV2.ts:9,11,142,175-177`). Everything else (sign, car, wall) may change hue and lightness freely up to a shift cap of 30 dE (lightness-dominated) or 20 dE (otherwise) (`:8,134-136`).
- So a red lamp vs a green lamp cannot be separated by recolouring once the simulation has collapsed them: the app gives them a **cue tag** ("cue-assisted"), not a new colour. That is the main designed limit.
- The outcome word comes from palette level AND rendered level (docs/CORRECTION_V2.md section I). Below severity 1.0 the app says "colour, not cross-checked" (shown as `unchecked`/`colour`); `robust` only exists at 1.0.
- Severity 0 = no solve: "No correction needed", picture unchanged.

## Severity 0 (all three types, both modes)
- A = B = C = D. Measured on interior colours of every labelled box: max patch-median difference 1/255 over 36 pane pairs (3 types x 2 scenes x 2 modes x B/C/D vs A) [S0]. Whole-pane differences (mean 0.3-3.4/255) are single-pixel edge lines from a half-pixel pane offset in the screenshot crop, not colour (see `sev0_diff_city_A_B_diffx8.png`). A and C were bit-identical (0.00) in all 12 cases [S0].
- The chip "No correction needed" is shown; 0 pairs listed; 0 objects recoloured.

## DEUTAN (green-weak): B vs A, C vs B, D vs A
**B vs A.** Reds and greens move toward the same olive/brown. Red lamp moves 15.7 / 25.4 / 34.0 / 43.9 dE (sev 0.3 / 0.5 / 0.7 / 1.0, shipped; measurement 16.1 / 26.0 / 34.6 / 44.5); green lamp 11.1 / 16.7 / 21.4 / 27.2; orange sign 5.7 -> 11.7; blue car 2.4 -> 5.3 [G "How far B moves"]. Pairs that collapse (dE A -> B, shipped): red lamp / green lamp 84.7 -> 52.1 / 36.0 / 24.7 / 17.4; orange sign / green lamp 41.7 -> 25.9 / 18.5 / 13.3 / 9.8; orange sign / red lamp 35.1 -> 24.6 / 17.4 / 11.6 / 7.8. Blue car / grey wall does not collapse (29.8 -> ~30) [G deutan].
**C vs B and D vs A, by band (dE of the pair in C; D = what changed):**
| band | what C shows | what D shows | measured (shipped / measurement) |
|---|---|---|---|
| mild 0.3 | small help only | green lamp slightly changed (6.5 dE00, hue 8 deg); measurement also red lamp + grey wall | sign/green 25.9 -> 28.1 / 28.6 -> 30.3; sign/red stays cue 24.6 -> 24.6 / 22.1 -> 22.3 [G] |
| moderate 0.5 | orange sign separated from the green lamp | orange sign darker/browner (A 219,162,62 -> D 137,96,22 at 0.7); lamps barely move | sign/green 18.5 -> 29.1 / 21.9 -> 34.5 (0.5); 13.3 -> 35.4 / 17.6 -> 40.3 (0.7). Red/green lamp pair does NOT improve: 36.0 -> 37.3 (0.5), 24.7 -> 24.7 (0.7) [G] |
| strong 1.0 | red/green lamp pair is the weak spot | shipped: red lamp turned pink (255,63,63 -> ~255,158,143 sRGB read-back), sign darker; measurement: green lamp lightened | shipped lamp pair 17.4 -> **12.5 (worse)**, cue; measurement 17.9 -> 26.5, robust [G, raw/*_test_deutan_1.0_whole.json] |
**Expected to stay unresolved (limit, not bug), deutan:** red lamp / green lamp at >= 0.7 (B 24.7-25.2 vs target 25, hue lock keeps them from separating); orange sign / red lamp at every severity >= 0.3 (cue/cue in 8 of 8 rows, both modes; the sign cannot get away from a locked red lamp: B falls 24.6 (0.3) -> 7.8 (1.0), shipped) [G]. In city_street, lamp pairs and decor pairs: 4-8 unresolved at 0.7-1.0 [GUIDE_DATA.md city table].

## PROTAN (red-weak)
**B vs A.** Red darkens strongly: red lamp moves 10.2 / 17.2 / 24.9 / 39.3 dE (0.3 -> 1.0), green lamp 11.7 / 17.8 / 22.9 / 27.9, sign 5.1 -> 11.5 [G]. Pair dE A -> B (shipped): red/green lamp 84.7 -> 59.8 / 47.9 / 40.0 / 37.8 (stays above target 25, so "clear" in every row); orange sign / green lamp 41.7 -> 27.3 / 21.2 / 18.0 / 17.5; orange sign / red lamp 35.1 -> 30.3 / 26.5 / 22.7 / 21.2 [G protan].
**C / D.** 0.3: shipped recolours nothing (0 objects), measurement recolours only the grey wall (3.6 dE00) [G]. 0.5-0.7: orange sign changes (up to 17.6 dE00, hue shift up to 24 deg: the sign is not hue-locked), lamps stay (red lamp up to 16.7 deg in one measurement row, see violations). C: sign/green 21.2 -> 29.8 (0.5) and 18.0 -> 28.0 (0.7) shipped. Orange sign / red lamp: shipped clear at 0.5 (C 22.5), cue at 0.7 and 1.0 (19.8, 18.9); measurement cue at 0.5 and 1.0 (20.2, 11.3), colour-separated only at 0.7 (33.8) [G].
**Expected unresolved:** orange sign / red lamp at 1.0 in both modes, at 0.7 shipped and 0.5 measurement (cue, hue-locked red lamp).

## TRITAN (blue-weak)
**B vs A.** Lamps hardly move (red 2.0-6.0 dE, green 5.4 -> 23.3 at 1.0); blue car, orange sign and grey move: car 2.4 / 4.9 / 10.4 / 24.5 (0.3 / 0.5 / 0.7 / 1.0, shipped), sign 4.6 -> 29.0 [G]. Collapsing pair: orange sign / red lamp 35.1 -> 29.7 / 27.2 / 23.9 / 19.3 (shipped); blue car / grey wall 29.8 -> 28.3 / 27.3 / 25.8 / 25.9 [G tritan].
**C / D.** Only the grey wall (9.2-11.2 dE00) and, from 0.7, the red lamp (3.0 deg) change in `test` (D differs from A on those); C for car/wall is slightly WORSE than B in the test scene (28.3 -> 24.1, 27.3 -> 22.5, 25.8 -> 20.5 shipped), still above target, so these are the allowed "protected pair may drop" cases [G, V]. In city_street tritan recolours many objects (shipped 21 / 26 / 27 / 31 of 56 at 0.3 / 0.5 / 0.7 / 1.0; measurement 20 / 14 / 17 / 9) [GUIDE_DATA.md].
**Expected unresolved:** orange sign / red lamp (cue at 0.7 and 1.0 in both modes and at 0.5 measurement; B 16.8-25.0; shipped 0.5 passes at 27.2); in city_street 9-12 unresolved at tritan 0.7-1.0 (decor pairs) [GUIDE_DATA.md].

## Road stand-in (deutan 0.70, Whole scene), what to expect [P2]
- Red lamp vs green lamp: A 61.3 -> B 37.0 -> C 48.7 (shipped, whole) / 61.8 -> 40.9 -> 41.0 (measurement, whole): clear in both. In shipped mode the green lamp is darkened (26,80,56 -> 11,31,23) and the red pedestrian becomes crimson-magenta (136,46,49 -> 134,51,67).
- Red pedestrian (bystander4) vs orange cylinder (cone_0): B 11.0 (shipped) / 7.1 (measurement); under "Top + medium" nothing changes (C = B, D = A); under "Whole scene" shipped C = 16.1, measurement stays 7.1. These two are not a key pair in the app's table either way (pair filter, `paletteCorrectorV2.ts:83-96`, inferred).
- Car body vs road: the road surface is not read back in shipped mode (see below); veh2 vs crosswalk stays 4.0 -> 4.0 / 7.8 -> 7.8 (unchanged).

## Lighting changes how colours are read, so the two modes differ (measured)
- Same object, different original colour (deutan 0.7, `test`): lamp_red A 255,63,63 vs 255,53,52; sign_orange 219,162,62 vs 200,145,52; wall_grey 169,170,171 vs 154,152,151; red/green lamp pair dE A 84.7 vs 85.5 [raw/*_test_deutan_0.7_whole.json].
- That moves outcomes across the threshold: red/green lamp pair B = 24.7 (shipped, cue) vs 25.2 (measurement, clear) at target 25 [P1].
- Strongest case, deutan 1.0 `test`: palette-level lamp-pair dE after correction is 26.3 (shipped) and 26.1 (measurement), but the rendered value is 12.8 (shipped) vs 27.2 (measurement); shipped flags it (`flagged: true`), measurement does not. Shipped moved the red lamp, measurement moved the green lamp [raw/shipped_test_deutan_1.0_whole.json, raw/measurement_test_deutan_1.0_whole.json].
- Road, lamps (deutan 0.7): sig_E_green A 26,80,56 (shipped) vs 14,62,39; sig_E_amber 92,76,31 vs 74,58,16; and the added scenery stops 9 objects (ground, road_ns, the three sig_N lamps, 3 heads, veh5) being read back: 28 objects vs 37 [P3]. Lamp read-back area 15-19 px vs 56-57 px (cause *unverified*; compare_road_A_shipped_vs_measurement.png).
- Across the whole matrix 71 pair outcomes differ between modes [P3 "Outcome flips"].
- Recolouring still reaches the materials in shipped mode: recoloured objects (D != A) in shipped city_street deutan 0.7 = 6 of 56, `test` 1 of 5, road whole = 10 of 28 [P3 summary].

## "Is it broken?" checklist
1. Severity 0 and B, C or D differs from A in colour (not just 1-px edges): BUG. Different edges only: screenshot crop artefact.
2. The red lamp / green lamp pair is still about as close in C as in B at deutan/protan >= 0.7 with a cue tag drawn: DESIGN LIMIT (hue lock +-15 deg).
3. A lamp that reads red/green changes hue by more than ~15.5 deg (Oklab) in D: BUG (one measured case: protan 0.7 measurement, lamp_red 16.7 deg).
4. An unlit/dim amber lamp changes hue freely or turns dark: DESIGN LIMIT (it reads BROWN, not hue-locked, `paletteCorrectorV2.ts:142`).
5. A previously clear pair (dE >= target) falls below target in C: BUG; falls but stays above target: allowed (protection floor min(B,12)-1).
6. Shipped and measurement numbers differ by a few dE or flip a pair at the threshold: EXPECTED (lighting). Palette vs rendered gap above ~10 dE with a `flagged` row (deutan 1.0 lamp pair, shipped): LIMIT of the palette model under lighting, report it.
