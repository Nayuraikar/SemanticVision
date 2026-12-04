// What part of a reply Explore shows. "critical" (default): safety lamps, and both ends of every critical pair.
// Everything else keeps its authored colours. Viewer-side only: the server still solves the whole scene.
//   safety lamp   = class light|indicator tagged signal|hazard (as core.solver.problem.lamp_pairs)
//   critical pair = a reported pair that this observer confuses (dE00 < CONFUSABLE_DE), that the reply moves apart,
//                   with at least one end tagged signal|hazard
// Tags are read from the snapshot BEFORE Explore's priority steering, so the scope does not follow the gaze.
import type { Overrides, SceneObject } from "../../../adapters/threejs/protocol.gen";
import { isSafetyLamp } from "../sim/scope";

export type CorrectionScope = "critical" | "whole";
export const SCOPE_NAMES: Record<CorrectionScope, string> = { critical: "Safety lamps and critical pairs", whole: "Whole scene" };
/** a reported pair closer than this (CIEDE2000, the solving observer's reply) counts as confusable */
export const CONFUSABLE_DE = 10;

export function scopedIds(ov: Overrides, objects: readonly SceneObject[]): Set<string> {
  const safety = new Set(objects.filter((o) => o.task_tags?.some((t) => t === "signal" || t === "hazard")).map((o) => o.id));
  const ids = new Set(objects.filter(isSafetyLamp).map((o) => o.id));
  for (const p of ov.confusion_pairs ?? []) {
    if (p.de00_before < CONFUSABLE_DE && p.de00_after > p.de00_before && p.ids.some((i) => safety.has(i))) {
      p.ids.forEach((i) => ids.add(i));
    }
  }
  return ids;
}

export function applyScope(ov: Overrides, objects: readonly SceneObject[], scope: CorrectionScope): Overrides {
  if (scope === "whole") return ov;
  const ids = scopedIds(ov, objects);
  return {
    ...ov,
    palette_overrides: (ov.palette_overrides ?? []).filter((p) => ids.has(p.id)),
    cues: (ov.cues ?? []).filter((c) => ids.has(c.id)),
    // both ends shown: the server's "after" holds. Neither: "after" is "before". One: no value for this view.
    confusion_pairs: (ov.confusion_pairs ?? []).flatMap((p) => {
      const n = p.ids.filter((i) => ids.has(i)).length;
      return n === 2 ? [p] : n === 0 ? [{ ...p, de00_after: p.de00_before, feasible: false }] : [];
    }),
  };
}
