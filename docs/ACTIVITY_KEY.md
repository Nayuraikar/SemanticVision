# Activity key (scenes 02, 04, 07)

Hand-written on 2026-11-30, before any applicability, LLM or scoring run. Do not edit after seeing a score.

Limits: the author also wrote the library weights (viewer/src/activities/library.ts) and had read the GLB mesh names.
So "library only" is NOT an independent test of the library. No labels file was read.

Scoring (viewer/src/activities/score.ts), fixed with the key:
- Per scene there are 6 key activities: the five library ids and `specific`.
- A library activity matches the key row with its id. An AI activity matches the still-unmatched key row that shares
  the most words (4+ letters, trailing "s" dropped) between name + description; one to one, at least 1 shared word.
- Top role = the activity's highest-weighted role. Hit = that role is among the row's 3 roles; ties for the top score
  the share of the tied roles that are among them.
- agreement_matched = mean hit over matched rows; agreement_all = sum of hits / 6 (an unmatched row scores 0).
- Setups: library only = what the app offers with the LLM off; LLM only = its AI activities; combined = what the app
  offers with the LLM on. Free explore is never scored.

Roles are listed most important first. Order does not affect the score.

## scene02_metro_station_named

| key | top 3 roles | name | description |
|---|---|---|---|
| move_through | wayfinding, surface_path, hazard | Move through the space | |
| avoid_moving_things | agent, hazard, status_indicator | Avoid moving things | |
| read_indicators | status_indicator, wayfinding, interactive | Read indicators | |
| operate_things | interactive, status_indicator, wayfinding | Operate things | |
| drive_ride | status_indicator, wayfinding, agent | Drive or ride | |
| specific | wayfinding, status_indicator, agent | Catch the right train | find the platform and line, read arrival boards and board the train |

## scene04_electronics_lab_named

| key | top 3 roles | name | description |
|---|---|---|---|
| move_through | surface_path, hazard, structure_decor | Move through the space | |
| avoid_moving_things | agent, hazard, status_indicator | Avoid moving things | |
| read_indicators | status_indicator, wayfinding, interactive | Read indicators | |
| operate_things | interactive, status_indicator, hazard | Operate things | |
| drive_ride | surface_path, agent, hazard | Drive or ride | |
| specific | status_indicator, interactive, structure_decor | Diagnose a circuit fault | trace coloured wires, resistor bands and rack indicator lamps to find a fault |

## scene07_living_room_named

| key | top 3 roles | name | description |
|---|---|---|---|
| move_through | surface_path, hazard, structure_decor | Move through the space | |
| avoid_moving_things | agent, hazard, surface_path | Avoid moving things | |
| read_indicators | status_indicator, wayfinding, interactive | Read indicators | |
| operate_things | interactive, status_indicator, structure_decor | Operate things | |
| drive_ride | surface_path, agent, hazard | Drive or ride | |
| specific | interactive, structure_decor, surface_path | Sort the coloured toys | pick up coloured toy blocks and books and put them in the matching storage box |
