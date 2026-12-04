import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { originalColors, setEmissive, type SVMesh } from "../../../adapters/threejs/snapshot";
import { buildCvdUniforms } from "../cvd";
import { surfaceColour } from "../uploadScene/modelChecks";
import { carFits, stepCar, type Car, type CarSpec } from "./controls";
import { clusterBoxes, heatColour } from "./markers";
import { clipPhrase, mapNames, splitName, wordMatch } from "./naming";
import { defaultMode } from "./correctionMode";
import { placeCues } from "./cues";
import { evaluatePairs } from "./keyPairs";
import { paletteObjects, shownColours } from "./paletteApply";
import { colourName, litter, seenDifference, separateLamps } from "./pairs";
import { normaliseScale, scaleFactor } from "./scale";
import { ROLE_OF_NOUN, VOCABULARY } from "./vocabulary";

describe("naming", () => {
  it("has an open vocabulary of at least 300 distinct nouns, each with a role", () => {
    expect(new Set(VOCABULARY).size).toBe(VOCABULARY.length);
    expect(VOCABULARY.length).toBeGreaterThanOrEqual(300);
    expect(ROLE_OF_NOUN.get("cloth")).toBe("structure_decor");
  });
  it("splits camelCase, acronyms, underscores and digits", () => {
    expect(splitName("LEDlight")).toEqual(["led", "light"]);
    expect(splitName("ToyCar")).toEqual(["toy", "car"]);
    expect(splitName("escalator_south_up_01_lamp_mat")).toEqual(["escalator", "south", "up", "lamp", "mat"]);
  });
  it("prefers a device word, else the last noun", () => {
    expect(wordMatch(splitName("escalator_up_lamp_mat"))).toBe("lamp");
    expect(wordMatch(splitName("pack_cereal_red_l1_01"))).toBe("cereal");
    expect(wordMatch(splitName("VMtl01"))).toBeNull();
  });
  it("maps synonyms without a model and keeps word matches when CLIP fails", async () => {
    const got = await mapNames(["Glass", "LEDlight", "ToyCar", "Fabric"], "", {
      embedder: () => { throw new Error("no model"); } });
    expect(got.table.Glass?.noun).toBe("window");
    expect(got.table.LEDlight?.noun).toBe("lamp");
    expect(got.table.ToyCar?.noun).toBe("car");
    expect(got.table.Fabric).toBeNull();
    expect(got.failure).toBe("no model");
    expect(clipPhrase("_1_-_Default")).toBe("");
  });
});

describe("scale", () => {
  it("brings odd sizes into 1..200 by a power of ten", () => {
    expect(scaleFactor(0.074)).toBe(100);
    expect(scaleFactor(3000)).toBeCloseTo(0.01);
    expect(scaleFactor(40)).toBe(1);
    const group = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.07));
    group.add(mesh);
    expect(normaliseScale(group, [mesh])).toBe(100);
    expect(new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3()).z).toBeCloseTo(7);
  });
});

