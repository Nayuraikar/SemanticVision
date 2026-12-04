// Binary glTF -> UploadedScene. Every supported mesh gets its own material, so overrides cannot leak between meshes.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { sha256Hex } from "../activities/cache";
import { readAnimation, type Animation } from "./animation";
import { applyTextureMeans, sceneWarnings } from "./modelChecks";
import { configureDecoders } from "./decoders";
import { isRenderable, loadSummary, prepareMeshes, skip, type SkipCounts } from "./meshPrep";
import { normaliseScale, scaleNote } from "../live/scale";
import { applyLabels, labelFromName, type Labels, type UploadedScene } from "./uploadedScene";

const GLB_MAGIC = 0x46546c67, JSON_CHUNK = 0x4e4f534a;
export const SKY = 0x6f87a8;

export interface LoadStage { name: "reading" | "parsing" | "preparing"; fraction?: number }
export type OnStage = (stage: LoadStage) => void;
/** lets the browser paint the new stage before the next blocking step */
const paint = () => new Promise<void>((r) => setTimeout(r, 0));

export function readBytes(file: File, onFraction?: (f: number) => void): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onprogress = (e) => { if (e.lengthComputable && e.total) onFraction?.(e.loaded / e.total); };
    r.onerror = () => reject(new Error("could not read the file"));
    // copy: the parser needs an ArrayBuffer of this realm
    r.onload = () => resolve(new Uint8Array(new Uint8Array(r.result as ArrayBuffer)).buffer);
    r.readAsArrayBuffer(file);
  });
}

/** Rejects non-GLB input and any reference to a resource outside the file. */
function checkContainer(buf: ArrayBuffer): void {
  const v = new DataView(buf);
  if (buf.byteLength < 20 || v.getUint32(0, true) !== GLB_MAGIC) throw new Error("not a binary glTF (.glb) file");
  if (v.getUint32(4, true) !== 2) throw new Error("only glTF 2.0 is supported");
  const len = v.getUint32(12, true);
  if (v.getUint32(8, true) !== buf.byteLength || v.getUint32(16, true) !== JSON_CHUNK || 20 + len > buf.byteLength) {
    throw new Error("truncated or malformed GLB");
  }
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len))) as Record<string, { uri?: string }[]>;
  for (const r of [...(json.buffers ?? []), ...(json.images ?? [])]) {
    if (r.uri && !r.uri.startsWith("data:")) throw new Error("external resources are not supported");
  }
}

/** why an object cannot be exported, or null if it can */
function skipReason(o: THREE.Object3D): string | null {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return (o as THREE.Points).isPoints ? "point cloud" : "line geometry";
  if ((m as THREE.SkinnedMesh).isSkinnedMesh) return "skinned mesh";
  if (!(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return "non-PBR material, e.g. unlit";
  return m.geometry.getAttribute("position") ? null : "no vertex positions";
}

/** own name, else the name of its parent (for split or expanded parts: of the original mesh and its parent) */
function guessLabel(o: THREE.Object3D, model: THREE.Object3D) {
  const own = labelFromName(o.name);
  if (own.class !== "object") return own;
  const names = [o.name];
  for (let p = o.parent; p && p !== model; p = p.parent) {
    names.unshift(p.name);
    if (!p.userData.svWrapper) break;
  }
  return labelFromName(names.join(" "));
}

function frameCamera(model: THREE.Object3D): THREE.PerspectiveCamera {
  const box = new THREE.Box3().setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  const r = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 1e-3);
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, r / 100, r * 100);
  const d = (1.1 * r) / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2));
  cam.position.copy(c).addScaledVector(new THREE.Vector3(0.4, 0.4, 1).normalize(), d);
  cam.lookAt(c);
  cam.updateMatrixWorld(true);
  return cam;
}

