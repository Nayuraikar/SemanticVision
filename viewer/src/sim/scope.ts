// Which part of a correction view C applies. Default: safety lamps only, so every other object keeps its authored
// colour. The result describes exactly what is displayed (the inspector, labels and graph read it).
import type { Overrides, SceneObject } from "../../../adapters/threejs/protocol.gen";

/** Same definition as core.solver.problem.lamp_pairs: class light|indicator tagged signal|hazard. */
export const isSafetyLamp = (o: Pick<SceneObject, "class" | "task_tags">) =>
  (o.class === "light" || o.class === "indicator") && !!o.task_tags?.some((t) => t === "signal" || t === "hazard");

export function scopeOverrides(ov: Overrides, objects: readonly SceneObject[], wholeScene: boolean): Overrides {
  if (wholeScene) return ov;
  const lamps = new Set(objects.filter(isSafetyLamp).map((o) => o.id));
  return {
    ...ov,
    palette_overrides: (ov.palette_overrides ?? []).filter((p) => lamps.has(p.id)),
    cues: (ov.cues ?? []).filter((c) => lamps.has(c.id)),
    // two lamps: both corrected, the server's numbers hold. No lamp: nothing applied, so "after" is "before".
    // One lamp: the server's "after" assumed both colours moved, so there is no reported value for this view.
    confusion_pairs: (ov.confusion_pairs ?? []).flatMap((p) => {
      const n = p.ids.filter((i) => lamps.has(i)).length;
      return n === 2 ? [p] : n === 0 ? [{ ...p, de00_after: p.de00_before, feasible: false }] : [];
    }),
  };
}