describe("controls", () => {
  const ground = { minX: -50, maxX: 50, minZ: -50, maxZ: 50, blocks: [] as { minX: number; maxX: number; minZ: number; maxZ: number }[],
    eye: 1.7, speed: 3, beacons: [], start: { x: 0, z: 0, look: [0, 0, -1] as [number, number, number] } };
  const spec: CarSpec = { length: 3.6, width: 1.6, height: 1, maxSpeed: 8, accel: 3 };
  const run = (car: Car, keys: { throttle: number; steer: number }, s: number, g = ground) => {
    for (let i = 0; i < s * 60; i++) car = stepCar(g, car, keys, spec, 1 / 60);
    return car;
  };
  it("W + D moves forward and turns right", () => {
    const c = run({ x: 0, z: 0, yaw: 0, v: 0, steer: 0 }, { throttle: 1, steer: 1 }, 2);
    expect(Math.hypot(c.x, c.z)).toBeGreaterThan(2);
    expect(c.yaw).toBeLessThan(-0.3);
    expect(c.x).toBeGreaterThan(0);
  });
  it("stops at a wall instead of passing it", () => {
    const walled = { ...ground, blocks: [{ minX: -50, maxX: 50, minZ: -9, maxZ: -8 }] };
    const c = run({ x: 0, z: 0, yaw: 0, v: 0, steer: 0 }, { throttle: 1, steer: 0 }, 6, walled);
    expect(carFits(walled, c, spec)).toBe(true);
    expect(c.z).toBeGreaterThan(-8);
  });
  it("S brakes then reverses; the handbrake stops and never reverses", () => {
    const going = run({ x: 0, z: 0, yaw: 0, v: 0, steer: 0 }, { throttle: 1, steer: 0 }, 2);
    expect(run(going, { throttle: -1, steer: 0 }, 4).v).toBeLessThan(0);
    const held = stepCar(ground, going, { throttle: 1, steer: 0, handbrake: true }, spec, 1 / 60);
    expect(held.v).toBeLessThan(going.v);
    expect(run(going, { throttle: 0, steer: 0, ...{ handbrake: true } }, 3).v).toBe(0);
  });
});

describe("markers", () => {
  it("merges touching boxes of one label", () => {
    const item = (id: string, x: number) => ({ id, label: "lamp", priority: 1, colour: "red", rect: { x, y: 0, w: 10, h: 10 } });
    expect(clusterBoxes([item("a", 0), item("b", 12), item("c", 200)]).map((b) => b.ids)).toEqual([["a", "b"], ["c"]]);
    expect(heatColour(1, 1)).not.toBe(heatColour(0.2, 1));
  });
});

describe("correction checks", () => {
  const protan = buildCvdUniforms({ model: "machado", kind: "protan", severity: 1 });
  const lamp = (id: string, emissive: [number, number, number], x: number): SceneObject => ({
    id, class: "light", state: "default", albedo_rgb: [0.02, 0.02, 0.02], emissive_rgb: emissive, screen_area: 0.01,
    bbox: { x, y: 0.4, w: 0.1, h: 0.1 }, depth: 2, velocity: [0, 0], task_tags: ["signal"] });
  const snap = { schema_version: "1.0", frame: 0, t: 0, observer_id: "o", budget_ms: 100, events: [],
    lighting: { coeffs: Array.from({ length: 9 }, () => [0, 0, 0]), exposure: 1 },
    objects: [lamp("red", [0.8, 0.02, 0.01], 0.3), lamp("green", [0.02, 0.135, 0.015], 0.6)] } as unknown as Snapshot;
  const none = { schema_version: "1.0", frame: 0, palette_overrides: [], cues: [], confusion_pairs: [] } as unknown as Overrides;
  const judged = (s: Snapshot, ov: Overrides) => evaluatePairs(paletteObjects(s, () => 1), shownColours(s, ov), { kind: "protan", severity: 1 });

  it("names colours and reports a confusable red / green lamp pair as failing", () => {
    expect(colourName([0.8, 0.02, 0.01])).toBe("RED");
    expect(colourName([0.02, 0.135, 0.015])).toBe("GREEN");
    const { lamps } = judged(snap, none);
    expect(lamps).toHaveLength(1);
    expect(lamps[0].outcome).toBe("cue");
  });
  it("old path: separates the lamps in their hue families until typical-vision confusion is gone", () => {
    const [before] = judged(snap, none).lamps;
    const { overrides, separated } = separateLamps(snap, none, protan);
    expect(separated.size).toBeGreaterThan(0);
    const after = seenDifference(protan, ...(shownPair(overrides) as unknown as [number[], number[]]));
    expect(after).toBeGreaterThanOrEqual(10);
    expect(after).toBeGreaterThan(before.before + 5);
  });
  it("old path: keeps unlit lenses in the comparison, no lamp pair ends up closer than authored", () => {
    const three = { ...snap, objects: [...snap.objects!, { ...lamp("amber_lens", [0, 0, 0], 0.5), albedo_rgb: [0.3, 0.18, 0.02] }] } as unknown as Snapshot;
    // a reply that drags the red lamp towards the unlit lens
    const worse = { ...none, palette_overrides: [{ id: "red", albedo: [0.01, 0.01, 0.01], emissive: [0.3, 0.18, 0.02] }] } as unknown as Overrides;
    const fixed = separateLamps(three, worse, protan).overrides;
    const all = (ov: Overrides) => {
      const lit = litter(three);
      const colours = three.objects!.map((o) => lit.after(o, ov));
      return colours.flatMap((a, i) => colours.slice(i + 1).map((b) => seenDifference(protan, a, b)));
    };
    const before = all(none);
    all(fixed).forEach((d, i) => expect(d).toBeGreaterThanOrEqual(Math.min(before[i], 10) - 0.01));
  });
  function shownPair(ov: Overrides) { const lit = litter(snap); return snap.objects!.map((o) => lit.after(o, ov)); }
});

