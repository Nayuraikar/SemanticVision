# CGVR: scene library validation report (2026-12-02)

Method: `scripts/live_check.py` (acceptance a, b, cdeg, fh, items, i, controls, previews, shots) and `scripts/final_validation.py priority|cvd`, headless Chromium (Metal), vite :5173 + core :8000, observer typed protan 1.0 unless stated, one run each. Evidence, not a benchmark.

## Scenes
| Scene | Source | Real GLB? | GLB parse (sha256[:12]) | nodes / mesh nodes / materials / anims | Objects ranked in viewer | Roles found |
|---|---|---|---|---|---|---|
| Road | built-in `TrafficSim` | **NO: stand-in** (no road GLB exists; badge "stand-in scene" shown, `__live.standIn=true`) | n/a | live traffic, 112 ranked | 112 (varies 112-120 with traffic) | status_indicator 40, agent 21, surface_path 17, hazard 7, structure_decor 27 |
| Airport | `viewer/public/scenes/airport.glb` (dataset scene06, `named/`) | yes | c48d1a582ade | 293 / 260 / 85 / 2 | 260 | wayfinding 8, status 44, decor 170, path 2, hazard 24, agent 12 |
| Supermarket | `supermarket.glb` (scene08) | yes | d94666bf3043 | 492 / 485 / 70 / 7 | 485 | decor 193, wayfinding 15, neutral 216, agent 40, path 5, status 12, interactive 4 |
| Industrial | `industrial.glb` (scene05) | yes | 15538a92b9dd | 491 / 436 / 98 / 2 | 436 | status 132, interactive 54, decor 247, agent 1, path 2 |
| Railway | `railway.glb` (scene02) | yes | cff8fea5f3ea | 529 / 496 / 104 / 9 | 496 | status 69, wayfinding 98, decor 165, path 116, agent 26, interactive 22 |
| Hospital | `hospital.glb` (scene03) | yes | e5bf60ceecde | 466 / 451 / 206 / 10 | 451 | status 98, wayfinding 37, path 9, decor 238, interactive 24, hazard 28, neutral 12, agent 5 |
| Medical Theatre, Air Traffic Control, Substation | none | **no, cards disabled** ("awaiting model", fictional-simulation note; check b asserts disabled) | - | - | - | - |

Provenance: the five GLBs are procedurally built, fictional dataset scenes (the author's `builders/`), copied from `~/Downloads/SemanticVision_glbs/.../named/` with the user's approval. They are **not** real-world captures, and descriptive node names make identification easier than for arbitrary uploads. Parse check done here: GLB 2.0 header + length, JSON chunk, no images/textures (flat materials). The viewer's mesh count equals the file's mesh-node count for airport/industrial/railway/hospital; supermarket 485/485 (an earlier snapshot read 477 ranked on some rows).

## Checks and results
| Check | Result |
|---|---|
| a: original → identified → label edit → activities → experience, road/industrial/airport, 3 panels | PASS (screenshots `a_*`) |
| b: library: stand-in badge only where no real file (road); real cards show "preview appears after first opening" when cache is empty; 3 awaiting-model cards disabled with note; upload card | PASS after fixing two stale assertions (see below) |
| cdeg: road scripted flow (cross-road reply, walking, before/after screenshots c/d/e/g; see `check_cdeg`) | PASS |
| fh: industrial, E steps an annunciator lamp to normal, its priority is read before/after (f, h) | PASS |
| items: airport suitcase select, supermarket item collect | PASS |
| i: red/green lamp pair separated + STOP/GO cue rendered (railway: ΔE00 29.0 → 32.3, second model 34.5) | PASS |
| controls: mouse look, hold-to-compare, strength, split slider, in-cabin view | PASS (earlier recorded timing flake not reproduced this run) |
| previews / shots | PASS |
| No silent stand-in fallback | `__live.standIn` is `false` for the five real scenes and `true` only for road (priority run, all 6 scenes) |
| Console / network | 0 console errors, 0 page errors, 0 HTTP >= 400; only `net::ERR_ABORTED` (requests cancelled by navigation) |

Stale assertions repaired in `scripts/live_check.py` (intent kept: the badge and preview must be honest): `b` demanded a stand-in badge and shipped preview on **every** card, which became false once real GLBs exist; it now expects the badge exactly when `viewer/public/scenes/<id>.glb` is absent and accepts the "after first opening" note for real files.

## Not verified
- Animations/doors/own-vehicle driving, pointer lock: untested in browser. Label-to-object correctness is checked by roles/ids from the live registry (priority table) and by the existing acceptance checks, not by a human review of every object. Navigation tested via keyboard hold (`controls`). Real-world (non-procedural) GLBs beyond the labeller dev/held-out scenes: not tested here.
