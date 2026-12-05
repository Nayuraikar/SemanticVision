// The one simulation, priority, perception and the correction cache, headless (no WebGL).
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { originalColors, setEmissive, type SVMesh } from "../../../adapters/threejs/snapshot";
import { manifestById } from "../library";
import { discover } from "../library/match";
import { buildTrafficScene } from "../library/traffic";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { createCorrectionCache, stateKey } from "./correction";
import { rankLive, type PriorityInput } from "./priority";
import { Simulation } from "./simulation";
import { priorityBoxes } from "./state";

type Spec = [id: string, size: [number, number, number], at: [number, number, number], noun: string, role: Labels[string]["role"], emissive?: [number, number, number]];

function sceneOf(specs: Spec[]): UploadedScene {
  const root = new THREE.Scene(), meshes = new Map<string, SVMesh>(), labels: Labels = {};
  for (const [id, size, at, noun, role, emissive] of specs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color: 0x777777 })) as unknown as SVMesh;
    m.name = id; m.position.set(...at);
    if (emissive) { m.material.emissive.setRGB(...emissive); m.material.emissiveIntensity = 1; }
    root.add(m); meshes.set(id, m);
    labels[id] = { class: role === "status_indicator" ? "light" : noun, noun, role, state: "default", task_tags: role === "status_indicator" ? ["signal"] : [] };
    m.userData.sv = { id, cls: labels[id].class, state: "default", tags: [] };
  }
  const spawn = new THREE.PerspectiveCamera(); spawn.name = "fp_camera_spawn"; spawn.position.set(0, 1.7, 8); spawn.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  return { root, camera: spawn.clone(), meshes, labels, skipped: {}, spawn, defaultLighting: true,
    animation: { model: root, clips: [], pointers: [], defaults: new Map(), unsupported: 0 } };
}
const plant = () => sceneOf([
  ["floor", [40, 0.1, 40], [0, -0.05, 0], "floor", "surface_path"],
  ["machine_1_lamp", [0.2, 0.2, 0.2], [0.2, 1.6, 6.8], "indicator light", "status_indicator", [0.02, 0.8, 0.2]],
  ["control_panel_switch", [0.4, 0.4, 0.2], [3, 1.4, 3], "switch", "interactive"],
  ["pressure_gauge_1", [0.4, 0.4, 0.2], [-3, 1.4, 3], "gauge", "status_indicator"],
]);
const industrial = manifestById("industrial")!;
const act = (id: string) => industrial.activities.find((a) => a.id === id)!;
const run = (sim: Simulation, seconds: number) => { for (let i = 0; i < Math.round(seconds * 30); i++) sim.step(1 / 30); };
const inputsOf = (sim: Simulation): PriorityInput[] => [...sim.scene.meshes.keys()].map((id) => {
  const o = sim.perception.objects.get(id)!;
  return { id, desc: sim.desc(id), distance: 1, screen: 0, moving: o.moving, trend: o.trend, ttc: o.ttc,
    changeAge: o.changedAt === null ? null : sim.time - o.changedAt, health: o.health, redLit: o.lamp === "red", risk: 0 };
});

