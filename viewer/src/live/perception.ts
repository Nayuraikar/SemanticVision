// What every labelled object is doing right now, from its evaluated transform and material: position, velocity, approach,
// world box, and lamp / material state changes.
import * as THREE from "three";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import { lampStateFrom, type LampState } from "../explore/lamps";
import { wordsOf } from "../library/match";
import { lampHealth, type Health } from "./priority";
import type { Labels } from "../uploadScene/uploadedScene";

export type { Health };

export interface Seen {
  position: THREE.Vector3;
  /** units per second, of the object itself */
  velocity: THREE.Vector3;
  speed: number;
  moving: boolean;
  /** how fast its own motion brings it towards the eye; negative: away. The viewer's walking is not counted */
  closing: number;
  trend: "approaching" | "receding" | "still";
  /** seconds to reach the eye; null unless approaching */
  ttc: number | null;
  box: THREE.Box3;
  lamp: LampState;
  health: Health;
  /** when its lamp or material state last changed; null: not seen to change */
  changedAt: number | null;
}

/** a hidden loop restart, not motion */
const MAX_SPEED = 60;
const MOVE_HOLD_S = 0.8, SMOOTH_S = 0.12;

/** colour category of what it emits, and its albedo in coarse steps: a pulsing brightness is not a change */
export function stateSignature(m: SVMesh): { lamp: LampState; key: string } {
  const c = originalColors(m), lamp = lampStateFrom(c.emissive);
  return { lamp, key: `${lamp}|${c.albedo.map((v) => Math.round(v * 5)).join()}` };
}

export function createPerception(unit = 1) {
  const objects = new Map<string, Seen>();
  const memo = new Map<string, { key: string; movedAt: number; mesh: SVMesh }>();
  const centre = new THREE.Vector3(), towards = new THREE.Vector3(), step = new THREE.Vector3();
  return {
    objects,
    /** -> the ids whose lamp or material state changed in this step */
    update(meshes: ReadonlyMap<string, SVMesh>, labels: Labels, eye: THREE.Vector3, t: number, dt: number,
      explicit: (id: string) => Health = () => null): string[] {
      const changed: string[] = [];
      for (const id of objects.keys()) if (!meshes.has(id)) { objects.delete(id); memo.delete(id); }
      for (const [id, m] of meshes) {
        let s = objects.get(id), mine = memo.get(id);
        const fresh = !s || mine!.mesh !== m;
        if (fresh) {
          s = { position: new THREE.Vector3(), velocity: new THREE.Vector3(), speed: 0, moving: false, closing: 0,
            trend: "still", ttc: null, box: new THREE.Box3(), lamp: "default", health: null, changedAt: null };
          mine = { key: "", movedAt: -Infinity, mesh: m };
          objects.set(id, s); memo.set(id, mine);
        }
        const o = s!, k = mine!;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        o.box.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).getCenter(centre);
        if (!fresh && dt > 0) {
          step.subVectors(centre, o.position).divideScalar(dt);
          if (step.length() > MAX_SPEED * unit) o.velocity.set(0, 0, 0);
          else o.velocity.lerp(step, 1 - Math.exp(-dt / SMOOTH_S));
          if (step.length() > 0.05 * unit && step.length() <= MAX_SPEED * unit) k.movedAt = t;
        }
        o.position.copy(centre);
        o.moving = t - k.movedAt <= MOVE_HOLD_S;
        o.speed = o.moving ? o.velocity.length() : 0;
        const distance = towards.subVectors(eye, centre).length();
        o.closing = o.moving && distance > 1e-6 ? o.velocity.dot(towards) / distance : 0;
        o.trend = o.closing > 0.1 * unit ? "approaching" : o.closing < -0.1 * unit ? "receding" : "still";
        o.ttc = o.trend === "approaching" ? distance / o.closing : null;
        const now = stateSignature(m);
        if (!fresh && now.key !== k.key) { o.changedAt = t; changed.push(id); }
        k.key = now.key;
        o.lamp = now.lamp;
        const l = labels[id];
        o.health = l?.role === "status_indicator"
          ? lampHealth(wordsOf(id, m.name, l.noun ?? l.class), l.state, now.lamp, explicit(id)) : null;
      }
      return changed;
    },
  };
}
export type Perception = ReturnType<typeof createPerception>;
