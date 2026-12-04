// Scene analysis on upload (docs/CUE_RULES.md, Addendum 1): name tier -> cue rules -> CLIP view c on one
// representative per cluster of the meshes still unknown, copied to its other members -> unknown.
import * as THREE from "three";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { ROLE_TAG, roleOf, type Role } from "../explore/context";
import { decide, PROMPTS, UNKNOWN } from "../labeller/classes";
import { createClipClassifier, type Classifier } from "../labeller/classifier";
import { BATCH, ownName, stateOf, type LabelProposal } from "../labeller/CropLabeller";
import type { CropSource } from "../labeller/CropRenderer";
import { clusterIds, clusterKey, cueRole, isJunkName, sceneFeatures } from "../labeller/experiment/features";
import { createViews } from "../labeller/experiment/views";
import type { Label, Labels, UploadedScene } from "./uploadedScene";

export const UNAVAILABLE = "AI analysis unavailable, using names and cue rules only";
/** part of the cache key: change it when the order or the rules change */
export const PIPELINE = "cc1";
/** no download progress and no result for this long: the model counts as failed */
export const STALL_MS = 120_000;
/** the loader's word for "no idea" */
const NO_CLASS = "object";

/** no class and no role: a cue gives a role only, and that counts as labelled */
export const isUnknown = (l: Label) => (l.class === NO_CLASS || l.class === UNKNOWN) && !(l.source === "cue" && l.role);
export const unknownRate = (labels: Labels) => {
  const all = Object.values(labels);
  return all.length ? all.filter(isUnknown).length / all.length : 0;
};

/** labeller class -> the word core's importance and safety-lamp features read; others are passed through */
export const CORE_CLASS: Readonly<Record<string, string>> = {
  "traffic signal": "light", lamp: "light", vehicle: "car", person: "pedestrian",
};

/** what analysis makes of one proposal. "unknown" keeps the loader's label: never a guess. */
export function labelFromProposal(p: LabelProposal, current: Label): Label {
  const confidence = p.confidence;
  if (p.class === UNKNOWN) return { ...current, source: "clip", confidence };
  const role: Role = p.role;
  return {
    class: CORE_CLASS[p.class] ?? p.class,
    state: current.state !== "default" ? current.state : p.state,
    task_tags: withRoleTag(current.task_tags, role),
    role, source: p.source, confidence,
  };
}

/** a role adds its steering tag; neutral adds none: a tag on every object would say nothing about any of them */
const withRoleTag = (tags: string[], role: Role) => {
  const tag = role === "neutral" ? null : ROLE_TAG[role];
  return [...new Set([...tags, ...(tag ? [tag] : [])])];
};

export const labelFromCue = (cue: { rule: number; role: Role }, current: Label): Label => ({
  ...current, task_tags: withRoleTag(current.task_tags, cue.role), role: cue.role, rule: cue.rule,
  source: "cue", confidence: null,
});

export interface Progress { stage: "cache" | "names" | "cues" | "model" | "classifying"; done: number; total: number }
export interface AnalysisDeps { classifier(): Classifier; crops(meshes: SVMesh[]): CropSource; stallMs?: number }
export const BROWSER_DEPS: AnalysisDeps = { classifier: createClipClassifier, crops: (m) => createViews(m).outlined };
/** lets the browser paint the new stage before the next blocking step */
const paint = () => new Promise<void>((r) => setTimeout(r, 0));

export interface Analysis {
  /** only the meshes analysis has something to say about */
  updates: Labels;
  /** why CLIP did not run to the end; null when it did (or was not needed) */
  failure: string | null;
  /** the updates came from the cache; no model ran */
  cached?: boolean;
}

