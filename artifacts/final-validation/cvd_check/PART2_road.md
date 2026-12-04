# Part 2: Road stand-in, deutan 0.70 (colour-science dE00). Scopes: `Top + medium` (prefs correct=medium) and `Whole scene` (correct=whole)
Road surface itself is not read back (no road object in the rendered set); `veh2 / cw_s` (car body vs painted crosswalk on the road) stands in for car body vs road. Pedestrian: bystander4 is the red one (A=136,46,49); orange cylinder = cone_0; orange pedestrians ped1/ped3. Lamps: sig_E_red / sig_E_green / sig_E_amber (the only lamps in view). `not a key pair`: the solver builds pairs between colour clusters, skips pairs whose original dE00 < 10 or whose members are not adjacent on screen, keeps one representative member pair per cluster pair and at most 20 non-lamp key pairs (viewer/src/live/paletteCorrectorV2.ts:83-96,111), so a named object pair can be absent from the app's table even though its dE is low.

## MODE=shipped / scope=medium: counts {'clear': 34, 'robust': 0, 'model-dependent': 0, 'unchecked': 1, 'cue': 21, 'unresolved': 0}; objects read 28, recoloured 2

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| bystander4 / cone_0 | 15.1 | 11.0 | 11.0 | 15.1 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| bystander4 / ped3 | 19.1 | 10.4 | 10.4 | 19.1 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| sig_E_red / sig_E_green | 61.3 | 37.0 | 49.5 | 56.3 | 25 | clear/clear (37.0->49.5; palette [25.4, 46.2]) | clear | 0/0 | 8/8 |
| veh2 / cw_s | 4.5 | 4.0 | 4.0 | 4.5 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| sig_E_amber / sig_E_red | 40.3 | 28.9 | 28.9 | 40.3 | 25 | cue/cue (28.9->28.9; palette [11.4, 11.4]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| sig_E_red | [255, 58, 52] | [184, 139, 42] | [184, 139, 42] | [255, 58, 52] | 0.0 | 0/0 |
| sig_E_green | [26, 80, 56] | [67, 71, 57] | [22, 24, 22] | [11, 27, 21] | 18.8 | 8/8 |
| cone_0 | [154, 67, 24] | [120, 95, 20] | [120, 95, 20] | [154, 67, 24] | 0.0 | 0/0 |
| bystander4 | [136, 46, 49] | [99, 78, 46] | [99, 78, 46] | [136, 46, 49] | 0.0 | 0/0 |
| ped3 | [140, 82, 35] | [118, 98, 35] | [118, 98, 35] | [140, 82, 35] | 0.0 | 0/0 |
| veh2 | [147, 159, 168] | [152, 157, 168] | [152, 157, 168] | [147, 159, 168] | 0.0 | 0/0 |
| cw_s | [150, 164, 182] | [154, 162, 182] | [154, 162, 182] | [150, 164, 182] | 0.0 | 0/0 |
| sig_E_amber | [92, 76, 31] | [89, 79, 32] | [89, 79, 32] | [92, 76, 31] | 0.0 | 0/0 |

### Unresolved / cue-assisted key pairs and inferred stopping constraint (inference from outputs + code; no solver trace available from the viewer)

| pair | app outcome | target | dE B -> C (indep.) | inferred constraint (member by member) |
|---|---|---|---|---|
| veh6 / sig_E_amber | cue/cue | 13.645663241170114 | 10.0 -> 12.9 | veh6: moved 3.4 dE00 from original; sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh6 / veh2_ind | cue/cue | 14.763742270610326 | 10.6 -> 13.6 | veh6: moved 3.4 dE00 from original; veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh2_ind / veh0 | cue/cue | 17.82788261424573 | 7.8 -> 7.8 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |
| sig_E_amber / veh0 | cue/cue | 19.916898274279916 | 9.6 -> 9.6 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |
| veh6 / sig_E_green | cue/cue | 25 | 8.8 -> 21.1 | veh6: moved 3.4 dE00 from original; sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 7.9 |
| veh0 / sig_E_red | cue/cue | 19.65597770408053 | 18.4 -> 18.4 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh2_ind / sig_E_red | cue/cue | 25 | 27.1 -> 27.1 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_amber / sig_E_red | cue/cue | 25 | 28.9 -> 28.9 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh6 / sig_E_red | cue/cue | 23.300632495033245 | 29.9 -> 31.4 | veh6: moved 3.4 dE00 from original; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_green / bystander1 | cue/cue | 25 | 8.0 -> 17.4 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 7.9; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_amber / bystander1 | cue/cue | 15.514314134174336 | 7.8 -> 7.8 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh2_ind / bystander1 | cue/cue | 17.516176695810813 | 9.5 -> 9.5 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_red / bystander1 | cue/cue | 25 | 34.4 -> 34.4 | sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh0 / bystander1 | cue/cue | 24.031321695719807 | 16.2 -> 16.2 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh6 / bystander4 | cue/cue | 19.657423625638312 | 8.0 -> 10.3 | veh6: moved 3.4 dE00 from original; bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_amber / bystander4 | cue/cue | 25 | 7.3 -> 7.3 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh2_ind / bystander4 | cue/cue | 25 | 7.7 -> 7.7 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_red / bystander4 | cue/cue | 12 | 28.4 -> 28.4 | sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0; bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh0 / bystander4 | cue/cue | 24.743085455595985 | 11.2 -> 11.2 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_green / bystander4 | cue/cue | 25 | 14.6 -> 24.1 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 7.9; bystander4: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_red / ped1 | cue/cue | 19.222154362675916 | 20.6 -> 20.6 | sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0; ped1: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |

## MODE=shipped / scope=whole: counts {'clear': 34, 'robust': 0, 'model-dependent': 0, 'unchecked': 4, 'cue': 18, 'unresolved': 0}; objects read 28, recoloured 10

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| bystander4 / cone_0 | 15.1 | 11.0 | 16.1 | 20.2 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 10/13 | 0/0 |
| bystander4 / ped3 | 19.1 | 10.4 | 15.2 | 23.4 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 10/13 | 0/0 |
| sig_E_red / sig_E_green | 61.3 | 37.0 | 48.7 | 57.5 | 25 | clear/clear (37.0->48.7; palette [25.4, 44.8]) | clear | 0/0 | 6/6 |
| veh2 / cw_s | 4.5 | 4.0 | 3.9 | 4.4 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 11/12 | 4/5 |
| sig_E_amber / sig_E_red | 40.3 | 28.9 | 28.9 | 40.3 | 25 | cue/cue (28.9->28.9; palette [11.4, 11.4]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| sig_E_red | [255, 58, 52] | [184, 139, 42] | [184, 139, 42] | [255, 58, 52] | 0.0 | 0/0 |
| sig_E_green | [26, 80, 56] | [67, 71, 57] | [25, 27, 23] | [11, 31, 23] | 17.0 | 6/6 |
| cone_0 | [154, 67, 24] | [120, 95, 20] | [120, 95, 20] | [154, 67, 24] | 0.0 | 0/0 |
| bystander4 | [136, 46, 49] | [99, 78, 46] | [98, 80, 65] | [134, 51, 67] | 6.0 | 10/13 |
| ped3 | [140, 82, 35] | [118, 98, 35] | [118, 98, 35] | [140, 82, 35] | 0.0 | 0/0 |
| veh2 | [147, 159, 168] | [152, 157, 168] | [150, 157, 173] | [145, 159, 174] | 2.7 | 11/12 |
| cw_s | [150, 164, 182] | [154, 162, 182] | [151, 162, 188] | [148, 164, 188] | 2.5 | 4/5 |
| sig_E_amber | [92, 76, 31] | [89, 79, 32] | [89, 79, 32] | [92, 76, 31] | 0.0 | 0/0 |

### Unresolved / cue-assisted key pairs and inferred stopping constraint (inference from outputs + code; no solver trace available from the viewer)

| pair | app outcome | target | dE B -> C (indep.) | inferred constraint (member by member) |
|---|---|---|---|---|
| veh6 / sig_E_amber | cue/cue | 13.645663241170114 | 10.0 -> 15.4 | veh6: moved 6.0 dE00 from original; sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh6 / veh2_ind | cue/cue | 14.763742270610326 | 10.6 -> 16.1 | veh6: moved 6.0 dE00 from original; veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh2_ind / veh0 | cue/cue | 17.82788261424573 | 7.8 -> 7.8 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |
| sig_E_amber / veh0 | cue/cue | 19.916898274279916 | 9.6 -> 9.6 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |
| veh6 / sig_E_green | cue/cue | 25 | 8.8 -> 20.0 | veh6: moved 6.0 dE00 from original; sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 5.6 |
| veh0 / sig_E_red | cue/cue | 19.65597770408053 | 18.4 -> 18.4 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh2_ind / sig_E_red | cue/cue | 25 | 27.1 -> 27.1 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_amber / sig_E_red | cue/cue | 25 | 28.9 -> 28.9 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh6 / sig_E_red | cue/cue | 23.300632495033245 | 29.9 -> 32.7 | veh6: moved 6.0 dE00 from original; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_green / bystander1 | cue/cue | 25 | 8.0 -> 15.6 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 5.6; bystander1: moved 12.0 dE00 from original |
| sig_E_red / bystander1 | cue/cue | 25 | 34.4 -> 37.5 | sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0; bystander1: moved 12.0 dE00 from original |
| veh0 / bystander1 | cue/cue | 24.031321695719807 | 16.2 -> 22.7 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); bystander1: moved 12.0 dE00 from original |
| veh6 / bystander4 | cue/cue | 19.657423625638312 | 8.0 -> 7.7 | veh6: moved 6.0 dE00 from original; bystander4: moved 6.0 dE00 from original |
| sig_E_amber / bystander4 | cue/cue | 25 | 7.3 -> 12.7 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander4: moved 6.0 dE00 from original |
| veh2_ind / bystander4 | cue/cue | 25 | 7.7 -> 13.3 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander4: moved 6.0 dE00 from original |
| veh0 / bystander4 | cue/cue | 24.743085455595985 | 11.2 -> 15.7 | veh0: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output); bystander4: moved 6.0 dE00 from original |
| sig_E_green / bystander4 | cue/cue | 25 | 14.6 -> 21.8 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 5.6; bystander4: moved 6.0 dE00 from original |
| sig_E_red / ped1 | cue/cue | 19.222154362675916 | 20.6 -> 20.6 | sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0; ped1: unchanged (held, or no admissible colour; visible-set/scope cannot be separated from raw output) |

