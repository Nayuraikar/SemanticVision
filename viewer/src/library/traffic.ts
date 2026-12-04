// The road stand-in: the app's own traffic intersection (adapters/threejs/trafficSim.ts), handed to the viewer in the
// same shape as a loaded GLB. Cars and pedestrians come and go, so the mesh table is kept in step every frame.
import * as THREE from "three";
import { initPhysics } from "../../../adapters/threejs/physics";
import { svMeshes, type SVMesh, type SVTag } from "../../../adapters/threejs/snapshot";
import { TrafficSim } from "../../../adapters/threejs/trafficSim";
import { dressNew } from "../live/scenery/road";
import type { Label, UploadedScene } from "../uploadScene/uploadedScene";

export const TRAFFIC_SEED = 1;
const WARMUP_S = 8, RESTART_S = 110;
const SURFACE = new Set(["road", "sidewalk", "grass", "crosswalk", "road_marking"]);
const HAZARD = new Set(["cone", "barrier", "smoke"]);
const AGENT = new Set(["car", "pedestrian", "worker"]);

export function trafficLabel(sv: SVTag): Label {
  const base = { state: sv.state ?? "default", source: "file" as const };
  const label = (cls: string, noun: string, role: Label["role"], tags: string[]): Label =>
    ({ ...base, class: cls, noun, role, task_tags: tags });
  if (sv.cls === "light") return label("light", sv.id.startsWith("sig_") ? "traffic signal" : "warning lamp", "status_indicator", ["signal"]);
  if (sv.cls === "indicator") return label("indicator", sv.id.endsWith("_brake") ? "brake light" : "vehicle indicator", "status_indicator", ["signal"]);
  const role = AGENT.has(sv.cls) ? "agent" : SURFACE.has(sv.cls) ? "surface_path" : HAZARD.has(sv.cls) ? "hazard" : "structure_decor";
  return label(sv.cls, sv.cls.replace("_", " "), role, [...(sv.tags ?? [])]);
}

export async function buildTrafficScene(): Promise<UploadedScene> {
  await initPhysics();
  const sim = new TrafficSim({ seed: TRAFFIC_SEED, scenario: "normal", env: "day" });
  for (let i = 0; i < WARMUP_S * 60; i++) sim.tick();
  const root = sim.scene;
  const meshes = new Map<string, SVMesh>(), labels: UploadedScene["labels"] = {};
  /** adds new vehicles and pedestrians, drops the ones that left; true when the set changed */
  const sync = () => {
    const present = new Set<SVMesh>();
    let changed = false;
    for (const m of svMeshes(root)) {
      const sv = m.userData.sv as SVTag;
      if (sv.cls === "sky") continue; // a 600 m backdrop: not an object, and it would set the scene's size
      present.add(m);
      if (meshes.get(sv.id) === m) continue;
      m.name = sv.id;
      m.userData.svNames = { node: sv.id, mesh: "", parent: "", material: "" };
      meshes.set(sv.id, m);
      dressNew(root, m);
      labels[sv.id] = trafficLabel(sv);
      changed = true;
    }
    for (const [id, m] of meshes) if (!present.has(m)) { meshes.delete(id); delete labels[id]; changed = true; }
    return changed;
  };
  sync();
  const spawn = new THREE.PerspectiveCamera(50);
  spawn.name = "fp_camera_spawn";
  spawn.position.set(-6.2, 1.85, 11);
  spawn.lookAt(1, 1.6, 1);
  spawn.updateMatrixWorld(true);
  return {
    root, camera: sim.camera, meshes, labels, skipped: {}, spawn, defaultLighting: false, warnings: [], hash: "", scale: 1,
    animation: { model: root, clips: [], pointers: [], defaults: new Map(), unsupported: 0 },
    driver: {
      update(dt: number) {
        sim.advance(Math.min(dt, 0.25));
        if (sim.time > RESTART_S) sim.reset();
        root.userData.svEvents = [];
        return sync();
      },
      /** moving things: never a fixed collision box */
      dynamic: (id: string) => { const c = labels[id]?.class; return c === "car" || c === "pedestrian" || c === "indicator"; },
      bounds: { minX: -34, maxX: 34, minZ: -34, maxZ: 34 },
      dispose() { sim.physics?.free(); sim.physics = null; },
    },
  };
}
