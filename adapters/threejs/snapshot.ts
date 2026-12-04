// Three.js adapter: export per-frame Snapshot (SPEC 4.2). Engine code lives only here.
import * as THREE from "three";
import type { Event, SceneObject, Snapshot } from "./protocol.gen";
import { Occluders, exportLightingSH, irradiance, litColor, shadowVisibility } from "./lighting";
import { SCHEMA_VERSION } from "./protocol.gen";

/** Semantic tag carried on each exported Mesh via mesh.userData.sv. */
export interface SVTag {
  id: string;
  cls: string;
  state?: string;
  tags?: string[];
}
export interface OrigColors {
  albedo: [number, number, number];
  emissive: [number, number, number];
}

export type Vec3 = [number, number, number];
export const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const c01 = (x: number) => Math.min(1, Math.max(0, x));

export type SVMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

export function svMeshes(scene: THREE.Object3D): SVMesh[] {
  const out: SVMesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o.userData.sv) out.push(o as SVMesh);
  });
  return out;
}

/** Textured materials: userData.svTexMean is the mean linear colour of the base-colour texture (set by the loader).
 *  An object's albedo is then factor x mean, and an albedo is written back as a tint over the unchanged texture. */
export const MAX_TINT = 8;
const MIN_MEAN = 1e-4;
export const textureMean = (m: SVMesh) => m.material.userData.svTexMean as Vec3 | undefined;

export function setAlbedo(m: SVMesh, a: readonly number[]): void {
  const t = textureMean(m);
  const c = t ? a.map((v, k) => Math.min(MAX_TINT, v / Math.max(t[k], MIN_MEAN))) : a;
  m.material.color.setRGB(c[0], c[1], c[2]);
  followSheen(m, a);
}

/** Cloth shows much of its colour through the sheen lobe, which a base-colour override cannot reach: while the albedo
 *  differs from the authored one, the sheen takes the new colour's hue at its authored strength. */
function followSheen(m: SVMesh, a: readonly number[]): void {
  const mat = m.material as unknown as THREE.MeshPhysicalMaterial;
  if (!(mat.sheen > 0) || !mat.sheenColor) return;
  const authored = (mat.userData.svSheen ??= mat.sheenColor.toArray()) as number[];
  const own = m.userData.svOrig as OrigColors | undefined;
  if (!own || own.albedo.every((v, k) => Math.abs(v - a[k]) < 1e-4)) { mat.sheenColor.fromArray(authored); return; }
  const strength = Math.max(...authored.slice(0, 3)), peak = Math.max(a[0], a[1], a[2], 1e-6);
  mat.sheenColor.setRGB((strength * a[0]) / peak, (strength * a[1]) / peak, (strength * a[2]) / peak);
}

/** An emissive texture (userData.svEmiMean, its colour over most of the surface) scales what the mesh emits; where it
 *  is black over most of the surface, only the authored factor can be kept. */
export function setEmissive(m: SVMesh, e: readonly number[]): void {
  const t = m.material.userData.svEmiMean as Vec3 | undefined;
  const authored = m.material.userData.svEmiFactor as Vec3 | undefined;
  const c = t ? e.map((v, k) => (t[k] > MIN_MEAN ? Math.min(MAX_TINT, v / t[k]) : authored![k])) : e;
  // fold intensity into the colour so HDR values round-trip
  m.material.emissiveIntensity = 1;
  m.material.emissive.setRGB(c[0], c[1], c[2]);
}

/** Colours as authored (before any override), linear RGB. */
export function originalColors(m: SVMesh): OrigColors {
  const saved = m.userData.svOrig as OrigColors | undefined;
  if (saved) return saved;
  const e = m.material.emissive;
  const k = m.material.emissiveIntensity;
  const t = textureMean(m);
  const albedo = m.material.color.toArray().slice(0, 3).map((v, i) => v * (t ? t[i] : 1)) as Vec3;
  const glow = m.material.userData.svEmiMean as Vec3 | undefined;
  return { albedo, emissive: [e.r, e.g, e.b].map((v, i) => v * k * (glow ? glow[i] : 1)) as Vec3 };
}

export interface ExportOpts {
  frame: number;
  t: number;
  observerId: string;
  budgetMs: number;
  /** previous centre positions (normalised viewport) for velocity; mutated in place. */
  prev?: Map<string, [number, number]>;
  prevT?: number;
  /** objects for which this is true are exported even out of view: screen_area 0, a zero-size off-screen box */
  keepHidden?: (tag: SVTag) => boolean;
}

const _c = new THREE.Vector3();

/** World normal of the surface facing the camera: box -> best-facing local axis; other shapes -> towards the camera. */
function facingNormal(m: THREE.Mesh, box: THREE.Box3, camera: THREE.Camera): THREE.Vector3 {
  const ctr = box.getCenter(new THREE.Vector3());
  const toCam = camera.position.clone().sub(ctr).normalize();
  if (m.geometry.type !== "BoxGeometry") return toCam;
  const q = m.getWorldQuaternion(new THREE.Quaternion());
  let best = toCam, bd = -2;
  for (const ax of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
    const w = new THREE.Vector3(ax[0], ax[1], ax[2]).applyQuaternion(q);
    const d = w.dot(toCam);
    if (d > bd) { bd = d; best = w; }
  }
  return best;
}

