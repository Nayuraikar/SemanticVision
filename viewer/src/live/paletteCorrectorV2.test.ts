// docs/CORRECTION_V2.md: conversions, both simulators, the constraints, and the synthetic palette comparison.
import { describe, expect, it } from "vitest";
import { deltaE, deltaLab, fromSrgb8, gamutRgb, linearToLab, linearToOklab, machado, oklabToLinear, srgbDecode, srgbEncode,
  type Observer, type Rgb } from "./colour";
import { cueSpec, distinctCues } from "./cuesV2";
import { correctPalette, type PaletteColour } from "./paletteCorrector";
import { HUE_LIMIT, HUE_TOLERANCE, MARGIN, PROTECT_DE, UPDATE_CAP, buildEntries, correctObjectsV2, countCategories, floorOf,
  hueApart, judge, previousOfV2, selectPairs, shiftLimit, solvePalette, targetOf, worsenedPairs, type Category, type ObjectV2 } from "./paletteCorrectorV2";
import { proxyDiscriminability } from "./proxy";
import { maskMedians } from "./rendered";
import { BRETTEL_TRITAN, VIENOT, secondSimulator } from "./secondSim";
import { CVD } from "../cvd.gen";

const close = (a: readonly number[], b: readonly number[], digits = 4) => a.forEach((v, k) => expect(v).toBeCloseTo(b[k], digits));
const OBSERVERS: Observer[] = (["protan", "deutan", "tritan"] as const).flatMap((kind) => [0.5, 1].map((severity) => ({ kind, severity })));

describe("conversions", () => {
  it("round trips sRGB and OKLab", () => {
    for (const v of [0, 0.002, 0.04, 0.2, 0.5, 1]) expect(srgbDecode(srgbEncode(v))).toBeCloseTo(v, 6);
    for (const c of [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0.2, 0.5, 0.1]] as Rgb[]) close(oklabToLinear(linearToOklab(c)), c, 5);
    for (const c of [[0.3, 0.3, 0.3], [0.01, 0.9, 0.7]] as Rgb[]) close(gamutRgb(linearToOklab(c)), c, 4);
  });
});

describe("simulators against published reference values", () => {
  it("Vienot 1999 equals the core's independently generated matrices and the reference primaries", () => {
    for (const kind of ["protan", "deutan"] as const) CVD.vienot[kind].flat().forEach((v, k) => expect(v).toBeCloseTo(VIENOT[kind][k], 4));
    close(secondSimulator({ kind: "protan", severity: 1 })!([1, 0, 0]), [0.11238, 0.11238, 0.00401], 5);
    close(secondSimulator({ kind: "deutan", severity: 1 })!([0, 1, 0]), [0.70725, 0.70725, 0.02234], 5);
  });
  it("Brettel 1997 tritan picks the plane by the reference separation normal", () => {
    const sim = secondSimulator({ kind: "tritan", severity: 1 })!;
    close(sim([1, 0, 0]), [1, 0, 0.07589], 5); // n.red > 0: plane 1
    close(sim([0, 0, 1]), [0, 0.1232, 0.24796], 5); // n.blue < 0: plane 2
    expect(BRETTEL_TRITAN.normal).toEqual([0.03901, -0.02788, -0.01113]);
  });
  it("keeps greys grey and stays in gamut; below severity 1.0 there is no cross-check", () => {
    for (const kind of ["protan", "deutan", "tritan"] as const) {
      const sim = secondSimulator({ kind, severity: 1 })!;
      for (const v of [0, 0.18, 0.6, 1]) close(sim([v, v, v]), [v, v, v], 4);
      for (const c of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1]] as Rgb[]) expect(sim(c).every((v) => v >= 0 && v <= 1)).toBe(true);
      expect(secondSimulator({ kind, severity: 0.5 })).toBeNull();
    }
  });
  it("Machado 2009 severity 1.0 gives the published protanomaly matrix", () => {
    close(machado({ kind: "protan", severity: 1 })([1, 0, 0]), [0.152286, 0.114503, 0], 6);
  });
});

