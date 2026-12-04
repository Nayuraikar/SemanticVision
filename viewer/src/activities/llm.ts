// Optional, off by default: a LOCAL Ollama model names the scene and suggests extra activities with role weights.
// It sees counts and object names only. It never scores an object, and nothing it writes is sent to /correct.
// The prompt was written before any evaluation: do not tune it after seeing results.
import type { Labels } from "../uploadScene/uploadedScene";
import { isJunkName } from "../labeller/experiment/features";
import { histogram, type Histogram } from "./applicability";
import { getCached, putCached } from "./cache";
import { ACTIVITY_ROLES, LIBRARY, type Activity, type ActivityRole } from "./library";

export const OLLAMA_URL = "http://localhost:11434";
export const DEFAULT_LLM_MODEL = "qwen2.5:3b";
export const LLM_UNAVAILABLE = "LLM unavailable, using library";
export const AI_LABEL = "AI-suggested";
export const MAX_AI = 4;
export const MAX_NAMES = 40;
/** a 3B model on CPU takes about a minute, longer while the browser is busy */
const TIMEOUT_MS = 180_000;
const PROMPT_VERSION = 1;

export interface LlmInput extends Histogram { names: string[] }

/** names without trailing numbers, each once, spread evenly over the whole file */
export function llmInput(labels: Labels): LlmInput {
  const unique = [...new Set(Object.keys(labels).map((id) => id.replace(/~\d+$/, "").replace(/(_\d+)+$/, "")))].filter((n) => !isJunkName(n));
  const n = Math.min(MAX_NAMES, unique.length);
  return { ...histogram(labels), names: Array.from({ length: n }, (_, k) => unique[Math.floor((k * unique.length) / n)]) };
}

export const SYSTEM_PROMPT = [
  "You suggest activities a person might do in a 3D scene. You get object counts per class and per role, and some",
  "object names. Reply with JSON only, in this shape:",
  '{"scene_type": string, "activities": [{"name": string, "description": string, "weights": {role: number}}]}',
  `Give at most ${MAX_AI} activities that are specific to this scene.`,
  "weights says how much each kind of object matters for the activity, from 0 to 1.",
  `The only allowed roles are: ${ACTIVITY_ROLES.join(", ")}.`,
].join("\n");

export interface Suggestion { scene_type: string; activities: Activity[] }

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Throws on anything unusable. Unknown roles are dropped, weights clamped to 0..1, an activity left without a
 *  positive weight (or repeating a library name) is dropped, and at most MAX_AI are kept. */
export function validate(reply: string): Suggestion {
  let json: unknown;
  try { json = JSON.parse(reply); } catch { throw new Error("bad JSON"); }
  if (!record(json) || !text(json.scene_type, 80) || !Array.isArray(json.activities)) {
    throw new Error("bad JSON: needs scene_type and activities");
  }
  const taken = new Set(LIBRARY.map((a) => a.name.toLowerCase()));
  const activities: Activity[] = [];
  for (const a of json.activities) {
    if (activities.length >= MAX_AI) break;
    if (!record(a) || !record(a.weights)) continue;
    const name = text(a.name, 60), raw = a.weights;
    if (!name || taken.has(name.toLowerCase())) continue;
    const weights = Object.fromEntries(ACTIVITY_ROLES.map((r) => {
      const v = Object.prototype.hasOwnProperty.call(raw, r) ? raw[r] : 0;
      return [r, typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0];
    })) as Record<ActivityRole, number>;
    if (!Object.values(weights).some((v) => v > 0)) continue;
    taken.add(name.toLowerCase());
    activities.push({ id: `ai_${activities.length + 1}`, name, description: text(a.description, 200), weights, source: "ai" });
  }
  if (!activities.length) throw new Error("no usable activity in the reply");
  return { scene_type: text(json.scene_type, 80), activities };
}

export type LlmResult = ({ ok: true; cached: boolean } & Suggestion) | { ok: false; error: string };

export interface LlmOptions {
  model?: string;
  fetch?: typeof fetch;
  /** GLB hash; "" or unset: not cached */
  hash?: string;
  timeoutMs?: number;
}

async function ask(input: LlmInput, model: string, seed: number, o: LlmOptions): Promise<string> {
  const r = await (o.fetch ?? fetch)(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(o.timeoutMs ?? TIMEOUT_MS),
    body: JSON.stringify({
      model, stream: false, format: "json", options: { temperature: 0, seed },
      messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: JSON.stringify(input) }],
    }),
  });
  if (!r.ok) throw new Error(`Ollama HTTP ${r.status}`);
  const body = await r.text();
  let content: unknown;
  try { content = (JSON.parse(body) as { message?: { content?: unknown } }).message?.content; } catch { content = null; }
  return typeof content === "string" ? content : "";
}

/** Never throws. A reply that fails validation is asked for once more; a server that fails is not. */
export async function suggestActivities(input: LlmInput, o: LlmOptions = {}): Promise<LlmResult> {
  const model = o.model?.trim() || DEFAULT_LLM_MODEL;
  const key = o.hash ? `llm:${o.hash}:${model}:v${PROMPT_VERSION}` : "";
  const hit = key ? await getCached<Suggestion>(key) : null;
  if (hit) return { ok: true, cached: true, ...hit };
  let error = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    let reply: string;
    try { reply = await ask(input, model, attempt, o); }
    catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
    try {
      const got = validate(reply);
      if (key) await putCached(key, got);
      return { ok: true, cached: false, ...got };
    } catch (e) { error = e instanceof Error ? e.message : String(e); }
  }
  return { ok: false, error };
}
