// Generic roles + motion context (engine-free). Core recomputes importance itself, so the only lever is task_tags,
// and core/importance/features.py reads exactly "hazard", "signal" and "info". Tags are only ADDED: removing an
// authored one could drop a safety lamp's protection.
import type { SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";

export const ROLES = ["hazard", "status_indicator", "wayfinding", "interactive", "surface_path", "agent",
  "structure_decor", "neutral"] as const;
export type Role = (typeof ROLES)[number];
export type Context = "stopped_looking" | "moving_fast" | "approaching" | "state_changed";
export type SteerTag = "hazard" | "signal" | "info";

const WORDS: [Role, string[]][] = [
  ["hazard", ["hazard", "danger", "fire", "spill", "cone", "obstacle", "pit"]],
  ["status_indicator", ["light", "indicator", "lamp", "led", "annunciator", "beacon", "signal", "gauge", "status", "screen", "monitor"]],
  ["wayfinding", ["sign", "signage", "arrow", "marker", "waypoint", "exit"]],
  ["interactive", ["button", "lever", "switch", "door", "handle", "control", "valve", "knob"]],
  ["surface_path", ["road", "sidewalk", "crosswalk", "path", "floor", "ground", "lane", "marking", "stairs", "ramp", "grass"]],
  ["agent", ["car", "vehicle", "truck", "bus", "van", "pedestrian", "person", "human", "worker", "robot", "animal", "bike", "forklift"]],
  ["structure_decor", ["wall", "building", "fence", "barrier", "roof", "ceiling", "pillar", "pole", "tree", "bush", "plant", "sky", "decor", "furniture"]],
];

export function roleOf(cls: string): Role {
  const words = cls.toLowerCase().split(/[^a-z]+/);
  return WORDS.find(([, list]) => words.some((w) => list.includes(w) || (w.endsWith("s") && list.includes(w.slice(0, -1)))))?.[0] ?? "neutral";
}

export type Priors = Readonly<Record<Context, Readonly<Record<Role, number>>>>;
const row = (...v: number[]) => Object.freeze(Object.fromEntries(ROLES.map((r, i) => [r, v[i]])) as Record<Role, number>);
/** hand-set, not fitted or evaluated.   hazard status wayfind interact surface agent decor neutral */
export const DEFAULT_PRIORS: Priors = Object.freeze({
  stopped_looking: row(0.7, 0.8, 0.9, 0.9, 0.3, 0.6, 0.2, 0.5),
  moving_fast:     row(1.0, 0.7, 0.5, 0.2, 0.8, 0.9, 0.1, 0.5),
  approaching:     row(1.0, 0.9, 0.7, 0.8, 0.4, 0.8, 0.2, 0.5),
  state_changed:   row(0.9, 1.0, 0.5, 0.6, 0.3, 0.7, 0.2, 0.5),
});

export const ROLE_TAG: Readonly<Record<Role, SteerTag | null>> = {
  hazard: "hazard", agent: "hazard", status_indicator: "signal", wayfinding: "info", interactive: "info",
  surface_path: "info", structure_decor: null, neutral: "info",
};

export const UPDATE_S = 0.1;          // at most 10 Hz
export const DWELL_S = 1.0;
export const CHANGE_HOLD_S = 2.0;
const CHANGE_TAU = 3.0, EMA_TAU = 0.6;
/** speed is a fraction of walking speed; [enter, exit] */
const FAST = [0.6, 0.4], STILL = [0.15, 0.25], CLOSING = [0.15, 0.08], MOVING = [0.1, 0.05];
const AHEAD = 0.25;                   // viewport units around the gaze point
const NEVER_APPROACHED: Role[] = ["surface_path", "structure_decor"]; // large backdrops

export type Gaze = [number, number];
export interface Motion { speed: number; gaze: Gaze }
export interface ContextState {
  context: Context;
  since: number;                      // time of the last context switch
  t: number;                          // time of the last update
  depths: Record<string, number>;
  states: Record<string, string>;
  changedAt: Record<string, number>;
  /** object being approached */
  target: string | null;
}

const offGaze = (o: SceneObject, g: Gaze) => Math.hypot(o.bbox.x + o.bbox.w / 2 - g[0], o.bbox.y + o.bbox.h / 2 - g[1]);

/** Returns `previous` itself when called again within UPDATE_S. A context is held for at least DWELL_S. */
export function deriveContext(snap: Snapshot, motion: Motion, previous: ContextState | null): ContextState {
  const t = snap.t ?? 0;
  if (previous && t - previous.t < UPDATE_S - 1e-9) return previous;
  const objects = snap.objects ?? [];
  const dt = previous ? t - previous.t : 0;
  const states = { ...previous?.states }, changedAt = { ...previous?.changedAt };
  const events = new Set((snap.events ?? []).filter((e) => e.type === "state_change").map((e) => e.object_id));
  const depths: Record<string, number> = {};
  const cur = previous?.context ?? "stopped_looking";
  const was = (c: Context) => (cur === c ? 1 : 0);
  let target: string | null = null, best = CLOSING[was("approaching")];
  for (const o of objects) {
    const state = o.state ?? "default";
    if ((states[o.id] !== undefined && states[o.id] !== state) || events.has(o.id)) changedAt[o.id] = t;
    states[o.id] = state;
    depths[o.id] = o.depth;
    const before = previous?.depths[o.id];
    if (before === undefined || dt <= 0 || offGaze(o, motion.gaze) > AHEAD || NEVER_APPROACHED.includes(roleOf(o.class))) continue;
    const rate = (before - o.depth) / dt / Math.max(before, 1e-6);
    if (rate > best) { best = rate; target = o.id; }
  }
  const changed = Object.values(changedAt).some((at) => t - at < CHANGE_HOLD_S);
  const want: Context = changed ? "state_changed"
    : target && motion.speed > MOVING[was("approaching")] ? "approaching"
      : motion.speed > FAST[was("moving_fast")] ? "moving_fast"
        : motion.speed < STILL[was("stopped_looking")] ? "stopped_looking"
          // between the thresholds: hold, unless the held context's own cause is gone
          : cur === "state_changed" || cur === "approaching" ? "stopped_looking" : cur;
  const switching = !!previous && want !== cur && t - previous.since >= DWELL_S - 1e-9;
  return {
    context: previous ? (switching ? want : cur) : want,
    since: !previous || switching ? t : previous.since,
    t, depths, states, changedAt, target: want === "approaching" ? target : null,
  };
}

/** 0..1: near the gaze, near the viewer and large on screen. `refDepth` makes distance independent of model units. */
export function viewWeight(o: SceneObject, gaze: Gaze, refDepth: number): number {
  const ecc = Math.exp(-offGaze(o, gaze) / 0.35);
  const near = 1 / (1 + o.depth / Math.max(refDepth, 1e-6));
  const size = Math.min(1, 0.3 + 2 * Math.sqrt(o.screen_area));
  return ecc * near * size;
}

export const recentChange = (age: number) => 1 + Math.exp(-Math.max(0, age) / CHANGE_TAU);

export interface SmoothedImportance { id: string; role: Role; raw: number; score: number }
export interface ScoreExtras {
  gaze: Gaze;
  refDepth: number;
  /** roles from scene analysis; an object without one gets the role of its class word */
  roles?: ReadonlyMap<string, Role>;
  /** ids in a pair this person confuses */
  confusable: ReadonlySet<string>;
}

/** score = role prior x view x recent change x (1 + 0.5 x confusable), smoothed with an EMA. */
export function scoreRoles(
  objects: readonly SceneObject[], context: ContextState, priors: Priors,
  previous: ReadonlyMap<string, SmoothedImportance>, dt: number, extras: ScoreExtras,
): Map<string, SmoothedImportance> {
  const k = 1 - Math.exp(-Math.max(0, dt) / EMA_TAU);
  return new Map(objects.map((o) => {
    const role = extras.roles?.get(o.id) ?? roleOf(o.class), at = context.changedAt[o.id];
    const raw = priors[context.context][role] * viewWeight(o, extras.gaze, extras.refDepth)
      * recentChange(at === undefined ? Infinity : context.t - at) * (extras.confusable.has(o.id) ? 1.5 : 1);
    const old = previous.get(o.id)?.score;
    return [o.id, { id: o.id, role, raw, score: old === undefined ? raw : old + k * (raw - old) }];
  }));
}

export const TOP_N = 4;
const FLOOR = 0.05, KEEP = 1.2;
export interface Boost { tags: Record<string, SteerTag>; ids: string[]; since: number }

/** The highest scores get their role's tag. The set changes at most once per DWELL_S; members get a keep bonus. */
export function pickBoost(scores: ReadonlyMap<string, SmoothedImportance>, previous: Boost | null, t: number): Boost {
  if (previous && t - previous.since < DWELL_S - 1e-9) return previous;
  const held = new Set(previous?.ids);
  const rank = (s: SmoothedImportance) => s.score * (held.has(s.id) ? KEEP : 1);
  const top = [...scores.values()].filter((s) => ROLE_TAG[s.role] && s.score >= FLOOR)
    .sort((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id)).slice(0, TOP_N);
  const ids = top.map((s) => s.id);
  if (previous && ids.length === held.size && ids.every((i) => held.has(i))) return previous;
  return { ids, tags: Object.fromEntries(top.map((s) => [s.id, ROLE_TAG[s.role]!])), since: t };
}

/** Copy of the snapshot with the boost tags added. No other field changes. */
export function steer(snap: Snapshot, boost: Boost): Snapshot {
  return {
    ...snap,
    objects: (snap.objects ?? []).map((o) => {
      const tag = boost.tags[o.id];
      return !tag || o.task_tags?.includes(tag) ? o : { ...o, task_tags: [...(o.task_tags ?? []), tag] };
    }),
  };
}

const CONTEXT_TEXT: Record<Context, string> = {
  stopped_looking: "You stopped to look", moving_fast: "Moving fast", approaching: "Approaching",
  state_changed: "Something changed",
};

export function reason(context: ContextState, boost: Boost): string {
  const first = boost.ids[0];
  return `${CONTEXT_TEXT[context.context]}: ${first
    ? `prioritising ${first}${boost.ids.length > 1 ? ` and ${boost.ids.length - 1} more` : ""}`
    : "nothing to prioritise"}`;
}
