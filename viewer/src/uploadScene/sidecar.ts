// Optional files beside the GLB. manifest.json: only `spawn` changes the scene, the rest is checked or ignored.
// labels.json: {"mesh id": "class"} or {"mesh id": {class?, state?, role?, task_tags?}}. Every result says what was left out.
import * as THREE from "three";
import { ROLES, type Role } from "../explore/context";
import type { Label, Labels, UploadedScene } from "./uploadedScene";

export interface SidecarReport { used: string[]; ignored: string[]; warnings: string[] }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function parseObject(text: string, what: string): Record<string, unknown> {
  let v: unknown;
  try { v = JSON.parse(text); } catch (e) { throw new Error(`${what}: not valid JSON (${e instanceof Error ? e.message : String(e)})`); }
  if (!isObject(v)) throw new Error(`${what}: expected a JSON object`);
  return v;
}

const WHY_IGNORED: Record<string, string> = {
  confusable_pairs: "ground truth: never given to the labeller or the correction",
  walkable_rects_xz: "walking limits come from the mesh boxes",
  clips: "animation is read from the GLB itself",
  eye_height_m: "eye height comes from the spawn point, else 1.7 m",
  materials: "not checked", total_nodes: "not checked", extensionsUsed: "read from the GLB itself",
};

const point = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));

/** the file's named node, else a new one at position/yaw_deg; null if the entry gives neither */
function spawnFrom(spawn: unknown, root: THREE.Object3D): { node: THREE.Object3D; how: string } | null {
  if (!isObject(spawn)) return null;
  const named = typeof spawn.node === "string" ? root.getObjectByName(spawn.node) : undefined;
  if (named) return { node: named, how: `GLB node "${named.name}"` };
  if (!point(spawn.position)) return null;
  const node = new THREE.Object3D();
  node.name = "manifest spawn";
  node.position.set(...spawn.position);
  node.rotation.y = THREE.MathUtils.degToRad(Number.isFinite(spawn.yaw_deg) ? (spawn.yaw_deg as number) : 0);
  node.updateMatrixWorld(true);
  return { node, how: `position (${spawn.position.join(", ")}), yaw ${Number(spawn.yaw_deg) || 0} deg` };
}

/** Sets scene.spawn from the manifest. Throws only if the text is not a JSON object. */
export function applyManifest(text: string, scene: UploadedScene, glbName: string): SidecarReport {
  const m = parseObject(text, "manifest.json");
  const r: SidecarReport = { used: [], ignored: [], warnings: [] };
  for (const [key, value] of Object.entries(m)) {
    if (key === "spawn") {
      const got = spawnFrom(value, scene.root);
      if (got) { scene.spawn = got.node; r.used.push(`spawn: ${got.how}`); }
      else r.ignored.push("spawn: no matching node and no usable position");
    } else if (key === "file" && typeof value === "string") {
      if (value === glbName) r.used.push("file: matches the GLB name");
      else r.warnings.push(`manifest is for "${value}", the GLB is "${glbName}"`);
    } else if (key === "objects_with_mesh" && Number.isFinite(value)) {
      const loaded = scene.meshes.size, skipped = Object.values(scene.skipped).reduce((a, b) => a + b, 0);
      r.used.push(`objects_with_mesh: ${value} listed; ${loaded} meshes loaded, ${skipped} skipped (compared only)`);
    } else if (key === "units" && typeof value === "string" && !/^met(re|er)s?\b/i.test(value)) {
      r.warnings.push(`units "${value}": Explore assumes metres`);
    } else r.ignored.push(WHY_IGNORED[key] ? `${key}: ${WHY_IGNORED[key]}` : key);
  }
  if (!("spawn" in m)) r.warnings.push("no spawn entry: the start point is unchanged");
  return r;
}

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const LIMIT = 5;
const some = (ids: string[]) => `${ids.slice(0, LIMIT).join(", ")}${ids.length > LIMIT ? ", …" : ""}`;

/** -> new labels: each given field replaces the current one; the input is not modified. */
export function applyLabelFile(source: string, current: Labels): { labels: Labels; report: SidecarReport } {
  const file = parseObject(source, "labels.json");
  const labels: Labels = { ...current };
  const unknown: string[] = [], unusable: string[] = [], badRole: string[] = [], fields = new Set<string>();
  let applied = 0;
  for (const [id, entry] of Object.entries(file)) {
    if (!Object.hasOwn(current, id)) { unknown.push(id); continue; }
    const e = typeof entry === "string" ? { class: entry } : isObject(entry) ? entry : {};
    const patch: Partial<Label> = {};
    for (const [key, v] of Object.entries(e)) {
      if ((key === "class" || key === "state") && text(v)) patch[key] = text(v)!;
      else if (key === "role" && typeof v === "string" && ROLES.includes(v as Role)) patch.role = v as Role;
      else if (key === "role") badRole.push(`${id}: ${JSON.stringify(v)}`);
      else if (key === "task_tags" && Array.isArray(v) && v.every((t) => typeof t === "string")) patch.task_tags = [...v];
      else fields.add(key);
    }
    if (!Object.keys(patch).length) { unusable.push(id); continue; }
    // the file replaces whatever analysis said about this mesh
    // (a role given in the file is kept; otherwise the analysed role is dropped with the rest)
    const { role: _role, confidence: _confidence, ...kept } = current[id];
    labels[id] = { ...kept, ...patch, source: "file" };
    applied++;
  }
  const r: SidecarReport = { used: [`${applied} of ${Object.keys(current).length} meshes labelled from the file`], ignored: [], warnings: [] };
  if (unknown.length) r.ignored.push(`${unknown.length} ids with no loaded mesh: ${some(unknown)}`);
  if (unusable.length) r.ignored.push(`${unusable.length} entries without class, state, role or task_tags: ${some(unusable)}`);
  if (badRole.length) r.warnings.push(`role must be one of ${ROLES.join(", ")}; ignored: ${some(badRole)}`);
  if (fields.size) r.ignored.push(`fields not used: ${[...fields].join(", ")}`);
  if (!applied) r.warnings.push("nothing applied: ids must equal the mesh names in the table below");
  return { labels, report: r };
}