describe("one simulation", () => {
  it("W for 2 s moves the one camera; every panel is drawn from it", () => {
    const sim = new Simulation(plant(), plant().labels, industrial);
    sim.setMode("walk");
    const before = sim.camera.position.clone();
    sim.keys.add("w"); run(sim, 2); sim.keys.clear();
    expect(sim.camera.position.distanceTo(before)).toBeGreaterThan(1);
  });
  it("walking stops at the scene's bounds and at an object", () => {
    const scene = plant(), sim = new Simulation(scene, scene.labels, industrial);
    sim.setMode("walk");
    sim.keys.add("s"); run(sim, 30);
    expect(sim.player.z).toBeLessThanOrEqual(sim.world.ground.maxZ + 1e-6);
    sim.player.x = 3; sim.player.z = 5; sim.player.yaw = 0; sim.keys.clear(); sim.keys.add("w"); run(sim, 4);
    expect(sim.player.z).toBeGreaterThan(3); // the switch at z = 3 is in the way
  });
  it("switches control mode without reloading, keeping the clock and the scene", () => {
    const scene = plant(), sim = new Simulation(scene, scene.labels, industrial);
    sim.setMode("walk"); run(sim, 1);
    const t = sim.time, mesh = sim.scene.meshes.get("pressure_gauge_1");
    sim.setMode("drive");
    expect([sim.mode, sim.time, sim.scene.meshes.get("pressure_gauge_1")]).toEqual(["drive", t, mesh]);
    const start = sim.car!;
    sim.keys.add("w"); sim.keys.add("d"); run(sim, 1.5);
    const moved = sim.car!;
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(0.5);
    expect(Math.abs(moved.yaw - start.yaw)).toBeGreaterThan(0.1);
    sim.keys.clear(); sim.keys.add(" "); run(sim, 1);
    expect(Math.abs(sim.car!.v)).toBeLessThan(Math.abs(moved.v) / 4);
  });
  it("E steps a lamp normal -> warning -> critical, and its priority rises within 1 s", () => {
    const scene = plant(), sim = new Simulation(scene, scene.labels, industrial);
    sim.setMode("walk");
    sim.player.x = 0; sim.player.z = 8; sim.player.yaw = 0; sim.step(0);
    run(sim, 4);
    const priority = () => rankLive(inputsOf(sim), act("monitor")).find((p) => p.id === "machine_1_lamp")!;
    const authored = priority();
    const first = sim.interact()!;
    expect([first.id, first.kind]).toEqual(["machine_1_lamp", "lamp"]);
    run(sim, 4);
    const normal = priority();
    sim.interact(); run(sim, 0.5);
    const warning = priority();
    sim.interact(); run(sim, 0.5);
    const critical = priority();
    expect([normal.health, warning.health, critical.health]).toEqual(["normal", "warning", "critical"]);
    expect(warning.priority).toBeGreaterThan(Math.max(normal.priority, authored.priority));
    expect(critical.priority).toBeGreaterThan(warning.priority);
    expect([...sim.faultsFound]).toEqual(["machine_1_lamp"]); // E on a lamp already in warning counts as found
    expect(originalColors(sim.scene.meshes.get("machine_1_lamp")!).emissive[0]).toBeCloseTo(1);
    sim.dispose();
    expect(originalColors(scene.meshes.get("machine_1_lamp")!).emissive[1]).toBeCloseTo(0.8);
  });
  it("tracks a moving object: velocity, approach, and a box that changes over three frames", () => {
    const scene = sceneOf([["floor", [40, 0.1, 40], [0, -0.05, 0], "floor", "surface_path"], ["van_1", [1, 1, 1], [0, 1.7, -6], "van", "agent"]]);
    const sim = new Simulation(scene, scene.labels, manifestById("road"));
    sim.setMode("walk");
    sim.player.x = 0; sim.player.z = 8; sim.player.yaw = 0;
    const rects: number[] = [];
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 10; k++) { scene.meshes.get("van_1")!.position.z += 0.1; sim.step(1 / 30); }
      rects.push(priorityBoxes(sim.scene.meshes, sim.labels, rankLive(inputsOf(sim), manifestById("road")!.activities[0]), null,
        sim.camera, 400, 500).find((b) => b.ids.includes("van_1"))!.rect.w);
    }
    expect(rects[1]).toBeGreaterThan(rects[0]); expect(rects[2]).toBeGreaterThan(rects[1]);
    const seen = sim.perception.objects.get("van_1")!;
    expect(seen.trend).toBe("approaching");
    expect(seen.ttc).toBeGreaterThan(0);
  });
});

