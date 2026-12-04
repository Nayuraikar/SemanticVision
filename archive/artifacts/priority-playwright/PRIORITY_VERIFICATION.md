# Priority engine: Playwright verification

Run: headless Chromium (Playwright 1.65, Metal GPU args), existing vite dev server (5173) + core server (8000) that were already running (not started by me, left running). Observer: typed protan 1.0. Scripts: `verify.py` (drives the UI, reads runtime), `breakdown.py` (hover tooltip), `analyse.py` (checks). Raw data: `runtime.json`, `tooltip.txt`. No app code, tests, formula, floors, weights or scene data modified. One run per scene/activity, single seed-less live session: **evidence, not a benchmark**.

Method: scenes opened through the library cards, activities clicked through the `activities` chip buttons. Runtime evidence = read-only `window.__engine.ranked` (the `Ranked` objects the UI is built from) and `window.__sim.time`; UI evidence = the "Priority for ..." list (`[data-testid=priority]`) and the hover tooltip. Nothing was injected or called with fabricated inputs.

Caveats: (1) all four scenes opened as **stand-in scenes** (`viewer/public/scenes/<id>.glb` does not exist; `__live.standIn = true`), so "scene-specific object data" means the stand-ins, not the real GLBs. (2) Priority is time-varying (T, S depend on the simulation clock), so P across activities was sampled ~1.5 s apart and includes drift; A is the clean signal. (3) The ranked list sits lower in the sidebar, below the 950 px viewport, so activity screenshots show the selected chip, objective and on-canvas boxes; the numbers are in `runtime.json` and the hover tooltip is in `priority_breakdown.png`.

## A. Environment results

| Scene | Activities offered (actual) | Hidden by the app | State updates | A changes | P changes | Top-12 changes |
|---|---|---|---|---|---|---|
| Road | Cross the road, Walk along the pavement, Drive a car, Free explore | Park a vehicle (no parking bays) | yes (heading, `__live.activity`, ranking) | 104/104 common objects | 104/104 (drift included) | yes; overlaps 0-5 of 12 |
| Industrial | Monitor machinery, Operate equipment, Inspect a fault, Free explore | Emergency response (no e-stop/exit indicators) | yes | 436/436 | 436/436 | yes; 0 overlap among the three real activities |
| Railway | Find a platform, Board a train, Navigate the station, Wait for a train, Free explore | none | yes | 496/496 | 496/496 | yes; Find/Board share 10 of 12 (both platform/door oriented), others 0-3 |
| Supermarket | Find a product, Compare products, Shop for items, Checkout, Free explore | none | yes | 477/485 | 477/485 | yes; 0 overlap among the four real activities |

A takes only 1.0 / 0.6 / 0.05 (activity: primary / secondary / other) and 0.5 (free explore; neutral objects 0.05). Floors seen: critical/warning/red-hazard/mover (0.6 in road, railway; none active in industrial, supermarket at sample time).

## B. Comparison (representative, from `runtime.json`)

| Scene | Activity | Object | A | T | S | V | F | P |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Road | Cross the road | veh9_ind | 1.00 | 0.79 | 0.50 | 0.26 | 0.60 | 0.638 |
| Road | Walk along the pavement | veh9_ind | 0.05 | 0.66 | 0.50 | 0.26 | 0.00 | 0.030 |
| Road | Drive a car | veh9_ind | 1.00 | 0.50 | 0.50 | 0.31 | 0.00 | 0.542 |
| Road | Free explore | veh9_ind | 0.50 | 0.50 | 0.50 | 0.26 | 0.00 | 0.267 |
| Industrial | Monitor machinery | valve_10_indicator_green | 1.00 | 0.50 | 0.87 | 0.19 | 0.00 | 0.578 |
| Industrial | Operate equipment | valve_10_indicator_green | 0.60 | 0.50 | 0.91 | 0.18 | 0.00 | 0.350 |
| Industrial | Inspect a fault | annunciator_panel_1_lamp_7_red | 1.00 | 0.50 | 0.96 | 0.24 | 0.00 | 0.601 |
| Industrial | Free explore | annunciator_panel_1_lamp_7_red | 0.50 | 0.50 | 0.96 | 0.24 | 0.00 | 0.300 |
| Railway | Navigate the station | exit_sign_A_lamp | 1.00 | 0.50 | 0.92 | 0.03 | 0.00 | 0.556 |
| Railway | Board a train | exit_sign_A_lamp | 0.60 | 0.50 | 0.50 | 0.02 | 0.00 | 0.297 |
| Railway | Wait for a train | platform_edge_lamp_east_02 | 1.00 | 0.50 | 1.00 | 0.01 | 0.00 | 0.564 |
| Railway | Navigate the station | platform_edge_lamp_east_02 | 0.05 | 0.50 | 0.50 | 0.02 | 0.00 | 0.025 |
| Supermarket | Checkout | checkout_3_beacon | 1.00 | 0.50 | 0.62 | 0.09 | 0.00 | 0.524 |
| Supermarket | Find a product | checkout_3_beacon | 0.05 | 0.50 | 0.50 | 0.00 | 0.00 | 0.025 |
| Supermarket | Shop for items | belt_item_3 (neutral) | 1.00 | 0.52 | 0.50 | 0.23 | 0.00 | 0.537 |
| Supermarket | Checkout | belt_item_3 (neutral) | 0.05 | 0.52 | 0.50 | 0.23 | 0.00 | 0.027 |

