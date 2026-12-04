// Parses and cross-checks the exported Kaggle artifacts of ONE scene. Pure: no fetch, no three.js.
export interface Evidence { source: string; text?: string; best_class?: string; prob?: number; similarity?: number }
export interface RegObject { object_id: string; predicted_class: string; confidence: number; unknown: boolean; is_structure: boolean; is_lamp: boolean;
  evidence: Evidence[]; geometry_node_ids: number[]; glb_node_name: string | null }
export interface ActivityPred { activity: string; confidence: number; accepted: boolean; needs_user_confirmation: boolean; evidence: string[]; source: string }
export interface Relation { source: string; relation: string; target: string; provenance: string }
export interface PriorityRow { object_id: string; label: string; role: string; A: number; T: number; S: number; V: number; safety_state: string; F: number; P: number }
export interface PriorityReport { activity: string; formula: string; rows: PriorityRow[] }
export interface MaterialFix { name: string; kind: string; before_srgb: number[]; intended_srgb: number[]; shared_by: string[]; verified: boolean }
export interface CueSpec { object_id: string; symbol: string; pattern: string; outline: string; label: string; view: string }
export interface GraphNode { index: number; name: string | null; mesh: number | null; object_id: string | null }
export interface Observer { type: string; subtype: string; severity: number; source: string; clinical_assessment_status: string; disclaimer: string }
export interface RunMeta { degraded: string[]; visual_recognizer: { enabled: boolean } }
export interface Bundle {
  registry: RegObject[]; activities: ActivityPred[]; relationships: Relation[]; priority: PriorityReport;
  materials: { corrected_glb: string; materials: MaterialFix[] }; cues: CueSpec[]; graph: { file: string; nodes: GraphNode[] };
  observer: Observer; runMeta: RunMeta | null;
}

const bad = (what: string): never => { throw new Error(`artifact ${what}`); };
const arr = (v: unknown, what: string) => (Array.isArray(v) ? v : bad(`${what} is not a list`));

export function parseBundle(raw: Record<string, unknown>): Bundle {
  const registry = arr(raw.registry, "object_registry") as RegObject[];
  const activities = arr(raw.activities, "activity_predictions") as ActivityPred[];
  const relationships = arr(raw.relationships, "relationships") as Relation[];
  const cues = arr(raw.cues, "non_colour_cues") as CueSpec[];
  const priority = raw.priority as PriorityReport, materials = raw.materials as Bundle["materials"];
  const graph = raw.graph as Bundle["graph"], observer = raw.observer as Observer;
  if (!registry.length) bad("object_registry is empty");
  if (!Array.isArray(priority?.rows)) bad("priority_report has no rows");
  if (!Array.isArray(materials?.materials)) bad("corrected_materials has no materials");
  if (!Array.isArray(graph?.nodes)) bad("scene_graph has no nodes");
  if (typeof observer?.severity !== "number") bad("observer_profile has no severity");
  const ids = new Set(registry.map((o) => o.object_id));
  for (const a of registry) if (typeof a.predicted_class !== "string" || !Array.isArray(a.evidence)) bad(`object ${a.object_id} is malformed`);
  for (const r of relationships) if (!ids.has(r.source) || !ids.has(r.target)) bad(`relationship ${r.source} ${r.relation} ${r.target} names an unknown object`);
  for (const c of cues) if (!ids.has(c.object_id)) bad(`cue for unknown object ${c.object_id}`);
  for (const r of priority.rows) if (!ids.has(r.object_id)) bad(`priority row for unknown object ${r.object_id}`);
  return { registry, activities, relationships, priority, materials, cues, graph, observer, runMeta: (raw.runMeta as RunMeta) ?? null };
}

/** viewer mesh id (the loader names a mesh by its node; an unnamed node by its mesh definition, `fallback`) per registry object */
export function meshIdsByObject(b: Bundle, fallback: ReadonlyMap<number, string> = new Map()): Map<string, string[]> {
  const node = new Map(b.graph.nodes.map((n) => [n.index, n]));
  const out = new Map<string, string[]>();
  for (const o of b.registry) {
    if (o.is_structure && !o.geometry_node_ids.length) continue;
    const ids = o.geometry_node_ids.flatMap((i) => (node.get(i)?.mesh != null ? [node.get(i)!.name || fallback.get(i) || "mesh"] : []));
    if (ids.length) out.set(o.object_id, ids);
  }
  return out;
}

/** objects whose label has visual (CLIP) evidence */
export const visualEvidenceCount = (b: Bundle) => b.registry.filter((o) => o.evidence.some((e) => e.source.startsWith("visual"))).length;

/** Honest provenance: does the run's own log agree with the visual evidence stored in the registry? */
export function recognitionConsistency(b: Bundle): { consistent: boolean; note: string } {
  const n = visualEvidenceCount(b), degraded = (b.runMeta?.degraded ?? []).find((d) => /visual recognition/.test(d));
  if (degraded && n > 0) return { consistent: false, note: `run log says "${degraded.slice(0, 60)}…" but ${n} objects carry visual evidence: the evidence cannot be tied to an executed recognition` };
  if (degraded) return { consistent: true, note: "visual recognition did not run; labels use names, geometry and context" };
  return { consistent: n > 0, note: n ? `${n} objects carry visual evidence and the run reports no degradation` : "no visual evidence recorded" };
}

/** sRGB 0..1 -> linear, for comparing with GLB material factors */
export const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearToSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
