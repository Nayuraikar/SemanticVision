// Which library activities to offer: CLIP text similarity between each description and the scene's class/role
// histogram. Rule fixed before any run: offer those scoring at least the mean of the five, best first.
import { roleOf } from "../explore/context";
import { PROMPTS, UNKNOWN } from "../labeller/classes";
import type { Labels } from "../uploadScene/uploadedScene";
import { getCached, putCached } from "./cache";
import { LIBRARY, type Activity } from "./library";

export const APPLICABILITY_UNAVAILABLE = "Activity matching unavailable (CLIP): showing all activities";
const STALL_MS = 120_000;

export interface Histogram { classes: Record<string, number>; roles: Record<string, number> }

export function histogram(labels: Labels): Histogram {
  const classes: Record<string, number> = {}, roles: Record<string, number> = {};
  for (const l of Object.values(labels)) {
    const role = l.role ?? roleOf(l.class);
    classes[l.class] = (classes[l.class] ?? 0) + 1;
    roles[role] = (roles[role] ?? 0) + 1;
  }
  return { classes, roles };
}

export interface TextEmbedder {
  /** one unit vector per text */
  embed(texts: string[]): Promise<number[][]>;
  dispose(): void;
  onDownload?: () => void;
}

export function createTextEmbedder(): TextEmbedder {
  const worker = new Worker(new URL("./textClip.worker.ts", import.meta.url), { type: "module" });
  let done: { resolve(v: number[][]): void; reject(e: Error): void } | null = null;
  const self: TextEmbedder = {
    embed: (texts) => new Promise((resolve, reject) => { done = { resolve, reject }; worker.postMessage({ texts, model: PROMPTS.model }); }),
    dispose() { worker.terminate(); done?.reject(new Error("embedder closed")); done = null; },
  };
  worker.onmessage = (e: MessageEvent<{ vectors?: number[][]; error?: string; download?: boolean }>) => {
    if (e.data.download) return self.onDownload?.();
    if (e.data.vectors) done?.resolve(e.data.vectors);
    else done?.reject(new Error(e.data.error));
    done = null;
  };
  worker.onerror = (e) => { done?.reject(new Error(e.message || "text worker could not start")); done = null; };
  return self;
}

const UNINFORMATIVE = ["object", UNKNOWN, "neutral"];

/** half the weight on classes, half on roles, each by share of the recognised objects */
function sceneTexts(h: Histogram): { text: string; weight: number }[] {
  return [h.classes, h.roles].flatMap((part) => {
    const known = Object.entries(part).filter(([k]) => !UNINFORMATIVE.includes(k));
    const total = known.reduce((s, [, n]) => s + n, 0);
    return known.map(([k, n]) => ({ text: `a scene with ${k.replace(/_/g, " ")}`, weight: n / total / 2 }));
  });
}

export interface Applicability {
  offered: Activity[];
  /** library id -> score; empty when unavailable */
  scores: Record<string, number>;
  /** why everything is offered; null when CLIP selected */
  failure: string | null;
}

const all = (failure: string): Applicability => ({ offered: [...LIBRARY], scores: {}, failure });

export function select(scores: Record<string, number>): Activity[] {
  const mean = LIBRARY.reduce((s, a) => s + scores[a.id], 0) / LIBRARY.length;
  return LIBRARY.filter((a) => scores[a.id] >= mean - 1e-12).sort((a, b) => scores[b.id] - scores[a.id]);
}

/** Never throws. `hash` "" disables the cache. */
export async function applicability(
  h: Histogram, hash: string, make: () => TextEmbedder = createTextEmbedder, stallMs = STALL_MS,
): Promise<Applicability> {
  const texts = sceneTexts(h);
  if (!texts.length) return all("no object in this scene has a recognised class");
  const key = hash && `applicability:${hash}:${JSON.stringify(texts)}`;
  const hit = key ? await getCached<Record<string, number>>(key) : null;
  if (hit) return { offered: select(hit), scores: hit, failure: null };
  let embedder: TextEmbedder | null = null;
  let stall: ReturnType<typeof setTimeout> | undefined;
  try {
    const model = embedder = make();
    const vectors = await new Promise<number[][]>((resolve, reject) => {
      const alive = () => {
        clearTimeout(stall);
        stall = setTimeout(() => reject(new Error(`the model did not respond for ${Math.round(stallMs / 1000)} s`)), stallMs);
      };
      model.onDownload = alive;
      alive();
      model.embed([...LIBRARY.map((a) => a.description), ...texts.map((t) => t.text)]).then(resolve, reject);
    });
    if (vectors.length !== LIBRARY.length + texts.length) throw new Error("wrong number of embeddings");
    const dot = (a: number[], b: number[]) => a.reduce((s, v, k) => s + v * b[k], 0);
    const scores = Object.fromEntries(LIBRARY.map((a, i) =>
      [a.id, texts.reduce((s, t, k) => s + t.weight * dot(vectors[i], vectors[LIBRARY.length + k]), 0)]));
    if (key) await putCached(key, scores);
    return { offered: select(scores), scores, failure: null };
  } catch (e) {
    return all(e instanceof Error ? e.message : String(e));
  } finally {
    clearTimeout(stall);
    embedder?.dispose();
  }
}