export function exportSnapshot(scene: THREE.Scene, camera: THREE.PerspectiveCamera, o: ExportOpts): Snapshot {
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const dt = o.prevT !== undefined ? o.t - o.prevT : 0;
  const objects: SceneObject[] = [];
  const box = new THREE.Box3();
  const meshes = svMeshes(scene);
  const centroid = new THREE.Vector3();
  for (const m of meshes) centroid.add(new THREE.Vector3().setFromMatrixPosition(m.matrixWorld));
  if (meshes.length) centroid.divideScalar(meshes.length);
  const lighting = exportLightingSH(scene, centroid);
  const occluders = new Occluders(scene);
  // environment preset (scene.userData.svEnv) + Three fog: exposure, white point, exp2 fog density
  const env = scene.userData.svEnv as { exposure?: number; white_point?: Vec3 } | undefined;
  if (env?.exposure) lighting.exposure = env.exposure;
  if (env?.white_point) lighting.white_point = env.white_point;
  const fog = scene.fog as THREE.FogExp2 | null;
  if (fog && (fog as THREE.FogExp2).isFogExp2) {
    lighting.fog_density = r6(fog.density);
    lighting.fog_rgb = fog.color.toArray().slice(0, 3).map((v) => r6(c01(v))) as Vec3;
  }
  let hidden = 0;
  for (const m of meshes) {
    const tag = m.userData.sv as SVTag;
    // geometry-only box: cue children (outline, labels) must not inflate the exported bbox
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, ahead = 0;
    for (let i = 0; i < 8; i++) {
      _c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const vz = _c.clone().applyMatrix4(camera.matrixWorldInverse).z;
      if (vz > -camera.near) continue; // behind the camera
      ahead++;
      _c.project(camera);
      const x = (_c.x + 1) / 2, y = (1 - _c.y) / 2;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    let cx0 = c01(x0), cy0 = c01(y0), cx1 = c01(x1), cy1 = c01(y1);
    let area = ahead ? (cx1 - cx0) * (cy1 - cy0) : 0;
    const seen = area > 0;
    if (!seen && !o.keepHidden?.(tag)) continue; // not in view
    const ctr0 = box.getCenter(new THREE.Vector3());
    const depth = seen ? -ctr0.clone().applyMatrix4(camera.matrixWorldInverse).z : ctr0.distanceTo(camera.position);
    const cur: [number, number] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const pv = o.prev?.get(tag.id);
    const vel: [number, number] = seen && pv && dt > 0 ? [(cur[0] - pv[0]) / dt, (cur[1] - pv[1]) / dt] : [0, 0];
    if (seen) o.prev?.set(tag.id, cur);
    else {
      o.prev?.delete(tag.id);
      // left of the viewport on a grid wider than core's adjacency margin (0.3): next to nothing, nor to each other
      cx0 = cx1 = -2 - 0.4 * (hidden % 10);
      cy0 = cy1 = 0.4 * Math.floor(hidden / 10);
      area = 0;
      hidden++;
    }
    const col = originalColors(m);
    const nrm = facingNormal(m, box, camera);
    const pos: Vec3 = [ctr0.x, ctr0.y, ctr0.z];
    const half = 0.5 * Math.abs(nrm.x) * (box.max.x - box.min.x) + 0.5 * Math.abs(nrm.y) * (box.max.y - box.min.y) +
      0.5 * Math.abs(nrm.z) * (box.max.z - box.min.z);
    const facePt = ctr0.clone().addScaledVector(nrm, half + 1e-3);
    const vis = shadowVisibility(scene, m, facePt, 0.5 * Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z), lighting.dominant, occluders);
    const nA: Vec3 = [nrm.x, nrm.y, nrm.z];
    const alb = col.albedo.map((v) => r6(c01(v))) as Vec3;
    const emi = col.emissive.map((v) => r6(Math.max(0, v))) as Vec3;
    const lit = litColor(alb, emi, irradiance(lighting, nA, pos, vis), lighting.exposure ?? 1);
    objects.push({
      id: tag.id,
      class: tag.cls,
      state: tag.state ?? "default",
      albedo_rgb: alb,
      emissive_rgb: emi,
      screen_area: r6(area),
      bbox: { x: r6(cx0), y: r6(cy0), w: r6(cx1 - cx0), h: r6(cy1 - cy0) },
      depth: r6(Math.max(0, depth)),
      velocity: [r6(vel[0]), r6(vel[1])],
      task_tags: tag.tags ?? [],
      lit_color: lit.map(r6) as Vec3,
      normal: nA.map(r6) as Vec3,
      position: pos.map(r6) as Vec3,
      shadow_vis: vis,
    });
  }
  // physics/scene events queued since the last export (scene.userData.svEvents); drained, kept only for exported ids
  const queued = (scene.userData.svEvents ?? []) as Event[];
  scene.userData.svEvents = [];
  const ids = new Set(objects.map((x) => x.id));
  const events = queued.filter((e) => e.object_id == null || ids.has(e.object_id));
  return {
    schema_version: SCHEMA_VERSION,
    frame: o.frame,
    t: r6(o.t),
    objects,
    lighting,
    events,
    observer_id: o.observerId,
    budget_ms: o.budgetMs,
  };
}
