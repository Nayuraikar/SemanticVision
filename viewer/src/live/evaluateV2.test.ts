// docs/CORRECTION_V2.md B, E, G, H, I, D2 as used by the live screen.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { SceneObject } from "../../../adapters/threejs/protocol.gen";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { fromSrgb8, type Observer, type Rgb } from "./colour";
import { cuesFor, placeCues, tagHeight } from "./cues";
import { evaluateV2 } from "./evaluateV2";
import { coverageOf, materialClasses, overrideFor, paletteColourOf, shownPaletteColours, toOverridesV2 } from "./paletteApplyV2";
import { applySolved, buildEntries, correctObjectsV2, selectPairs, solvePalette, type ObjectV2 } from "./paletteCorrectorV2";
import type { RenderedColours } from "./rendered";

const protan: Observer = { kind: "protan", severity: 1 }, tritan: Observer = { kind: "tritan", severity: 1 };
const make = (id: string, rgb: [number, number, number], role: string, state = "default", p = 0.8, lamp = false): ObjectV2 =>
  ({ id, rgb: fromSrgb8(rgb), priority: p, held: false, lamp, area: 0.01, role, state, box: { x: id === "a" ? 0.1 : 0.2, y: 0.5, w: 0.05, h: 0.05 } });
const pair = [make("a", [200, 40, 40], "hazard"), make("b", [40, 140, 40], "wayfinding")];
const view = { aspect: 1.5 };
const rendered = (m: Record<string, [Rgb, Rgb]>): RenderedColours => new Map(Object.entries(m).map(([k, [before, after]]) => [k, { before, after, pixels: 50 }]));

describe("evaluateV2", () => {
  it("is already clear when both levels are clear, and a palette pass that fails as rendered is not a colour pass", () => {
    const [a, b] = pair, fixed = correctObjectsV2(pair, protan, null).colours;
    expect(fixed.size).toBeGreaterThan(0);
    const palette = evaluateV2({ objects: pair, shown: fixed, observer: protan, view, rendered: null, placed: new Set() });
    expect(palette.rows[0].category).toBe("robust");
    // the rendered picture shows no separation: shading took it away
    const flat = evaluateV2({ objects: pair, shown: fixed, observer: protan, view, placed: new Set(["a", "b"]),
      rendered: rendered({ a: [a.rgb, [0.1, 0.1, 0.1]], b: [b.rgb, [0.1, 0.1, 0.1]] }) });
    expect(flat.rows[0].category).toBe("cue");
    expect(flat.rows[0].flagged).toBe(true);
    // not placed: the cue cannot be seen, so it does not count
    expect(evaluateV2({ objects: pair, shown: fixed, observer: protan, view, placed: new Set(),
      rendered: rendered({ a: [a.rgb, [0.1, 0.1, 0.1]], b: [b.rgb, [0.1, 0.1, 0.1]] }) }).rows[0].category).toBe("unresolved");
    const clear = evaluateV2({ objects: [make("a", [25, 25, 25], "hazard"), make("b", [235, 235, 235], "wayfinding")], shown: new Map(), observer: protan, view, rendered: null, placed: new Set() });
    expect(clear.rows.map((r) => r.category)).toEqual(["clear"]);
  });
  it("sees a rendered rollback need: a protected pair that falls below its floor", () => {
    const c = make("c", [90, 110, 200], "interactive", "default", 0.4);
    const objects = [...pair, c];
    const shown = new Map<string, Rgb>([["c", fromSrgb8([95, 100, 190])]]);
    const same = (o: ObjectV2): [Rgb, Rgb] => [o.rgb, o.rgb];
    const got = evaluateV2({ objects, shown, observer: protan, view, placed: new Set(),
      rendered: rendered({ a: same(pair[0]), b: same(pair[1]), c: [c.rgb, pair[0].rgb] }) });
    expect(got.worsenedRendered).toBeGreaterThan(0);
    expect(got.worsened).toBe(got.worsenedPalette + got.worsenedRendered);
  });
  it("reports the second model only at severity 1.0", () => {
    const fixed = correctObjectsV2(pair, { kind: "protan", severity: 0.5 }, null).colours;
    const half = evaluateV2({ objects: pair, shown: fixed, observer: { kind: "protan", severity: 0.5 }, view, rendered: null, placed: new Set() });
    expect(half.rows[0].second).toBeNull();
    expect(half.rows[0].category).not.toBe("robust");
  });
  it("judges another path's own colours at palette level but the same original pairs", () => {
    const native = { original: new Map([["a", pair[0].rgb], ["b", pair[1].rgb]]), shown: new Map<string, Rgb>([["a", fromSrgb8([240, 240, 240])]]) };
    const got = evaluateV2({ objects: pair, shown: new Map(), observer: protan, view, rendered: null, placed: new Set(), native });
    expect(got.rows[0].palette.after).toBeGreaterThan(got.rows[0].palette.before);
  });
});

