// Activity tiers on the /correct request. Tags are recomputed from the activity:
//   Tier 1 = the activity's hazard / signal objects, and every safety lamp (keeps its tags; never held)
//   Tier 2 = the activity's info objects
//   Tier 3 = everything else
// Objects of a tier the chosen mode does not correct are sent with hold: true.
import type { SceneObject } from "../../../adapters/threejs/protocol.gen";
import type { SteerTag } from "../explore/context";
import { isSafetyLamp } from "../sim/scope";

export type CorrectMode = "top" | "medium" | "whole";
export const CORRECT_NAMES: Record<CorrectMode, string> = {
  top: "Top priority only", medium: "Top + medium", whole: "Whole scene",
};
const HIGHEST_FREE: Record<CorrectMode, number> = { top: 1, medium: 2, whole: 3 };
const ACTIVITY_TAGS: readonly string[] = ["hazard", "signal", "info"];

export type Tier = 1 | 2 | 3;

export function tierObject(o: SceneObject, tag: SteerTag | undefined, mode: CorrectMode): { object: SceneObject; tier: Tier } {
  const lamp = isSafetyLamp(o);
  const kept = lamp ? o.task_tags ?? [] : (o.task_tags ?? []).filter((t) => !ACTIVITY_TAGS.includes(t));
  const tier: Tier = lamp || tag === "hazard" || tag === "signal" ? 1 : tag === "info" ? 2 : 3;
  const { hold: _hold, ...rest } = o;
  return {
    tier,
    object: {
      ...rest,
      task_tags: tag && !kept.includes(tag) ? [...kept, tag] : kept,
      ...(tier > HIGHEST_FREE[mode] ? { hold: true } : {}),
    },
  };
}
