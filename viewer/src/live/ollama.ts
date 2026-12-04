// OPTIONAL local naming: a text-only Ollama model proposes a class and a role for names the rules could not resolve.
// It is given names and coarse geometry facts, never images. It computes no priority, colour, limit or pass/fail:
// its only output is a label proposal, validated here. Nothing is downloaded. Its accuracy is NOT evaluated.
import * as THREE from "three";
import { originalColors } from "../../../adapters/threejs/snapshot";
import { OLLAMA_URL } from "../activities/llm";
import { ROLES, type Role } from "../explore/context";
import { isJunkName } from "../labeller/experiment/features";
import { isUnknown } from "../uploadScene/analysis";
import type { Label, Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { meshNames, splitName } from "./naming";
import { CORE_WORD, VOCABULARY } from "./vocabulary";

export const OLLAMA_PROMPT_VERSION = 1;
/** proposals below this stay "uncertain" and wait for the user */
export const MIN_APPLY = 0.5;
export const BATCH_NAMES = 40, MAX_CALLS = 3, BUDGET_MS = 180_000, DETECT_MS = 3_000;
/** the 7 roles: every role but "neutral" */
export const APPROVED_ROLES: readonly Role[] = ROLES.filter((r) => r !== "neutral");
const APPROVED_CLASSES = new Set(VOCABULARY);
const COLOURS = new Set(("red green blue yellow orange amber white black grey gray brown pink violet purple teal gold silver "
  + "beige ivory lime olive forest cyan magenta navy").split(" "));

export interface NameFacts {
  id: string;
  /** the name split into words, digits and colour words removed */
  name: string;
  size: "small" | "medium" | "large";
  height: "floor" | "low" | "mid" | "high";
  animated: boolean;
  emissive: boolean;
}
export interface UnknownName { facts: NameFacts; objects: string[] }

/** one entry per distinct base name among the objects still unknown, most objects first */
export function unknownNames(scene: UploadedScene, labels: Labels, animated: ReadonlySet<string>): UnknownName[] {
  const box = new THREE.Box3(), size = new THREE.Vector3();
  scene.root.updateMatrixWorld(true);
  let floor = Infinity;
  for (const m of scene.meshes.values()) floor = Math.min(floor, box.setFromObject(m).min.y);
  const groups = new Map<string, UnknownName>();
  for (const [id, m] of scene.meshes) {
    const l = labels[id];
    if (!l || !isUnknown(l) || l.source === "manual" || l.source === "file") continue;
    const n = meshNames(m);
    const base = [n.node, n.mesh, n.material, n.parent].filter((s) => s && !isJunkName(s))
      .map((s) => splitName(s).filter((w) => !COLOURS.has(w)).join(" ")).find(Boolean);
    if (!base) continue;
    const found = groups.get(base);
    if (found) {
      found.objects.push(id);
      found.facts.animated ||= animated.has(id);
      continue;
    }
    box.setFromObject(m).getSize(size);
    const side = Math.max(size.x, size.y, size.z), above = box.min.y - floor;
    groups.set(base, { objects: [id], facts: { id: "", name: base, size: side < 0.3 ? "small" : side < 1.5 ? "medium" : "large",
      height: above < 0.15 ? "floor" : above < 1 ? "low" : above < 2.2 ? "mid" : "high", animated: animated.has(id),
      emissive: Math.max(...originalColors(m).emissive) > 0.05 } });
  }
  return [...groups.values()].sort((a, b) => b.objects.length - a.objects.length || a.facts.name.localeCompare(b.facts.name))
    .map((u, i) => ({ ...u, facts: { ...u.facts, id: `n${i + 1}` } }));
}

export interface Proposal { id: string; class: string; role: Role; confidence: number; reason: string }
export interface Rejected { id: string; why: string }

const SCHEMA = {
  type: "object", required: ["results"], properties: { results: { type: "array", items: {
    type: "object", required: ["id", "class", "role", "confidence", "reason"], properties: {
      id: { type: "string" }, class: { type: "string" }, role: { type: "string", enum: [...APPROVED_ROLES] },
      confidence: { type: "number" }, reason: { type: "string" } } } } },
};

export const SYSTEM_PROMPT = [
  "You label parts of a 3D model from their names. For each entry give: id (copied), class, role, confidence from 0 to 1,",
  "and a reason of at most ten words. Use confidence below 0.5 when the name does not tell what the thing is.",
  'Reply with JSON only: {"results":[{"id":"n1","class":"...","role":"...","confidence":0.0,"reason":"..."}]}.',
  "Never add entries, activities or other keys.",
  `role must be one of: ${APPROVED_ROLES.join(", ")}.`,
  `class must be one of: ${VOCABULARY.join(", ")}.`,
].join("\n");

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const ITEM_KEYS = new Set(["id", "class", "role", "confidence", "reason"]);

/** Throws on a malformed reply (not JSON, not {"results": [...]}, or invented top-level content). Each item that names
 *  an unknown id, an unsupported class or role, a bad confidence or an invented key is rejected, with the reason. */
export function validateReply(text: string, asked: ReadonlySet<string>): { accepted: Proposal[]; rejected: Rejected[] } {
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error("malformed JSON"); }
  if (!record(json) || !Array.isArray(json.results)) throw new Error('malformed reply: needs a "results" array');
  const extra = Object.keys(json).filter((k) => k !== "results");
  if (extra.length) throw new Error(`malformed reply: invented ${extra.join(", ")}`);
  const accepted: Proposal[] = [], rejected: Rejected[] = [], done = new Set<string>();
  for (const item of json.results) {
    const id = record(item) && typeof item.id === "string" ? item.id : "?";
    const no = (why: string) => rejected.push({ id, why });
    if (!record(item)) { no("not an object"); continue; }
    if (!asked.has(id)) { no("unknown id"); continue; }
    if (done.has(id)) { no("answered twice"); continue; }
    const invented = Object.keys(item).filter((k) => !ITEM_KEYS.has(k));
    if (invented.length) { no(`invented ${invented.join(", ")}`); continue; }
    if (typeof item.class !== "string" || !APPROVED_CLASSES.has(item.class)) { no("unsupported class"); continue; }
    if (typeof item.role !== "string" || !APPROVED_ROLES.includes(item.role as Role)) { no("unsupported role"); continue; }
    const c = item.confidence;
    if (typeof c !== "number" || !(c >= 0 && c <= 1)) { no("confidence not between 0 and 1"); continue; }
    done.add(id);
    accepted.push({ id, class: item.class, role: item.role as Role, confidence: c,
      reason: typeof item.reason === "string" ? item.reason.slice(0, 120) : "" });
  }
  return { accepted, rejected };
}

