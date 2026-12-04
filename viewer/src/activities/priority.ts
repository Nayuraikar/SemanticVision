// Estimated priority = role weight x time-to-contact x recent state change x CVD risk x coded-set bonus.
// Deterministic; the only input that depends on the activity is the role weight.
import * as THREE from "three";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import type { SceneObject } from "../../../adapters/threejs/protocol.gen";
import { ROLE_TAG, recentChange, type Role, type SteerTag } from "../explore/context";
import { lampStateFrom } from "../explore/lamps";
import { CONFUSABLE_DE } from "../explore/scope";
import { simulateCpu, type CvdUniforms } from "../cvd";
import { ciede2000, srgb8ToLab } from "../sim/deltaE";
import { createAnimator, type Animation } from "../uploadScene/animation";
import type { Activity, ActivityRole } from "./library";

/** seconds to contact at which the factor is 0.5 */
export const TTC_REF_S = 3;
/** the animation is watched over [0, HORIZON_S]; "now" is its end */
export const HORIZON_S = 12;
export const STEP_S = 0.5;
/** a faster step is a loop restart, not an approach (m/s) */
const MAX_CLOSING = 30;
/** how many objects an activity tags */
export const TAG_TOP = 12;
/** docs/CUE_RULES.md, Addendum 1: hand-set */
export const CODED_BONUS = 1.5;

export interface Motion {
  /** fastest approach towards the eye seen in the window, units/s; 0 if it never approaches */
  closing: number;
  /** seconds since the last lamp state change; Infinity if none was seen */
  changeAge: number;
}

const centre = (m: SVMesh, box: THREE.Box3, out: THREE.Vector3) => {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).getCenter(out);
};

/** Plays the file's animation once over the window, then restores the pose at rest. */
export function observeMotion(
  root: THREE.Object3D, animation: Animation, meshes: ReadonlyMap<string, SVMesh>, eye: THREE.Vector3,
): Map<string, Motion> {
  const animator = createAnimator(animation, meshes.values());
  const box = new THREE.Box3(), at = new THREE.Vector3();
  const out = new Map<string, Motion>([...meshes.keys()].map((id) => [id, { closing: 0, changeAge: Infinity }]));
  const last = new Map<string, { distance: number; state: string }>();
  try {
    for (let k = 0; k * STEP_S <= HORIZON_S; k++) {
      if (k) animator.update(STEP_S);
      root.updateMatrixWorld(true);
      for (const [id, m] of meshes) {
        const now = { distance: centre(m, box, at).distanceTo(eye), state: lampStateFrom(originalColors(m).emissive) };
        const before = last.get(id), motion = out.get(id)!;
        if (before) {
          const closing = (before.distance - now.distance) / STEP_S;
          if (closing <= MAX_CLOSING && closing > motion.closing) motion.closing = closing;
          if (before.state !== now.state) motion.changeAge = HORIZON_S - k * STEP_S;
        }
        last.set(id, now);
      }
    }
  } finally {
    animator.dispose();
    root.updateMatrixWorld(true);
  }
  return out;
}

const srgb255 = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};
const lab = (c: readonly number[]) => srgb8ToLab([srgb255(c[0]), srgb255(c[1]), srgb255(c[2])]);

/** Per object: of the pairs it forms that typical vision tells apart (dE00 >= CONFUSABLE_DE on the lit colours),
 *  the share this observer confuses. 0 for an object with no such pair. */
export function cvdRisk(objects: readonly SceneObject[], observer: CvdUniforms): Map<string, number> {
  const shares = cvdShares(objects, observer);
  return new Map(objects.map((o) => [o.id, shares.get(o.id) ?? 0]));
}

