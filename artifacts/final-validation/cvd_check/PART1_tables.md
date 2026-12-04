# Part 1: controlled scenes (colour-science CIEDE2000 on rendered linear colours; A=Original, B=simulated, D=corrected no sim, C=corrected simulated)
Source of every number: raw/<mode>_<scene>_<kind>_<sev>_<scope>.json (derived.json via analyze.py/lib.py). `12*` = default target (TARGET_MIN) used where the app did not list the pair. Scope: Whole scene. Outcome thresholds: target = clamp(typical,12,25) (viewer/src/live/paletteCorrectorV2.ts:7,14); classes per docs/CORRECTION_V2.md section I (robust needs severity 1.0 cross-check; below 1.0 the app says `unchecked` = colour, not cross-checked).
Independent class: clear if dE_B>=target; separated if dE_C>=target; else cue-assisted/unresolved (cue/unresolved taken from the app row).

## test / deutan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / deutan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 52.1 | 52.3 | 84.1 | 25 | clear/clear (52.1->52.3; palette [54.4, 54.3]) | clear | 0/0 | 8/10 |
| sign_orange / lamp_red | 35.1 | 24.6 | 24.6 | 35.1 | 25 | cue/cue (24.6->24.6; palette [28.7, 28.7]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_green | 41.7 | 25.9 | 28.1 | 43.0 | 25 | colour/unchecked (25.9->28.1; palette [24.1, 26.0]) | clear | 0/0 | 8/10 |

## test / deutan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 36.0 | 37.3 | 85.4 | 25 | clear/clear (36.0->37.3; palette [38.3, 50.5]) | clear | 2/5 | 0/0 |
| sign_orange / lamp_red | 35.1 | 17.4 | 15.8 | 27.3 | 25 | cue/cue (17.4->15.8; palette [22.8, 26.0]) | cue-assisted | 7/5 | 2/5 |
| sign_orange / lamp_green | 41.7 | 18.5 | 29.1 | 45.6 | 25 | colour/unchecked (18.5->29.1; palette [15.9, 26.0]) | separated | 7/5 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [199, 130, 56] | [196, 121, 0] | [255, 26, 25] | 5.8 | 2/5 |
| lamp_green | [63, 255, 84] | [207, 230, 95] | [207, 230, 95] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [204, 172, 63] | [152, 132, 82] | [163, 126, 82] | 16.0 | 7/5 |
| car_blue | [83, 113, 211] | [62, 114, 209] | [62, 114, 209] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | 0.0 | 0/0 |

## test / deutan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 7, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 2, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 24.7 | 24.7 | 84.7 | 25 | cue/cue (24.7->24.7; palette [27.0, 27.0]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 11.6 | 17.5 | 33.9 | 25 | cue/cue (11.6->17.5; palette [18.3, 12.0]) | cue-assisted | 1/1 | 0/0 |
| sign_orange / lamp_green | 41.7 | 13.3 | 35.4 | 52.7 | 25 | colour/unchecked (13.3->35.4; palette [9.6, 31.3]) | separated | 1/1 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [185, 141, 56] | [185, 141, 56] | [255, 63, 63] | 0.0 | 0/0 |
| lamp_green | [63, 255, 84] | [223, 224, 98] | [223, 224, 98] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [201, 175, 64] | [123, 105, 24] | [137, 96, 22] | 24.6 | 1/1 |
| car_blue | [83, 113, 211] | [55, 114, 209] | [55, 114, 209] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | 0.0 | 0/0 |

## test / deutan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 7, 'robust': 1, 'model-dependent': 0, 'unchecked': 0, 'cue': 2, 'unresolved': 0}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 17.4 | 12.5 | 64.8 | 25 | cue/cue (17.4->12.5; palette [19.4, 26.0]) | cue-assisted | 4/2 | 0/0 |
| sign_orange / lamp_red | 35.1 | 7.8 | 26.2 | 34.0 | 25 | cue/cue (7.8->26.2; palette [15.2, 12.0]) | separated | 1/1 | 4/2 |
| sign_orange / lamp_green | 41.7 | 9.8 | 31.0 | 51.0 | 25 | colour/robust (9.8->31.0; palette [4.8, 26.6]) | separated | 1/1 | 0/0 |

## test / deutan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / deutan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 7, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 3, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 52.6 | 54.1 | 84.9 | 25 | clear/clear (52.6->54.1; palette [54.4, 54.4]) | clear | 2/5 | 8/10 |
| sign_orange / lamp_red | 32.6 | 22.1 | 22.3 | 31.8 | 25 | cue/cue (22.1->22.3; palette [28.7, 28.9]) | cue-assisted | 0/0 | 2/5 |
| sign_orange / lamp_green | 43.8 | 28.6 | 30.3 | 44.9 | 25 | colour/unchecked (28.6->30.3; palette [24.1, 26.0]) | clear | 0/0 | 8/10 |

## test / deutan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 6, 'robust': 0, 'model-dependent': 0, 'unchecked': 2, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 36.5 | 36.5 | 85.5 | 25 | clear/clear (36.5->36.5; palette [38.3, 38.3]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 32.6 | 14.8 | 17.1 | 32.5 | 25 | cue/cue (14.8->17.1; palette [22.8, 14.7]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 21.9 | 34.5 | 51.4 | 25 | colour/unchecked (21.9->34.5; palette [15.9, 26.0]) | separated | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [198, 127, 44] | [198, 127, 44] | [255, 53, 52] | 0.0 | 0/0 |
| lamp_green | [54, 255, 72] | [206, 230, 85] | [206, 230, 85] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [185, 155, 53] | [137, 112, 14] | [150, 103, 13] | 15.5 | 0/0 |
| car_blue | [74, 100, 186] | [56, 101, 185] | [56, 101, 185] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [153, 152, 151] | [153, 152, 151] | [154, 152, 151] | 0.0 | 0/0 |

## test / deutan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 6, 'robust': 0, 'model-dependent': 0, 'unchecked': 2, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 25.2 | 25.2 | 85.5 | 25 | clear/clear (25.2->25.2; palette [27.0, 27.0]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 32.6 | 8.5 | 21.5 | 34.6 | 25 | cue/cue (8.5->21.5; palette [18.3, 12.0]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 17.6 | 40.3 | 56.4 | 25 | colour/unchecked (17.6->40.3; palette [9.6, 31.3]) | separated | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [184, 138, 42] | [184, 138, 42] | [255, 53, 52] | 0.0 | 0/0 |
| lamp_green | [54, 255, 72] | [223, 224, 88] | [223, 224, 88] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [182, 157, 54] | [110, 94, 15] | [124, 85, 13] | 24.8 | 0/0 |
| car_blue | [74, 100, 186] | [50, 101, 185] | [50, 101, 185] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [153, 152, 151] | [153, 152, 151] | [154, 152, 151] | 0.0 | 0/0 |

## test / deutan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 5, 'robust': 3, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 17.9 | 26.5 | 64.5 | 25 | colour/robust (17.9->26.5; palette [19.4, 26.0]) | separated | 0/0 | 3/0 |
| sign_orange / lamp_red | 32.6 | 3.3 | 22.9 | 35.0 | 25 | cue/cue (3.3->22.9; palette [15.2, 12.0]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 14.8 | 45.3 | 53.5 | 25 | colour/robust (14.8->45.3; palette [4.8, 35.3]) | separated | 0/0 | 3/0 |

## test / protan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / protan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 10, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 0, 'unresolved': 0}; objects read 5, recoloured 0, key rows 10, cues 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 59.8 | 59.8 | 84.7 | 25 | clear/clear (59.8->59.8; palette [62.6, 62.6]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 30.3 | 30.3 | 35.1 | 25 | clear/clear (30.3->30.3; palette [34.9, 34.9]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 41.7 | 27.3 | 27.3 | 41.7 | 25 | clear/clear (27.3->27.3; palette [25.3, 25.3]) | clear | 0/0 | 0/0 |

## test / protan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 9, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 0, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 47.9 | 47.9 | 84.7 | 25 | clear/clear (47.9->47.9; palette [51.3, 51.3]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 26.5 | 22.5 | 33.1 | 25 | clear/clear (26.5->22.5; palette [32.6, 25.2]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 41.7 | 21.2 | 29.8 | 46.3 | 25 | colour/unchecked (21.2->29.8; palette [18.1, 26.0]) | separated | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [185, 104, 58] | [185, 104, 58] | [255, 63, 63] | 0.0 | 0/0 |
| lamp_green | [63, 255, 84] | [216, 238, 77] | [216, 238, 77] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [198, 165, 55] | [161, 131, 8] | [181, 128, 25] | 10.8 | 0/0 |
| car_blue | [83, 113, 211] | [71, 120, 212] | [71, 120, 212] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | 0.0 | 0/0 |

## test / protan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 40.0 | 40.0 | 84.7 | 25 | clear/clear (40.0->40.0; palette [44.0, 44.0]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 22.7 | 19.8 | 24.8 | 25 | cue/cue (22.7->19.8; palette [30.6, 29.7]) | cue-assisted | 24/19 | 0/0 |
| sign_orange / lamp_green | 41.7 | 18.0 | 28.0 | 43.3 | 25 | colour/unchecked (18.0->28.0; palette [13.9, 26.0]) | separated | 24/19 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [160, 108, 59] | [160, 108, 59] | [255, 63, 63] | 0.0 | 0/0 |
| lamp_green | [63, 255, 84] | [237, 235, 72] | [237, 235, 72] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [192, 165, 52] | [169, 157, 134] | [187, 155, 135] | 17.6 | 24/19 |
| car_blue | [83, 113, 211] | [69, 122, 213] | [69, 122, 213] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | [169, 170, 171] | 0.0 | 0/0 |

## test / protan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 1, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 37.8 | 37.8 | 84.7 | 25 | clear/clear (37.8->37.8; palette [42.4, 42.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 21.2 | 18.9 | 24.7 | 25 | cue/cue (21.2->18.9; palette [31.1, 31.7]) | cue-assisted | 24/19 | 0/0 |
| sign_orange / lamp_green | 41.7 | 17.5 | 28.5 | 43.3 | 25 | colour/robust (17.5->28.5; palette [12.7, 26.0]) | separated | 24/19 | 0/0 |

## test / protan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / protan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 9, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 0, 'unresolved': 1}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 60.5 | 60.5 | 85.5 | 25 | clear/clear (60.5->60.5; palette [62.6, 62.6]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 32.6 | 27.7 | 27.7 | 32.6 | 25 | clear/clear (27.7->27.7; palette [34.9, 34.9]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 30.4 | 30.4 | 43.8 | 25 | clear/clear (30.4->30.4; palette [25.3, 25.3]) | clear | 0/0 | 0/0 |

## test / protan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 7, 'robust': 0, 'model-dependent': 0, 'unchecked': 2, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 48.7 | 50.3 | 85.7 | 25 | clear/clear (48.7->50.3; palette [51.3, 53.6]) | clear | 2/5 | 0/0 |
| sign_orange / lamp_red | 32.6 | 23.5 | 20.2 | 30.4 | 25 | cue/cue (23.5->20.2; palette [32.6, 27.5]) | cue-assisted | 0/0 | 2/5 |
| sign_orange / lamp_green | 43.8 | 25.2 | 34.3 | 49.1 | 25 | colour/unchecked (25.2->34.3; palette [18.1, 26.0]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [184, 99, 46] | [181, 88, 0] | [255, 16, 13] | 5.2 | 2/5 |
| lamp_green | [54, 255, 72] | [216, 238, 63] | [216, 238, 63] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [179, 148, 45] | [146, 117, 0] | [165, 114, 15] | 10.9 | 0/0 |
| car_blue | [74, 100, 186] | [64, 106, 188] | [64, 106, 188] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [153, 152, 151] | [153, 152, 151] | [154, 152, 151] | 0.0 | 0/0 |

## test / protan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 7, 'robust': 0, 'model-dependent': 0, 'unchecked': 3, 'cue': 0, 'unresolved': 0}; objects read 5, recoloured 2, key rows 10, cues 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 41.0 | 55.6 | 95.8 | 25 | clear/clear (41.0->55.6; palette [44.0, 52.9]) | clear | 17/22 | 0/0 |
| sign_orange / lamp_red | 32.6 | 19.2 | 33.8 | 43.5 | 25 | colour/unchecked (19.2->33.8; palette [30.6, 31.8]) | separated | 0/0 | 17/22 |
| sign_orange / lamp_green | 43.8 | 22.9 | 35.2 | 50.3 | 25 | colour/unchecked (22.9->35.2; palette [13.9, 26.0]) | separated | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [159, 104, 47] | [149, 98, 103] | [255, 17, 104] | 15.1 | 17/22 |
| lamp_green | [54, 255, 72] | [237, 234, 56] | [237, 234, 56] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [173, 148, 42] | [133, 111, 0] | [157, 108, 13] | 13.3 | 0/0 |
| car_blue | [74, 100, 186] | [62, 108, 189] | [62, 108, 189] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [153, 152, 151] | [153, 152, 151] | [154, 152, 151] | 0.0 | 0/0 |

## test / protan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 7, 'robust': 2, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 3, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 39.0 | 46.5 | 57.6 | 25 | clear/clear (39.0->46.5; palette [42.4, 56.6]) | clear | 2/5 | 5/2 |
| sign_orange / lamp_red | 32.6 | 17.1 | 11.3 | 30.5 | 25 | cue/cue (17.1->11.3; palette [31.1, 33.9]) | cue-assisted | 0/0 | 2/5 |
| sign_orange / lamp_green | 43.8 | 22.9 | 37.3 | 40.4 | 25 | colour/robust (22.9->37.3; palette [12.7, 26.0]) | separated | 0/0 | 5/2 |

## test / tritan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / tritan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 9, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 0, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 77.2 | 77.2 | 84.7 | 25 | clear/clear (77.2->77.2; palette [80.5, 80.5]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 29.7 | 29.7 | 35.1 | 25 | clear/clear (29.7->29.7; palette [33.4, 33.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 41.7 | 40.1 | 40.1 | 41.7 | 25 | clear/clear (40.1->40.1; palette [40.4, 40.4]) | clear | 0/0 | 0/0 |

## test / tritan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 9, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 0, 'unresolved': 0}; objects read 5, recoloured 1, key rows 10, cues 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 82.3 | 82.3 | 84.7 | 25 | clear/clear (82.3->82.3; palette [84.4, 84.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 35.1 | 27.2 | 27.2 | 35.1 | 25 | clear/clear (27.2->27.2; palette [30.4, 30.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 41.7 | 46.2 | 46.2 | 41.7 | 25 | clear/clear (46.2->46.2; palette [47.2, 47.2]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [255, 59, 67] | [255, 59, 67] | [255, 63, 63] | 0.0 | 0/0 |
| lamp_green | [63, 255, 84] | [76, 251, 152] | [76, 251, 152] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [222, 158, 101] | [222, 158, 101] | [219, 162, 62] | 0.0 | 0/0 |
| car_blue | [83, 113, 211] | [72, 120, 192] | [72, 120, 192] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 171] | [136, 137, 137] | [136, 136, 138] | 10.6 | 0/0 |

## test / tritan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 1, 'unresolved': 0}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 86.5 | 84.9 | 81.4 | 25 | clear/clear (86.5->84.9; palette [82.0, 85.7]) | clear | 3/3 | 0/0 |
| sign_orange / lamp_red | 35.1 | 23.9 | 22.4 | 32.3 | 25 | cue/cue (23.9->22.4; palette [24.9, 26.0]) | cue-assisted | 0/0 | 3/3 |
| sign_orange / lamp_green | 41.7 | 54.7 | 54.7 | 41.7 | 25 | clear/clear (54.7->54.7; palette [55.1, 55.1]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 63, 63] | [255, 0, 62] | [255, 39, 68] | [255, 78, 63] | 2.9 | 3/3 |
| lamp_green | [63, 255, 84] | [0, 253, 180] | [0, 253, 180] | [63, 255, 84] | 0.0 | 0/0 |
| sign_orange | [219, 162, 62] | [232, 152, 115] | [232, 152, 115] | [219, 162, 62] | 0.0 | 0/0 |
| car_blue | [83, 113, 211] | [50, 126, 180] | [50, 126, 180] | [83, 113, 211] | 0.0 | 0/0 |
| wall_grey | [169, 170, 171] | [169, 170, 170] | [135, 135, 136] | [135, 135, 136] | 11.1 | 0/0 |

## test / tritan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 84.7 | 79.7 | 76.5 | 85.4 | 25 | clear/clear (79.7->76.5; palette [75.7, 75.8]) | clear | 2/5 | 0/0 |
| sign_orange / lamp_red | 35.1 | 19.3 | 21.1 | 34.7 | 25 | cue/cue (19.3->21.1; palette [24.9, 26.0]) | cue-assisted | 0/0 | 2/5 |
| sign_orange / lamp_green | 41.7 | 59.7 | 59.7 | 41.7 | 25 | clear/clear (59.7->59.7; palette [59.2, 59.2]) | clear | 0/0 | 0/0 |

## test / tritan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## test / tritan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 9, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 0, 'unresolved': 1}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 78.1 | 78.1 | 85.5 | 25 | clear/clear (78.1->78.1; palette [80.5, 80.5]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 32.6 | 27.5 | 27.5 | 32.6 | 25 | clear/clear (27.5->27.5; palette [33.4, 33.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 42.3 | 42.3 | 43.8 | 25 | clear/clear (42.3->42.3; palette [40.4, 40.4]) | clear | 0/0 | 0/0 |

## test / tritan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 1, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 83.2 | 83.2 | 85.5 | 25 | clear/clear (83.2->83.2; palette [84.4, 84.4]) | clear | 0/0 | 0/0 |
| sign_orange / lamp_red | 32.6 | 25.0 | 25.0 | 32.6 | 25 | cue/cue (25.0->25.0; palette [30.4, 30.4]) | cue-assisted | 0/0 | 0/0 |
| sign_orange / lamp_green | 43.8 | 48.1 | 48.1 | 43.8 | 25 | clear/clear (48.1->48.1; palette [47.2, 47.2]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [255, 48, 57] | [255, 48, 57] | [255, 53, 52] | 0.0 | 0/0 |
| lamp_green | [54, 255, 72] | [70, 251, 148] | [70, 251, 148] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [203, 142, 89] | [203, 142, 89] | [200, 145, 52] | 0.0 | 0/0 |
| car_blue | [74, 100, 186] | [64, 107, 170] | [64, 107, 170] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [154, 152, 151] | [124, 122, 121] | [124, 122, 121] | 10.7 | 0/0 |

## test / tritan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 85.5 | 85.7 | 82.3 | 25 | clear/clear (85.5->85.7; palette [82.0, 85.7]) | clear | 2/2 | 0/0 |
| sign_orange / lamp_red | 32.6 | 20.3 | 20.3 | 30.3 | 25 | cue/cue (20.3->20.3; palette [24.9, 26.0]) | cue-assisted | 0/0 | 2/2 |
| sign_orange / lamp_green | 43.8 | 56.1 | 56.1 | 43.8 | 25 | clear/clear (56.1->56.1; palette [55.1, 55.1]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| lamp_red | [255, 53, 52] | [255, 0, 51] | [255, 24, 62] | [255, 72, 56] | 2.7 | 2/2 |
| lamp_green | [54, 255, 72] | [0, 253, 178] | [0, 253, 178] | [54, 255, 72] | 0.0 | 0/0 |
| sign_orange | [200, 145, 52] | [212, 136, 102] | [212, 136, 102] | [200, 145, 52] | 0.0 | 0/0 |
| car_blue | [74, 100, 186] | [46, 112, 159] | [46, 112, 159] | [74, 100, 186] | 0.0 | 0/0 |
| wall_grey | [154, 152, 151] | [155, 152, 151] | [123, 120, 120] | [122, 121, 120] | 11.3 | 0/0 |

## test / tritan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 8, 'robust': 0, 'model-dependent': 0, 'unchecked': 0, 'cue': 1, 'unresolved': 1}; objects read 5, recoloured 2, key rows 10, cues 3

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| lamp_red / lamp_green | 85.5 | 78.8 | 76.0 | 85.7 | 25 | clear/clear (78.8->76.0; palette [75.7, 75.8]) | clear | 2/5 | 0/0 |
| sign_orange / lamp_red | 32.6 | 16.8 | 19.0 | 31.8 | 25 | cue/cue (16.8->19.0; palette [24.9, 26.0]) | cue-assisted | 0/0 | 2/5 |
| sign_orange / lamp_green | 43.8 | 60.5 | 60.5 | 43.8 | 25 | clear/clear (60.5->60.5; palette [59.2, 59.2]) | clear | 0/0 | 0/0 |

## city_street / deutan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / deutan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 144, 'robust': 0, 'model-dependent': 0, 'unchecked': 8, 'cue': 6, 'unresolved': 6}; objects read 56, recoloured 9, key rows 164, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 48.9 | 48.9 | 58.6 | 25 | clear/clear (48.9->48.9; palette [47.7, 47.7]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 39.8 | 39.8 | 40.8 | 25 | clear/clear (39.8->39.8; palette [33.0, 33.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 14.2 | 14.2 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 41.8 | 41.8 | 43.2 | 25 | clear/clear (41.8->41.8; palette [44.8, 44.8]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.8 | 30.8 | 30.7 | 24.901056441120758 | clear/clear (30.8->30.8; palette [24.9, 24.9]) | clear | 0/0 | 0/0 |

## city_street / deutan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 135, 'robust': 0, 'model-dependent': 0, 'unchecked': 14, 'cue': 5, 'unresolved': 1}; objects read 56, recoloured 6, key rows 155, cues 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 46.4 | 46.4 | 58.6 | 25 | clear/clear (46.4->46.4; palette [42.1, 42.1]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 39.6 | 39.6 | 40.8 | 25 | clear/clear (39.6->39.6; palette [31.5, 31.5]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 10.4 | 10.4 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 41.4 | 41.4 | 43.2 | 25 | clear/clear (41.4->41.4; palette [44.4, 44.4]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.8 | 30.8 | 30.7 | 24.901056441120758 | clear/clear (30.8->30.8; palette [25.0, 25.0]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [199, 130, 50] | [199, 130, 50] | [255, 63, 57] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [17, 44, 32] | [34, 40, 33] | [34, 40, 33] | [17, 44, 32] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [56, 48, 30] | [56, 48, 30] | [62, 44, 30] | 0.0 | 0/0 |
| car_2_body | [184, 185, 188] | [184, 185, 187] | [184, 185, 187] | [184, 185, 188] | 0.0 | 0/0 |
| ground_plane | [58, 88, 56] | [78, 83, 58] | [78, 83, 58] | [58, 88, 56] | 0.0 | 0/0 |
| building_3_body | [91, 99, 111] | [92, 98, 111] | [92, 98, 111] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [181, 191, 214] | [181, 191, 214] | [179, 192, 214] | 0.0 | 0/0 |

## city_street / deutan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 128, 'robust': 0, 'model-dependent': 0, 'unchecked': 14, 'cue': 2, 'unresolved': 4}; objects read 56, recoloured 6, key rows 148, cues 8

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 45.8 | 45.8 | 58.6 | 25 | clear/clear (45.8->45.8; palette [40.0, 40.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 40.1 | 40.1 | 40.8 | 25 | clear/clear (40.1->40.1; palette [31.2, 31.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 8.4 | 8.4 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 41.2 | 21.4 | 25.2 | 25 | clear/clear (41.2->21.4; palette [44.2, 25.2]) | clear | 0/0 | 6/5 |
| car_2_body / building_3_body | 30.7 | 30.9 | 30.9 | 30.7 | 24.901056441120758 | clear/clear (30.9->30.9; palette [25.0, 25.0]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [185, 141, 49] | [185, 141, 49] | [255, 63, 57] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [17, 44, 32] | [36, 39, 33] | [36, 39, 33] | [17, 44, 32] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [55, 49, 30] | [55, 49, 30] | [62, 44, 30] | 0.0 | 0/0 |
| car_2_body | [184, 185, 188] | [184, 185, 187] | [184, 185, 187] | [184, 185, 188] | 0.0 | 0/0 |
| ground_plane | [58, 88, 56] | [82, 81, 58] | [140, 138, 105] | [115, 146, 103] | 22.0 | 6/5 |
| building_3_body | [91, 99, 111] | [92, 97, 111] | [92, 97, 111] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [182, 190, 214] | [182, 190, 214] | [179, 192, 214] | 0.0 | 0/0 |

## city_street / deutan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 122, 'robust': 5, 'model-dependent': 0, 'unchecked': 0, 'cue': 8, 'unresolved': 8}; objects read 56, recoloured 6, key rows 143, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 47.0 | 47.7 | 58.5 | 25 | clear/clear (47.0->47.7; palette [40.7, 41.7]) | clear | 0/0 | 1/2 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 41.5 | 41.5 | 40.8 | 25 | clear/clear (41.5->41.5; palette [32.3, 32.3]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 8.1 | 8.8 | 23.8 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 1/2 |
| car_2_body / ground_plane | 43.2 | 41.1 | 41.1 | 43.2 | 25 | clear/clear (41.1->41.1; palette [44.2, 44.2]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 31.0 | 31.0 | 30.7 | 24.901056441120758 | clear/clear (31.0->31.0; palette [25.1, 25.1]) | clear | 0/0 | 0/0 |

## city_street / deutan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / deutan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 146, 'robust': 0, 'model-dependent': 0, 'unchecked': 5, 'cue': 8, 'unresolved': 7}; objects read 56, recoloured 14, key rows 166, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 51.7 | 51.7 | 61.7 | 25 | clear/clear (51.7->51.7; palette [47.7, 47.7]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 42.7 | 42.7 | 44.2 | 25 | clear/clear (42.7->42.7; palette [33.0, 33.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 14.8 | 14.8 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 30.4 | 30.4 | 32.6 | 25 | clear/clear (30.4->30.4; palette [44.8, 44.8]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.6 | 33.6 | 33.5 | 24.901056441120758 | clear/clear (33.6->33.6; palette [24.9, 24.9]) | clear | 0/0 | 0/0 |

## city_street / deutan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 140, 'robust': 0, 'model-dependent': 0, 'unchecked': 11, 'cue': 3, 'unresolved': 6}; objects read 56, recoloured 9, key rows 160, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 48.9 | 48.9 | 61.7 | 25 | clear/clear (48.9->48.9; palette [42.1, 42.1]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 42.3 | 42.3 | 44.2 | 25 | clear/clear (42.3->42.3; palette [31.5, 31.5]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 11.0 | 11.0 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.7 | 15.7 | 21.1 | 25 | clear/clear (29.7->15.7; palette [44.4, 26.4]) | clear | 0/0 | 1/2 |
| car_2_body / building_3_body | 33.5 | 33.7 | 33.7 | 33.5 | 24.901056441120758 | clear/clear (33.7->33.7; palette [25.0, 25.0]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [199, 129, 43] | [199, 129, 43] | [255, 60, 52] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [3, 29, 8] | [21, 25, 9] | [21, 25, 9] | [3, 29, 8] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [43, 33, 2] | [43, 33, 2] | [49, 29, 2] | 0.0 | 0/0 |
| car_2_body | [171, 169, 168] | [170, 169, 168] | [170, 169, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [99, 101, 65] | [151, 154, 115] | [129, 160, 114] | 20.3 | 1/2 |
| building_3_body | [80, 84, 94] | [80, 84, 94] | [80, 84, 94] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [224, 224, 226] | [224, 224, 226] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / deutan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 122, 'robust': 0, 'model-dependent': 0, 'unchecked': 7, 'cue': 6, 'unresolved': 8}; objects read 56, recoloured 8, key rows 143, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 48.2 | 48.7 | 58.7 | 25 | clear/clear (48.2->48.7; palette [40.0, 40.9]) | clear | 0/0 | 2/1 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 42.7 | 42.7 | 44.2 | 25 | clear/clear (42.7->42.7; palette [31.2, 31.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 8.7 | 9.9 | 22.1 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 2/1 |
| car_2_body / ground_plane | 32.6 | 29.4 | 26.4 | 30.0 | 25 | clear/clear (29.4->26.4; palette [44.2, 41.1]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.8 | 33.8 | 33.5 | 24.901056441120758 | clear/clear (33.8->33.8; palette [25.0, 25.0]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [185, 140, 42] | [185, 140, 42] | [255, 60, 52] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [3, 29, 8] | [24, 24, 9] | [23, 24, 14] | [9, 28, 14] | 3.3 | 2/1 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [42, 34, 2] | [42, 34, 2] | [49, 29, 2] | 0.0 | 0/0 |
| car_2_body | [171, 169, 168] | [170, 169, 168] | [170, 169, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [102, 100, 65] | [110, 107, 73] | [87, 114, 71] | 2.7 | 0/0 |
| building_3_body | [80, 84, 94] | [80, 84, 93] | [80, 84, 93] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [224, 224, 226] | [224, 224, 226] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / deutan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 119, 'robust': 12, 'model-dependent': 0, 'unchecked': 0, 'cue': 5, 'unresolved': 4}; objects read 56, recoloured 7, key rows 140, cues 8

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 49.3 | 49.3 | 61.7 | 25 | clear/clear (49.3->49.3; palette [40.7, 40.7]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 44.0 | 44.0 | 44.2 | 25 | clear/clear (44.0->44.0; palette [32.3, 32.3]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 8.0 | 8.0 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.2 | 29.2 | 32.6 | 25 | clear/clear (29.2->29.2; palette [44.2, 44.2]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.9 | 33.9 | 33.5 | 24.901056441120758 | clear/clear (33.9->33.9; palette [25.1, 25.1]) | clear | 0/0 | 0/0 |

## city_street / protan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / protan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 144, 'robust': 0, 'model-dependent': 0, 'unchecked': 7, 'cue': 7, 'unresolved': 6}; objects read 56, recoloured 12, key rows 164, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 46.4 | 46.4 | 58.6 | 25 | clear/clear (46.4->46.4; palette [46.8, 46.8]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 36.5 | 36.5 | 40.8 | 25 | clear/clear (36.5->36.5; palette [31.5, 31.5]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 14.4 | 14.4 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 41.6 | 41.6 | 43.2 | 25 | clear/clear (41.6->41.6; palette [44.7, 44.7]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.5 | 30.5 | 30.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

## city_street / protan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 146, 'robust': 0, 'model-dependent': 0, 'unchecked': 5, 'cue': 9, 'unresolved': 6}; objects read 56, recoloured 12, key rows 166, cues 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 40.2 | 40.2 | 58.6 | 25 | clear/clear (40.2->40.2; palette [37.2, 37.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 33.3 | 33.3 | 40.8 | 25 | clear/clear (33.3->33.3; palette [27.2, 27.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 9.8 | 9.8 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 41.1 | 18.6 | 23.0 | 25 | clear/clear (41.1->18.6; palette [44.3, 23.1]) | clear | 0/0 | 8/9 |
| car_2_body / building_3_body | 30.7 | 30.4 | 30.4 | 30.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [185, 104, 52] | [185, 104, 52] | [255, 63, 57] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [17, 44, 32] | [36, 41, 32] | [36, 41, 32] | [17, 44, 32] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [55, 46, 29] | [55, 46, 29] | [62, 44, 30] | 0.0 | 0/0 |
| car_2_body | [184, 185, 188] | [184, 185, 188] | [184, 185, 188] | [184, 185, 188] | 0.0 | 0/0 |
| ground_plane | [58, 88, 56] | [80, 84, 56] | [138, 145, 120] | [113, 150, 121] | 23.5 | 8/9 |
| building_3_body | [91, 99, 111] | [93, 99, 111] | [93, 99, 111] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [183, 193, 215] | [183, 193, 215] | [179, 192, 214] | 0.0 | 0/0 |

## city_street / protan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 133, 'robust': 0, 'model-dependent': 0, 'unchecked': 12, 'cue': 3, 'unresolved': 6}; objects read 56, recoloured 9, key rows 154, cues 8

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 34.7 | 39.9 | 59.7 | 25 | clear/clear (34.7->39.9; palette [29.0, 32.2]) | clear | 7/6 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 29.9 | 35.7 | 44.3 | 25 | colour/unchecked (29.9->35.7; palette [22.4, 26.0]) | clear | 0/0 | 7/6 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 6.4 | 6.4 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 40.7 | 40.7 | 43.2 | 25 | clear/clear (40.7->40.7; palette [44.0, 44.0]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.3 | 30.3 | 30.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [161, 108, 52] | [174, 129, 62] | [255, 102, 68] | 7.0 | 7/6 |
| traffic_light_1_lamp_green | [17, 44, 32] | [39, 41, 32] | [39, 41, 32] | [17, 44, 32] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [52, 46, 29] | [52, 46, 29] | [62, 44, 30] | 0.0 | 0/0 |
| car_2_body | [184, 185, 188] | [184, 185, 188] | [184, 185, 188] | [184, 185, 188] | 0.0 | 0/0 |
| ground_plane | [58, 88, 56] | [85, 84, 55] | [85, 84, 55] | [58, 88, 56] | 0.0 | 0/0 |
| building_3_body | [91, 99, 111] | [94, 99, 111] | [94, 99, 111] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [184, 193, 215] | [184, 193, 215] | [179, 192, 214] | 0.0 | 0/0 |

## city_street / protan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 139, 'robust': 10, 'model-dependent': 0, 'unchecked': 0, 'cue': 7, 'unresolved': 5}; objects read 56, recoloured 9, key rows 161, cues 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 27.7 | 27.7 | 58.6 | 25 | cue/cue (27.7->27.7; palette [20.0, 20.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 24.8 | 24.8 | 40.8 | 25 | cue/cue (24.8->24.8; palette [16.4, 16.4]) | cue-assisted | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 4.0 | 4.0 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 40.4 | 40.4 | 43.2 | 25 | clear/clear (40.4->40.4; palette [43.9, 43.9]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.2 | 30.2 | 30.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

## city_street / protan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / protan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 148, 'robust': 0, 'model-dependent': 0, 'unchecked': 4, 'cue': 7, 'unresolved': 9}; objects read 56, recoloured 14, key rows 168, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 49.4 | 49.4 | 61.7 | 25 | clear/clear (49.4->49.4; palette [46.8, 46.8]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 39.7 | 39.7 | 44.2 | 25 | clear/clear (39.7->39.7; palette [31.5, 31.5]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 15.1 | 15.1 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 30.4 | 30.4 | 32.6 | 25 | clear/clear (30.4->30.4; palette [44.7, 44.7]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.4 | 33.4 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

## city_street / protan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 144, 'robust': 0, 'model-dependent': 0, 'unchecked': 6, 'cue': 8, 'unresolved': 6}; objects read 56, recoloured 11, key rows 164, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 42.9 | 42.9 | 61.7 | 25 | clear/clear (42.9->42.9; palette [37.2, 37.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 36.3 | 36.3 | 44.2 | 25 | clear/clear (36.3->36.3; palette [27.2, 27.2]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 10.6 | 10.6 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.7 | 29.7 | 32.6 | 25 | clear/clear (29.7->29.7; palette [44.3, 44.3]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.3 | 33.3 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [185, 102, 45] | [185, 102, 45] | [255, 60, 52] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [3, 29, 8] | [23, 27, 7] | [23, 27, 7] | [3, 29, 8] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [41, 31, 1] | [41, 31, 1] | [49, 29, 2] | 0.0 | 0/0 |
| car_2_body | [171, 169, 168] | [170, 169, 168] | [170, 169, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [100, 102, 62] | [100, 102, 62] | [80, 107, 63] | 0.0 | 0/0 |
| building_3_body | [80, 84, 94] | [81, 84, 94] | [81, 84, 94] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [224, 224, 226] | [224, 224, 226] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / protan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 133, 'robust': 0, 'model-dependent': 0, 'unchecked': 10, 'cue': 5, 'unresolved': 7}; objects read 56, recoloured 11, key rows 155, cues 8

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 37.1 | 43.2 | 62.9 | 25 | clear/clear (37.1->43.2; palette [29.0, 32.2]) | clear | 7/7 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 32.7 | 39.4 | 47.9 | 25 | colour/unchecked (32.7->39.4; palette [22.4, 26.0]) | clear | 0/0 | 7/7 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 6.9 | 6.9 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.4 | 29.4 | 32.6 | 25 | clear/clear (29.4->29.4; palette [44.0, 44.0]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.2 | 33.2 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [160, 107, 46] | [175, 130, 59] | [255, 104, 65] | 7.9 | 7/7 |
| traffic_light_1_lamp_green | [3, 29, 8] | [26, 26, 7] | [26, 26, 7] | [3, 29, 8] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [39, 31, 0] | [39, 31, 0] | [49, 29, 2] | 0.0 | 0/0 |
| car_2_body | [171, 169, 168] | [170, 169, 168] | [170, 169, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [105, 101, 61] | [105, 101, 61] | [80, 107, 63] | 0.0 | 0/0 |
| building_3_body | [80, 84, 94] | [81, 85, 94] | [81, 85, 94] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [224, 224, 226] | [224, 224, 226] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / protan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 124, 'robust': 11, 'model-dependent': 0, 'unchecked': 0, 'cue': 5, 'unresolved': 7}; objects read 56, recoloured 9, key rows 147, cues 8

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 30.3 | 30.3 | 61.7 | 25 | cue/cue (30.3->30.3; palette [20.0, 20.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 27.7 | 27.7 | 44.2 | 25 | cue/cue (27.7->27.7; palette [16.4, 16.4]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 4.1 | 4.1 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.2 | 29.2 | 32.6 | 25 | clear/clear (29.2->29.2; palette [43.9, 43.9]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.0 | 33.0 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

## city_street / tritan 0.0 / MODE=shipped (realistic=True, originalGeometry=False); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / tritan 0.3 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 148, 'robust': 0, 'model-dependent': 0, 'unchecked': 8, 'cue': 4, 'unresolved': 8}; objects read 56, recoloured 21, key rows 168, cues 9

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 55.4 | 55.9 | 59.4 | 25 | clear/clear (55.4->55.9; palette [59.8, 60.2]) | clear | 0/0 | 8/9 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 40.0 | 44.5 | 45.1 | 25 | clear/clear (40.0->42.4; palette [34.4, 38.0]) | clear | 23/22 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 21.9 | 19.0 | 21.8 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 23/22 | 8/9 |
| car_2_body / ground_plane | 43.2 | 42.1 | 21.4 | 23.4 | 25 | clear/clear (42.1->21.4; palette [44.8, 24.3]) | clear | 0/0 | 8/8 |
| car_2_body / building_3_body | 30.7 | 30.5 | 30.5 | 30.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

## city_street / tritan 0.5 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 137, 'robust': 0, 'model-dependent': 0, 'unchecked': 10, 'cue': 5, 'unresolved': 5}; objects read 56, recoloured 26, key rows 157, cues 11

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 57.6 | 56.8 | 57.5 | 25 | clear/clear (57.6->56.8; palette [62.8, 63.8]) | clear | 0/0 | 7/7 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 39.9 | 46.4 | 46.9 | 25 | clear/clear (39.9->46.4; palette [33.5, 42.8]) | clear | 50/53 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 25.2 | 17.1 | 17.8 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 50/53 | 7/7 |
| car_2_body / ground_plane | 43.2 | 42.0 | 44.1 | 45.3 | 25 | clear/clear (42.0->44.1; palette [44.7, 46.9]) | clear | 1/1 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.5 | 32.9 | 33.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 1/1 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [255, 59, 63] | [255, 59, 63] | [255, 63, 57] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [17, 44, 32] | [17, 44, 35] | [14, 36, 31] | [14, 37, 29] | 3.2 | 7/7 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [63, 44, 34] | [34, 28, 29] | [34, 28, 29] | 11.3 | 50/53 |
| car_2_body | [184, 185, 188] | [184, 185, 187] | [194, 195, 197] | [194, 195, 198] | 2.6 | 1/1 |
| ground_plane | [58, 88, 56] | [59, 87, 66] | [59, 87, 66] | [58, 88, 56] | 0.0 | 0/0 |
| building_3_body | [91, 99, 111] | [90, 99, 108] | [90, 99, 108] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [177, 194, 209] | [192, 210, 229] | [194, 208, 235] | 4.3 | 3/3 |

## city_street / tritan 0.7 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 147, 'robust': 0, 'model-dependent': 0, 'unchecked': 5, 'cue': 6, 'unresolved': 9}; objects read 56, recoloured 27, key rows 167, cues 11

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 58.6 | 58.8 | 59.3 | 25 | clear/clear (58.6->58.8; palette [63.5, 64.3]) | clear | 0/0 | 7/7 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 37.0 | 35.2 | 40.7 | 25 | clear/clear (37.0->36.6; palette [29.8, 29.2]) | clear | 33/30 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 30.1 | 23.5 | 18.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 33/30 | 7/7 |
| car_2_body / ground_plane | 43.2 | 41.9 | 41.0 | 42.4 | 25 | clear/clear (41.9->41.0; palette [44.5, 43.4]) | clear | 58/59 | 0/0 |
| car_2_body / building_3_body | 30.7 | 30.6 | 30.4 | 30.8 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 58/59 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 63, 57] | [255, 0, 58] | [255, 0, 58] | [255, 63, 57] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [17, 44, 32] | [8, 44, 37] | [11, 44, 36] | [18, 44, 29] | 1.7 | 7/7 |
| traffic_light_1_lamp_amber | [62, 44, 30] | [66, 42, 36] | [83, 71, 60] | [80, 73, 49] | 12.3 | 33/30 |
| car_2_body | [184, 185, 188] | [183, 185, 186] | [178, 187, 187] | [180, 186, 188] | 3.0 | 58/59 |
| ground_plane | [58, 88, 56] | [54, 88, 71] | [54, 88, 71] | [58, 88, 56] | 0.0 | 0/0 |
| building_3_body | [91, 99, 111] | [88, 100, 106] | [88, 100, 106] | [91, 99, 111] | 0.0 | 0/0 |
| crossing_stripe_1 | [179, 192, 214] | [174, 195, 206] | [167, 197, 207] | [174, 194, 215] | 3.1 | 12/12 |

## city_street / tritan 1.0 / MODE=shipped (realistic=True, originalGeometry=False); counts {'clear': 150, 'robust': 5, 'model-dependent': 2, 'unchecked': 0, 'cue': 2, 'unresolved': 11}; objects read 56, recoloured 31, key rows 170, cues 11

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 58.6 | 57.3 | 57.3 | 58.6 | 25 | clear/clear (57.3->57.3; palette [60.0, 60.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 40.8 | 36.7 | 36.7 | 40.8 | 25 | clear/clear (36.7->36.7; palette [29.1, 29.1]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 24.0 | 31.8 | 31.8 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 43.2 | 40.9 | 36.8 | 37.2 | 25 | clear/clear (40.9->37.6; palette [43.2, 39.9]) | clear | 38/38 | 47/43 |
| car_2_body / building_3_body | 30.7 | 30.7 | 30.4 | 30.7 | 24.901056441120758 | clear/clear (30.7->30.4; palette [25.0, 24.7]) | clear | 38/38 | 0/0 |

## city_street / tritan 0.0 / MODE=measurement (realistic=False, originalGeometry=True); counts None; objects read 0, recoloured 0, key rows 0, cues 0

severity 0: no solve, pairs not computed; see violations for A=B=C=D

## city_street / tritan 0.3 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 143, 'robust': 0, 'model-dependent': 0, 'unchecked': 7, 'cue': 6, 'unresolved': 7}; objects read 56, recoloured 20, key rows 163, cues 11

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 58.4 | 58.4 | 61.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 43.2 | 46.2 | 48.4 | 25 | clear/clear (43.2->46.2; palette [34.4, 39.4]) | clear | 25/23 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 22.5 | 15.1 | 15.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 25/23 | 0/0 |
| car_2_body / ground_plane | 32.6 | 31.1 | 19.7 | 22.0 | 25 | clear/clear (31.1->19.7; palette [44.8, 29.4]) | clear | 0/3 | 1/2 |
| car_2_body / building_3_body | 33.5 | 33.4 | 34.9 | 35.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/3 | 0/0 |

## city_street / tritan 0.5 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 138, 'robust': 0, 'model-dependent': 0, 'unchecked': 5, 'cue': 6, 'unresolved': 9}; objects read 56, recoloured 14, key rows 158, cues 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 60.3 | 60.3 | 61.7 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 42.9 | 40.0 | 41.7 | 25 | clear/clear (42.9->40.0; palette [33.5, 28.6]) | clear | 1/3 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 25.8 | 26.1 | 24.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 1/3 | 0/0 |
| car_2_body / ground_plane | 32.6 | 31.1 | 24.7 | 25.1 | 25 | clear/clear (31.1->24.7; palette [44.7, 29.1]) | clear | 0/0 | 20/21 |
| car_2_body / building_3_body | 33.5 | 33.3 | 33.3 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [255, 56, 59] | [255, 56, 59] | [255, 60, 52] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [3, 29, 8] | [4, 29, 15] | [4, 29, 15] | [3, 29, 8] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [50, 28, 12] | [64, 41, 26] | [63, 42, 16] | 4.2 | 1/3 |
| car_2_body | [171, 169, 168] | [171, 169, 168] | [171, 169, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [81, 105, 77] | [93, 180, 141] | [91, 181, 125] | 26.0 | 20/21 |
| building_3_body | [80, 84, 94] | [79, 85, 91] | [79, 85, 91] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [223, 225, 225] | [223, 225, 225] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / tritan 0.7 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 139, 'robust': 0, 'model-dependent': 0, 'unchecked': 3, 'cue': 5, 'unresolved': 12}; objects read 56, recoloured 17, key rows 159, cues 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 60.1 | 60.1 | 61.7 | 25 | clear/clear (60.1->60.1; palette [63.5, 63.5]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 39.9 | 39.9 | 44.2 | 25 | clear/clear (39.9->39.9; palette [29.8, 29.8]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 30.1 | 30.1 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 31.2 | 31.2 | 32.6 | 25 | clear/clear (31.2->31.2; palette [44.5, 44.5]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.4 | 33.4 | 33.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red | [255, 60, 52] | [255, 0, 54] | [255, 0, 54] | [255, 60, 52] | 0.0 | 0/0 |
| traffic_light_1_lamp_green | [3, 29, 8] | [0, 29, 19] | [0, 29, 19] | [3, 29, 8] | 0.0 | 0/0 |
| traffic_light_1_lamp_amber | [49, 29, 2] | [53, 26, 16] | [53, 26, 16] | [49, 29, 2] | 0.0 | 0/0 |
| car_2_body | [171, 169, 168] | [171, 168, 168] | [171, 168, 168] | [171, 169, 168] | 0.0 | 0/0 |
| ground_plane | [80, 107, 63] | [77, 105, 84] | [77, 105, 84] | [80, 107, 63] | 0.0 | 0/0 |
| building_3_body | [80, 84, 94] | [78, 85, 90] | [78, 85, 90] | [80, 84, 94] | 0.0 | 0/0 |
| crossing_stripe_1 | [223, 224, 226] | [223, 225, 225] | [223, 225, 225] | [223, 224, 226] | 0.0 | 0/0 |

## city_street / tritan 1.0 / MODE=measurement (realistic=False, originalGeometry=True); counts {'clear': 142, 'robust': 6, 'model-dependent': 0, 'unchecked': 0, 'cue': 2, 'unresolved': 12}; objects read 56, recoloured 9, key rows 162, cues 11

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| pedestrian_signal_1_lamp_red / traffic_light_1_lamp_green | 61.7 | 58.0 | 58.0 | 61.7 | 25 | clear/clear (58.0->58.0; palette [60.0, 60.0]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / pedestrian_signal_1_lamp_red | 44.2 | 39.4 | 39.4 | 44.2 | 25 | clear/clear (39.4->39.4; palette [29.1, 29.1]) | clear | 0/0 | 0/0 |
| traffic_light_1_lamp_amber / traffic_light_1_lamp_green | 23.9 | 31.8 | 31.8 | 23.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| car_2_body / ground_plane | 32.6 | 29.5 | 29.5 | 32.6 | 25 | clear/clear (29.5->29.5; palette [43.2, 43.2]) | clear | 0/0 | 0/0 |
| car_2_body / building_3_body | 33.5 | 33.6 | 33.6 | 33.5 | 24.901056441120758 | clear/clear (33.6->33.6; palette [25.0, 25.0]) | clear | 0/0 | 0/0 |
