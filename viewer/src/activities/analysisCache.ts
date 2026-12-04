// The upload analysis (labeller v1: names, cue rules, CLIP suggestions), cached by GLB hash: a re-upload needs no
// model. Failures are not cached.
import { PROMPTS } from "../labeller/classes";
import { PIPELINE_V1, analyseSceneV1, type AnalysisV1, type Suggestions } from "../labeller/v1/analysis";
import type { Progress } from "../uploadScene/analysis";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { nameScene, NAMING_VERSION } from "../live/naming";
import { getCached, putCached } from "./cache";

type Kept = { updates: Labels; suggestions: Suggestions };
const keyOf = (hash: string) => `analysis:${hash}:${PIPELINE_V1}:n${NAMING_VERSION}:p${PROMPTS.version}:${PROMPTS.min_confidence}`;

export async function cachedAnalyse(
  scene: UploadedScene, labels: Labels, onProgress: (p: Progress) => void, run: typeof analyseSceneV1 = analyseSceneV1,
): Promise<AnalysisV1> {
  const key = scene.hash ? keyOf(scene.hash) : "";
  if (key) {
    onProgress({ stage: "cache", done: 0, total: 1 });
    const hit = await getCached<Kept>(key);
    if (hit) return { ...hit, failure: null, cached: true };
  }
  onProgress({ stage: "names", done: 0, total: 1 });
  const named = await nameScene(scene, labels);
  const rest = await run(scene, named.labels, undefined, onProgress);
  // names the analysis had nothing to add to are results too
  const updates = { ...Object.fromEntries(Object.entries(named.labels).filter(([id, l]) => l !== labels[id])), ...rest.updates };
  const got = { ...rest, updates, failure: rest.failure ?? named.failure };
  if (key && !got.failure) await putCached(key, { updates: got.updates, suggestions: got.suggestions ?? {} });
  return got;
}

/** after a reload: the suggestions of an earlier analysis of the same file, without running a model */
export async function savedSuggestions(hash: string): Promise<Suggestions> {
  return (hash ? await getCached<Kept>(keyOf(hash)) : null)?.suggestions ?? {};
}