// ---- synthetic ---------------------------------------------------------------------------------------------------
type P8 = [number, number, number];
const PAIRS: [string, P8, P8, string?, string?][] = [
  ["red/green", [200, 40, 40], [40, 140, 40]], ["orange/green", [230, 130, 20], [110, 160, 40]],
  ["brown/green", [140, 85, 30], [80, 115, 40]], ["pink/grey", [225, 130, 160], [160, 160, 160]],
  ["blue/purple", [50, 80, 200], [125, 60, 190]], ["yellow/green", [220, 200, 40], [130, 190, 60]],
  ["blue/green", [40, 110, 190], [30, 145, 120]], ["yellow/pink", [230, 205, 90], [240, 160, 170]],
  ["control black/white", [25, 25, 25], [235, 235, 235]], ["control navy/light yellow", [20, 30, 90], [245, 230, 140]],
  ["lamp normal/critical", [30, 200, 90], [230, 40, 40], "normal", "critical"],
  ["lamp warning/critical", [240, 170, 20], [230, 40, 40], "warning", "critical"],
];
const PATTERNS: [string, number, number, boolean][] = [["high", 0.8, 0.8, false], ["low", 0.2, 0.2, false], ["mixed-held", 0.5, 0.8, true]];

const objects = ([, a, b, sa, sb]: (typeof PAIRS)[number], [, wa, wb, held]: (typeof PATTERNS)[number]): [ObjectV2, ObjectV2] => {
  const lamp = !!sa;
  return [
    { id: "a", rgb: fromSrgb8(a), priority: wa, held, lamp, area: 0.01, role: lamp ? "status_indicator" : "hazard", state: sa ?? "default" },
    { id: "b", rgb: fromSrgb8(b), priority: wb, held: false, lamp, area: 0.01, role: lamp ? "status_indicator" : "wayfinding", state: sb ?? "default" },
  ];
};
const solve = (list: readonly ObjectV2[], o: Observer, previous = [] as ReturnType<typeof previousOfV2>) => {
  const { entries } = buildEntries(list);
  return solvePalette(entries, selectPairs(entries, o, null), o, previous);
};

