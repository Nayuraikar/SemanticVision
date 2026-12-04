// Pulsing boxes around changed objects, in an overlay scene: they never reach the scene render or the snapshot.
import * as THREE from "three";
import type { SVMesh } from "../../../adapters/threejs/snapshot";

export function createHighlight() {
  const scene = new THREE.Scene();
  const material = new THREE.LineBasicMaterial({ transparent: true, depthTest: false, toneMapped: false });
  const boxes = new Map<string, THREE.Box3Helper>();
  const drop = (id: string) => { const b = boxes.get(id)!; scene.remove(b); b.geometry.dispose(); boxes.delete(id); };
  return {
    scene,
    update(meshes: ReadonlyMap<string, SVMesh>, ids: readonly string[], seconds: number) {
      const want = new Set(ids);
      for (const id of [...boxes.keys()]) if (!want.has(id)) drop(id);
      for (const m of meshes.values()) {
        const id = (m.userData.sv as { id: string }).id;
        if (!want.has(id)) continue;
        let b = boxes.get(id);
        if (!b) {
          b = new THREE.Box3Helper(new THREE.Box3());
          (b.material as THREE.Material).dispose();
          b.material = material;
          boxes.set(id, b);
          scene.add(b);
        }
        m.geometry.computeBoundingBox();
        b.box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
      }
      material.opacity = 0.35 + 0.65 * Math.abs(Math.sin(seconds * 4));
    },
    dispose() { for (const id of [...boxes.keys()]) drop(id); material.dispose(); },
  };
}
