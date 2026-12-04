// Activity -> how you move. Walking (collision with the model's bounds and boxes), a bicycle-model ego vehicle held to
// the floor plane, and an orbit / fly camera for free exploring and for models without a floor.
import * as THREE from "three";
import type { Box, Ground } from "../../../adapters/threejs/play/movement";
import { generateGround, EYE_HEIGHT } from "../explore/ground";
import type { UploadedScene } from "../uploadScene/uploadedScene";

export type ControlMode = "walk" | "drive" | "orbit";
export const MODE_NAMES: Record<ControlMode, string> = { walk: "Walk", drive: "Drive", orbit: "Orbit" };
export const MODE_HELP: Record<ControlMode, string> = {
  walk: "W A S D move · mouse or drag to look · Shift run · E interact · C compare",
  drive: "W / ↑ accelerate · S / ↓ brake, reverse · A D steer · Space handbrake · C compare",
  orbit: "drag to orbit · scroll to zoom · W A S D pan · C compare",
};
export const NO_FLOOR = "This model has no floor to walk on: orbit mode is used.";
/** a floor must cover this share of the model's footprint */
const MIN_FLOOR_COVER = 0.25;

export interface World {
  ground: Ground & { floorY: number };
  hasFloor: boolean;
  box: THREE.Box3;
  /** eye height above the floor, scaled to the model */
  height: number;
  /** the larger horizontal side */
  extent: number;
}

const blocked = (blocks: readonly Box[], x: number, z: number) =>
  blocks.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
export const open = (g: Box & { blocks: readonly Box[] }, x: number, z: number) =>
  x >= g.minX && x <= g.maxX && z >= g.minZ && z <= g.maxZ && !blocked(g.blocks, x, z);

/** free distance along a heading (yaw 0 looks along -z), up to `limit` */
export function clearance(g: Ground, x: number, z: number, yaw: number, limit: number, half = 0): number {
  const step = limit / 40, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (let d = step; d <= limit + 1e-9; d += step) {
    if (![-half, 0, half].every((s) => open(g, x + fx * d - fz * s, z + fz * d + fx * s))) return d - step;
  }
  return limit;
}

/** `preferred` unless it is cramped, else the most open of 16 headings */
export function openHeading(g: Ground, x: number, z: number, preferred: number, limit: number, half = 0): number {
  if (clearance(g, x, z, preferred, limit, half) >= limit - 1e-9) return preferred;
  const turns = Array.from({ length: 16 }, (_, k) => preferred + (k * Math.PI) / 8);
  const room = turns.map((a) => clearance(g, x, z, a, limit, half));
  return turns[room.reduce((b, v, i) => (v > room[b] + 1e-9 ? i : b), 0)];
}

/** `moving`: objects that move are never a fixed collision box */
export function buildWorld(scene: UploadedScene, moving: (id: string) => boolean = () => false): World {
  scene.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const m of scene.meshes.values()) box.expandByObject(m);
  const size = box.getSize(new THREE.Vector3()), extent = Math.max(size.x, size.z, 1e-3);
  const height = Math.min(EYE_HEIGHT, 0.18 * extent);
  const spawn = scene.spawn?.name === "fp_camera_spawn" ? scene.spawn : null;
  const ground = generateGround([...scene.meshes].filter(([id]) => !moving(id)).map(([, m]) => m), spawn, height);
  // a file's spawn may stand above a platform that is not the model's lowest floor: take what is under the eye
  if (spawn) {
    const ray = new THREE.Raycaster(new THREE.Vector3(ground.start.x, ground.eye, ground.start.z), new THREE.Vector3(0, -1, 0));
    const under = ray.intersectObjects([...scene.meshes.values()], false).find((h) => h.distance > 0.5);
    if (under && under.distance < 3) ground.floorY = under.point.y;
  }
  const inset = 0.01 * extent, at = ground.start;
  Object.assign(ground, {
    minX: Math.min(box.min.x + inset, at.x), maxX: Math.max(box.max.x - inset, at.x),
    minZ: Math.min(box.min.z + inset, at.z), maxZ: Math.max(box.max.z - inset, at.z),
    speed: height >= EYE_HEIGHT - 1e-6 ? Math.min(3.5, ground.speed) : 1.5 * height,
  });
  return { ground, hasFloor: ground.floorCover >= MIN_FLOOR_COVER, box, height: spawn ? ground.eye - ground.floorY : height, extent };
}

