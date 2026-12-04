// THE one simulation behind every view: one scene graph, one camera, one clock. It owns the animation, the player, the
// vehicle, the orbit, what E changed and what perception sees. No WebGL, no React: all three panels render this state.
import * as THREE from "three";
import { look, setKeys, spawnPlayer, stepPlayer, zoom, type Player } from "../../../adapters/threejs/play/movement";
import { lampStateFrom } from "../explore/lamps";
import { originalColors, setEmissive, type SVMesh } from "../../../adapters/threejs/snapshot";
import { roleOf } from "../explore/context";
import { updateLampStates } from "../explore/lamps";
import { matches, wordsOf, type ObjectDesc } from "../library/match";
import type { SceneManifest } from "../library/types";
import { fitFov } from "../sim/view/layout";
import { createAnimator } from "../uploadScene/animation";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import {
  buildWorld, carry, clearance, drivePose, egoSpec, flyOrbit, openHeading, orbitCamera, startOrbit, stepCar, vehicleNode,
  type Car, type CarSpec, type ControlMode, type Orbit, type World,
} from "./controls";
import { meshNames } from "./naming";
import { createPerception, type Perception } from "./perception";
import { animatedIds, nounOf, worldBoxOf } from "./state";

export const EGO = "generic vehicle";
const LOOK_RATE = 0.004;
type Rgb = [number, number, number];
/** what a stepped lamp emits: normal -> warning -> critical */
export const LAMP_STEPS: { name: "normal" | "warning" | "critical"; emissive: Rgb }[] = [
  { name: "normal", emissive: [0.02, 0.8, 0.2] }, { name: "warning", emissive: [1, 0.38, 0] }, { name: "critical", emissive: [1, 0.03, 0.02] },
];
const SWITCH_ON: Rgb = [0.05, 0.75, 0.2];

export type InteractKind = "collect" | "select" | "lamp" | "door" | "switch";
export interface Interaction {
  id: string; kind: InteractKind; noun: string; role: string;
  /** what E just did, in words */
  result: string;
  simulated?: string;
}

export interface SimKeys { forward: number; right: number; turn: number; sprint: boolean; handbrake: boolean }
export function simKeys(held: ReadonlySet<string>): SimKeys {
  const on = (...keys: string[]) => (keys.some((k) => held.has(k)) ? 1 : 0);
  return {
    forward: on("w", "arrowup") - on("s", "arrowdown"), right: on("d") - on("a"), turn: on("arrowright") - on("arrowleft"),
    sprint: held.has("shift"), handbrake: held.has(" "),
  };
}
export const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]);

interface Driving { id: string; car: Car; spec: CarSpec; carried: ReturnType<typeof carry> | null; blocks: World["ground"]["blocks"] }

export class Simulation {
  time = 0;
  mode: ControlMode = "orbit";
  cabin = false;
  vehicle = EGO;
  readonly keys = new Set<string>();
  readonly world: World;
  readonly player: Player;
  readonly orbit: Orbit;
  readonly camera: THREE.PerspectiveCamera;
  readonly perception: Perception;
  /** found over the first 12 s of the file's clips: which meshes move, and which change their lamp state */
  readonly animated: { moving: Set<string>; changing: Set<string> };
  readonly collected: string[] = [];
  followed: string | null = null;
  lastInteraction: Interaction | null = null;
  faultsFound = new Set<string>();
  private driving: Driving | null = null;
  private readonly animator;
  /** measurements compare correction paths on one view: the world stands still, the clock runs on */
  worldPaused = false;
  private readonly ego = new THREE.Group();
  private readonly spec: CarSpec;
  /** what E changed, put back by dispose() */
  private readonly lamps = new Map<string, { step: number; base: Rgb; forced: Rgb | null }>();
  private readonly doors = new Map<string, THREE.Vector3>();
  private readonly hidden = new Set<SVMesh>();
  private descs = new Map<string, { label: object; desc: ObjectDesc }>();
  private lampClock = 0;
  private demoLamps: string[] = [];
  private readonly demoBase = new Map<string, Rgb>();