/** the same share, only for objects that have at least one such pair: for the others it is unknown */
export function cvdShares(objects: readonly SceneObject[], observer: CvdUniforms): Map<string, number> {
  const colours = objects.map((o) => (o.lit_color ?? o.albedo_rgb) as number[]);
  const typical = colours.map(lab), seen = colours.map((c) => lab(simulateCpu(observer, c)));
  const pairs = new Array<number>(objects.length).fill(0), confused = pairs.slice();
  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      if (ciede2000(typical[i], typical[j]) < CONFUSABLE_DE) continue;
      pairs[i]++; pairs[j]++;
      if (ciede2000(seen[i], seen[j]) < CONFUSABLE_DE) { confused[i]++; confused[j]++; }
    }
  }
  return new Map(objects.flatMap((o, i) => (pairs[i] ? [[o.id, confused[i] / pairs[i]] as const] : [])));
}

export interface Factors { role: number; contact: number; change: number; cvd: number; coded: number }
export interface ObjectContext {
  id: string;
  role: Role;
  /** from the eye to the object's centre */
  distance: number;
  motion: Motion;
  cvd: number;
  /** member of a coded set */
  coded?: boolean;
}
export interface Priority extends ObjectContext {
  factors: Factors;
  priority: number;
  /** time to contact used for the factor; `moving` false means proximity (walking there) only */
  seconds: number;
  moving: boolean;
}

/** `walk`: the viewer's walking speed. An approaching object closes the distance faster than walking alone. */
export function priorityOf(o: ObjectContext, activity: Activity, walk: number): Priority {
  const moving = o.motion.closing > 0;
  const seconds = o.distance / Math.max(walk + o.motion.closing, 1e-6);
  const factors: Factors = {
    role: activity.weights[o.role as ActivityRole] ?? 0,
    contact: 1 / (1 + seconds / TTC_REF_S),
    change: recentChange(o.motion.changeAge),
    cvd: o.cvd,
    coded: o.coded ? CODED_BONUS : 1,
  };
  return { ...o, factors, seconds, moving, priority: factors.role * factors.contact * factors.change * factors.cvd * factors.coded };
}

/** Highest first. Equal priorities (e.g. no CVD risk: 0) are ordered by the other three factors, then id. */
export function rankObjects(objects: readonly ObjectContext[], activity: Activity, walk: number): Priority[] {
  const rest = (p: Priority) => p.factors.role * p.factors.contact * p.factors.change * p.factors.coded;
  return objects.map((o) => priorityOf(o, activity, walk))
    .sort((a, b) => b.priority - a.priority || rest(b) - rest(a) || a.id.localeCompare(b.id));
}

export interface Tagged { id: string; tag: SteerTag; priority: Priority }

/** The activity's only lever on /correct: the top TAG_TOP objects with a priority above 0 get their role's tag.
 *  Roles without a tag (structure_decor) are passed over. Free explore tags nothing. */
export function activityTags(ranked: readonly Priority[], activity: Activity): Tagged[] {
  if (activity.source === "free") return [];
  return ranked.flatMap((p) => {
    const tag = ROLE_TAG[p.role];
    return tag && p.priority > 0 ? [{ id: p.id, tag, priority: p }] : [];
  }).slice(0, TAG_TOP);
}

export function factorText(p: Priority): string {
  const f = p.factors;
  const contact = p.moving ? `approaching, ${p.seconds.toFixed(1)} s to contact` : `proximity, ${p.seconds.toFixed(1)} s walk`;
  const age = p.motion.changeAge;
  return [
    `estimated priority ${p.priority.toFixed(3)}`,
    `role weight (${p.role}) ${f.role.toFixed(2)}`,
    `time to contact ${f.contact.toFixed(2)} (${contact})`,
    `recent state change ${f.change.toFixed(2)} (${Number.isFinite(age) ? `${age.toFixed(1)} s ago` : "none seen"})`,
    `CVD risk ${f.cvd.toFixed(2)}`,
    `coded set bonus ${f.coded.toFixed(2)} (${p.coded ? "3+ identical meshes, varied colours" : "not in a coded set"})`,
  ].join("\n");
}