describe("correction mode", () => {
  it("defaults to the whole scene for severity >= 0.7 and at most 600 objects, else top + medium", () => {
    expect([defaultMode(0.7, 600), defaultMode(0.69, 10), defaultMode(1, 601)]).toEqual(["whole", "medium", "medium"]);
  });
});

describe("cues", () => {
  const cue = (id: string, name: string, text: string, rect: { x: number; y: number; w: number; h: number }) =>
    ({ id, name, text, shape: "triangle" as const, lamp: false, rect });
  const rects = [cue("a", "RED", "RED hazard", { x: 100, y: 100, w: 40, h: 20 }), cue("b", "GREEN", "GREEN wayfinding", { x: 150, y: 100, w: 40, h: 20 }),
    cue("all", "GREY", "GREY neutral", { x: 0, y: 0, w: 400, h: 300 })];
  const hit = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  it("never covers an object or another tag, and counts what it had to leave out", () => {
    const { placed, omitted } = placeCues(rects.slice(0, 2), { x: 0, y: 0, w: 400, h: 300 });
    expect([placed.length, omitted]).toEqual([2, 0]);
    for (const p of placed) for (const o of rects.slice(0, 2)) expect(hit(p.tag, o.rect)).toBe(false);
    expect(hit(placed[0].tag, placed[1].tag)).toBe(false);
    expect(placed[0].label).toBe("▲ RED hazard");
    // an object near the panel edge: the tag slides along its side into the panel
    const edge = placeCues([cue("edge", "RED", "RED hazard", { x: 0, y: 100, w: 30, h: 30 })], { x: 0, y: 0, w: 400, h: 300 });
    expect(edge.placed.length).toBe(1);
    expect(edge.placed[0].tag.x).toBeGreaterThanOrEqual(0);
    expect(placeCues([rects[2]], { x: 0, y: 0, w: 400, h: 300 })).toEqual({ placed: [], omitted: 1, omittedIds: ["all"] });
  });
});

describe("material colour", () => {
  it("takes the colour covering most of the surface, not the atlas average", () => {
    const g = new THREE.BufferGeometry();
    // one large triangle on the green texel, one tiny one on the white texel
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 10, 0, 0, 0, 10, 0, 0, 0, 0, 0.1, 0, 0, 0, 0.1, 0], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0.1, 0.1, 0.2, 0.1, 0.1, 0.2, 0.8, 0.1, 0.9, 0.1, 0.8, 0.2], 2));
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial()) as SVMesh;
    const c = surfaceColour(mesh, new THREE.Texture(), { data: [0, 255, 0, 255, 255, 255, 255, 255], width: 2, height: 1 })!;
    expect(c).toEqual([0, 1, 0]);
  });
  it("round-trips emission through an emissive texture", () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ emissive: 0xffffff })) as SVMesh;
    mesh.material.userData.svEmiMean = [0.5, 0, 0];
    mesh.material.userData.svEmiFactor = [1, 1, 1];
    setEmissive(mesh, [0.25, 0, 0]);
    expect(originalColors(mesh).emissive).toEqual([0.25, 0, 0]);
  });
});