export async function loadGLB(file: File, onStage?: OnStage): Promise<UploadedScene> {
  let gltf: GLTF;
  let hash = "";
  try {
    onStage?.({ name: "reading", fraction: 0 });
    const buf = await readBytes(file, (fraction) => onStage?.({ name: "reading", fraction }));
    checkContainer(buf);
    hash = await sha256Hex(buf);
    if (onStage) { onStage({ name: "parsing" }); await paint(); }
    gltf = await configureDecoders(new GLTFLoader()).parseAsync(buf, "");
  } catch (e) {
    throw new Error(`Cannot load ${file.name}: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (onStage) { onStage({ name: "preparing" }); await paint(); }
  const root = new THREE.Scene();
  root.add(gltf.scene);
  const meshes = new Map<string, SVMesh>();
  const labels: Labels = {};
  const skipped: SkipCounts = {};
  for (const other of gltf.scenes) {
    if (other !== gltf.scene) other.traverse((o) => { if (isRenderable(o)) skip(skipped, "not in the default scene"); });
  }
  // remember each material's glTF index before cloning and splitting (animation pointers name materials by index)
  gltf.scene.traverse((o) => {
    for (const mat of [(o as THREE.Mesh).material ?? []].flat()) {
      delete mat.userData.svGltfMaterial;
      const index = gltf.parser.associations.get(mat)?.materials;
      if (index !== undefined) mat.userData.svGltfMaterial = index;
    }
  });
  let animation: Animation, animationError = "";
  try { animation = await readAnimation(gltf); }
  catch (e) {
    animationError = e instanceof Error ? e.message : String(e);
    animation = { model: gltf.scene, clips: [], pointers: [], defaults: new Map(), unsupported: 0 };
  }
  // the file's own names, before parts are split: node, mesh definition, parent and material
  const defs = (gltf.parser.json as { meshes?: { name?: string }[] } | undefined)?.meshes ?? [];
  gltf.scene.traverse((o) => { delete o.userData.svRaw; });
  gltf.scene.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    const index = gltf.parser.associations.get(o)?.meshes;
    const parent = o.parent && o.parent !== gltf.scene ? o.parent.name : "";
    o.userData.svRaw = { node: o.name, mesh: (index !== undefined && defs[index]?.name) || "", parent };
  });
  prepareMeshes(gltf.scene, skipped);
  let lit = false;
  gltf.scene.traverse((o) => {
    // glTF extras land in userData: a file must not inject adapter state
    for (const k of ["sv", "svOrig", "svHasOv", "svCue", "svNames"]) delete o.userData[k];
    const l = o as THREE.Light & { isSpotLight?: boolean };
    if (l.isLight && !l.isSpotLight) lit = true; // the SH exporter ignores spot lights
    if (!isRenderable(o)) return;
    const reason = skipReason(o);
    if (reason) return skip(skipped, reason);
    const mesh = o as SVMesh;
    mesh.material = mesh.material.clone();
    // a split part has the names of the mesh it came from
    let from: THREE.Object3D | null = mesh;
    while (from && !from.userData.svRaw) from = from.parent;
    mesh.userData.svNames = { node: mesh.name, mesh: "", parent: mesh.parent?.name ?? "", ...(from?.userData.svRaw as object | undefined),
      material: mesh.material.name };
    // traversal order is fixed by the file, so ids are stable across loads
    const base = o.name || "mesh";
    let id = base;
    for (let n = 2; meshes.has(id); n++) id = `${base}~${n}`;
    meshes.set(id, mesh);
    labels[id] = guessLabel(o, gltf.scene);
  });
  if (!meshes.size) throw new Error(`Cannot load ${file.name}: no supported mesh. ${loadSummary(0, skipped)}`);
  if (!lit) {
    const sun = new THREE.DirectionalLight(0xfff4e0, 2);
    sun.position.set(3, 5, 4);
    root.add(new THREE.HemisphereLight(0xdde8ff, 0x6b5f50, 2), sun);
  }
  root.background = new THREE.Color(SKY);
  const sized = new THREE.Group();
  sized.name = "sv_scale";
  root.add(sized);
  sized.add(gltf.scene);
  const scale = normaliseScale(sized, meshes.values());
  root.updateMatrixWorld(true);
  const unreadable = applyTextureMeans(meshes.values());
  const warnings = sceneWarnings(meshes.values(), animation, animationError, unreadable);
  if (scale !== 1) warnings.unshift(`Model ${scaleNote(scale)} (its authored size was far outside 1 to 200 units).`);
  const spawn = gltf.scene.getObjectByName("fp_camera_spawn")
    ?? gltf.cameras.find((c) => (c as THREE.PerspectiveCamera).isPerspectiveCamera && !!gltf.scene.getObjectById(c.id)) ?? null;
  let camera = gltf.cameras.find((c) => (c as THREE.PerspectiveCamera).isPerspectiveCamera) as THREE.PerspectiveCamera | undefined;
  camera ??= frameCamera(gltf.scene);
  const scene: UploadedScene = { root, camera, meshes, labels, skipped, spawn, defaultLighting: !lit, animation, warnings, hash, scale };
  applyLabels(scene, labels);
  return scene;
}
