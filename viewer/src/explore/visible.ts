// Is anything in front of the camera, and if not, which way is the scene?
import * as THREE from "three";

function shown(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function worldBox(m: THREE.Mesh): THREE.Box3 {
  m.updateWorldMatrix(true, false);
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
}

/** bounding boxes only: a mesh counts if its box touches the frustum, occluded or not */
export function anyMeshInView(meshes: Iterable<THREE.Mesh>, camera: THREE.Camera): boolean {
  camera.updateMatrixWorld(true);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const m of meshes) if (shown(m) && frustum.intersectsBox(worldBox(m))) return true;
  return false;
}

/** centre of the shown mesh nearest to `from`; null if there is none */
export function nearestMeshCentre(meshes: Iterable<THREE.Mesh>, from: THREE.Vector3): THREE.Vector3 | null {
  let best: THREE.Vector3 | null = null;
  for (const m of meshes) {
    if (!shown(m)) continue;
    const c = worldBox(m).getCenter(new THREE.Vector3());
    if (c.toArray().every(Number.isFinite) && (!best || c.distanceTo(from) < best.distanceTo(from))) best = c;
  }
  return best;
}