  constructor(readonly scene: UploadedScene, public labels: Labels, readonly manifest: SceneManifest | null) {
    this.animated = animatedIds(scene);
    const driver = scene.driver;
    this.world = buildWorld(scene, (id) => this.animated.moving.has(id) || !!driver?.dynamic(id));
    if (driver?.bounds) Object.assign(this.world.ground, driver.bounds);
    const ground = this.world.ground;
    this.animator = createAnimator(scene.animation, scene.meshes.values());
    this.player = spawnPlayer(ground);
    // the author's heading stands unless it is blocked right in front
    if (clearance(ground, this.player.x, this.player.z, this.player.yaw, 2 * this.world.height) < this.world.height) {
      this.player.yaw = openHeading(ground, this.player.x, this.player.z, this.player.yaw, 3 * ground.speed);
    }
    this.player.pitch = 0;
    this.camera = new THREE.PerspectiveCamera(60, 16 / 9, Math.max(0.005, 0.03 * this.world.height), Math.max(1000, 20 * this.world.extent));
    this.orbit = startOrbit(this.world, this.world.hasFloor && !!scene.spawn, this.player);
    this.perception = createPerception(Math.min(1, this.world.height / 1.7));
    this.spec = egoSpec(this.world);
    const paint = new THREE.MeshStandardMaterial({ color: 0x3d6fd6, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(this.spec.width, 0.55 * this.spec.height, this.spec.length), paint);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.85 * this.spec.width, 0.45 * this.spec.height, 0.45 * this.spec.length), paint);
    body.position.y = 0.4 * this.spec.height; top.position.set(0, 0.9 * this.spec.height, 0.08 * this.spec.length);
    this.ego.add(body, top);
    this.applyDemo();
    this.step(0);
  }

  /** the manifest's demo state: at most one warning and one critical lamp, everything else normal (simulated, like E) */
  private applyDemo() {
    const demo = this.manifest?.interaction?.demo;
    if (!demo) return;
    const ids = [...this.scene.meshes.keys()].filter((id) => this.cycles(id)).sort();
    for (const [step, re] of [[1, demo.warning], [2, demo.critical]] as const) {
      const id = re && ids.find((i) => re.test(i));
      const m = id ? this.scene.meshes.get(id) : null;
      if (!id || !m) continue;
      const state = { step, base: [...originalColors(m).emissive] as Rgb, forced: [...LAMP_STEPS[step].emissive] as Rgb };
      this.lamps.set(id, state); paintEmission(m, state.forced);
    }
    this.demoLamps = ids.filter((id) => !this.lamps.has(id));
  }

  /** animation or the file may turn another lamp red or amber: hold it at normal (green) */
  private holdDemo() {
    for (const id of this.demoLamps) {
      const m = this.scene.meshes.get(id);
      if (!m || this.lamps.has(id)) continue;
      const cat = lampStateFrom(originalColors(m).emissive);
      if (cat === "red" || cat === "amber") {
        if (!this.demoBase.has(id)) this.demoBase.set(id, [...originalColors(m).emissive] as Rgb);
        paintEmission(m, LAMP_STEPS[0].emissive);
      }
    }
  }

  desc(id: string): ObjectDesc {
    const label = this.labels[id], memo = this.descs.get(id);
    if (memo && memo.label === label) return memo.desc;
    const m = this.scene.meshes.get(id)!, n = meshNames(m);
    const desc = { words: wordsOf(id, n.node, n.mesh, n.parent, n.material, label ? nounOf(label) : ""),
      role: label?.role ?? roleOf(label?.class ?? "object") };
    if (label) this.descs.set(id, { label, desc });
    return desc;
  }

  /** objects the manifest lets you drive: the highest vehicle-sized node of each, never one the file itself moves */
  vehicles(): { name: string; node: THREE.Object3D }[] {
    const match = this.manifest?.drivable?.match;
    if (!match || this.scene.driver) return [];
    const found = new Map<THREE.Object3D, string>();
    for (const [id, m] of this.scene.meshes) {
      if (this.animated.moving.has(id) || !matches(match, this.desc(id))) continue;
      const node = vehicleNode(m, this.scene.root, Math.max(8, 4 * this.world.height));
      if (node !== m && !found.has(node)) found.set(node, node.name || id);
    }
    return [...found].slice(0, 12).map(([node, name]) => ({ node, name }));
  }

  /** a control mode change keeps the scene, the clock and where you are */
  setMode(mode: ControlMode) {
    const wanted = this.world.hasFloor ? mode : "orbit";
    if (wanted === this.mode) return;
    if (this.driving) this.leaveCar();
    this.keys.clear();
    this.mode = wanted;
    if (wanted === "drive") this.enterCar();
    this.pose();
  }

  setVehicle(name: string) {
    if (name === this.vehicle) return;
    this.vehicle = name;
    if (this.mode === "drive") { this.leaveCar(); this.enterCar(); }
  }

  private enterCar() {
    const ground = this.world.ground, blocks = ground.blocks;
    const found = this.vehicles().find((v) => v.name === this.vehicle);
    if (found) {
      const own = new THREE.Box3().setFromObject(found.node);
      // its own collision box must not hold it
      ground.blocks = blocks.filter((b) => !(b.minX < own.max.x && b.maxX > own.min.x && b.minZ < own.max.z && b.maxZ > own.min.z));
      const carried = carry(found.node);
      this.driving = { id: found.name, car: { ...carried.start }, spec: { ...carried.spec, maxSpeed: this.spec.maxSpeed, accel: this.spec.accel }, carried, blocks };
    } else {
      this.scene.root.add(this.ego);
      this.driving = { id: EGO, car: drivePose(this.world, this.spec, this.player.x, this.player.z, this.player.yaw), spec: this.spec, carried: null, blocks };
    }
  }

  private leaveCar() {
    const d = this.driving;
    if (!d) return;
    // step out where the car stopped
    if (!d.carried) Object.assign(this.player, { x: d.car.x, z: d.car.z, yaw: d.car.yaw, vx: 0, vz: 0, pitch: 0 });
    d.carried?.restore();
    this.scene.root.remove(this.ego);
    this.world.ground.blocks = d.blocks;
    this.driving = null;
  }

  get car(): (Car & { id: string }) | null { return this.driving ? { ...this.driving.car, id: this.driving.id } : null; }

  look(dx: number, dy: number) {
    if (this.mode === "orbit") {
      this.orbit.azimuth -= dx * LOOK_RATE;
      this.orbit.elevation = Math.min(1.45, Math.max(-1.45, this.orbit.elevation + dy * LOOK_RATE));
    } else if (this.mode === "walk") look(this.player, dx * LOOK_RATE, dy * LOOK_RATE);
  }

  zoomBy(factor: number) {
    const e = this.world.extent;
    if (this.mode === "orbit") this.orbit.radius = Math.min(10 * e, Math.max(0.05 * e, this.orbit.radius * factor));
    else zoom(this.player, factor);
  }

  private pose() {
    const camera = this.camera, ground = this.world.ground, d = this.driving;
    if (d) {
      const c = d.car, L = d.spec.length, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
      this.ego.position.set(c.x, ground.floorY, c.z);
      this.ego.rotation.y = c.yaw;
      this.ego.visible = !this.cabin;
      if (this.cabin) {
        camera.position.set(c.x, Math.max(ground.eye - 0.2 * this.world.height, ground.floorY + 1.05 * d.spec.height), c.z);
        camera.rotation.set(-0.04, c.yaw, 0, "YXZ");
      } else {
        camera.position.set(c.x - fx * 1.9 * L, ground.floorY + 1.1 * L, c.z - fz * 1.9 * L);
        camera.lookAt(c.x + fx * L, ground.floorY + 0.25 * L, c.z + fz * L);
      }
      camera.fov = fitFov(60, camera.aspect);
    } else if (this.mode === "orbit") {
      orbitCamera(this.orbit, camera);
      camera.fov = fitFov(45, camera.aspect);
    } else {
      camera.position.set(this.player.x, ground.eye, this.player.z);
      camera.rotation.set(this.player.pitch, this.player.yaw, 0, "YXZ");
      camera.fov = fitFov(60 * this.player.zoom, camera.aspect);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  /** one tick of the shared clock -> the ids whose lamp or material state changed */
  step(dt: number): string[] {
    this.time += dt;
    const moved = this.worldPaused ? 0 : dt;
    this.animator.update(moved);
    this.scene.driver?.update(moved);
    for (const [id, l] of this.lamps) { const m = this.scene.meshes.get(id); if (m && l.forced) paintEmission(m, l.forced); }
    const k = simKeys(this.keys);
    if (this.driving) {
      const d = this.driving;
      d.car = stepCar(this.world.ground, d.car, { throttle: k.forward, steer: k.right || k.turn, handbrake: k.handbrake }, d.spec, dt);
      d.carried?.move(d.car);
    } else if (this.mode === "orbit") {
      if (k.forward || k.right) flyOrbit(this.orbit, k.forward, k.right, dt);
      this.orbit.azimuth += k.turn * 1.5 * dt;
    } else {
      setKeys(this.player, k);
      stepPlayer(this.player, this.world.ground, dt);
    }
    this.pose();
    if ((this.lampClock -= dt) <= 0) { this.lampClock = 0.1; this.holdDemo(); updateLampStates(this.scene.meshes.values()); }
    this.scene.root.updateMatrixWorld(true);
    return this.perception.update(this.scene.meshes, this.labels, this.camera.position, this.time, dt, (id) => {
      const stepped = this.lamps.get(id);
      return stepped?.forced && this.cycles(id) ? LAMP_STEPS[stepped.step].name : null;
    });
  }

  /** whether E steps this lamp through normal, warning and critical */
  private cycles(id: string) {
    const rule = this.manifest?.interaction?.cycleLamps;
    return !!rule && this.scene.meshes.has(id) && matches(rule, this.desc(id));
  }

  kindOf(id: string): InteractKind | null {
    const m = this.scene.meshes.get(id), label = this.labels[id];
    if (!m || !label || !m.visible) return null;
    const desc = this.desc(id), rules = this.manifest?.interaction;
    if (rules?.items && matches(rules.items.match, desc)) return rules.items.effect;
    if (desc.role === "status_indicator") return "lamp";
    if (/\b(door|gate|hatch|flap)s?\b/.test(desc.words)) return "door";
    return desc.role === "interactive" ? "switch" : null;
  }

  /** the nearest interactive object within reach and roughly ahead (of the player or the car) */
  nearest(): { id: string; distance: number } | null {
    if (this.mode === "orbit") return null;
    const at = this.driving?.car ?? this.player, fx = -Math.sin(at.yaw), fz = -Math.cos(at.yaw);
    const reach = this.reach, box = new THREE.Box3(), p = new THREE.Vector3(), eye = new THREE.Vector3(at.x, this.world.ground.eye, at.z);
    let best: { id: string; distance: number; score: number } | null = null;
    for (const [id, m] of this.scene.meshes) {
      worldBoxOf(m, box);
      box.clampPoint(eye, p);
      const dx = p.x - at.x, dz = p.z - at.z, distance = Math.hypot(dx, dz);
      if (distance > reach || Math.abs(p.y - eye.y) > 2 * this.world.height) continue;
      box.getCenter(p);
      const ahead = Math.hypot(p.x - at.x, p.z - at.z);
      const angle = ahead > 1e-6 ? Math.acos(Math.max(-1, Math.min(1, ((p.x - at.x) * fx + (p.z - at.z) * fz) / ahead))) : 0;
      if (angle > 1.2 && distance > 0.3 * reach) continue;
      const score = distance + 0.6 * reach * angle;
      if ((!best || score < best.score) && this.kindOf(id)) best = { id, distance, score };
    }
    return best;
  }
  get reach() { return Math.max(0.5, 1.5 * this.world.height); }

  /** E: a visible change of the nearest interactive object, and its information */
  interact(): Interaction | null {
    const near = this.nearest();
    if (!near) return (this.lastInteraction = null);
    const id = near.id, m = this.scene.meshes.get(id)!, label = this.labels[id], kind = this.kindOf(id)!, desc = this.desc(id);
    const rules = this.manifest?.interaction, health = this.perception.objects.get(id)?.health;
    let result: string;
    if (health === "warning" || health === "critical") this.faultsFound.add(id);
    if (kind === "collect") {
      m.visible = false; this.hidden.add(m); this.collected.push(id);
      result = `collected (${this.collected.length} ${rules!.items!.counter})`;
    } else if (kind === "select") {
      this.followed = this.followed === id ? null : id;
      result = this.followed ? "selected: its box follows it" : "no longer followed";
    } else if (kind === "lamp") {
      const stepped = this.cycles(id);
      const state = this.lamps.get(id) ?? { step: -1, base: [...originalColors(m).emissive] as Rgb, forced: null };
      const count = stepped ? LAMP_STEPS.length : 1;
      state.step = state.step + 1 >= count ? -1 : state.step + 1;
      const lit = Math.max(...state.base) > 0.05;
      state.forced = state.step < 0 ? null : stepped ? LAMP_STEPS[state.step].emissive : lit ? [0, 0, 0] : [...SWITCH_ON];
      paintEmission(m, state.forced ?? state.base);
      this.lamps.set(id, state);
      result = state.step < 0 ? "released: back to the scene's own state" : stepped ? `set to ${LAMP_STEPS[state.step].name} (simulated)` : lit ? "switched off" : "switched on";
    } else if (kind === "door" && !this.animated.moving.has(id)) {
      const open = this.doors.get(id);
      if (open) { m.position.copy(open); this.doors.delete(id); result = "closed"; }
      else {
        this.doors.set(id, m.position.clone());
        const size = worldBoxOf(m).getSize(new THREE.Vector3());
        const to = m.getWorldPosition(new THREE.Vector3());
        if (size.x > size.z) to.x += 0.9 * size.x; else to.z += 0.9 * size.z;
        m.position.copy(m.parent!.worldToLocal(to));
        result = "opened";
      }
    } else {
      const on = this.lamps.get(id);
      if (on) { paintEmission(m, on.base); this.lamps.delete(id); result = "switched off"; }
      else {
        this.lamps.set(id, { step: 0, base: [...originalColors(m).emissive] as Rgb, forced: [...SWITCH_ON] });
        paintEmission(m, SWITCH_ON);
        result = "switched on";
      }
    }
    this.step(0);
    const simulated = rules?.simulated && matches(rules.simulated.match, desc) ? rules.simulated.text : undefined;
    return (this.lastInteraction = { id, kind, noun: nounOf(label), role: desc.role, result, simulated });
  }

  dispose() {
    this.leaveCar();
    for (const [id, l] of this.lamps) { const m = this.scene.meshes.get(id); if (m) paintEmission(m, l.base); }
    for (const [id, e] of this.demoBase) { const m = this.scene.meshes.get(id); if (m) paintEmission(m, e); }
    for (const [id, p] of this.doors) this.scene.meshes.get(id)?.position.copy(p);
    for (const m of this.hidden) m.visible = true;
    this.ego.traverse((o) => { (o as THREE.Mesh).geometry?.dispose?.(); });
    this.animator.dispose();
    this.scene.root.updateMatrixWorld(true);
  }
}

/** an authored emission (not a correction): into the saved original once the adapter holds one */
function paintEmission(m: SVMesh, e: readonly number[]) {
  const saved = m.userData.svOrig as { albedo: Rgb; emissive: Rgb } | undefined;
  if (saved) m.userData.svOrig = { albedo: saved.albedo, emissive: [...e] };
  setEmissive(m, e);
}
