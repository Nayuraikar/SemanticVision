// A walkable Ground for an uploaded model: collision blocks from per-mesh world bounding boxes.
import * as THREE from "three";
import type { Box, Ground } from "../../../adapters/threejs/play/movement";
import type { SVMesh } from "../../../adapters/threejs/snapshot";

export const MAX_BLOCKS = 64;
/** glTF units are metres */
export const EYE_HEIGHT = 1.7;
const FLOOR_NAME = /floor|ground|road|street|pavement|sidewalk/i, NOT_FLOOR = /roof|ceiling/i;
/** a box covering more of the model's footprint is a floor, shell or merged mesh: blocking it would trap the player */
const MAX_COVER = 0.35;

export function generateGround(
  meshes: Iterable<SVMesh>, spawn: THREE.Object3D | null = null, eyeHeight = EYE_HEIGHT,
): Ground & { floorY: number; floorCover: number } {
  const parts: { box: THREE.Box3; name: string }[] = [];
  const all = new THREE.Box3();
  for (const m of meshes) {
    m.updateWorldMatrix(true, false);
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
    if (b.isEmpty() || ![...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite)) continue;
    parts.push({ box: b, name: m.name });
    all.union(b);
  }
  if (all.isEmpty()) all.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
  const size = all.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.z, size.y, 1e-3);
  const area = (b: THREE.Box3) => (b.max.x - b.min.x) * (b.max.z - b.min.z);

  // the floor: a flat mesh named like one, else the lowest of the large flat meshes, else the model's underside
  const flat = parts.filter((p) => p.box.max.y - p.box.min.y <= 0.1 * Math.max(p.box.max.x - p.box.min.x, p.box.max.z - p.box.min.z)
    && !NOT_FLOOR.test(p.name));
  const named = flat.filter((p) => FLOOR_NAME.test(p.name)).sort((a, b) => area(b.box) - area(a.box));
  const largest = Math.max(0, ...flat.map((p) => area(p.box)));
  const floor = (named[0] ?? flat.filter((p) => area(p.box) >= 0.5 * largest).sort((a, b) => a.box.max.y - b.box.max.y)[0])?.box;
  const centre = (floor ?? all).getCenter(new THREE.Vector3());
  let floorY = floor ? floor.max.y : all.min.y;

  const at = spawn?.getWorldPosition(new THREE.Vector3());
  const eye = at ? at.y : floorY + eyeHeight;
  if (eye - floorY < Math.min(0.1, eyeHeight / 2)) floorY = eye - eyeHeight;
  const height = eye - floorY, radius = 0.2 * Math.min(height, EYE_HEIGHT);
  const cover = Math.max(size.x * size.z, 1e-12);
  const inside = (b: Box, x: number, z: number) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
  let blocks: Box[] = parts.map((p) => p.box)
    // in the body's way: not flat on the floor, not overhead
    .filter((b) => b.max.y > floorY + 0.25 * Math.min(height, EYE_HEIGHT) && b.min.y < eye && area(b) <= MAX_COVER * cover)
    .sort((a, b) => area(b) - area(a))
    .slice(0, MAX_BLOCKS)
    .map((b) => ({ minX: b.min.x - radius, maxX: b.max.x + radius, minZ: b.min.z - radius, maxZ: b.max.z + radius }));

  let x = at?.x ?? centre.x, z = at?.z ?? centre.z;
  let target = new THREE.Vector3(x, eye, z - 1);
  if (spawn && at) {
    // a glTF node looks along its -z; the author's spot wins over a box around it
    target = at.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(spawn.getWorldQuaternion(new THREE.Quaternion())));
    blocks = blocks.filter((b) => !inside(b, x, z));
  } else {
    // nearest free spot to the floor centre, searched in widening rings
    search: for (let ring = 1; ring <= 40 && blocks.some((b) => inside(b, x, z)); ring++) {
      for (let k = 0; k < 16; k++) {
        const r = ring * 0.025 * span, nx = centre.x + r * Math.sin((k * Math.PI) / 8), nz = centre.z + r * Math.cos((k * Math.PI) / 8);
        if (!blocks.some((b) => inside(b, nx, nz))) { x = nx; z = nz; target = new THREE.Vector3(x, eye, z - 1); break search; }
      }
    }
    blocks = blocks.filter((b) => !inside(b, x, z));
  }
  const margin = 0.35 * span;
  return {
    minX: Math.min(all.min.x - margin, x), maxX: Math.max(all.max.x + margin, x),
    minZ: Math.min(all.min.z - margin, z), maxZ: Math.max(all.max.z + margin, z),
    /** the floor mesh's share of the model's footprint; 0: no floor was found */
    floorCover: floor ? Math.min(1, area(floor) / cover) : 0,
    eye, floorY, speed: Math.min(6, Math.max(1.5, 0.1 * span)), blocks, beacons: [],
    start: { x, z, look: target.toArray() as [number, number, number] },
  };
}