export interface Detection {
  running: boolean;
  models: string[];
  /** installed vision models: reported, never used */
  vision: string[];
  /** why the wanted model cannot be used; "" when it can */
  why: string;
}

export async function detectOllama(model: string, f: typeof fetch = fetch): Promise<Detection> {
  const none = (why: string): Detection => ({ running: false, models: [], vision: [], why });
  try {
    const r = await f(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(DETECT_MS) });
    if (!r.ok) return none(`Ollama replied HTTP ${r.status}`);
    const models = (((await r.json()) as { models?: { name?: string }[] }).models ?? []).flatMap((m) => (m.name ? [m.name] : []));
    const vision: string[] = [];
    for (const name of models) {
      try {
        const show = await f(`${OLLAMA_URL}/api/show`, { method: "POST", body: JSON.stringify({ model: name }), signal: AbortSignal.timeout(DETECT_MS) });
        if (show.ok && ((await show.json()) as { capabilities?: string[] }).capabilities?.includes("vision")) vision.push(name);
      } catch { /* capabilities unknown */ }
    }
    return { running: true, models, vision,
      why: !models.includes(model) ? `the model ${model} is not installed (nothing is downloaded)`
        : vision.includes(model) ? `${model} is a vision model; only a text model is used` : "" };
  } catch { return none("Ollama is not running at localhost:11434"); }
}

