// Names -> class: the unique node, mesh, parent and material names of an upload are split into words and mapped to the
// open vocabulary: a vocabulary word in the name, else CLIP text similarity, else (optionally) one local Ollama call.
// Cached by GLB hash. Never throws: without CLIP only the word matches are kept.
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { createTextEmbedder, type TextEmbedder } from "../activities/applicability";
import { getCached, putCached } from "../activities/cache";
import { DEFAULT_LLM_MODEL, OLLAMA_URL } from "../activities/llm";
import { ROLE_TAG, type Role } from "../explore/context";
import { lampStateFrom } from "../explore/lamps";
import { originalColors } from "../../../adapters/threejs/snapshot";
import { isJunkName } from "../labeller/experiment/features";
import type { Label, Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { CORE_WORD, ROLE_OF_NOUN, VOCABULARY } from "./vocabulary";
import { authoredLabel } from "./authored";

/** one display class for every indicator lamp */
const MERGE: Record<string, string> = { "indicator light": "lamp", "status light": "lamp", "signal light": "lamp", "warning light": "lamp" };

export const NAMING_VERSION = 4;
/** CLIP's softmax confidence below this: unknown. The cosine alone cannot tell: nonsense strings score about 0.98. */
export const MIN_CONFIDENCE = 0.1;
/** two everyday words CLIP's text space places elsewhere ("glass" -> a glass pane or a hazard, "light" -> a car's lights) */
const SYNONYMS: Record<string, string> = { glass: "window", light: "lamp", lights: "lamp" };
const TEMPERATURE = 100, STALL_MS = 120_000, MAX_LLM_NAMES = 60;

export interface NameHit { noun: string; confidence: number | null; via: "word" | "synonym" | "clip" | "llm" }
export type NameTable = Record<string, NameHit | null>;
export interface MeshNames { node: string; mesh: string; parent: string; material: string }

/** words that say nothing about what a thing is */
const STOP = new Set(("mat material materials mesh meshes node nodes geo geometry default object objects obj scene group grp root "
  + "primitive prim model lod low high poly vray vmtl mtl std standard phong lambert pbr shader texture tex diffuse color colour "
  + "simplygon cast processed copy instance inst part parts piece main new old big small left right top bottom front rear back "
  + "north south east west up down inner outer mid middle centre center far near red green blue yellow orange amber white black "
  + "grey gray brown pink violet purple teal gold silver beige ivory dark light level row col line side end of the and sm id "
  + "dummy empty null untitled name file export").split(" "));
/** a name holding one of these is about the signalling device, whatever else it mentions */
const DEVICE = ["lamp", "beacon", "indicator", "siren", "button", "switch", "lever", "valve", "gauge", "sign", "screen", "alarm"];

/** camelCase, acronyms, underscores, digits and punctuation: "LEDlight" -> ["led", "light"] */
export function splitName(name: string): string[] {
  return name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]{2,})([A-Z][a-z]|[a-z]{3,})/g, "$1 $2")
    .toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 1);
}

const singular = (w: string) => [w, ...(w.endsWith("es") ? [w.slice(0, -2)] : []), ...(w.endsWith("s") ? [w.slice(0, -1)] : [])];
const inVocab = (phrase: string) => singular(phrase).find((p) => ROLE_OF_NOUN.has(p)) ?? null;

/** a noun spelled out in the name: a two-word noun, else a signalling device, else the last matching word */
export function wordMatch(words: readonly string[]): string | null {
  for (let i = words.length - 2; i >= 0; i--) {
    const two = inVocab(`${words[i]} ${words[i + 1]}`);
    if (two) return two;
  }
  for (const d of DEVICE) if (words.some((w) => singular(w).includes(d))) return inVocab(d) ?? (d === "indicator" ? "indicator light" : d === "screen" ? "display screen" : null);
  for (let i = words.length - 1; i >= 0; i--) {
    const one = STOP.has(words[i]) ? null : inVocab(words[i]);
    if (one) return one;
  }
  return null;
}

