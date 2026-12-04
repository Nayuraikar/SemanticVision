// Loads the exported artifacts and the imported corrected GLB into the viewer's own scene type.
import * as THREE from "three";
import { setExploreScene } from "../explore/store";
import { registerExtraManifest } from "../library";
import { loadGLB } from "../uploadScene/GLBLoader";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { parseBundle, meshIdsByObject, linearToSrgb, type Bundle } from "./artifacts";
import { INTEGRATION_ID, integrationManifest } from "./manifest";

export const BASE = "/integration";
export const SCENE_DIR = `${BASE}/test_industrial_cell`;
export type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; arrayBuffer(): Promise<ArrayBuffer> }>;

export async function fetchBundle(f: Fetcher = fetch as Fetcher): Promise<Bundle> {
  const get = async (path: string, optional = false) => {
    const r = await f(path);
    if (!r.ok) { if (optional) return null; throw new Error(`artifact ${path}: HTTP ${r.status}`); }
    return r.json();
  };
  const [registry, activities, relationships, priority, materials, cues, graph, observer, meta, config] = await Promise.all([
    get(`${SCENE_DIR}/object_registry.json`), get(`${SCENE_DIR}/activity_predictions.json`), get(`${SCENE_DIR}/relationships.json`),
    get(`${SCENE_DIR}/priority_report.json`), get(`${SCENE_DIR}/corrected_materials.json`), get(`${SCENE_DIR}/non_colour_cues.json`),
    get(`${SCENE_DIR}/scene_graph.json`), get(`${SCENE_DIR}/observer_profile.json`), get(`${BASE}/run_metadata.json`, true), get(`${BASE}/recognition_and_model_config.json`, true),
  ]);
  const runMeta = meta ? { ...(meta as object), ...(config ? { config } : {}) } : null;
  return parseBundle({ registry, activities, relationships, priority, materials, cues, graph, observer, runMeta });
}

/** the GLB that carries the imported correction for the profile in observer_profile.json */
export const correctedGlbName = (b: Bundle) => b.materials.corrected_glb.split("/").pop()!;

export interface MaterialCheck { name: string; ok: boolean; found: number; maxErr: number }
const materialsByName = (scene: UploadedScene, name: string) => {
  const out: THREE.MeshStandardMaterial[] = [];
  for (const m of scene.meshes.values()) { const mat = m.material as THREE.MeshStandardMaterial; if (mat.name === name) out.push(mat); }
  return out;
};

/** The export has no original GLB and its JSON before/intended colours do not match the shipped GLBs (see checkCorrectedMaterials), so the
 *  GLB is loaded as exported and never recoloured from the JSON.
 *  does the loaded GLB carry the colours corrected_materials.json says it was written with? (sRGB, 8-bit tolerance) */
export function checkCorrectedMaterials(scene: UploadedScene, b: Bundle): MaterialCheck[] {
  return b.materials.materials.map((fix) => {
    const mats = materialsByName(scene, fix.name);
    let maxErr = 0;
    for (const m of mats) {
      const src = fix.kind === "emissive" ? m.emissive : m.color;
      const got = [src.r, src.g, src.b].map(linearToSrgb);
      got.forEach((g, i) => { maxErr = Math.max(maxErr, Math.abs(g - fix.intended_srgb[i])); });
    }
    return { name: fix.name, ok: mats.length > 0 && maxErr < 1 / 255 + 1e-3, found: mats.length, maxErr };
  });
}

/** SceneAct labels onto the viewer's labels: the class core reads stays the loader's, the noun and confidence are the registry's */
/** node index -> its mesh definition's name, read from the GLB's JSON chunk (for nodes the file leaves unnamed) */
export function meshNamesOfNodes(bytes: ArrayBuffer): Map<number, string> {
  const len = new DataView(bytes).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, len))) as { nodes?: { mesh?: number }[]; meshes?: { name?: string }[] };
  const out = new Map<number, string>();
  (json.nodes ?? []).forEach((n, i) => { const m = n.mesh !== undefined ? json.meshes?.[n.mesh]?.name : undefined; if (m) out.set(i, m); });
  return out;
}

export function applyRegistryLabels(scene: UploadedScene, b: Bundle, fallback?: ReadonlyMap<number, string>): { labelled: number; missing: string[] } {
  const ids = meshIdsByObject(b, fallback), labels: Labels = scene.labels, missing: string[] = [];
  let labelled = 0;
  for (const o of b.registry) {
    if (o.is_structure) continue;
    const mesh = ids.get(o.object_id) ?? [];
    const present = mesh.filter((id) => labels[id]);
    if (!present.length) { missing.push(o.object_id); continue; }
    for (const id of present) {
      labels[id] = { ...labels[id], noun: o.unknown ? labels[id].noun : o.predicted_class, confidence: o.confidence, source: "file" };
      scene.meshes.get(id)!.userData.svObjectId = o.object_id;
      labelled++;
    }
  }
  return { labelled, missing };
}

export interface Integrated { nodeNames: ReadonlyMap<number, string>; scene: UploadedScene; bundle: Bundle; materialChecks: MaterialCheck[]; labelled: number; missing: string[] }

export async function loadIntegration(f: Fetcher = fetch as Fetcher): Promise<Integrated> {
  const bundle = await fetchBundle(f);
  const name = correctedGlbName(bundle), r = await f(`${SCENE_DIR}/${name}`);
  if (!r.ok) throw new Error(`corrected GLB ${name}: HTTP ${r.status}`);
  const bytes = await r.arrayBuffer();
  const scene = await loadGLB(new File([bytes], name));
  const materialChecks = checkCorrectedMaterials(scene, bundle);
  const { labelled, missing } = applyRegistryLabels(scene, bundle, meshNamesOfNodes(bytes));
  scene.library = { id: INTEGRATION_ID, standIn: false };
  registerExtraManifest(integrationManifest(bundle));
  return { nodeNames: meshNamesOfNodes(bytes), scene, bundle, materialChecks, labelled, missing };
}

export function openInViewer(i: Integrated) { setExploreScene({ scene: i.scene, labels: i.scene.labels }); }
