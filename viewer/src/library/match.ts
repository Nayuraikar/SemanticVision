// What a matcher sees of an object, and which activities a scene can offer.
import { ACTIVITY_ROLES, LIBRARY, type ActivityRole } from "../activities/library";
import { splitName, wordMatch } from "../live/naming";
import { ROLE_OF_NOUN } from "../live/vocabulary";
import { roleOf, type Role } from "../explore/context";
import { FREE_ID, freeExplore } from "./common";
import type { ControlMode } from "../live/controls";
import type { ManifestActivity, Matcher } from "./types";

export interface ObjectDesc { words: string; role: Role }

/** names and nouns as one lower-case string of words */
export const wordsOf = (...names: (string | undefined)[]): string => names.flatMap((n) => (n ? splitName(n) : [])).join(" ");

/** `keys` must be found in the words; `roles` alone matches by role, unless `both` */
export function matches(m: Matcher, o: ObjectDesc): boolean {
  if (m.not?.test(o.words)) return false;
  const word = !!m.keys && m.keys.test(o.words), role = !!m.roles?.includes(o.role as ActivityRole);
  if (m.both) return word && role;
  return word || role;
}

/** a description from node names only (library cards, before a scene is analysed) */
export function descFromNames(...names: string[]): ObjectDesc {
  const own = names.find(Boolean) ?? "";
  const noun = wordMatch(splitName(own));
  return { words: wordsOf(...names), role: (noun ? ROLE_OF_NOUN.get(noun) : undefined) ?? roleOf(own) };
}

export interface Hidden { id: string; label: string; reason: string }
export interface Discovery { offered: ManifestActivity[]; hidden: Hidden[] }

/** an activity is offered only if every group it needs has an object; without a floor every activity orbits */
export function discover(activities: readonly ManifestActivity[], objects: readonly ObjectDesc[], hasFloor = true): Discovery {
  const out: Discovery = { offered: [], hidden: [] };
  for (const a of activities) {
    const missing = a.needs.filter((n) => !objects.some((o) => matches(n.match, o))).map((n) => n.what);
    if (missing.length) out.hidden.push({ id: a.id, label: a.label, reason: `this scene lacks ${missing.join(" and ")}` });
    else out.offered.push(hasFloor ? a : { ...a, control: "orbit" });
  }
  return out;
}

/** activities of an uploaded scene: the fixed library ones, each needing an object of a role it weighs */
export function genericActivities(): ManifestActivity[] {
  const control: Record<string, ControlMode> = { drive_ride: "drive" };
  const needs: Record<string, ActivityRole[]> = { read_indicators: ["status_indicator"], operate_things: ["interactive"],
    avoid_moving_things: ["agent"], drive_ride: ["agent", "surface_path"] };
  return [...LIBRARY.map((a): ManifestActivity => {
    const wanted = needs[a.id] ?? ACTIVITY_ROLES.filter((r) => a.weights[r] >= 0.5);
    return { id: a.id, label: a.name, control: control[a.id] ?? "walk",
      primary: [{ roles: ACTIVITY_ROLES.filter((r) => a.weights[r] >= 0.9) }],
      secondary: [{ roles: ACTIVITY_ROLES.filter((r) => a.weights[r] >= 0.5) }], needs: [{ what: `${wanted.join(" or ").replaceAll("_", " ")} objects`, match: { roles: wanted } }],
      objective: a.description, ...(a.id === "avoid_moving_things" ? { movers: { roles: ["agent"] as ActivityRole[] } } : {}) };
  }), freeExplore()];
}
export { FREE_ID };
