# Diagnosis, frozen score on 11-13 (nothing applied, pipeline not rerun)
Numbers: `.venv/bin/python scripts/v2_diagnosis.py` (reads saved results only).
Truth files, GLBs and builders/truth_schema.md are in the dataset folder outside the repo. Listing it was denied, so they were NOT read.
`! .venv/bin/python scripts/v2_diagnosis.py ~/Downloads/SemanticVision_glbs` prints the missing parts (not yet run on real data).

## 1. Agent recall (85 missed): PARTIAL
- viewer/src/labeller/experiment/features.ts:55-63 collects transform-animated nodes; :74-75 walks the mesh and every ancestor.
  So parent and grandparent animation is read (by code reading). Rule 3 (:107) also needs h <= 0.4 and c >= 0.4; rules 1-2 run first.
- Answered instead: 39 no role, 30 status_indicator, 16 structure_decor. So rule 3 gave none of these answers.
- Open: per-mesh node depth, h and c, so bug vs limit is not decided. No bug found in the ancestor walk.
- Only position, quaternion and scale tracks count (:59); morph weights are ignored.

## 2. False status_indicator (142 neutral + 45 structure_decor = 187)
- Cue rules 4 and 6 made only 35 false positives of any truth role (rule 4: 2, rule 6: 33). No other cue rule emits this role.
  So at least 152 of the 187 (at least 107 of the 142) came from CLIP or cluster copy (all their status answers are class "light").
- Scene 13: 157 copies + 27 representatives said status_indicator; 4 were right.
- Scene 11: all 9 structure_decor cases are rule 6.
- Open: per-rule split on 12-13, truth classes.
- Cue definition (docs/CUE_RULES.md): "E: largest channel of authored emissive x intensity." "Eanim: an emissive factor or
  strength track on the mesh's material whose values change." Rule 4: "Eanim -> status_indicator"; rule 6: "E > 0.05 -> status_indicator".
- Truth definition: NOT QUOTED (file not read).

## 3. Missed true lamps (91): PARTIAL
- Truth class lamp: 46/46 found, so all 91 are in other truth classes (of 145 such status_indicator meshes).
- Answered: neutral 52, no role 23, interactive 12, wayfinding 4. Open: class, emissive and animated split.

## 4. 61 wrong representatives with copies: PARTIAL
- 34 answered unknown, 27 a wrong role. All 438 copies are wrong (252 unknown, 186 wrong role). The 6 right ones' 52 copies are all right.
- Open: how many clusters were uniform in truth role.

## 5. Rules down more than 20 points (04-10 -> 11-13)
| rule | 04-10 | 11-13 |
|---|---|---|
| 1 | 3/3 | 1/7 |
| 3 | 4/4 | 20/26 |
| 6 | 10/10 | 9/42 |
| 8 | 49/50 | 156/202 |
| 12 | 22/37 | 14/130 |

Others, 04-10 -> 11-13: 4: 115/115 -> 44/46; 7: 10/10 -> 104/104; 13: 12/26 -> 79/92.
No scored 04-10 mesh (11-13 only): 2: 5/5; 5: 0/2; 9: 12/72; 10: 17/24; 11: 52/147.
Not like for like: 04-10 truth is name-derived (truthMap) on a small subset; rules 1 and 3 had n <= 4.

## 6. Proposed v2, ranked (NOT applied)
Pooled role accuracy, covered / over all meshes. Baseline .485 / .387; majority class .299.
A removed answer counts as abstain (fall-through to later rules or CLIP is not computed). Choices made on 11-13: in-sample.

| rank | change | covered | all |
|---|---|---|---|
| 1 | drop CLIP and copy answers | .571 | .347 |
| 2 | 1 + retire rule 12 | .649 | .338 |
| 2b | 1 + retire rules 1, 6, 12 | .679 | .331 |
| 2c | 1 + retire rules 1, 6, 9, 12 (9 has no 04-10 baseline) | .736 | .323 |
| alt | keep CLIP, retire 12 / retire 1, 6, 12 | .531 / .548 | .377 / .370 |
| low | copy gate at 0.4 / 0.5 / 0.6 (bounds) | .47-.49 / .48-.50 / .53-.54 | .35-.37 / .35-.37 / .35-.36 |
| low | CLIP floor at 0.4 / 0.5 / 0.6 (bounds) | .47-.49 / .49-.51 / .55-.56 | .36-.37 / .35-.37 / .35-.36 |
| no | retire rule 8 / rule 3 (they fell but are still .77) | .425 / .478 | .281 / .373 |
| open | agent cue fix: no bug shown, expected gain 0; ceiling if all 85 recovered, no new false positives | .539 | .444 |

- At floor 0.5 at most 26 of 156 kept CLIP answers are right (all CLIP and copy answers: 58/279). Higher floors gain mostly by removing answers.
- No abstain option raises accuracy over all meshes; only more correct answers can.
