// Close-up inspection of safety lamps. It only MAGNIFIES: the correction keeps being solved from the overview camera
// (enlarging lamps in the solver's snapshot would raise their visibility and change the correction being inspected).
import * as THREE from "three";
import { originalColors, svMeshes, type SVMesh } from "../../../adapters/threejs/snapshot";
import { groupKey } from "./fxPolicy";
import { isSafetyLamp } from "./scope";

export type TargetKind = "signal" | "vehicle" | "warning";
export interface CloseTarget { id: string; label: string; kind: TargetKind; ids: string[] }

const LIT = 0.05;                      // same on/off and same-light threshold as core.solver.problem.LIT
export const CLOSE_FOV = 30;
/** lamps sit this fraction of the view height above the centre, clear of the readout card */
export const CLOSE_LIFT = 0.2;
const MARGIN = 2.25, MIN_RADIUS = 0.3, AZIMUTHS = 24, ELEVATIONS = [0.14, 0.42];

const lampMeshes = (root: THREE.Object3D) => svMeshes(root).filter((m) => {
  const sv = m.userData.sv as { cls: string; tags?: string[] };
  return isSafetyLamp({ class: sv.cls, task_tags: sv.tags ?? [] });
});

/** One target per signal head, per end of a vehicle (its local +x is forward), and per free-standing lamp. */
export function closeUpTargets(root: THREE.Object3D): CloseTarget[] {
  const out = new Map<string, CloseTarget>();
  for (const m of lampMeshes(root)) {
    const id = m.userData.sv.id as string;
    const owner = m.parent?.userData.sv?.id as string | undefined;
    const end = owner ? (m.position.x < 0 ? "rear" : "front") : "";
    const kind: TargetKind = owner ? "vehicle" : groupKey(id).startsWith("sig_") ? "signal" : "warning";
    const key = owner ? `${owner}:${end}` : kind === "signal" ? groupKey(id) : id;
    const label = owner ? `${owner} ${end} lamps` : kind === "signal" ? `signal ${key.slice(4)}` : id.replace(/_/g, " ");
    const t = out.get(key) ?? { id: key, label, kind, ids: [] };
    t.ids.push(id);
    out.set(key, t);
  }
  const order: TargetKind[] = ["signal", "vehicle", "warning"];
  return [...out.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.id.localeCompare(b.id));
}

const occluders = (root: THREE.Object3D) => {
  const out: THREE.Object3D[] = [];
  root.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.svCue) out.push(o); });
  return out;
};

/** World points on the box faces of `m` that face `from`, largest projected face first (face centre, then around it). */
function facePoints(m: THREE.Mesh, from: THREE.Vector3) {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  const b = m.geometry.boundingBox!;
  const c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const s = m.getWorldScale(new THREE.Vector3()), q = m.getWorldQuaternion(new THREE.Quaternion());
  const faces: { weight: number; normal: THREE.Vector3; points: THREE.Vector3[] }[] = [];
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const at = (du: number, dv: number) => {
      const p = c.toArray();
      p[axis] += sign * h.getComponent(axis) * 0.98;
      p[u] += du * h.getComponent(u);
      p[v] += dv * h.getComponent(v);
      return new THREE.Vector3(...(p as [number, number, number])).applyMatrix4(m.matrixWorld);
    };
    const normal = new THREE.Vector3().setComponent(axis, sign).applyQuaternion(q);
    const cos = normal.dot(from.clone().sub(at(0, 0)).normalize());
    if (cos <= 0.05) continue;
    const area = 4 * h.getComponent(u) * s.getComponent(u) * h.getComponent(v) * s.getComponent(v);
    faces.push({ weight: area * cos, normal, points: [at(0, 0), at(0.4, 0), at(-0.4, 0), at(0, 0.4), at(0, -0.4)] });
  }
  faces.sort((x, y) => y.weight - x.weight);
  return { faces, points: faces.flatMap((f) => f.points), area: faces.reduce((n, f) => n + f.weight, 0) };
}

const ray = new THREE.Raycaster();
function seen(p: THREE.Vector3, m: THREE.Object3D, from: THREE.Vector3, all: THREE.Object3D[]): boolean {
  ray.set(from, p.clone().sub(from).normalize());
  return ray.intersectObjects(all, false)[0]?.object === m;
}

/** A point of lamp `m` that `camera` really sees (nothing in front of it), or null. */
export function visiblePoint(root: THREE.Object3D, m: THREE.Mesh, camera: THREE.Camera): THREE.Vector3 | null {
  const from = camera.getWorldPosition(new THREE.Vector3()), all = occluders(root);
  return facePoints(m, from).points.find((p) => seen(p, m, from, all)) ?? null;
}

/** Two world face normals count as the same direction above this dot product (about 8 degrees). */
const SAME_DIRECTION = 0.99;
export const sameDirection = (a: THREE.Vector3, b: THREE.Vector3) => a.dot(b) >= SAME_DIRECTION;

/** World normal of the box face of `m` that the ray from `camera` to `point` hits first; null if something else is in
 *  front, or the lamp is not a box (a curved surface has no face to match). */
