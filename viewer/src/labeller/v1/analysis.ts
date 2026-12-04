// Labeller v1 (docs/LABELLER_V1.md): names -> kept cue rules -> unknown. CLIP only SUGGESTS. v0 files are frozen.
import * as THREE from "three";
import type { Role } from "../../explore/context";
import {
  BROWSER_DEPS, STALL_MS, isUnknown, labelFromCue, labelFromProposal, type AnalysisDeps, type Progress,
} from "../../uploadScene/analysis";
import type { Label, Labels, UploadedScene } from "../../uploadScene/uploadedScene";
import { decide, PROMPTS, UNKNOWN } from "../classes";
import type { Classifier } from "../classifier";
import { BATCH, ownName, stateOf } from "../CropLabeller";
import type { CropSource } from "../CropRenderer";
import { clusterIds, clusterKey, isJunkName, sceneFeatures } from "../experiment/features";
import { cueRoleV1 } from "./cues";

/** part of the cache key: change it when the order or the rules change */
export const PIPELINE_V1 = "cc2-v1";

export interface Suggestion {
  class: string; role: Role; state: string; confidence: number | null;
  /** cluster number; members share one answer */
  cluster: number;
  /** false: the answer was copied from the cluster's representative */
  representative: boolean;
}
export type Suggestions = Record<string, Suggestion>;

export interface AnalysisV1 {
  updates: Labels;
  suggestions?: Suggestions;
  /** why CLIP did not run to the end; null when it did (or was not needed) */
  failure: string | null;
  cached?: boolean;
}

/** Never throws: a failure is returned, with the name and cue results that need no model. */
export async function analyseSceneV1(
  scene: UploadedScene, labels: Labels, deps: AnalysisDeps = BROWSER_DEPS, onProgress?: (p: Progress) => void,
): Promise<AnalysisV1> {
  const updates: Labels = {}, suggestions: Suggestions = {};
  let crops: CropSource | null = null, classifier: Classifier | null = null;
  let stall: ReturnType<typeof setTimeout> | undefined, giveUp: (e: Error) => void = () => {};
  const stallMs = deps.stallMs ?? STALL_MS;
  const alive = () => {
    clearTimeout(stall);
    stall = setTimeout(() => giveUp(new Error(`the model did not respond for ${Math.round(stallMs / 1000)} s`)), stallMs);
  };
  const paint = () => new Promise<void>((r) => setTimeout(r, 0));
  const stage = async (name: Progress["stage"]) => { onProgress?.({ stage: name, done: 0, total: 1 }); await paint(); };
  try {
    await stage("names");
    const ids = [...scene.meshes.keys()], meshes = [...scene.meshes.values()];
    const unnamed: number[] = [];
    ids.forEach((id, i) => {
      const l = labels[id], m = meshes[i];
      if (!isUnknown(l)) { updates[id] = { ...l, role: l.role, source: l.source ?? "name" }; return; }
      const cls = isJunkName(m.name) ? null : ownName(m);
      if (!cls || cls === UNKNOWN) { unnamed.push(i); return; }
      updates[id] = labelFromProposal(
        { id, class: cls, role: PROMPTS.roles[cls], state: stateOf(m, cls), source: "name", via: "name", confidence: null, top: [] }, l);
    });
    if (!unnamed.length) return { updates, suggestions, failure: null };

    await stage("cues");
    const clusters = clusterIds(meshes.map(clusterKey));
    const features = sceneFeatures(scene, clusters);
    /** cluster -> its members still unknown, in load order; the first is the representative */
    const open = new Map<number, number[]>();
    for (const i of unnamed) {
      const cue = cueRoleV1(features[i]);
      if (cue) { updates[ids[i]] = labelFromCue(cue, labels[ids[i]]); continue; }
      const members = open.get(clusters[i]);
      if (members) members.push(i); else open.set(clusters[i], [i]);
    }
    if (!open.size) return { updates, suggestions, failure: null };

    await stage("model");
    const model = classifier = deps.classifier();
    const source = crops = deps.crops(meshes);
    const viewer = scene.camera.getWorldPosition(new THREE.Vector3());
    model.onDownload = (fraction) => { alive(); onProgress?.({ stage: "model", done: fraction, total: 1 }); };
    const stalled = new Promise<never>((_, reject) => { giveUp = reject; });
    stalled.catch(() => {});
    const groups = [...open];
    for (let start = 0; start < groups.length; start += BATCH) {
      const batch = groups.slice(start, start + BATCH);
      const images = batch.map(([, [rep]]) => source.render(meshes[rep], viewer));
      alive();
      const results = await Promise.race([stalled, model.classify(images)]);
      if (results.length !== batch.length) throw new Error("classifier returned the wrong number of results");
      batch.forEach(([cluster, members], k) => {
        const top = results[k].slice(0, 3), cls = decide(top);
        if (cls === UNKNOWN) return;
        members.forEach((i, n) => {
          suggestions[ids[i]] = {
            class: cls, role: PROMPTS.roles[cls], state: stateOf(meshes[i], cls),
            confidence: top[0]?.score ?? null, cluster, representative: !n,
          };
        });
      });
      onProgress?.({ stage: "classifying", done: start + batch.length, total: groups.length });
      await paint();
    }
    return { updates, suggestions, failure: null };
  } catch (e) {
    return { updates, suggestions, failure: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(stall);
    classifier?.dispose();
    crops?.dispose();
  }
}

/** suggestions still open: their object is still unknown */
export const openSuggestions = (labels: Labels, suggestions: Suggestions) =>
  Object.keys(suggestions).filter((id) => labels[id] && isUnknown(labels[id]));

/** the open members of `id`'s cluster */
export const clusterMembers = (labels: Labels, suggestions: Suggestions, id: string) =>
  openSuggestions(labels, suggestions).filter((other) => suggestions[other].cluster === suggestions[id]?.cluster);

/** -> new labels. Only unknown objects change. */
export function acceptSuggestions(labels: Labels, suggestions: Suggestions, ids: readonly string[]): Labels {
  const next = { ...labels };
  for (const id of ids) {
    const s = suggestions[id], current: Label | undefined = labels[id];
    if (!s || !current || !isUnknown(current)) continue;
    const accepted = labelFromProposal(
      { id, class: s.class, role: s.role, state: s.state, source: "clip", via: "crop", confidence: s.confidence, top: [] }, current);
    next[id] = { ...accepted, source: s.representative ? "clip" : "cluster-copy" };
  }
  return next;
}

export const isAiLabel = (l: Label) => (l.source === "clip" || l.source === "cluster-copy") && !isUnknown(l);