describe("correction cache", () => {
  const mesh = () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: 0x000000 })) as unknown as SVMesh;
    m.userData.sv = { id: "l", cls: "light", tags: ["signal"] };
    return m;
  };
  const sent = (e: number[]) => ({ objects: [{ id: "l", albedo_rgb: [0, 0, 0], emissive_rgb: e }] }) as unknown as Snapshot;
  const reply = (e: number[]) => ({ palette_overrides: [{ id: "l", albedo: [0, 0, 0], emissive: e }] }) as unknown as Overrides;
  it("blends into a new correction, and gives a returning lamp state its own colours at once", () => {
    const m = mesh(), meshes = new Map([["l", m]]), cache = createCorrectionCache();
    setEmissive(m, [1, 0, 0]);
    cache.absorb(sent([1, 0, 0]), reply([0.2, 0, 0]), true);
    const first = cache.frame(meshes, 1, 0.05).overrides.palette_overrides![0].emissive![0];
    expect(first).toBeLessThan(1); expect(first).toBeGreaterThan(0.2);
    for (let i = 0; i < 60; i++) cache.frame(meshes, 1, 0.05);
    setEmissive(m, [0, 1, 0]);
    expect(cache.solved("l", m)).toBe(false);
    expect(cache.frame(meshes, 1, 0.05).overrides.palette_overrides).toHaveLength(0);
    cache.absorb(sent([0, 1, 0]), reply([0, 0.5, 0.5]), false);
    for (let i = 0; i < 60; i++) cache.frame(meshes, 1, 0.05);
    setEmissive(m, [1, 0, 0]);
    expect(cache.frame(meshes, 1, 0.001).overrides.palette_overrides![0].emissive![0]).toBeCloseTo(0.2);
  });
  it("does not count an entry with the object's own colours, and is quiet when nothing changes", () => {
    const m = mesh(), meshes = new Map([["l", m]]), cache = createCorrectionCache();
    cache.absorb(sent([0, 0, 0]), reply([0, 0, 0]), true);
    expect(cache.frame(meshes, 1, 0.1).overrides.palette_overrides).toHaveLength(0);
    expect(cache.frame(meshes, 1, 0.1).dirty).toBe(false);
    expect(stateKey([0, 0, 0], [0, 0, 0])).toBe(stateKey([0.001, 0, 0], [0, 0, 0]));
  });
  it("a rollback (restore) shows the authored colour on the next frame, without fading back through the corrected colour", () => {
    const m = mesh(), meshes = new Map([["l", m]]), cache = createCorrectionCache();
    setEmissive(m, [1, 0, 0]);
    cache.absorb(sent([1, 0, 0]), reply([0.2, 0, 0]), true);
    for (let i = 0; i < 60; i++) cache.frame(meshes, 1, 0.05);
    cache.absorb(sent([1, 0, 0]), { palette_overrides: [] } as unknown as Overrides, false);
    // without restore: still drawn (fading) on the next frame
    expect(cache.frame(meshes, 1, 0.05).overrides.palette_overrides).toHaveLength(1);
    cache.absorb(sent([1, 0, 0]), reply([0.2, 0, 0]), false);
    for (let i = 0; i < 60; i++) cache.frame(meshes, 1, 0.05);
    cache.absorb(sent([1, 0, 0]), { palette_overrides: [] } as unknown as Overrides, false);
    cache.restore(["l"]);
    expect(cache.frame(meshes, 1, 0.05).overrides.palette_overrides).toHaveLength(0);
  });
});

describe("road stand-in", () => {
  it("is the traffic scene: moving cars, signals and crossings; parking is hidden with its reason", async () => {
    const scene = await buildTrafficScene();
    const road = manifestById("road")!;
    const sim = new Simulation(scene, scene.labels, road);
    const found = discover(road.activities, [...scene.meshes.keys()].map((id) => sim.desc(id)), sim.world.hasFloor);
    expect(found.offered.map((a) => a.id)).toEqual(["cross_road", "walk_pavement", "drive_car", "free_explore"]);
    expect(found.hidden[0]).toMatchObject({ id: "park" });
    expect(found.hidden[0].reason).toContain("parking");
    expect(sim.world.hasFloor).toBe(true);
    run(sim, 1);
    expect([...sim.perception.objects].some(([id, o]) => o.moving && scene.labels[id].noun === "car")).toBe(true);
    sim.dispose(); scene.driver!.dispose();
  });
});
