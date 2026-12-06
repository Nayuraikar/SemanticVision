# 04 Methodology: scene generator (old; v2, v3, v3_2, v3_3)

Sources: `eval_v2/scenes/gen.py` (unmodified; reused by every campaign), `eval_v2/PREREG_V2_FROZEN.md` section 2, `docs/final_eval_v3/PREREG_V3.md` section 3, `PREREG_V3_2.md` section 1, `PREREG_V3_3.md` section 1, `docs/final_eval_v3/DEVIATIONS.md` D24.

## Generator
`eval_v2/scenes/gen.py`: synthetic GLB scenes built from boxes and cylinders (`box` `gen.py:33`, `cyl` `:44`), deterministic. Master seed `MASTER = 20261203` (`gen.py:8`); scene index i uses `np.random.default_rng(MASTER + idx)` (`gen.py:71`: `rng = np.random.default_rng(MASTER + idx)`). Themes `THEMES` (`gen.py:13`): floor class/colour, optional walls, pairable Tier-2 classes, fixed Tier-1 kinds. 5 confusable pairs per scene, kinds `["deutan","protan","tritan","deutan","protan"]` (`gen.py:83-84`), two rows of pairs. Tier-1 objects: lamps with 3 states, signs etc. (loop `for k, t1 in enumerate(T["t1"])` at `gen.py:95`; the end of the block was not checked). Scene list `SPEC` (`gen.py:25`).

## Scene sets, seeds and splits
| set | scenes | themes | seed rule | role | status of results |
|---|---|---|---|---|---|
| v2 DEV | g01-g07 | traffic, rail_yard, ward, warehouse, kitchen, control_room, parking | 20261203 + i | B1 tuning | misaligned masks, not rescored |
| v2 VAL | g08-g11 | construction, park, apron, traffic2 | 20261203 + i | selection | same |
| v2 TEST | g12-g15 | ward2, warehouse2, rail2, control2 | 20261203 + i | touched once (`TEST_RUN_DONE` guard) | same |
| v3 | g16-g21 | traffic, rail_yard, ward, warehouse, kitchen, parking | 20261203 + i, i = 16..21 (so 20261219-20261224) | confirmatory Track S | CONFIRMATORY-ON-MISALIGNED-MASKS; tag `conf` rescored |
| v3_2 | g22-g27 | same themes, same order | 20261203 + i, i = 22..27 | confirmatory V3.2 | same; rescored |
| v3_3 | g28-g33 | same themes, same order | 20261203 + i = 20261231-20261236 (D24) | N1-N3 | same; rescored |
Seeds for g16-g27: the rule `20261203 + i` is stated in PREREG_V3/V3_2; explicit seed list for g16-g27 "NOT FOUND" as a table in FM section 15, but the rule gives them (arithmetic of the stated rule, not a separate source). Original (app-supplied) scenes: DEV = road, industrial; VAL = city_street, test; TEST = hospital, railway (`PREREG_V2` section 2); contamination note: city_street, hospital, railway were seen in Track A.
Scene files: `docs/final_eval_v3/scenes/out/g16..g21`, `v3_2/scenes/out/g22..g27`, `v3_3/scenes/out/g28..g33`, `eval_v2/scenes/out` (not copied to paper/: raw scene data).

## Cameras and observers
See `cameras_tiers_constraints.md` (six orbit azimuths) and `observers_simulators.md`.

## Properties that matter for interpretation
- All scenes come from one generator: "same author, same colour pair sampler"; confusable pairs are planted with typical dE00 in [12, 30] and simulated dE00 < 7 under M1 at severity 0.7 (`gen.py:58-68`). The pair sampler uses M1, so planted pairs are confusable by construction under B1's own simulator.
- Six-scene CIs are rough (cluster bootstrap with 6 clusters; CC).
- Symlinks needed to re-capture: `examples/v3fresh_g16..g21` currently present; g22-g33 removed after use (D11, D26).