describe("cues", () => {
  const lamps = [make("a", [230, 40, 40], "status_indicator", "stop", 0.8, true), make("b", [30, 200, 90], "status_indicator", "go", 0.7, true)];
  it("gives every lamp of a lamp pair a state + shape cue, even when colour passes", () => {
    const got = evaluateV2({ objects: lamps, shown: correctObjectsV2(lamps, tritan, null).colours, observer: tritan, view, rendered: null, placed: new Set() });
    const cues = cuesFor(got, lamps);
    expect(cues.map((c) => [c.shape, c.text])).toEqual([["exclamation", "STOP"], ["check", "GO"]]);
  });
  it("tags other pairs only when colour does not settle them, with role and state, not colour alone", () => {
    const got = evaluateV2({ objects: pair, shown: new Map(), observer: protan, view, rendered: null, placed: new Set(["a", "b"]) });
    expect(got.rows[0].category).toBe("cue");
    expect(cuesFor(got, pair).map((c) => c.text)).toEqual(["RED hazard", "GREEN wayfinding"]);
    const solved = evaluateV2({ objects: pair, shown: correctObjectsV2(pair, protan, null).colours, observer: protan, view, rendered: null, placed: new Set() });
    expect(cuesFor(solved, pair)).toEqual([]);
  });
  it("places lamp cues first, beside their object, ignoring a background box, and sizes the tag by the panel", () => {
    const bounds = { x: 0, y: 0, w: 400, h: 600 };
    const cue = (id: string, text: string, lamp: boolean, rect: { x: number; y: number; w: number; h: number }) => ({ id, name: "RED", text, shape: "check" as const, lamp, rect });
    const { placed, omitted } = placeCues([cue("wall", "GREY wall", false, { x: 0, y: 0, w: 400, h: 600 }), cue("lamp", "GO", true, { x: 190, y: 300, w: 20, h: 20 })], bounds);
    expect(placed.map((p) => p.id)).toEqual(["lamp"]);
    expect(omitted).toBe(1);
    const t = placed[0].tag;
    expect(t.x < 210 && t.x + t.w > 190 && t.y < 320 && t.y + t.h > 300).toBe(false);
    expect([tagHeight(200), tagHeight(600), tagHeight(2000)]).toEqual([12, 17, 18]);
  });
});

describe("materials and overrides", () => {
  const mesh = (m: THREE.MeshStandardMaterial, color = false) => {
    const g = new THREE.BoxGeometry();
    if (color) g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    return new THREE.Mesh(g, m) as unknown as SVMesh;
  };
  it("classes: plain, shared, emissive, textured, vertex-coloured", () => {
    const shared = (k: number) => { const m = new THREE.MeshStandardMaterial(); m.userData.svGltfMaterial = k; return m; };
    const tex = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
    const lit = new THREE.MeshStandardMaterial({ emissive: 0xff0000 });
    const vc = new THREE.MeshStandardMaterial({ vertexColors: true });
    const classes = materialClasses(new Map([["plain", mesh(new THREE.MeshStandardMaterial())], ["s1", mesh(shared(3))], ["s2", mesh(shared(3))],
      ["tex", mesh(tex)], ["lit", mesh(lit)], ["vc", mesh(vc, true)]]));
    expect([...classes.values()]).toEqual(["plain", "shared", "shared", "textured", "emissive", "vertex-coloured"]);
    expect(coverageOf(classes, ["s1", "s2", "vc"])).toMatchObject({ shared: 2, "vertex-coloured": 1, plain: 0 });
  });
  const lamp = { id: "l", class: "light", state: "default", albedo_rgb: [0.1, 0.02, 0.02], emissive_rgb: [2, 0.1, 0.1], screen_area: 0.01,
    bbox: { x: 0, y: 0, w: 1, h: 1 }, depth: 1, velocity: [0, 0], task_tags: ["signal"] } as unknown as SceneObject;
  it("a lit lamp's palette colour is its emission, and the override reproduces it", () => {
    const c = paletteColourOf(lamp, true);
    expect(c).toEqual([1, 0.05, 0.05]);
    const ov = overrideFor(lamp, true, [0.05, 1, 0.05]);
    expect(ov.emissive).toEqual([0.1, 2, 0.1]);
    expect(Math.max(...ov.albedo)).toBeCloseTo(0.1);
    expect(paletteColourOf(lamp, true, ov as never)[1]).toBeCloseTo(1);
    const plain = { ...lamp, emissive_rgb: [0, 0, 0] } as SceneObject;
    expect(overrideFor(plain, true, [0.3, 0.3, 0.3])).toMatchObject({ albedo: [0.3, 0.3, 0.3], emissive: [0, 0, 0] });
  });
  it("round-trips shown colours through the overrides", () => {
    const sent = { schema_version: "1.0", frame: 0, objects: [lamp] } as never;
    const objects = [{ ...pair[0], id: "l", lamp: true }];
    const ov = toOverridesV2(sent, objects, new Map([["l", [0.05, 1, 0.05] as Rgb]]));
    expect(shownPaletteColours(sent, objects, ov).get("l")![1]).toBeCloseTo(1);
  });
});

describe("rollback through the object guard", () => {
  it("a reverted colour stays authored, and nobody it protected is left below the floor", () => {
    const objects = [...pair, make("c", [90, 110, 200], "interactive", "default", 0.4)];
    const { entries } = buildEntries(objects);
    const solved = solvePalette(entries, selectPairs(entries, protan, null), protan);
    const moved = solved.entries.filter((e) => e.shift > 0).map((e) => e.key);
    expect(moved.length).toBeGreaterThan(0);
    const back = applySolved(objects, entries, solved, protan, new Set(moved));
    expect(back.colours.size).toBe(0);
    const part = applySolved(objects, entries, solved, protan, new Set(moved.slice(0, 1)));
    expect(part.colours.has(moved[0])).toBe(false);
  });
});