export interface OllamaReport {
  model: string;
  status: "ready" | "unavailable" | "failed";
  note: string;
  vision: string[];
  ms: number;
  calls: number;
  /** distinct unknown names asked about, and those left over the batch limit */
  asked: number;
  notAsked: number;
  /** names with a valid proposal at confidence >= 0.5 / below it / with an invalid one / without any */
  resolved: number;
  uncertain: number;
  rejected: Rejected[];
  unanswered: number;
}
export interface Identified { name: string; objects: string[]; proposal: Proposal }
export interface OllamaOutcome { report: OllamaReport; results: Identified[] }

export interface OllamaOptions { model: string; fetch?: typeof fetch; budgetMs?: number }

/** at most MAX_CALLS batched calls within one time budget; a malformed reply is asked once more, then given up.
 *  Never throws: every failure is a status and a note, and the caller carries on with rules and cues. */
export async function identifyNames(
  names: readonly UnknownName[], o: OllamaOptions, onBatch?: (found: Identified[]) => void,
): Promise<OllamaOutcome> {
  const f = o.fetch ?? fetch, results: Identified[] = [];
  const report: OllamaReport = { model: o.model, status: "ready", note: "", vision: [], ms: 0, calls: 0, asked: 0,
    notAsked: 0, resolved: 0, uncertain: 0, rejected: [], unanswered: 0 };
  const found = await detectOllama(o.model, f);
  report.vision = found.vision;
  if (found.why) return { report: { ...report, status: "unavailable", note: found.why }, results };
  if (!names.length) return { report: { ...report, note: "no unknown names to ask about" }, results };
  const started = performance.now(), budget = o.budgetMs ?? BUDGET_MS;
  const signal = AbortSignal.timeout(budget);
  const batches: UnknownName[][] = [];
  for (let i = 0; i < names.length && batches.length < MAX_CALLS; i += BATCH_NAMES) batches.push(names.slice(i, i + BATCH_NAMES));
  report.notAsked = names.length - batches.reduce((s, b) => s + b.length, 0);
  for (const batch of batches) {
    const byId = new Map(batch.map((u) => [u.facts.id, u]));
    let answer: ReturnType<typeof validateReply> | null = null, why = "";
    for (let attempt = 0; attempt < 2 && !answer; attempt++) {
      try {
        report.calls++;
        const r = await f(`${OLLAMA_URL}/api/chat`, {
          method: "POST", headers: { "Content-Type": "application/json" }, signal,
          body: JSON.stringify({ model: o.model, stream: false, format: SCHEMA, options: { temperature: 0, seed: attempt, num_ctx: 8192 },
            messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: JSON.stringify(batch.map((u) => u.facts)) }] }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        answer = validateReply(((await r.json()) as { message?: { content?: string } }).message?.content ?? "", new Set(byId.keys()));
      } catch (e) {
        why = signal.aborted ? `no answer within ${Math.round(budget / 1000)} s` : e instanceof Error ? e.message : String(e);
        if (signal.aborted || !why.startsWith("malformed")) break;
      }
    }
    if (!answer) { report.status = "failed"; report.note = why; break; }
    report.asked += batch.length;
    report.rejected.push(...answer.rejected);
    const got = answer.accepted.map((p) => ({ name: byId.get(p.id)!.facts.name, objects: byId.get(p.id)!.objects, proposal: p }));
    report.resolved += got.filter((g) => g.proposal.confidence >= MIN_APPLY).length;
    report.uncertain += got.filter((g) => g.proposal.confidence < MIN_APPLY).length;
    report.unanswered += batch.length - got.length - new Set(answer.rejected.map((x) => x.id).filter((id) => byId.has(id))).size;
    results.push(...got);
    onBatch?.(got);
  }
  report.ms = performance.now() - started;
  return { report, results };
}

/** a validated proposal at or above MIN_APPLY as a label: class and role only, never a state or a priority */
export const labelFromOllama = (p: Proposal, current: Label): Label => ({
  ...current, class: CORE_WORD[p.class] ?? p.class, noun: p.class, role: p.role, source: "llm", confidence: p.confidence,
});
