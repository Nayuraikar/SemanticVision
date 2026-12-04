// What the priority engine reads of every visible, labelled object, from the one simulation.
import * as THREE from "three";
import type { PriorityInput } from "./priority";
import type { Simulation } from "./simulation";
import { projectBox } from "./state";

const SCREEN = 1000;

/** `risk`: the share of confusable pairs per object (activities/priority.cvdShares); missing: unknown */
export function priorityInputs(sim: Simulation, risk: ReadonlyMap<string, number>): PriorityInput[] {
  const centre = new THREE.Vector3(), car = sim.car;
  const player = car ? new THREE.Vector3(car.x, sim.world.ground.eye, car.z) : sim.camera.position;
  const out: PriorityInput[] = [];
  for (const [id, m] of sim.scene.meshes) {
    const seen = sim.perception.objects.get(id);
    if (!seen || !sim.labels[id] || !m.visible) continue;
    const rect = projectBox(seen.box, sim.camera, SCREEN, SCREEN);
    out.push({ id, desc: sim.desc(id), distance: seen.box.getCenter(centre).distanceTo(player),
      screen: rect ? (rect.w * rect.h) / SCREEN ** 2 : 0, moving: seen.moving, trend: seen.trend, ttc: seen.ttc,
      changeAge: seen.changedAt === null ? null : sim.time - seen.changedAt, health: seen.health, redLit: seen.lamp === "red",
      risk: risk.get(id) ?? null });
  }
  return out;
}