// ---- ego vehicle: kinematic bicycle model ------------------------------------------------------------------
export interface Car { x: number; z: number; yaw: number; v: number; steer: number }
export interface CarSpec { length: number; width: number; height: number; maxSpeed: number; accel: number }
export interface DriveKeys { throttle: number; steer: number; handbrake?: boolean }
export const MAX_STEER = 0.55;
const STEER_RATE = 2.5, DRAG = 0.6, REVERSE = 0.35, HANDBRAKE = 4;

export function egoSpec(world: World): CarSpec {
  const length = 2.1 * world.height, maxSpeed = 2.5 * world.ground.speed;
  return { length, width: 0.45 * length, height: 0.3 * length, maxSpeed, accel: maxSpeed / 2.5 };
}

export function carFits(g: Ground, c: Pick<Car, "x" | "z" | "yaw">, s: CarSpec): boolean {
  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  return [-0.5, 0, 0.5].every((a) => [-0.5, 0.5].every((b) =>
    open(g, c.x + fx * a * s.length - fz * b * s.width, c.z + fz * a * s.length + fx * b * s.width)));
}

/** A / D steer, W throttle, S brake then reverse. A move into a block or out of bounds stops the car instead. */
export function stepCar(g: Ground, car: Car, keys: DriveKeys, spec: CarSpec, dt: number): Car {
  const target = keys.steer * MAX_STEER;
  const steer = car.steer + Math.max(-STEER_RATE * dt, Math.min(STEER_RATE * dt, target - car.steer));
  let v = car.v;
  // the handbrake wins over the throttle and never reverses
  if (keys.handbrake) v = Math.sign(v) * Math.max(0, Math.abs(v) - HANDBRAKE * spec.accel * dt);
  else if (keys.throttle > 0) v += spec.accel * dt;
  else if (keys.throttle < 0) v -= (v > 0 ? 2 : 1) * spec.accel * dt;
  else v *= Math.exp(-DRAG * dt);
  v = Math.max(-REVERSE * spec.maxSpeed, Math.min(spec.maxSpeed, v));
  const wheelbase = 0.65 * spec.length;
  // positive steer turns right, which lowers yaw
  const yaw = car.yaw - (v / wheelbase) * Math.tan(steer) * dt;
  const next = { x: car.x - Math.sin(yaw) * v * dt, z: car.z - Math.cos(yaw) * v * dt, yaw, v, steer };
  // a car that already overlaps something (an authored parking spot) may still leave it
  return carFits(g, next, spec) || !carFits(g, car, spec) ? next : { ...car, v: 0, steer };
}

/** a spot near (x, z) with room for the car and the longest clear run ahead */
export function drivePose(world: World, spec: CarSpec, x: number, z: number, yaw: number): Car {
  const g = world.ground, limit = 4 * spec.length;
  let best: Car = { x, z, yaw, v: 0, steer: 0 }, score = -1;
  for (let ring = 0; ring <= 12; ring++) {
    for (let k = 0; k < (ring ? 12 : 1); k++) {
      const r = (ring * world.extent) / 30, a = (k * Math.PI) / 6;
      const px = x + r * Math.sin(a), pz = z + r * Math.cos(a);
      const h = openHeading(g, px, pz, yaw, limit, spec.width / 2);
      if (!carFits(g, { x: px, z: pz, yaw: h }, spec)) continue;
      const room = clearance(g, px, pz, h, limit, spec.width / 2) - 0.05 * r;
      if (room > score) { best = { x: px, z: pz, yaw: h, v: 0, steer: 0 }; score = room; }
    }
    if (score >= 0.9 * limit) break;
  }
  return best;
}

