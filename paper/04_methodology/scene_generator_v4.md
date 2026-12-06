# 04 Methodology: scene generator V4

Sources: `docs/final_eval_v4/code/gen_v4_scenes.py`, `docs/final_eval_v4/PREREG_V4.md` sections 1-2 (PV4), `docs/final_eval_v4/DEVIATIONS.md` D28. "Richer synthetic scenes authored by us: NOT independent, NOT external" (PV4 header).

## Parameters
| item | value | file:line |
|---|---|---|
| base seed | `SEED0 = 20270100`; scene j uses seed 20270100 + j, j = 1..5 (s01..s05: 20270101-20270105) | `gen_v4_scenes.py:10`; PV4 section 1 |
| lighting | `LIGHTS = ["day", "dusk", "indoor_warm", "mixed_colour"]`; scene j uses `LIGHTS[(j-1) % 4]` (s01 day, s02 dusk, s03 indoor_warm, s04 mixed_colour, s05 day) | `:11`, `:101` |
| themes | `THEMES = ["plaza","market","lab","control_hall","depot","clinic"]`; scene j uses `THEMES[(j-1) % 6]` (PV4 lists plaza, market, lab, control_hall, depot for s01-s05); `INDOOR = {lab, control_hall, clinic}` | `:12-13` |
| footprint | `W, D = 18.0, 12.0` metres | `:14` |
| shapes | non-box primitives: sphere, cone, torus, lathe, extruded prism, fused irregular blobs (`blob(rng, r, k=5)`) | `:30-76` |
| pairs | 6 confusable pairs per scene, 3 columns x 2 rows, non-box-dominated classes; colours from `confusable_pair` (typical dE00 in [12, 30], simulated dE00 under M1 at 0.7 < 7) | `:112-120`; `eval_v2/scenes/gen.py:58-68` |
| clutter / occluders | 10-14 clutter blobs, 3 occluders (tall thin columns/screens in front of pair rows) | PV4 section 2; `:125` |
| Tier-1 objects | 3 single-lamp signals, 4 status LEDs, 6-region colour-coded map, 3 signs, 5 coloured cables, legend swatches per family; Tier-2 fruit with ripeness colours | PV4 section 2; `SEM` family states `:92` |
| lights | 4 setups with KHR_lights_punctual (`lights_for` `:165`) | |
| textures | gradient textures on ~60% of Tier-2 objects and ground/floor/walls (`tex_png` `:178`) | PV4 section 2 |
| emissive | `EMIS` red/amber/green/fault/ok colours | `:100` |

Generator code hash is "frozen after this file's hash" (PV4 section 1; `docs/final_eval_v4/data/code_hashes_pre.txt`). Scenes s06..s24 of the 24-scene plan were NOT generated.

## Feasibility pilot (D28)
Run on DEBUG scenes p01-p04 (seeds 900001-900004, not among confirmatory seeds), one observer (deutan 0.7/1.0, Enhanced/Standard). Pilot rows were looked at only to confirm that task observers respond (Task B: random recolouring 0.38 vs original 1.0; Task A: B1 0.95 vs uncorrected 0.68); "no method result guided any prereg threshold". Generator changes made after seeing pilot images: layout (Tier-1 row moved behind the pair rows), legend swatch size; lighting intensities unchanged. These pilot numbers are quoted from D4 D28, not from a data file in paper/.

## Cameras
See `cameras_tiers_constraints.md` (geometric rule, `cameras_for`, `gen_v4_scenes.py:217-224`).

## What was run
Only s01 was fully captured and scored (V4R section 0): 5 scenes generated, G = 1 usable scene.