describe("constraints, in all 216 cases", () => {
  it("meets target + margin or reports it infeasible; held, hue, limits, protection and gamut hold; deterministic", () => {
    for (const pair of PAIRS) for (const o of OBSERVERS) for (const pattern of PATTERNS) {
      const list = objects(pair, pattern), got = solve(list, o), where = `${pair[0]} ${o.kind} ${o.severity} ${pattern[0]}`;
      for (const p of got.pairs) {
        if (p.met) expect(p.after, where).toBeGreaterThanOrEqual(p.target + MARGIN - 1e-5);
        else expect(p.best, where).toBeLessThan(p.target + MARGIN);
        if (p.before >= PROTECT_DE) expect(p.after, where).toBeGreaterThanOrEqual(floorOf(p.before) - 1e-5);
        expect(Number.isFinite(p.after) && Number.isFinite(p.best), where).toBe(true);
      }
      for (const e of got.entries) {
        expect(e.corrected.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), where).toBe(true);
        if (e.held) expect(e.corrected, where).toBe(e.rgb);
        const from = linearToLab(e.rgb), to = linearToLab(e.corrected);
        expect(deltaLab(from, to), where).toBeLessThanOrEqual(shiftLimit(from, to) + 1e-4);
        if (e.lamp && e.shift > 0) {
          const [a, b] = [linearToOklab(e.rgb), linearToOklab(e.corrected)];
          if (Math.hypot(b[1], b[2]) >= 0.02) {
            const hue = (c: number[]) => (Math.atan2(c[2], c[1]) * 180) / Math.PI;
            expect(hueApart(hue(a), hue(b)), where).toBeLessThanOrEqual(HUE_LIMIT + HUE_TOLERANCE + 1e-6);
          }
        }
      }
      expect(solve(list, o), where).toEqual(got);
    }
  }, 240_000);
  it("moves the lower priority member first", () => {
    const [a, b] = objects(PAIRS[0], ["x", 0.9, 0.3, false]);
    const got = solve([a, b], { kind: "protan", severity: 1 });
    if (got.pairs[0].met) {
      const moved = got.entries.filter((e) => e.shift > 0).map((e) => e.key);
      expect(moved).toContain("b");
    }
  });
  it("caps one update at 6 and continues from there", () => {
    const o: Observer = { kind: "deutan", severity: 1 }, list = objects(PAIRS[0], PATTERNS[0]);
    const identity = list.map((x) => ({ original: x.rgb, corrected: x.rgb, lamp: x.lamp, meaning: `${x.role}|${x.state}` }));
    const capped = solve(list, o, identity);
    for (const e of capped.entries) expect(deltaE(e.rgb, e.corrected)).toBeLessThanOrEqual(UPDATE_CAP + 1e-3);
    if (solve(list, o).shift.max > UPDATE_CAP) expect(capped.status).toBe("update cap");
  });
  it("protects a third colour at object level", () => {
    const o: Observer = { kind: "protan", severity: 1 };
    const third = { ...objects(PAIRS[0], PATTERNS[0])[1], id: "c", rgb: fromSrgb8([90, 110, 200]), role: "interactive", priority: 0.4 };
    const list = [...objects(PAIRS[0], PATTERNS[0]), third], got = correctObjectsV2(list, o, null);
    const sim = machado(o), before = list.map((x) => linearToLab(sim(x.rgb)));
    const after = list.map((x, i) => (got.colours.has(x.id) ? linearToLab(sim(got.colours.get(x.id)!)) : before[i]));
    expect(worsenedPairs(list.map((x) => x.id), before, after, 0)).toEqual([]);
  });
  it("selects by meaning, distance and decoration; lamp pairs are mandatory", () => {
    const o: Observer = { kind: "protan", severity: 1 };
    const make = (id: string, rgb: P8, role: string, state: string, x: number, lamp = false): ObjectV2 =>
      ({ id, rgb: fromSrgb8(rgb), priority: 0.5, held: false, lamp, area: 0.01, role, state, box: { x, y: 0.5, w: 0.02, h: 0.02 } });
    const pick = (list: ObjectV2[]) => selectPairs(buildEntries(list).entries, o, { aspect: 1 }).key.length;
    expect(pick([make("a", [200, 40, 40], "hazard", "default", 0.1), make("b", [40, 140, 40], "wayfinding", "default", 0.2)])).toBe(1);
    expect(pick([make("a", [200, 40, 40], "hazard", "default", 0.0), make("b", [40, 140, 40], "wayfinding", "default", 0.95)])).toBe(0);
    expect(pick([make("a", [200, 40, 40], "neutral", "default", 0.1), make("b", [40, 140, 40], "neutral", "wet", 0.2)])).toBe(0);
    expect(pick([make("a", [200, 40, 40], "hazard", "default", 0.1), make("b", [40, 140, 40], "hazard", "default", 0.2)])).toBe(0);
    expect(pick([make("a", [230, 40, 40], "status_indicator", "stop", 0.0, true), make("b", [30, 200, 90], "status_indicator", "go", 0.95, true)])).toBe(1);
  });
});

describe("rendered reader, proxy, cues", () => {
  it("takes the median of the eroded mask and drops thin or tiny objects", () => {
    const w = 6, h = 6, ids = new Array(36).fill(0), data = new Array(144).fill(0);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) ids[y * w + x] = x < 5 ? 1 : 2;
    ids.forEach((_, p) => { data[4 * p] = ids[p] === 1 ? 0.5 : 0.9; });
    data[4 * (2 * w + 2)] = 40; // one outlier does not move the median
    const got = maskMedians(ids, w, h, ["wide", "thin"], data, data);
    expect(got.get("wide")!.before[0]).toBe(0.5);
    expect(got.get("wide")!.pixels).toBe(12);
    expect(got.has("thin")).toBe(false);
  });
  it("the proxy is seeded: chance for identical colours, near 1 far apart", () => {
    expect(proxyDiscriminability([50, 0, 0], [50, 0, 0])).toBe(0.5);
    expect(proxyDiscriminability([30, 0, 0], [70, 0, 0])).toBe(1);
    expect(proxyDiscriminability([50, 0, 0], [52, 0, 0])).toBe(proxyDiscriminability([50, 0, 0], [52, 0, 0]));
  });
  it("lamp cues are state and shape", () => {
    expect(cueSpec({ lamp: true, role: "status_indicator", state: "critical" }, "RED")).toMatchObject({ shape: "exclamation", text: "CRITICAL" });
    const lamp = (state: string, name: string) => cueSpec({ lamp: true, role: "status_indicator", state }, name);
    expect(distinctCues(lamp("stop", "RED"), lamp("go", "GREEN"))).toBe(true);
    expect(distinctCues(lamp("stop", "RED"), lamp("stop", "GREEN"))).toBe(false);
  });
});

