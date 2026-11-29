// View C material state (no WebGL): the corrected pass must show the server's albedo AND emission.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { applyOverrides, exportSnapshot, initPhysics, svMeshes, TrafficSim, type Overrides } from "../../adapters/threejs";
import { ThreePanels } from "./panels";

function setup() {
  const mat = new THREE.MeshStandardMaterial();
  mat.color.setRGB(0.2, 0.02, 0.02);
  mat.emissive.setRGB(1, 0.03, 0.02);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(), mat);
  lamp.userData.sv = { id: "lamp", cls: "light" };
  const scene = new THREE.Scene();
  scene.add(lamp);
  const panels = Object.create(ThreePanels.prototype) as ThreePanels; // constructor needs a GL context
  const ov = { frame: 0, palette_overrides: [{ id: "lamp", albedo: [0.3, 0.1, 0.1], emissive: [0.9, 0.5, 0.4] }] } as Overrides;
  const sent = [{ id: "lamp", emissive_rgb: [1, 0.03, 0.02] }];
  const state = () => [mat.color.toArray(), mat.emissive.toArray()];
  return { scene, lamp, panels, ov, sent, state };
}

describe("ThreePanels corrected pass", () => {
  it("shows corrected albedo and emission in view C and restores the original", () => {
    const { scene, panels, ov, sent, state } = setup();
    panels.setOverrides(scene, ov, applyOverrides, sent);
    expect(state()).toEqual([[0.2, 0.02, 0.02], [1, 0.03, 0.02]]);
    panels.show(scene, "corr");
    expect(state()).toEqual([[0.3, 0.1, 0.1], [0.9, 0.5, 0.4]]);
    panels.show(scene, "orig");
    expect(state()).toEqual([[0.2, 0.02, 0.02], [1, 0.03, 0.02]]);
  });

  it("draws non-colour cues in view C only when they are switched on", () => {
    const { scene, lamp, panels, ov, sent } = setup();
    const cued = { ...ov, cues: [{ id: "lamp", type: "outline", parameters: { width: 0.06 } }] } as Overrides;
    panels.setOverrides(scene, cued, applyOverrides, sent);
    const visible = () => lamp.children.filter((c) => c.userData.svCue).map((c) => c.visible);
    panels.show(scene, "corr");
    expect(visible()).toEqual([false]);
    panels.showCues = true;
    panels.show(scene, "corr");
    expect(visible()).toEqual([true]);
    panels.show(scene, "orig"); // views A and B never show cues
    expect(visible()).toEqual([false]);
  });

  it("corrects exactly the intended signal and brake meshes of the traffic scene, albedo and emission", async () => {
    await initPhysics();
    const sim = new TrafficSim({ seed: 1, scenario: "collision", env: "day" });
    for (let i = 0; i < 384; i++) sim.tick(); // after the collision: brakes and signals lit
    const snap = exportSnapshot(sim.scene, sim.camera, { frame: 0, t: sim.time, observerId: "t0", budgetMs: 500 });
    const lamps = snap.objects!.filter((o) => o.class === "light" || o.class === "indicator");
    const on = (o: (typeof lamps)[number]) => Math.max(...o.emissive_rgb!) > 0.05;
    const targets = [
      lamps.find((o) => o.id.startsWith("sig_") && on(o))!, lamps.find((o) => o.id.endsWith("_brake") && on(o))!,
      lamps.find((o) => o.id.startsWith("sig_") && !on(o))!,
    ];
    const ov = { frame: 0, palette_overrides: targets.map((o, k) => ({ id: o.id, albedo: [0.11 * (k + 1), 0.05, 0.04],
      emissive: [0.2 * (k + 1), 0.06, 0.05] })) } as Overrides;
    const mats = new Map(svMeshes(sim.scene).map((m) => [m.userData.sv.id as string, m.material]));
    const state = (id: string) => [mats.get(id)!.color.toArray(), mats.get(id)!.emissive.toArray()];
    const before = new Map([...mats.keys()].map((id) => [id, state(id)]));
    const panels = Object.create(ThreePanels.prototype) as ThreePanels;
    panels.setOverrides(sim.scene, ov, applyOverrides, snap.objects);
    panels.show(sim.scene, "corr");
    for (const p of ov.palette_overrides!) expect(state(p.id)).toEqual([p.albedo, p.emissive]);
    const changed = [...mats.keys()].filter((id) => JSON.stringify(state(id)) !== JSON.stringify(before.get(id)));
    expect(changed.sort()).toEqual(targets.map((o) => o.id).sort());
    panels.show(sim.scene, "orig");
    for (const id of mats.keys()) expect(state(id)).toEqual(before.get(id));
    sim.physics?.free();
  });

  it("a safety lamp that changed state shows none of the old correction, albedo included", () => {
    const { scene, lamp, panels, ov, sent, state } = setup();
    const asLamp = sent.map((o) => ({ ...o, class: "light", task_tags: ["signal"] }));
    panels.setOverrides(scene, ov, applyOverrides, asLamp);
    panels.show(scene, "corr");
    expect(state()).toEqual([[0.3, 0.1, 0.1], [0.9, 0.5, 0.4]]);
    lamp.userData.svOrig.emissive = [0, 0, 0]; // the signal switches off: the gate never checked this state
    panels.show(scene, "corr");
    expect(state()).toEqual([[0.2, 0.02, 0.02], [0, 0, 0]]);
  });

  it("drops a corrected emission once the lamp changes, also when it changed before the response arrived", () => {
    const { scene, lamp, panels, ov, sent, state } = setup();
    panels.setOverrides(scene, ov, applyOverrides, sent);
    lamp.userData.svOrig.emissive = [0, 0, 0]; // sim switches the signal off
    panels.show(scene, "corr");
    expect(state()[1]).toEqual([0, 0, 0]);
    panels.setOverrides(scene, ov, applyOverrides, sent); // late response for the lit state
    panels.show(scene, "corr");
    expect(state()[1]).toEqual([0, 0, 0]);
  });
});