## MODE=measurement / scope=medium: counts {'clear': 74, 'robust': 0, 'model-dependent': 0, 'unchecked': 2, 'cue': 19, 'unresolved': 1}; objects read 37, recoloured 4

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| bystander4 / cone_0 | 13.0 | 7.1 | 7.1 | 13.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| bystander4 / ped3 | 17.0 | 6.6 | 6.6 | 17.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| sig_E_red / sig_E_green | 61.8 | 40.9 | 44.6 | 59.6 | 25 | clear/clear (40.9->44.6; palette [25.4, 32.6]) | clear | 0/0 | 1/1 |
| veh2 / cw_s | 7.9 | 7.8 | 7.8 | 7.9 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| sig_E_amber / sig_E_red | 42.5 | 33.9 | 33.9 | 42.5 | 25 | cue/cue (33.9->33.9; palette [11.4, 11.4]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| sig_E_red | [255, 52, 44] | [184, 138, 32] | [184, 138, 32] | [255, 52, 44] | 0.0 | 0/0 |
| sig_E_green | [14, 62, 39] | [51, 54, 41] | [38, 40, 31] | [15, 46, 30] | 5.7 | 1/1 |
| cone_0 | [130, 53, 12] | [100, 78, 8] | [100, 78, 8] | [130, 53, 12] | 0.0 | 0/0 |
| bystander4 | [156, 51, 50] | [114, 89, 47] | [114, 89, 47] | [156, 51, 50] | 0.0 | 0/0 |
| ped3 | [143, 81, 32] | [118, 98, 32] | [118, 98, 32] | [143, 81, 32] | 0.0 | 0/0 |
| veh2 | [194, 193, 188] | [194, 193, 188] | [194, 193, 188] | [194, 193, 188] | 0.0 | 0/0 |
| cw_s | [225, 226, 223] | [226, 226, 223] | [226, 226, 223] | [225, 226, 223] | 0.0 | 0/0 |
| sig_E_amber | [74, 58, 16] | [70, 61, 17] | [70, 61, 17] | [74, 58, 16] | 0.0 | 0/0 |

### Unresolved / cue-assisted key pairs and inferred stopping constraint (inference from outputs + code; no solver trace available from the viewer)

| pair | app outcome | target | dE B -> C (indep.) | inferred constraint (member by member) |
|---|---|---|---|---|
| veh6 / veh2_ind | cue/cue | 14.763742270610326 | 12.2 -> 11.2 | veh6: moved 21.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh6 / sig_N_red | cue/cue | 20.74989568845242 | 9.2 -> 18.6 | veh6: moved 21.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_N_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 12.8 |
| veh2_ind / veh5 | cue/cue | 14.763742270610326 | 6.3 -> 6.3 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh5: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_N_red / veh5 | cue/cue | 20.74989568845242 | 9.7 -> 14.5 | sig_N_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 12.8; veh5: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh5 / sig_E_amber | cue/cue | 13.645663241170114 | 4.9 -> 4.9 | veh5: unchanged here but recoloured under the other scope => scope (tier hold); sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh6 / sig_E_amber | cue/cue | 13.645663241170114 | 13.6 -> 9.7 | veh6: moved 21.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh2_ind / veh0 | cue/cue | 17.82788261424573 | 29.0 -> 29.0 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_amber / veh0 | cue/cue | 19.916898274279916 | 30.4 -> 30.4 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; veh0: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh5 / sig_E_green | cue/cue | 25 | 9.0 -> 11.0 | veh5: unchanged here but recoloured under the other scope => scope (tier hold); sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.6 |
| veh6 / sig_E_green | cue/cue | 25 | 20.9 -> 8.5 | veh6: moved 21.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.6 |
| veh0 / sig_E_red | cue/cue | 19.65597770408053 | 5.4 -> 5.4 | veh0: unchanged here but recoloured under the other scope => scope (tier hold); sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh2_ind / sig_E_red | cue/cue | 25 | 32.5 -> 32.5 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_amber / sig_E_red | cue/cue | 25 | 33.9 -> 33.9 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh5 / sig_E_red | cue/cue | 23.300632495033245 | 36.8 -> 36.8 | veh5: unchanged here but recoloured under the other scope => scope (tier hold); sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| cw_s / sig_N_green | unresolved/unresolved | 25 | 14.5 -> 12.0 | cw_s: unchanged here but recoloured under the other scope => scope (tier hold); sig_N_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 4.3 |
| veh2 / sig_N_green | cue/cue | 25 | 15.3 -> 13.4 | veh2: unchanged here but recoloured under the other scope => scope (tier hold); sig_N_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 4.3 |
| sig_N_red / bystander1 | cue/cue | 18.933118951609586 | 5.3 -> 9.7 | sig_N_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 12.8; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_green / bystander1 | cue/cue | 25 | 16.0 -> 19.9 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.6; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| sig_E_amber / bystander1 | cue/cue | 15.514314134174336 | 9.8 -> 9.8 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |
| veh2_ind / bystander1 | cue/cue | 17.516176695810813 | 8.8 -> 8.8 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: unchanged here but recoloured under the other scope => scope (tier hold) |

## MODE=measurement / scope=whole: counts {'clear': 74, 'robust': 0, 'model-dependent': 0, 'unchecked': 10, 'cue': 12, 'unresolved': 0}; objects read 37, recoloured 12

| pair a / b | dE A | dE B | dE C | dE D | target | app outcome (rendered before->after, repo code; palette before->after) | independent class | hue shift a (Oklab/CIELCh deg) | hue shift b |
|---|---|---|---|---|---|---|---|---|---|---|
| bystander4 / cone_0 | 13.0 | 7.1 | 7.1 | 13.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| bystander4 / ped3 | 17.0 | 6.6 | 6.6 | 17.0 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 0/0 | 0/0 |
| sig_E_red / sig_E_green | 61.8 | 40.9 | 41.0 | 61.2 | 25 | clear/clear (40.9->41.0; palette [25.4, 26.0]) | clear | 0/0 | 8/8 |
| veh2 / cw_s | 7.9 | 7.8 | 8.0 | 8.1 | 12* | not a key pair (-->-; palette None) | not a key pair (visible-set/priority filter) | 174/177 | 140/149 |
| sig_E_amber / sig_E_red | 42.5 | 33.9 | 33.9 | 42.5 | 25 | cue/cue (33.9->33.9; palette [11.4, 11.4]) | clear | 0/0 | 0/0 |

| object | A | B | C | D | D vs A dE00 | hue shift Oklab/CIELCh |
|---|---|---|---|---|---|---|
| sig_E_red | [255, 52, 44] | [184, 138, 32] | [184, 138, 32] | [255, 52, 44] | 0.0 | 0/0 |
| sig_E_green | [14, 62, 39] | [51, 54, 41] | [53, 58, 50] | [10, 66, 49] | 2.8 | 8/8 |
| cone_0 | [130, 53, 12] | [100, 78, 8] | [100, 78, 8] | [130, 53, 12] | 0.0 | 0/0 |
| bystander4 | [156, 51, 50] | [114, 89, 47] | [114, 89, 47] | [156, 51, 50] | 0.0 | 0/0 |
| ped3 | [143, 81, 32] | [118, 98, 32] | [118, 98, 32] | [143, 81, 32] | 0.0 | 0/0 |
| veh2 | [194, 193, 188] | [194, 193, 188] | [186, 192, 211] | [185, 193, 211] | 11.3 | 174/177 |
| cw_s | [225, 226, 223] | [226, 226, 223] | [216, 224, 249] | [215, 226, 250] | 11.8 | 140/149 |
| sig_E_amber | [74, 58, 16] | [70, 61, 17] | [70, 61, 17] | [74, 58, 16] | 0.0 | 0/0 |

### Unresolved / cue-assisted key pairs and inferred stopping constraint (inference from outputs + code; no solver trace available from the viewer)

| pair | app outcome | target | dE B -> C (indep.) | inferred constraint (member by member) |
|---|---|---|---|---|
| veh6 / veh2_ind | cue/cue | 14.763742270610326 | 12.2 -> 8.5 | veh6: moved 19.2 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh6 / sig_N_red | cue/cue | 20.74989568845242 | 9.2 -> 19.8 | veh6: moved 19.2 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_N_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 11.5 |
| veh6 / sig_E_amber | cue/cue | 13.645663241170114 | 13.6 -> 7.0 | veh6: moved 19.2 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules |
| veh5 / sig_E_green | cue/cue | 25 | 9.0 -> 13.5 | veh5: moved 13.1 dE00 from original (sRGB channel at 0/255: gamut); sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 8.1 |
| veh6 / sig_E_green | cue/cue | 25 | 20.9 -> 12.6 | veh6: moved 19.2 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 8.1 |
| veh0 / sig_E_red | cue/cue | 19.65597770408053 | 5.4 -> 15.9 | veh0: moved 17.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh2_ind / sig_E_red | cue/cue | 25 | 32.5 -> 32.5 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_amber / sig_E_red | cue/cue | 25 | 33.9 -> 33.9 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; sig_E_red: lamp, reads RED => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| veh0 / sig_N_green | cue/cue | 25 | 29.1 -> 15.1 | veh0: moved 17.4 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136); sig_N_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 0.0 |
| sig_E_green / bystander1 | cue/cue | 25 | 16.0 -> 10.1 | sig_E_green: lamp, reads GREEN => hue lock +-15 deg (viewer/src/live/paletteCorrectorV2.ts:9,142,175-177; candidates viewer/src/live/paletteCorrectorV2.ts:214-217); hue shift Oklab 8.1; bystander1: moved 17.0 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136) |
| sig_E_amber / bystander1 | cue/cue | 15.514314134174336 | 9.8 -> 10.6 | sig_E_amber: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: moved 17.0 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136) |
| veh2_ind / bystander1 | cue/cue | 17.516176695810813 | 8.8 -> 12.1 | veh2_ind: lamp but reads BROWN (dim/unlit), not RED/ORANGE/AMBER/YELLOW/GREEN => NOT hue-locked (viewer/src/live/paletteCorrectorV2.ts:11,142); its limit is the shift cap/protection/cue rules; bystander1: moved 17.0 dE00 from original (near the shift cap 30 light/20 other, SHIFT_LIGHT/SHIFT_OTHER viewer/src/live/paletteCorrectorV2.ts:8,134-136) |
