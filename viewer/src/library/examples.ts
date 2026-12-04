// examples/<slug>/scene.glb + labels.json (+ manifest.json): a scene the user supplies. It goes through the upload
// loader (loadGLB), the upload manifest reader (applyManifest) and the same persistence; authored labels skip CLIP.
import { ROLES, ROLE_TAG, type Role } from "../explore/context";
import { setExploreScene } from "../explore/store";
import { CORE_WORD } from "../live/vocabulary";
import { loadGLB, type LoadStage } from "../uploadScene/GLBLoader";
import { saveManifest, saveUpload } from "../uploadScene/persist";
import { applyManifest, type SidecarReport } from "../uploadScene/sidecar";
import type { Label, Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { LIBRARY_KEY } from "./open";

export interface ExampleInfo { slug: string; labels: boolean; manifest: boolean }
export interface ExampleReport {
  slug: string;
  /** meshes labelled from labels.json (source "authored": CLIP is not run) */
  authored: number;
  /** no entry: labelled from the mesh name */
  byName: string[];
  /** no entry and no usable name: class "object", role neutral, shown as uncertain */
  uncertain: string[];
  /** labels.json entries with no mesh of that name (ignored) */
  unmatched: string[];
  manifest: SidecarReport | null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

/** the example folders the dev server finds; none when it has no examples route (a static build) */
export async function exampleList(f: typeof fetch = fetch): Promise<ExampleInfo[]> {
  try {
    const reply = await f("/examples-glb/index");
    if (!reply.ok) return [];
    const got: unknown = await reply.json();
    return Array.isArray(got) ? got.filter((e): e is ExampleInfo => isObject(e) && nonEmpty(e.slug)) : [];
  } catch { return []; }
}

/** The card title: one folder is "Your scene", several are told apart by folder name. */
export const exampleTitle = (e: ExampleInfo, all: readonly ExampleInfo[]) => (all.length > 1 ? `Your scene: ${e.slug}` : "Your scene");

/**
 * labels.json: {"<mesh name>": {"class": "...", "role": "...", "state"?: "...", "task_tags"?: ["..."]}}.
 * Throws an Error naming the file and the entry when the text is not that.
 */
export function applyAuthoredLabels(text: string, scene: UploadedScene, slug: string): { labels: Labels; report: Omit<ExampleReport, "manifest" | "slug"> } {
  const file = `examples/${slug}/labels.json`;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch (e) { throw new Error(`${file} is not valid JSON (${e instanceof Error ? e.message : String(e)})`); }
  if (!isObject(parsed)) throw new Error(`${file} must be a JSON object: {"<mesh name>": {"class": "...", "role": "..."}}`);
  for (const [id, e] of Object.entries(parsed)) {
    const at = `${file}, entry "${id}"`;
    if (!isObject(e)) throw new Error(`${at}: expected an object with "class" and "role"`);
    if (!nonEmpty(e.class)) throw new Error(`${at}: missing "class"`);
    if (!nonEmpty(e.role)) throw new Error(`${at}: missing "role" (one of ${ROLES.join(", ")})`);
    if (!(ROLES as readonly string[]).includes(e.role)) throw new Error(`${at}: unknown role "${e.role}" (one of ${ROLES.join(", ")})`);
    if (e.state !== undefined && !nonEmpty(e.state)) throw new Error(`${at}: "state" must be a non-empty string`);
    if (e.task_tags !== undefined && !(Array.isArray(e.task_tags) && e.task_tags.every((t) => typeof t === "string"))) throw new Error(`${at}: "task_tags" must be a list of strings`);
  }
  const labels: Labels = {}, byName: string[] = [], uncertain: string[] = [];
  let authored = 0;
  for (const [id, current] of Object.entries(scene.labels)) {
    const e = Object.hasOwn(parsed, id) ? (parsed[id] as Record<string, unknown>) : null;
    if (e) {
      const noun = (e.class as string).trim(), role = e.role as Role, tag = ROLE_TAG[role];
      labels[id] = {
        class: CORE_WORD[noun] ?? noun, noun, role, source: "authored", confidence: 1,
        state: nonEmpty(e.state) ? e.state.trim() : "default",
        task_tags: [...new Set([...((e.task_tags as string[] | undefined) ?? []), ...(tag && role !== "neutral" ? [tag] : [])])],
      };
      authored++;
    } else if (current.class !== "object") { labels[id] = { ...current, source: "name" }; byName.push(id); }
    else {
      // "cue" with a role is how the scene analysis marks a guess: certainty() reports it as uncertain, not unknown
      labels[id] = { ...current, role: "neutral", source: "cue" } satisfies Label;
      uncertain.push(id);
    }
  }
  const unmatched = Object.keys(parsed).filter((id) => !Object.hasOwn(scene.labels, id));
  return { labels, report: { authored, byName, uncertain, unmatched } };
}

async function fetchText(slug: string, name: string): Promise<string | null> {
  const r = await fetch(`/examples-glb/${encodeURIComponent(slug)}/${name}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`examples/${slug}/${name} was not served (HTTP ${r.status})`);
  return r.text();
}

/** Loads the example, sets it as the scene to explore and saves it the way an upload is saved (a reload restores it). */
export async function openExample(slug: string, onStage: (s: LoadStage | { name: "analysing" }) => void = () => {}): Promise<ExampleReport> {
  const reply = await fetch(`/examples-glb/${encodeURIComponent(slug)}/scene.glb`);
  if (!reply.ok) throw new Error(`examples/${slug}/scene.glb was not served (HTTP ${reply.status})`);
  const bytes = await reply.arrayBuffer();
  const [labelText, manifestText] = await Promise.all([fetchText(slug, "labels.json"), fetchText(slug, "manifest.json")]);
  if (labelText === null) throw new Error(`examples/${slug}/labels.json is missing: every example needs one (class and role per mesh). See examples/_template/.`);
  const name = "scene.glb";
  const scene = await loadGLB(new File([bytes], name), onStage);
  const got = applyAuthoredLabels(labelText, scene, slug);
  let manifest: SidecarReport | null = null;
  if (manifestText !== null) {
    try { manifest = applyManifest(manifestText, scene, name); }
    catch (e) { throw new Error(`examples/${slug}/manifest.json: ${e instanceof Error ? e.message.replace(/^manifest\.json: /, "") : String(e)}`); }
  }
  // no cachedAnalyse: the file is authored, CLIP and the name model are not run
  scene.suggestions = {};
  setExploreScene({ scene, labels: got.labels });
  await saveUpload(name, Promise.resolve(bytes), got.labels);
  if (manifestText !== null) await saveManifest(manifestText);
  try { sessionStorage.removeItem(LIBRARY_KEY); } catch { /* none */ }
  return { slug, ...got.report, manifest };
}

export const needsAttention = (r: ExampleReport) => r.byName.length + r.uncertain.length + r.unmatched.length > 0 || !!r.manifest?.warnings.length;