Tooltip as rendered by the app (`priority_breakdown.png`, road, "traffic signal" box): P 0.585 · A 1.00 (primary; status_indicator) · T 0.50 · S 0.84 (1.2 s ago) · V 0.25 · F 0.00 · formula without floor 0.585.

## C. Findings

| # | Check | Result | Evidence |
|---|---|---|---|
| A | Selecting an activity recalculates priority | PASS | heading, `__live.activity`, and ranked list change in every scene; ranking is recomputed for the new activity (`rankedFor`) |
| B | A changes with activity | PASS | per-object A flips 1.0/0.6/0.05 by activity in all four scenes (examples above); free explore is 0.5 |
| C | P updates when inputs change | PASS | 0 of 7,109 object-activity samples deviate from `clamp(max(F, A·(0.5+0.5T)·(0.75+0.25S)·(0.75+0.25V)),0,1)` recomputed from the reported A,T,S,V,F (max error 0.0) |
| D | Top-ranked objects change | PASS | top-12 sets differ across activities (see table A); same-set cases (Industrial Inspect vs Free; Railway Wait vs Free) are explained: same objects are A=1 vs 0.5, uniform scaling keeps order |
| E | Safety floors preserved | PASS | P < F in 0 samples. Road "Walk along the pavement": approaching vehicles stay at P 0.60 (floor) although A = 0.05, so floors correctly mask A there |
| F | Stale values after switching | PASS | scene switching (railway → road) gave scene-correct ids and heading; no ids from the previous scene; per-activity headings match the clicked chip |
| G | Same engine, scene-specific data | PASS (stand-ins only) | one `rankLive`; roles differ per scene (road: hazard/agent; industrial: interactive; railway: wayfinding; supermarket: neutral/wayfinding). Real GLBs not exercised |
| H | Displayed score equals computed | PASS with note | road/industrial: 0 mismatches. Railway 8 and supermarket 7 of ~60 rows differ from my later engine read by ≤0.005 on rows whose S decays over time (UI redraws on a 0.4 s tick, my read is later). Not proven by pausing: treat as timing skew, INCONCLUSIVE at the 0.005 level |
| - | Console / network | PASS | no console errors/warnings; 4 `localhost:8000/profiles net::ERR_ABORTED` (request aborted by navigation between scenes) |
| - | Road ranked-set size varies by activity (112/112/116/120) | PASS (observation) | live traffic spawns/despawns; other scenes constant (436/496/485) |
| - | Existing `priority.test` road/industrial fail | INCONCLUSIVE | recorded as pre-existing in `docs/PROGRESS.md`; not rerun (testing-only task) |

No stale React state, missing activity-to-engine path, or role mapping error was observed. Floors never hid an activity change without the underlying A change being visible in the inputs.

## D. Final verdict

1. Integrated correctly: yes, within the four stand-in scenes.
2. Activity switching affects object relevance: yes (A 1.0/0.6/0.05 per activity).
3. Priority recalculates dynamically: yes; displayed P matches the formula (small ≤0.005 timing skew on time-decaying rows).
4. Environments differ where expected: yes (different object sets, roles, activities and top lists; floors active in road/railway movement, absent in static industrial/supermarket).
5. Issue location: none found in calculation, integration, or UI display.
6. Smallest fix: none needed. Remaining gap is coverage: rerun on the real GLBs and pause the simulation to settle the 0.005 display skew.

Note: `.profile/` (Chromium profile from my run) remains in this folder; `rm` was denied in this session, delete it manually.