/** what CLIP is asked about: the words that could mean something ("" = nothing to ask) */
export function clipPhrase(name: string): string {
  const all = splitName(name).filter((w) => w.length > 2 && /[aeiouy]/.test(w) && !/(.)\1\1/.test(w));
  const kept = all.filter((w) => !STOP.has(w));
  // "light" is a stop word next to other words ("light grey wall") but a meaning on its own ("LEDlight")
  return kept.length ? kept.join(" ") : all.includes("light") ? all.filter((w) => w === "light" || w === "led").join(" ") : "";
}

export function meshNames(m: SVMesh): MeshNames {
  return (m.userData.svNames as MeshNames | undefined) ?? { node: m.name, mesh: "", parent: "", material: m.material.name };
}

/** most specific first */
const candidates = (n: MeshNames) => [n.node, n.mesh, n.material, n.parent].filter((s) => s && !isJunkName(s));

export const uniqueNames = (scene: UploadedScene): string[] =>
  [...new Set([...scene.meshes.values()].flatMap((m) => candidates(meshNames(m))))];

export interface NamingDeps {
  embedder(): TextEmbedder;
  /** null: no LLM reachable, or its reply was unusable */
  llm?(names: string[]): Promise<Record<string, string> | null>;
  stallMs?: number;
}