/** Never throws: a failure is returned, with the name and cue results that need no model. */
export async function analyseScene(
  scene: UploadedScene, labels: Labels, deps: AnalysisDeps = BROWSER_DEPS, onProgress?: (p: Progress) => void,
): Promise<Analysis> {
  const updates: Labels = {};
  let crops: CropSource | null = null, classifier: Classifier | null = null;
  let stall: ReturnType<typeof setTimeout> | undefined, giveUp: (e: Error) => void = () => {};
  const stallMs = deps.stallMs ?? STALL_MS;
  const alive = () => {
    clearTimeout(stall);
    stall = setTimeout(() => giveUp(new Error(`the model did not respond for ${Math.round(stallMs / 1000)} s`)), stallMs);
  };
  const stage = async (name: Progress["stage"]) => { onProgress?.({ stage: name, done: 0, total: 1 }); await paint(); };
  try {
    await stage("names");
    const ids = [...scene.meshes.keys()], meshes = [...scene.meshes.values()];
    const unnamed: number[] = [];
    ids.forEach((id, i) => {
      const l = labels[id], m = meshes[i];
      if (!isUnknown(l)) { updates[id] = { ...l, role: l.role ?? roleOf(l.class), source: l.source ?? "name" }; return; }
      // the labeller's own vocabulary is part of the name tier
      const cls = isJunkName(m.name) ? null : ownName(m);
      if (!cls) { unnamed.push(i); return; }
      updates[id] = labelFromProposal(
        { id, class: cls, role: PROMPTS.roles[cls], state: stateOf(m, cls), source: "name", via: "name", confidence: null, top: [] }, l);
    });
    if (!unnamed.length) return { updates, failure: null };

    await stage("cues");
    const clusters = clusterIds(meshes.map(clusterKey)); // over all meshes: a cue's n and v count every member
    const features = sceneFeatures(scene, clusters);
    /** cluster -> its members still unknown, in load order; the first is the representative */
    const open = new Map<number, number[]>();
    for (const i of unnamed) {
      const cue = cueRole(features[i]);
      if (cue) { updates[ids[i]] = labelFromCue(cue, labels[ids[i]]); continue; }
      const members = open.get(clusters[i]);
      if (members) members.push(i); else open.set(clusters[i], [i]);
    }
    if (!open.size) return { updates, failure: null };

    await stage("model");
    const model = classifier = deps.classifier();
    const source = crops = deps.crops(meshes);
    const viewer = scene.camera.getWorldPosition(new THREE.Vector3());
    model.onDownload = (fraction) => { alive(); onProgress?.({ stage: "model", done: fraction, total: 1 }); };
    const stalled = new Promise<never>((_, reject) => { giveUp = reject; });
    stalled.catch(() => {});
    const groups = [...open.values()];
    for (let start = 0; start < groups.length; start += BATCH) {
      const batch = groups.slice(start, start + BATCH);
      const images = batch.map(([rep]) => source.render(meshes[rep], viewer));
      alive();
      const results = await Promise.race([stalled, model.classify(images)]);
      if (results.length !== batch.length) throw new Error("classifier returned the wrong number of results");
      batch.forEach((members, k) => {
        const top = results[k].slice(0, 3), cls = decide(top);
        members.forEach((i, n) => {
          const id = ids[i];
          updates[id] = {
            ...labelFromProposal({ id, class: cls, role: PROMPTS.roles[cls], state: stateOf(meshes[i], cls),
              source: "clip", via: "crop", confidence: top[0]?.score ?? null, top }, labels[id]),
            source: n ? "cluster-copy" : "clip",
          };
        });
      });
      onProgress?.({ stage: "classifying", done: start + batch.length, total: groups.length });
      await paint();
    }
    return { updates, failure: null };
  } catch (e) {
    return { updates, failure: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(stall);
    classifier?.dispose();
    crops?.dispose();
  }
}

/** analysis fills only what nobody else touched while it ran */
export function mergeAnalysis(before: Labels, now: Labels, updates: Labels): Labels {
  return Object.fromEntries(Object.entries(now).map(([id, l]) => [id, l === before[id] && updates[id] ? updates[id] : l]));
}