/** the node that moves when `mesh` is driven: its highest ancestor that is still vehicle sized */
export function vehicleNode(mesh: THREE.Object3D, model: THREE.Object3D, maxSide: number): THREE.Object3D {
  let node = mesh;
  while (node.parent && node.parent !== model && node.parent.name !== "sv_scale") {
    const side = Math.max(...new THREE.Box3().setFromObject(node.parent).getSize(new THREE.Vector3()).toArray());
    if (side > maxSide) break;
    node = node.parent;
  }
  return node;
}

/** moves a scene node with the car, from where it stood; restore() puts it back */
export function carry(node: THREE.Object3D) {
  node.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(node);
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const yaw = size.x > size.z ? Math.PI / 2 : 0; // it faces along its longer horizontal side
  const world = node.matrixWorld.clone(), local = { p: node.position.clone(), q: node.quaternion.clone(), s: node.scale.clone() };
  const spec: CarSpec = { length: Math.max(size.x, size.z), width: Math.min(size.x, size.z), height: size.y, maxSpeed: 0, accel: 0 };
  return {
    start: { x: centre.x, z: centre.z, yaw, v: 0, steer: 0 } as Car, spec,
    move(c: Car) {
      const m = new THREE.Matrix4().makeTranslation(c.x, centre.y, c.z)
        .multiply(new THREE.Matrix4().makeRotationY(c.yaw - yaw))
        .multiply(new THREE.Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z)).multiply(world);
      node.parent!.updateWorldMatrix(true, false);
      m.premultiply(node.parent!.matrixWorld.clone().invert()).decompose(node.position, node.quaternion, node.scale);
      node.updateWorldMatrix(false, true);
    },
    restore() { node.position.copy(local.p); node.quaternion.copy(local.q); node.scale.copy(local.s); node.updateWorldMatrix(false, true); },
  };
}

// ---- orbit / fly -------------------------------------------------------------------------------------------
export interface Orbit { target: THREE.Vector3; radius: number; azimuth: number; elevation: number }

/** the whole model, or with a spawn a view that starts behind it, so an enclosed scene is seen from inside */
export function startOrbit(world: World, spawned = false, at?: { x: number; z: number; yaw: number }): Orbit {
  const target = world.box.getCenter(new THREE.Vector3());
  const diag = world.box.getSize(new THREE.Vector3()).length();
  if (spawned && at) {
    // the camera stands where the author put the viewer, a little above the eye, so it starts inside any walls
    const ahead = Math.min(0.2 * world.extent, 5 * world.height), lift = Math.min(0.9 * ahead, 0.6 * world.height);
    const elevation = Math.asin(lift / ahead), flat = ahead * Math.cos(elevation);
    target.set(at.x - Math.sin(at.yaw) * flat, world.ground.eye + 0.3 * world.height - lift, at.z - Math.cos(at.yaw) * flat);
    return { target, radius: ahead, azimuth: at.yaw, elevation };
  }
  return { target, radius: Math.max(0.65 * diag, 1e-2), azimuth: 0.6, elevation: 0.55 };
}

export function orbitCamera(o: Orbit, camera: THREE.PerspectiveCamera): void {
  const c = Math.cos(o.elevation);
  camera.position.set(Math.sin(o.azimuth) * c, Math.sin(o.elevation), Math.cos(o.azimuth) * c)
    .multiplyScalar(o.radius).add(o.target);
  camera.lookAt(o.target);
}

export function flyOrbit(o: Orbit, forward: number, right: number, dt: number): void {
  const step = 0.6 * o.radius * dt, s = Math.sin(o.azimuth), c = Math.cos(o.azimuth);
  o.target.x += (-s * forward + c * right) * step;
  o.target.z += (-c * forward - s * right) * step;
}
