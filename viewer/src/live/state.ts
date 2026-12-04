// What the live screen computes, as plain data (no React, no WebGL).
import * as THREE from "three";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import { lampStateFrom } from "../explore/lamps";
import { createAnimator } from "../uploadScene/animation";
import { isUnknown } from "../uploadScene/analysis";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import type { Rect } from "../sim/view/layout";
import { clusterBoxes, heatColour, type Item } from "./markers";
import type { Ranked } from "./priority";

export type Step = "original" | "identified" | "activities" | "experience";
export const STEPS: readonly Step[] = ["original", "identified", "activities", "experience"];
/** the stepper's index of the first of these (observer and library come before) */
export const STEP_OFFSET = 2;

/** what an animation does to each mesh over its first 12 s: which move, and which change their lamp state */
export function animatedIds(scene: UploadedScene): { moving: Set<string>; changing: Set<string> } {
  const moving = new Set<string>(), changing = new Set<string>();
  const animator = createAnimator(scene.animation, scene.meshes.values());
  const first = new Map<string, { at: THREE.Vector3; state: string }>(), at = new THREE.Vector3();
  try {
    for (let k = 0; k <= 24; k++) {
      if (k) animator.update(0.5);
      scene.root.updateMatrixWorld(true);
      for (const [id, m] of scene.meshes) {
        // a corner, not the origin: a rotating part moves its corners only
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        at.copy(m.geometry.boundingBox!.max).applyMatrix4(m.matrixWorld);
        const state = lampStateFrom(originalColors(m).emissive), was = first.get(id);
        if (!was) { first.set(id, { at: at.clone(), state }); continue; }
        if (was.at.distanceTo(at) > 0.02) moving.add(id);
        if (was.state !== state) changing.add(id);
      }
    }
  } finally {
    animator.dispose();
    scene.root.updateMatrixWorld(true);
  }
  return { moving, changing };
}

export type Certainty = "identified" | "uncertain" | "unknown";
/** identified: a noun from a clear name, a file or you. uncertain: a rule, a vision model or a weak name match */
export function certainty(l: Labels[string]): Certainty {
  if (isUnknown(l)) return "unknown";
  if (l.source === "cue" || l.source === "clip" || l.source === "llm" || l.source === "cluster-copy") return "uncertain";
  return l.confidence != null && l.confidence < 0.35 ? "uncertain" : "identified";
}

/** where a label came from, for display: authored map, node name, CLIP/LLM suggestion, built-in simulation */
export function sourceName(l: Labels[string], builtin = false): string {
  if (builtin) return "built-in";
  if (l.source === "authored" || l.source === "name") return l.source;
  if (l.source === "clip") return "CLIP";
  if (l.source === "llm") return "LLM";
  if (l.source) return l.source;
  return builtin ? "built-in" : "name";
}

/** the upload's analysis report */
export function analysisReport(labels: Labels): Record<Certainty, number> {
  const out = { identified: 0, uncertain: 0, unknown: 0 };
  for (const l of Object.values(labels)) out[certainty(l)]++;
  return out;
}

export const nounOf = (l: Labels[string]) => l.noun ?? l.class;
/** display only (the simulation keeps the noun): lamp and indicator light are one class */
const LAMP_NAMES = new Set(["lamp", "indicator light", "status light", "warning lamp", "warning light", "vehicle indicator", "signal light"]);
export const displayNoun = (l: Labels[string]) => { const n = nounOf(l); return LAMP_NAMES.has(n) ? "lamp" : n; };

export function projectBox(box: THREE.Box3, camera: THREE.Camera, w: number, h: number): Rect | null {
  const p = new THREE.Vector3();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
      .applyMatrix4(camera.matrixWorldInverse);
    if (p.z > -1e-3) continue;
    p.applyMatrix4(camera.projectionMatrix);
    const x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 = Math.max(x0, 0); x1 = Math.min(x1, w); y0 = Math.max(y0, 0); y1 = Math.min(y1, h);
  return x1 - x0 > 2 && y1 - y0 > 2 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

export function worldBoxOf(m: SVMesh, out = new THREE.Box3()): THREE.Box3 {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return out.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
}

export interface Box extends Item {
  rect: Rect; ids: string[];
  kind: "class" | "uncertain" | "unknown" | "priority" | "followed";
}
type Boxed = Omit<Box, "ids">;

/** step 4: every object in view, one colour per class, uncertain and unknown flagged; walls and floors that fill the
 *  view are left out */
export function classBoxes(
  meshes: ReadonlyMap<string, SVMesh>, labels: Labels, colour: (id: string) => string, only: string | null,
  camera: THREE.Camera, w: number, h: number,
): Box[] {
  const box = new THREE.Box3();
  const items: Boxed[] = [];
  for (const [id, m] of meshes) {
    const l = labels[id];
    if (!l || !m.visible || (only && nounOf(l) !== only)) continue;
    const rect = projectBox(worldBoxOf(m, box), camera, w, h);
    if (!rect || (!only && rect.w * rect.h > 0.35 * w * h)) continue;
    const sure = certainty(l);
    items.push({ id, rect, kind: sure === "identified" ? "class" : sure, priority: 0, colour: colour(id),
      label: sure === "unknown" ? "unknown" : sure === "uncertain" ? `${displayNoun(l)} ?` : displayNoun(l) });
  }
  // flagged ones last, so they are never what fills the box limit
  items.sort((a, b) => Number(a.kind === "unknown") - Number(b.kind === "unknown") || b.rect.w * b.rect.h - a.rect.w * a.rect.h);
  return clusterBoxes(items, 6, 40);
}

export const PRIORITY_BOXES = 12;

/** the activity's boxes: its highest ranked objects that are in view, coloured by priority, plus the followed one */
export function priorityBoxes(
  meshes: ReadonlyMap<string, SVMesh>, labels: Labels, ranked: readonly Ranked[], followed: string | null,
  camera: THREE.Camera, w: number, h: number,
): Box[] {
  const top = ranked[0]?.priority ?? 0, box = new THREE.Box3(), items: Boxed[] = [];
  const add = (id: string, kind: Box["kind"], priority: number, label: string, colour: string) => {
    const m = meshes.get(id);
    const rect = m && m.visible ? projectBox(worldBoxOf(m, box), camera, w, h) : null;
    if (!rect || (kind === "priority" && rect.w * rect.h > 0.5 * w * h)) return false;
    items.push({ id, rect, kind, priority, label, colour });
    return true;
  };
  if (followed && labels[followed]) add(followed, "followed", 0, `following ${nounOf(labels[followed])}`, "#ffffff");
  let n = 0;
  for (const p of ranked) {
    if (n >= PRIORITY_BOXES) break;
    if (p.id !== followed && labels[p.id] && add(p.id, "priority", p.priority, nounOf(labels[p.id]), heatColour(p.priority, top))) n++;
  }
  return clusterBoxes(items);
}
