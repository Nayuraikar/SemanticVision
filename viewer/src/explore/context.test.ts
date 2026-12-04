import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { spawnPlayer, stepPlayer, setKeys, NO_KEYS } from "../../../adapters/threejs/play/movement";
import type { SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { Rng } from "../../../adapters/threejs/rng";
import {
  DEFAULT_PRIORS, DWELL_S, ROLES, TOP_N, deriveContext, pickBoost, recentChange, roleOf, scoreRoles, steer,
  viewWeight, type Boost, type Context, type ContextState, type Motion,
} from "./context";
import { MAX_BLOCKS, generateGround } from "./ground";

const obj = (id: string, cls: string, depth = 10, state = "default", tags: string[] = []): SceneObject => ({
  id, class: cls, state, albedo_rgb: [0.5, 0.5, 0.5], screen_area: 0.04,
  bbox: { x: 0.4, y: 0.4, w: 0.2, h: 0.2 }, depth, task_tags: tags,
});
const snap = (t: number, objects: SceneObject[]): Snapshot =>
  ({ t, objects, lighting: {} as Snapshot["lighting"], observer_id: "o", budget_ms: 1 });
const still: Motion = { speed: 0, gaze: [0.5, 0.5] };
const fast: Motion = { speed: 1, gaze: [0.5, 0.5] };

describe("roles", () => {
  it("maps classes to roles; unknown is neutral", () => {
    expect(["cone", "light", "sign", "button", "road_marking", "pedestrian", "walls", "object", "zzz"].map(roleOf)).toEqual([
      "hazard", "status_indicator", "wayfinding", "interactive", "surface_path", "agent", "structure_decor", "neutral", "neutral"]);
  });
  it("has a frozen prior for every context and role", () => {
    for (const p of Object.values(DEFAULT_PRIORS)) {
      expect(Object.keys(p)).toEqual([...ROLES]);
      expect(Object.isFrozen(p)).toBe(true);
    }
  });
});

describe("deriveContext", () => {
  it("reaches all four contexts", () => {
    let s: ContextState | null = null;
    const at = (t: number, m: Motion, depth: number, state = "red") =>
      (s = deriveContext(snap(t, [obj("a", "sign", depth, state)]), m, s)).context;
    expect(at(0, still, 10)).toBe("stopped_looking");
    expect(at(1.5, fast, 10)).toBe("moving_fast");
    at(2.7, fast, 10);
    expect(at(3.0, fast, 6)).toBe("approaching");
    expect(at(4.5, fast, 6, "green")).toBe("state_changed");
    expect(at(8, still, 6, "green")).toBe("stopped_looking");
  });
  it("ignores calls faster than 10 Hz", () => {
    const a = deriveContext(snap(0, []), still, null);
    expect(deriveContext(snap(0.05, []), fast, a)).toBe(a);
    expect(deriveContext(snap(0.1, []), fast, a)).not.toBe(a);
  });
  it("keeps speed hysteresis between enter and exit thresholds", () => {
    let s = deriveContext(snap(0, []), fast, null);
    s = deriveContext(snap(2, []), { ...fast, speed: 0.5 }, s);
    expect(s.context).toBe("moving_fast");
    s = deriveContext(snap(4, []), { ...fast, speed: 0.3 }, s);
    expect(s.context).toBe("moving_fast");
    expect(deriveContext(snap(6, []), still, s).context).toBe("stopped_looking");
  });
  it("seeded noisy motion: switches and boost changes are at least the dwell apart", () => {
    const rng = new Rng(7);
    let s: ContextState | null = null, b: Boost | null = null;
    let scores = new Map();
    const switches: number[] = [], boosts: number[] = [], seen = new Set<Context>();
    for (let i = 0; i < 3000; i++) {
      const t = i / 60;
      const objects = ["sign", "car", "light", "button", "cone", "object"].map((c, k) =>
        obj(c, c, 2 + rng.next() * 20, rng.next() < 0.001 ? `s${k}` : "default"));
      const before: ContextState | null = s;
      s = deriveContext(snap(t, objects), { speed: rng.next() * 1.2, gaze: [0.5, 0.5] }, s);
      if (s === before) continue;
      if (before) expect(s.t - before.t).toBeGreaterThanOrEqual(0.1 - 1e-9);
      if (before && before.context !== s.context) switches.push(t);
      seen.add(s.context);
      scores = scoreRoles(objects, s, DEFAULT_PRIORS, scores, 0.1, { gaze: [0.5, 0.5], refDepth: 10, confusable: new Set() });
      const next: Boost = pickBoost(scores, b, t);
      if (b && next !== b) boosts.push(t);
      b = next;
      expect(b.ids.length).toBeLessThanOrEqual(TOP_N);
    }
    expect(switches.length).toBeGreaterThan(3);
    for (const xs of [switches, boosts]) xs.slice(1).forEach((t, i) => expect(t - xs[i]).toBeGreaterThanOrEqual(DWELL_S - 1e-9));
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });
});

describe("scoreRoles and steering", () => {
  const extras = { gaze: [0.5, 0.5] as [number, number], refDepth: 10, confusable: new Set(["a"]) };
  const o = obj("a", "sign");
  const ctx = deriveContext(snap(0, [o]), still, null);

  it("is prior x view x recent change x confusability, then smoothed", () => {
    const s = scoreRoles([o], ctx, DEFAULT_PRIORS, new Map(), 0, extras).get("a")!;
    const raw = DEFAULT_PRIORS.stopped_looking.wayfinding * viewWeight(o, extras.gaze, 10) * recentChange(Infinity) * 1.5;
    expect(s.raw).toBeCloseTo(raw);
    expect(s.score).toBeCloseTo(raw);
    const far = scoreRoles([{ ...o, depth: 100 }], ctx, DEFAULT_PRIORS, new Map([["a", s]]), 0.1, extras).get("a")!;
    expect(far.score).toBeGreaterThan(far.raw);
    expect(far.score).toBeLessThan(s.score);
  });
  it("only adds tags that core reads, and never removes authored ones", () => {
    const objects = [obj("l", "light", 5, "red", ["signal"]), obj("c", "car", 5, "default", ["mine"]), obj("w", "wall")];
    const c = deriveContext(snap(0, objects), still, null);
    const b = pickBoost(scoreRoles(objects, c, DEFAULT_PRIORS, new Map(), 0, extras), null, 0);
    const out = steer(snap(0, objects), b).objects!;
    expect(out.map((x) => x.task_tags)).toEqual([["signal"], ["mine", "hazard"], []]);
    expect(Object.values(b.tags).every((t) => ["hazard", "signal", "info"].includes(t))).toBe(true);
    expect(out.some((x) => "importance" in x)).toBe(false);
    expect(objects[1].task_tags).toEqual(["mine"]);
  });
});

describe("generateGround", () => {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial());
    m.position.set(x, y, z);
    return m;
  };
  it("blocks obstacles but not the floor, shell or overhead boxes", () => {
    const floor = box(20, 0.1, 20, 0, -0.05, 0), pillar = box(2, 4, 2, 0, 2, 0);
    const beam = box(4, 0.5, 1, 5, 5, 0), shell = box(19, 6, 19, 0, 3, 0);
    const spawn = new THREE.Object3D();
    spawn.position.set(0, 1.7, 6);
    const g = generateGround([floor, pillar, beam, shell], spawn);
    expect(g.blocks).toHaveLength(1);
    expect(g.eye).toBeGreaterThan(0);
    const p = spawnPlayer(g);
    setKeys(p, { ...NO_KEYS, forward: 1 });
    for (let i = 0; i < 1200; i++) stepPlayer(p, g, 1 / 60);
    expect(p.z).toBeGreaterThanOrEqual(g.blocks[0].maxZ); // walked into the pillar and stopped
    expect(p.z).toBeLessThan(g.start.z);
  });
  it("caps the number of blocks", () => {
    const many = Array.from({ length: 300 }, (_, i) => box(0.5, 2, 0.5, (i % 20) * 2, 1, Math.floor(i / 20) * 2));
    expect(generateGround(many).blocks).toHaveLength(MAX_BLOCKS);
  });
  it("gives a usable ground for no meshes", () => {
    const g = generateGround([]);
    expect(g.maxX).toBeGreaterThan(g.minX);
    expect(g.speed).toBeGreaterThan(0);
  });
});
