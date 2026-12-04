// Fixed generic activities. The weights are hand-set, written BEFORE any evaluation: never edit them after seeing results.
import type { Role } from "../explore/context";

export const ACTIVITY_ROLES = ["hazard", "status_indicator", "wayfinding", "interactive", "surface_path", "agent",
  "structure_decor"] as const satisfies readonly Role[];
export type ActivityRole = (typeof ACTIVITY_ROLES)[number];
export type Weights = Readonly<Record<ActivityRole, number>>;

export interface Activity {
  id: string;
  name: string;
  description: string;
  weights: Weights;
  source: "library" | "ai" | "free";
}

const weights = (...v: number[]): Weights =>
  Object.freeze(Object.fromEntries(ACTIVITY_ROLES.map((r, i) => [r, v[i]])) as Record<ActivityRole, number>);
const activity = (id: string, name: string, description: string, w: Weights): Activity =>
  Object.freeze({ id, name, description, weights: w, source: "library" as const });

/** columns:                                hazard status wayfind interact surface agent decor */
export const LIBRARY: readonly Activity[] = Object.freeze([
  activity("move_through", "Move through the space",
    "walk through the space, follow paths and signs, and avoid obstacles", weights(0.9, 0.4, 0.9, 0.3, 0.9, 0.7, 0.2)),
  activity("avoid_moving_things", "Avoid moving things",
    "stay clear of moving vehicles, people and machines", weights(0.9, 0.6, 0.2, 0.1, 0.5, 1.0, 0.1)),
  activity("read_indicators", "Read indicators",
    "read status lights, gauges, screens and signs", weights(0.5, 1.0, 0.8, 0.3, 0.1, 0.1, 0.05)),
  activity("operate_things", "Operate things",
    "use buttons, switches, doors, tools and controls", weights(0.5, 0.8, 0.3, 1.0, 0.1, 0.3, 0.1)),
  activity("drive_ride", "Drive or ride",
    "drive or ride a vehicle along a road or track, watching signals and traffic", weights(0.9, 0.8, 0.7, 0.2, 0.9, 1.0, 0.1)),
]);

/** always offered; it prioritises nothing and adds no tags */
export const FREE_EXPLORE: Activity = Object.freeze({
  id: "free_explore", name: "Free explore", description: "look around without a task",
  weights: weights(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5), source: "free" as const,
});

/** every activity on offer, Free explore included */
export const MAX_ACTIVITIES = 6;
/** places an AI list is sure to get, if it has that many */
const AI_RESERVED = 2;

/** Free explore, then library activities in their given order, then AI extras; at most MAX_ACTIVITIES together. */
export function combine(library: readonly Activity[], ai: readonly Activity[]): Activity[] {
  const slots = MAX_ACTIVITIES - 1;
  const forAi = Math.min(ai.length, Math.max(AI_RESERVED, slots - library.length));
  return [...library.slice(0, slots - forAi), ...ai.slice(0, forAi), FREE_EXPLORE];
}
