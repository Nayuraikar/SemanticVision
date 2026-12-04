// Live priority, exactly docs/PRIORITY.md: P = clamp(max(F, A x (0.5+0.5T) x (0.75+0.25S) x (0.75+0.25V)), 0, 1).
import { ROLE_TAG, type SteerTag } from "../explore/context";
import type { LampState } from "../explore/lamps";
import { FREE_ID } from "../library/common";
import { matches, type ObjectDesc } from "../library/match";
import type { ManifestActivity } from "../library/types";

export const PRIMARY = 1, SECONDARY = 0.6, OTHER = 0.05, FREE_A = 0.5;
export const NEUTRAL = 0.5, TTC_REF_S = 3, CHANGE_TAU_S = 3, TTC_FLOOR_S = 4;
export const FLOORS = { critical: 0.8, warning: 0.6, redHazard: 0.6, mover: 0.6 } as const;
export const TAG_ROWS = 12, TAG_MIN = 0.1;

export type Health = "normal" | "warning" | "critical" | "off" | null;

const FAULT_LAMP = /\b(?:annunciator|alarm|fault|warning|emergency)s?\b/;

/** the state of a status lamp from evidence, never from paint. `explicit`: set by the simulation itself;
 *  `lamp`: the colour category of what it emits right now; `labelState`: a state word of its label */
export function lampHealth(words: string, labelState: string, lamp: LampState, explicit: Health = null): Health {
  if (explicit) return explicit;
  if (/^(critical|fault|damaged|collided)$/.test(labelState)) return "critical";
  if (/^(warning|warn)$/.test(labelState)) return "warning";
  if (lamp === "off") return "off";
  if (!FAULT_LAMP.test(words)) return "normal";
  return lamp === "red" ? "critical" : lamp === "amber" ? "warning" : "normal";
}

export interface PriorityInput {
  id: string;
  desc: ObjectDesc;
  /** to the player */
  distance: number;
  /** projected box share of the view; 0: not in view */
  screen: number;
  moving: boolean;
  trend: "approaching" | "receding" | "still";
  ttc: number | null;
  /** seconds since its last lamp or material change; null: none seen */
  changeAge: number | null;
  health: Health;
  /** emitting red right now */
  redLit: boolean;
  /** share of its confusable pairs, 0..1; null: unknown */
  risk: number | null;
}
export interface Factors { a: number; t: number; s: number; v: number; f: number }
export interface Ranked extends PriorityInput {
  factors: Factors;
  /** the formula without the floor */
  product: number;
  safety: number;
  safetyWhy: string;
  priority: number;
}

const unit = (v: number, neutral: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : neutral);

export function relevance(a: ManifestActivity, desc: ObjectDesc): number {
  if (a.id === FREE_ID) return desc.role === "neutral" ? OTHER : FREE_A;
  if (a.primary.some((m) => matches(m, desc))) return PRIMARY;
  return a.secondary.some((m) => matches(m, desc)) ? SECONDARY : OTHER;
}

export function safetyFloor(o: PriorityInput): { value: number; why: string } {
  const found: { value: number; why: string }[] = [{ value: 0, why: "none" }];
  if (o.health === "critical") found.push({ value: FLOORS.critical, why: "critical state" });
  if (o.health === "warning") found.push({ value: FLOORS.warning, why: "warning state" });
  if (o.desc.role === "hazard" && o.redLit) found.push({ value: FLOORS.redHazard, why: "red-lit hazard" });
  if (o.moving && o.trend === "approaching" && o.ttc !== null && o.ttc < TTC_FLOOR_S) {
    found.push({ value: FLOORS.mover, why: `approaching, under ${TTC_FLOOR_S} s to contact` });
  }
  return found.reduce((best, x) => (x.value > best.value ? x : best));
}

export function priorityOf(o: PriorityInput, a: ManifestActivity): Ranked {
  const safety = safetyFloor(o);
  const factors: Factors = {
    a: relevance(a, o.desc),
    t: o.moving && o.trend === "approaching" && o.ttc !== null ? unit(NEUTRAL + NEUTRAL / (1 + o.ttc / TTC_REF_S), NEUTRAL) : NEUTRAL,
    s: o.changeAge === null ? NEUTRAL : unit(NEUTRAL + NEUTRAL * Math.exp(-Math.max(0, o.changeAge) / CHANGE_TAU_S), NEUTRAL),
    v: o.risk === null ? NEUTRAL : unit(o.risk, NEUTRAL),
    f: safety.value,
  };
  const product = factors.a * (0.5 + 0.5 * factors.t) * (0.75 + 0.25 * factors.s) * (0.75 + 0.25 * factors.v);
  return { ...o, factors, product, safety: safety.value, safetyWhy: safety.why,
    priority: unit(Math.max(safety.value, product), 0) };
}

const round = (v: number) => Math.round(v * 1e6);
export const rankLive = (objects: readonly PriorityInput[], a: ManifestActivity): Ranked[] =>
  objects.map((o) => priorityOf(o, a)).sort((x, y) => round(y.priority) - round(x.priority)
    || x.distance - y.distance || y.screen - x.screen || y.factors.v - x.factors.v || x.id.localeCompare(y.id));

export interface Tagged { id: string; tag: SteerTag }
export function tagOf(p: Ranked): SteerTag | null {
  if (p.priority < TAG_MIN) return null;
  const own = p.desc.role === "neutral" || p.desc.role === "structure_decor" ? null : ROLE_TAG[p.desc.role];
  return own ?? (p.factors.a >= SECONDARY ? "info" : null);
}
/** the tags sent to the solver: those of the displayed ranking's rows (its first TAG_ROWS), by one rule for every activity */
export const tagsFor = (ranked: readonly Ranked[]): Tagged[] => ranked.slice(0, TAG_ROWS).flatMap((p) => {
  const tag = tagOf(p);
  return tag ? [{ id: p.id, tag }] : [];
});
export const tagLine = (tags: readonly Tagged[]) => {
  const by = new Map<string, number>();
  for (const t of tags) by.set(t.tag, (by.get(t.tag) ?? 0) + 1);
  return tags.length ? [...by].map(([k, n]) => `${k} × ${n}`).join(", ") : "none (nothing is tagged)";
};

export function tipLines(p: Ranked | undefined): string[] {
  if (!p) return ["no priority for this activity"];
  const f = p.factors;
  const grade = f.a === PRIMARY ? "primary" : f.a === SECONDARY ? "secondary" : f.a === FREE_A ? "free explore" : "other";
  const contact = p.moving && p.trend === "approaching" && p.ttc !== null ? `approaching, ${p.ttc.toFixed(1)} s to contact` : "neutral";
  return [
    `P ${p.priority.toFixed(3)}${p.safety > p.product ? " (safety floor)" : ""}`,
    `A activity relevance ${f.a.toFixed(2)} (${grade}; role ${p.desc.role})`,
    `T time to contact ${f.t.toFixed(2)} (${contact})`,
    `S state change ${f.s.toFixed(2)} (${p.changeAge === null ? "none seen: neutral" : `${p.changeAge.toFixed(1)} s ago`})`,
    `V CVD risk ${f.v.toFixed(2)}${p.risk === null ? " (unknown: neutral)" : ""}`,
    `F safety floor ${f.f.toFixed(2)} (${p.safetyWhy}) · formula without floor ${p.product.toFixed(3)}`,
  ];
}