export function faceAt(root: THREE.Object3D, m: THREE.Mesh, point: THREE.Vector3, camera: THREE.Camera,
                       all = occluders(root)): THREE.Vector3 | null {
  const from = camera.getWorldPosition(new THREE.Vector3());
  ray.set(from, point.clone().sub(from).normalize());
  const hit = ray.intersectObjects(all, false)[0];
  if (hit?.object !== m || !hit.face || m.geometry.type !== "BoxGeometry") return null;
  return hit.face.normal.clone().applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion())).normalize();
}

/** Every box face of lamp `m` that `camera` really sees, each with one point on THAT face (`accept` can reject points
 *  that are off screen). Largest projected face first. */
export function visibleFaces(root: THREE.Object3D, m: THREE.Mesh, camera: THREE.Camera,
                             accept: (p: THREE.Vector3) => boolean = () => true) {
  const from = camera.getWorldPosition(new THREE.Vector3()), all = occluders(root);
  return facePoints(m, from).faces.flatMap(({ normal, points }) => {
    const point = points.find((p) => {
      if (!accept(p)) return false;
      const n = faceAt(root, m, p, camera, all);
      return !!n && sameDirection(n, normal);
    });
    return point ? [{ normal, point }] : [];
  });
}

/** "+X", "-Z", "+Y (top)" for axis-aligned faces, otherwise the world normal itself. */
export function faceLabel(n: THREE.Vector3): string {
  const v = n.toArray(), k = v.findIndex((x) => Math.abs(x) > 0.999);
  if (k < 0) return `(${v.map((x) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2)).join(", ")})`;
  return `${v[k] > 0 ? "+" : "-"}${"XYZ"[k]}${k === 1 && v[k] > 0 ? " (top)" : ""}`;
}

export interface Framing { dir: THREE.Vector3; distance: number }
/** Geometry only (as in exportSnapshot): cue children, even hidden ones, must not move the camera. */
const centreOf = (meshes: THREE.Mesh[]) => {
  const box = new THREE.Box3();
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld));
  }
  return box;
};

/** View direction that shows every lamp of the target unobstructed and as large as possible. */
export function frameTarget(root: THREE.Object3D, meshes: SVMesh[], aspect: number): Framing {
  root.updateMatrixWorld(true);
  const sphere = centreOf(meshes).getBoundingSphere(new THREE.Sphere());
  const half = Math.atan(Math.tan((CLOSE_FOV * Math.PI) / 360) * Math.min(1, aspect));
  const distance = (Math.max(sphere.radius, MIN_RADIUS) * MARGIN) / Math.sin(half);
  const all = occluders(root);
  const options: { dir: THREE.Vector3; shown: number[]; area: number[] }[] = [];
  for (const el of ELEVATIONS) for (let k = 0; k < AZIMUTHS; k++) {
    const az = (2 * Math.PI * k) / AZIMUTHS;
    const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const from = sphere.center.clone().addScaledVector(dir, distance);
    const per = meshes.map((m) => {
      const f = facePoints(m, from);
      const n = f.points.filter((p) => seen(p, m, from, all)).length;
      const shown = f.points.length ? n / f.points.length : 0;
      return { shown, area: shown * f.area };
    });
    options.push({ dir, shown: per.map((x) => x.shown), area: per.map((x) => x.area) });
  }
  const best = meshes.map((_, i) => Math.max(1e-9, ...options.map((o) => o.area[i])));
  // every lamp visible first (the worst-shown lamp), then total visible size relative to each lamp's best view
  const score = (o: (typeof options)[number]) =>
    4 * Math.min(...o.area.map((a, i) => a / best[i])) + o.area.reduce((n, a, i) => n + a / best[i], 0) / meshes.length;
  const top = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  return { dir: top.dir, distance };
}

/** Aim `camera` (aspect already set for a tile of viewW x viewH) at the lamps, following them if they move. */
export function aimCloseUp(camera: THREE.PerspectiveCamera, meshes: SVMesh[], f: Framing, viewW: number, viewH: number) {
  const c = centreOf(meshes).getCenter(new THREE.Vector3());
  camera.fov = CLOSE_FOV; camera.near = 0.05; camera.far = 1000;
  camera.position.copy(c).addScaledVector(f.dir, f.distance);
  camera.up.set(0, 1, 0);
  camera.lookAt(c);
  camera.setViewOffset(viewW, viewH, 0, CLOSE_LIFT * viewH, viewW, viewH); // shifts the image up
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

export const targetMeshes = (root: THREE.Object3D, t: CloseTarget) =>
  lampMeshes(root).filter((m) => t.ids.includes(m.userData.sv.id as string));

export interface LampInfo { id: string; state: string; lit: boolean; emission: number[] }
export function lampInfo(m: SVMesh): LampInfo {
  const e = originalColors(m).emissive;
  return { id: m.userData.sv.id, state: m.userData.sv.state ?? "default", lit: Math.max(...e) > LIT, emission: [...e] };
}

export type PairType = "on vs off" | "different lights" | "both off (not a target)" | "same light (not a target)";
export function pairType(a: LampInfo, b: LampInfo): PairType {
  if (!a.lit && !b.lit) return "both off (not a target)";
  if (a.emission.every((v, k) => Math.abs(v - b.emission[k]) <= LIT)) return "same light (not a target)";
  return a.lit && b.lit ? "different lights" : "on vs off";
}
