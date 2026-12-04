// Look pass ("Original geometry" switch off): richer surroundings and props added AFTER the scene is loaded. Nothing that is labelled is
// touched: no name, id, colour, emissive, transform or geometry of a scene mesh changes, and the added meshes are not registered in
// scene.meshes (they carry userData.svDecor, no userData.sv), so they are never an object of the snapshot, the ranking or the corrector.
// They are drawn in every panel alike and occlude like any mesh. Textures (generated here) are only on added background surfaces.
import * as THREE from "three";
import { Parts as KitParts, rndFrom } from "./scenery/kit";
import { buildRoadStatic, hideReplaced, setAgentLook } from "./scenery/road";
import { buildIndustrialStatic } from "./scenery/industrial";
import { buildHospitalStatic } from "./scenery/hospital";
import { buildRailwayStatic } from "./scenery/railway";

export const LOOK_NAME = "svLook";

const SCENERY: Record<string, (p: KitParts, g: THREE.Group, c: { meshes: Map<string, THREE.Mesh>; root: THREE.Object3D; rnd(): number }) => void> = {
  road: buildRoadStatic,
  industrial: buildIndustrialStatic,
  hospital: buildHospitalStatic,
  railway: buildRailwayStatic,
};

export function hasLook(id: string | undefined) { return !!id && id in SCENERY; }

/** adds (on) or removes (off) the look group; `meshes` are the scene's registered meshes (read only) */
export function setLook(root: THREE.Object3D, id: string | undefined, meshes: Map<string, THREE.Mesh>, on: boolean, shadows = true) {
  const old = root.getObjectByName(LOOK_NAME);
  if (old) {
    root.remove(old);
    for (const o of (old.userData.hidden as THREE.Object3D[] | undefined) ?? []) o.visible = true;
    old.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshStandardMaterial; mat.map?.dispose(); mat.dispose(); } });
  }
  if (id === "road") setAgentLook(root, on && !!SCENERY[id]);
  if (!on || !id || !SCENERY[id]) return null;
  root.updateMatrixWorld(true);
  const group = new THREE.Group(); group.name = LOOK_NAME; group.userData.svDecor = true;
  const parts = new KitParts();
  SCENERY[id](parts, group, { meshes, root, rnd: rndFrom(11) });
  parts.build(group, shadows);
  if (id === "road") group.userData.hidden = hideReplaced(root);
  root.add(group);
  return group;
}