describe("synthetic palettes: v1 and v2 on the same 216 cases", () => {
  it("prints the comparison", () => {
    const keys: Category[] = ["clear", "robust", "unchecked", "model-dependent", "cue", "unresolved"];
    type Row = Record<Category, number> & { worsened: number; shift: number; n: number; max: number; own: number };
    const blank = (): Row => ({ clear: 0, robust: 0, unchecked: 0, "model-dependent": 0, cue: 0, unresolved: 0, worsened: 0, shift: 0, n: 0, max: 0, own: 0 });
    const table = new Map<string, Row>();
    const at = (k: string) => table.get(k) ?? table.set(k, blank()).get(k)!;
    for (const pair of PAIRS) for (const o of OBSERVERS) for (const pattern of PATTERNS) {
      const list = objects(pair, pattern), sim = machado(o);
      const v1Palette: PaletteColour[] = list.map((x) => ({ key: x.id, rgb: x.rgb, weight: x.priority, held: x.held, lamp: x.lamp, area: x.area }));
      const old = correctPalette(v1Palette, o), fresh = correctObjectsV2(list, o, null);
      const sides = [["v1", new Map(old.colours.map((c) => [c.key, c.corrected])), old.colours.map((c) => c.shift)],
        ["v2", fresh.colours, list.map((x) => deltaE(x.rgb, fresh.colours.get(x.id) ?? x.rgb))]] as const;
      for (const [name, shown, shifts] of sides) {
        const typ = deltaE(list[0].rgb, list[1].rgb);
        const j = judge({ a: "a", b: "b", lamp: list[0].lamp, target: targetOf(typ) }, list, shown, o, null);
        const before = list.map((x) => linearToLab(sim(x.rgb)));
        const after = list.map((x, i) => { const c = shown.get(x.id); return c && c !== x.rgb ? linearToLab(sim(c)) : before[i]; });
        for (const key of [`${o.kind} ${o.severity.toFixed(1)} ${name}`, `TOTAL ${name}`]) {
          const row = at(key);
          row[j.category] += countCategories([j])[j.category];
          row.worsened += worsenedPairs(["a", "b"], before, after, 0).length;
          row.shift += shifts[0] + shifts[1]; row.n += 2; row.max = Math.max(row.max, ...shifts);
          row.own += j.palette.before < j.target && j.palette.after >= j.target - 1e-6 ? 1 : 0;
        }
      }
    }
    const head = "observer sev path | already clear | colour robust | colour not cross-checked | model-dependent | cue | unresolved | clear worsened | shift mean / max";
    const lines = [...table].sort(([a], [b]) => a.localeCompare(b)).map(([k, r]) =>
      `${k} | ${keys.map((c) => r[c]).join(" | ")} | ${r.worsened} | ${(r.shift / r.n).toFixed(2)} / ${r.max.toFixed(2)}`);
    const t1 = at("TOTAL v1"), t2 = at("TOTAL v2");
    const sep = (r: Row) => r.robust + r.unchecked;
    process.stdout.write([head, ...lines,
      `colour-separated (robust + not cross-checked): v1 ${sep(t1)}, v2 ${sep(t2)} of ${216 - t1.clear} not already clear`,
      `reaching target without margin, Machado only (v1's own rule): v1 ${t1.own}, v2 ${t2.own}`].join("\n") + "\n");
    expect(t2.worsened).toBe(0);
  }, 240_000);
});
