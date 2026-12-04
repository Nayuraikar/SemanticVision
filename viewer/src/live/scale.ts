// Models far outside 1..200 units are scaled by a power of ten into that range. The parent group is scaled, so the
// file's own animation (local transforms) is unaffected; punctual lights keep their effect.
import * as THREE from "three";

export const SIDE_RANGE = [1, 200] as const;

/** the power of ten that brings `side` into SIDE_RANGE; 1 if it is there already */
export function scaleFactor(side: number): number {
  if (!(side > 0) || !Number.isFinite(side)) return 1;
  if (side < SIDE_RANGE[0]) return 10 ** Math.ceil(Math.log10((5 * SIDE_RANGE[0]) / side) - 1e-9);
  if (side > SIDE_RANGE[1]) return 10 ** -Math.ceil(Math.log10(side / SIDE_RANGE[1]) - 1e-9);
  return 1;
}

/** -> the factor applied to `group` (1: untouched) */
export function normaliseScale(group: THREE.Object3D, meshes: Iterable<THREE.Mesh>): number {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3(), one = new THREE.Box3();
  for (const m of meshes) {
    one.setFromObject(m);
    if (!one.isEmpty() && [...one.min.toArray(), ...one.max.toArray()].every(Number.isFinite)) box.union(one);
  }
  if (box.isEmpty()) return 1;
  const f = scaleFactor(Math.max(...box.getSize(new THREE.Vector3()).toArray()));
  if (f === 1) return 1;
  group.scale.multiplyScalar(f);
  group.traverse((o) => {
    const l = o as THREE.PointLight;
    if (l.isLight && (l.isPointLight || (l as unknown as THREE.SpotLight).isSpotLight)) { l.intensity *= f ** l.decay; l.distance *= f; }
    const c = o as THREE.PerspectiveCamera;
    if (c.isPerspectiveCamera) { c.near *= f; c.far *= f; c.updateProjectionMatrix(); }
  });
  group.updateMatrixWorld(true);
  return f;
}

export const scaleNote = (f: number) => `scaled ×${f >= 1 ? f : `1/${Math.round(1 / f)}`} to metres`;
