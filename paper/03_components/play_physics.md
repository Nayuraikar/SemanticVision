# Component: play mode and physics (`adapters/threejs/physics.ts`, `adapters/threejs/play/`, `viewer/src/play/`)

## Purpose
Rapier3D physics for the Three.js adapter (SPEC 6): fixed timestep with accumulator, contact/sensor events converted to `PhysEvent`; play mode with player movement, missions and per-scene actions (`physics.ts:1-2`). Engine code lives only in `adapters/` (core never imports an engine, CLAUDE.md rule).

## Inputs and outputs
- `initPhysics(): Promise<void>` (`physics.ts:10`), `physicsReady()` (`:14`); collision groups `G_VEH = 1, G_PED = 2, G_SENSOR = 4` (`:37`).
- Player: `spawnPlayer(g: Ground)`, `setKeys(p, k)`, `look`, `zoom`, `walkTo`, `flyTo`, `stepPlayer(p, g, dt)` (`play/movement.ts:29-52`); grounds `GROUNDS` for `"traffic" | "dashboard" | "toy"` (`:98`).
- Missions: pure scoring, "a demo task log, not a validated study" (`viewer/src/play/missions.ts:1,7` `LOG_LABEL`).
- Input helpers: keyboard/pointer, alarm beep (`viewer/src/play/input.ts:1`).

## Algorithm
Fixed timestep `DT = 1/60` with accumulator (`physics.ts:5`); no wall-clock time or `Math.random` in the physics module (`physics.ts:2`). Movement: `SPRINT = 2, TURN_RATE = 1.8, EASE = 7, PITCH_LIMIT = 1.2, ZOOM_MIN = 0.35, ZOOM_MAX = 1.3` (`movement.ts:16`). Body of `stepPlayer`: not read in detail (NOT CONFIRMED FROM CODE).

## Complexity / runtime (recorded; EXPLORATORY; smoke only)
Play entered in road, dashboard and toy; frame time p50 16.6-16.7 ms, p95 17.5 (road), 19.4 (dashboard), 19.7 (toy); max 17.8 / 20.2 / 23.1 ms; HUD present; 0 console errors (`docs/final_eval/data/play_smoke.json`; FE row 8a). Camera before/after = null in Play, so "movement not verified through the camera" (FE).

## Tests
`adapters/threejs/play/play.test.ts` (10 test definitions at build time), `viewer/src/play/play.test.ts` (5), `adapters/threejs/adapter.test.ts`, `dashboard.test.ts`, `traffic.test.ts`. Vitest covers movement, missions and physics, all passing in the final_eval run (FE section b.8).

## Known limitations
- Smoke test only; the held-out dashboard has n_critical = 0 in all 3 conditions x 8 seeds, so pair metrics are censored and task success is 1.0 for corrected and uncorrected: "no benefit demonstrable" (FE row 8b; `docs/final_eval/logs/transfer_censoring.log`).
- Traffic night and rain: 37.5% and 50% of seeds have no critical pair (FE section b.8).
- Pipeline total about 91 ms on dashboards, 139-164 ms on traffic (FE).

## Results in the paper that depend on it
Only the smoke row in `10_results_system_rendering.md`. No perceptual claim depends on play mode.