/** one question to a local Ollama, JSON only, answers outside the vocabulary dropped; asked again once if not JSON */
export async function askOllama(names: string[], model = DEFAULT_LLM_MODEL, f: typeof fetch = fetch): Promise<Record<string, string> | null> {
  try {
    const up = await f(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(1500) });
    if (!up.ok) return null;
    for (let seed = 0; seed < 2; seed++) {
      const r = await f(`${OLLAMA_URL}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(180_000),
        body: JSON.stringify({
          model, stream: false, format: "json", options: { temperature: 0, seed },
          messages: [{ role: "system", content: "You get names taken from a 3D model file. Reply with JSON only, in this shape: "
            + '{"labels": {name: noun}}. Use only nouns from this list. Leave out every name you cannot tell.\n' + VOCABULARY.join(", ") },
            { role: "user", content: JSON.stringify(names) }],
        }),
      });
      if (!r.ok) return null;
      try {
        const labels = (JSON.parse(((await r.json()) as { message: { content: string } }).message.content) as { labels?: unknown }).labels;
        if (!labels || typeof labels !== "object") continue;
        return Object.fromEntries(Object.entries(labels as Record<string, unknown>)
          .filter((e): e is [string, string] => names.includes(e[0]) && typeof e[1] === "string" && ROLE_OF_NOUN.has(e[1])));
      } catch { continue; }
    }
    return null;
  } catch { return null; }
}

export const BROWSER_NAMING: NamingDeps = { embedder: createTextEmbedder, llm: (n) => askOllama(n) };

const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

export function nearest(vector: number[], vocab: number[][]): { noun: string; cosine: number; confidence: number } {
  const cos = vocab.map((v) => dot(vector, v));
  const best = cos.reduce((b, v, i) => (v > cos[b] ? i : b), 0);
  const z = cos.reduce((s, v) => s + Math.exp(TEMPERATURE * (v - cos[best])), 0);
  return { noun: VOCABULARY[best], cosine: cos[best], confidence: 1 / z };
}

export interface Naming { table: NameTable; failure: string | null; cached: boolean }

export async function mapNames(names: readonly string[], hash: string, deps: NamingDeps = BROWSER_NAMING): Promise<Naming> {
  const key = hash ? `names:v${NAMING_VERSION}:${hash}` : "";
  const hit = key ? await getCached<NameTable>(key) : null;
  if (hit) return { table: hit, failure: null, cached: true };
  const table: NameTable = {};
  const ask = new Map<string, string[]>();
  for (const name of names) {
    const word = wordMatch(splitName(name));
    // the name's last meaningful word, when no vocabulary noun is spelled out
    const last = splitName(name).filter((w) => w === "light" || w === "lights" || !STOP.has(w)).at(-1) ?? "", synonym = word ? undefined : SYNONYMS[last];
    table[name] = word ? { noun: word, confidence: 1, via: "word" }
      : synonym ? { noun: synonym, confidence: null, via: "synonym" } : null;
    const phrase = table[name] ? "" : clipPhrase(name);
    if (phrase) ask.set(phrase, [...(ask.get(phrase) ?? []), name]);
  }
  let failure: string | null = null;
  if (ask.size) {
    let embedder: TextEmbedder | null = null, timer: ReturnType<typeof setTimeout> | undefined;
    try {
      embedder = deps.embedder();
      const phrases = [...ask.keys()];
      const stalled = new Promise<never>((_, reject) => {
        const arm = () => { clearTimeout(timer); timer = setTimeout(() => reject(new Error("the model did not respond")), deps.stallMs ?? STALL_MS); };
        embedder!.onDownload = arm;
        arm();
      });
      const vectors = await Promise.race([stalled,
        embedder.embed([...VOCABULARY, ...phrases])]);
      phrases.forEach((p, i) => {
        const got = nearest(vectors[VOCABULARY.length + i], vectors.slice(0, VOCABULARY.length));
        if (got.confidence >= MIN_CONFIDENCE) {
          for (const n of ask.get(p)!) table[n] = { noun: got.noun, confidence: got.confidence, via: "clip" };
        }
      });
    } catch (e) { failure = e instanceof Error ? e.message : String(e); }
    finally { clearTimeout(timer); embedder?.dispose(); }
  }
  // the words still unmapped, once
  const left = names.filter((n) => !table[n] && clipPhrase(n)).slice(0, MAX_LLM_NAMES);
  if (left.length && deps.llm) {
    const got = await deps.llm(left);
    for (const [n, noun] of Object.entries(got ?? {})) table[n] = { noun, confidence: 0.5, via: "llm" };
  }
  if (key && !failure) await putCached(key, table);
  return { table, failure, cached: false };
}

const withTag = (tags: string[], role: Role) => {
  const tag = ROLE_TAG[role];
  return [...new Set([...tags, ...(tag && role !== "neutral" ? [tag] : [])])];
};

/** the mesh's first candidate name that was mapped */
export function labelFor(names: MeshNames, table: NameTable, current: Label, state: () => string): Label | null {
  const hit = candidates(names).map((n) => table[n]).find(Boolean);
  if (!hit) return null;
  const noun = MERGE[hit.noun] ?? hit.noun, role = ROLE_OF_NOUN.get(hit.noun)!;
  return {
    class: CORE_WORD[hit.noun] ?? noun, noun,
    state: current.state !== "default" ? current.state : role === "status_indicator" ? state() : "default",
    task_tags: withTag(current.task_tags, role), role, source: hit.via === "clip" ? "clip" : hit.via === "llm" ? "llm" : "name", confidence: hit.confidence,
  };
}

/** -> the labels with every mappable mesh named. Labels from a file or from the user are left alone. */
export async function nameScene(scene: UploadedScene, labels: Labels, deps: NamingDeps = BROWSER_NAMING): Promise<{ labels: Labels } & Naming> {
  const naming = await mapNames(uniqueNames(scene), scene.hash ?? "", deps);
  const next: Labels = { ...labels };
  for (const [id, m] of scene.meshes) {
    const l = labels[id];
    if (!l || l.source === "file" || l.source === "manual") continue;
    const state = () => lampStateFrom(originalColors(m).emissive);
    const auth = authoredLabel(scene.library?.id, candidates(meshNames(m)));
    if (auth) {
      next[id] = { class: CORE_WORD[auth.noun] ?? auth.noun, noun: auth.noun, state: l.state !== "default" ? l.state : auth.role === "status_indicator" ? state() : "default",
        task_tags: withTag(l.task_tags, auth.role), role: auth.role, source: "authored", confidence: 1 };
      continue;
    }
    const got = labelFor(meshNames(m), naming.table, l, state);
    if (got) next[id] = got;
  }
  return { labels: next, ...naming };
}
