// docs/CORRECTION.md: conversions, the objective's constraints and the synthetic palette test (B11).
import { describe, expect, it } from "vitest";
import { srgb8ToLab } from "../sim/deltaE";
import { fromSrgb8, gamutRgb, linearToLab, linearToOklab, linearToXyz, machado, oklabToLinear, deltaE, srgbDecode, srgbEncode,
  type Observer, type Rgb } from "./colour";
import { evaluatePairs } from "./keyPairs";
import { MAX_SHIFT, PROTECT_DE, UPDATE_CAP, buildPalette, correctObjects, correctPalette, previousOf, targetOf,
  type PaletteColour } from "./paletteCorrector";

const close = (a: readonly number[], b: readonly number[], digits = 4) => a.forEach((v, k) => expect(v).toBeCloseTo(b[k], digits));

describe("conversions", () => {
  it("round trips sRGB and OKLab", () => {
    for (const v of [0, 0.002, 0.04, 0.2, 0.5, 1]) expect(srgbDecode(srgbEncode(v))).toBeCloseTo(v, 6);
    for (const c of [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0.2, 0.5, 0.1], [0.01, 0.9, 0.7]] as Rgb[]) close(oklabToLinear(linearToOklab(c)), c, 5);
  });
  it("gives the known white, black and OKLab red", () => {
    close(linearToXyz([1, 1, 1]), [0.9505, 1, 1.089], 3);
    close(linearToLab([1, 1, 1]), [100, 0, 0], 1);
    close(linearToLab([0, 0, 0]), [0, 0, 0]);
    close(linearToOklab([1, 0, 0]), [0.627955, 0.224863, 0.125846], 4);
  });
  it("matches the viewer's existing 8-bit Lab", () => {
    for (const p of [[200, 40, 40], [40, 140, 40], [235, 235, 235]] as Rgb[]) close(linearToLab(fromSrgb8(p)), srgb8ToLab(p), 6);
  });
  it("clamps to gamut at constant lightness and hue", () => {
    const out = gamutRgb([0.7, 0.4, 0.1]);
    expect(out.every((v) => v >= 0 && v <= 1)).toBe(true);
    const [L, a, b] = linearToOklab(out);
    expect(L).toBeCloseTo(0.7, 3);
    expect(Math.atan2(b, a)).toBeCloseTo(Math.atan2(0.1, 0.4), 2);
  });
  it("severity 0 is the identity; severity 1 pulls red and green together", () => {
    const red = fromSrgb8([200, 40, 40]), green = fromSrgb8([40, 140, 40]);
    close(machado({ kind: "protan", severity: 0 })(red), red);
    const sim = machado({ kind: "deutan", severity: 1 });
    expect(deltaE(sim(red), sim(green))).toBeLessThan(deltaE(red, green) / 2);
  });
});

// ---- B11 -----------------------------------------------------------------------------------------------------
type P8 = [number, number, number];
const PAIRS: [string, P8, P8][] = [
  ["red/green", [200, 40, 40], [40, 140, 40]], ["orange/green", [230, 130, 20], [110, 160, 40]],
  ["brown/green", [140, 85, 30], [80, 115, 40]], ["pink/grey", [225, 130, 160], [160, 160, 160]],
  ["blue/purple", [50, 80, 200], [125, 60, 190]], ["yellow/green", [220, 200, 40], [130, 190, 60]],
  ["blue/green (tritan)", [40, 110, 190], [30, 145, 120]], ["yellow/pink (tritan)", [230, 205, 90], [240, 160, 170]],
  ["red/green dark", [150, 35, 35], [55, 100, 35]], ["blue/purple light", [110, 150, 225], [165, 135, 215]],
  ["control black/white", [25, 25, 25], [235, 235, 235]], ["control navy/light yellow", [20, 30, 90], [245, 230, 140]],
];
const OBSERVERS: Observer[] = (["protan", "deutan", "tritan"] as const).flatMap((kind) => [0.5, 1].map((severity) => ({ kind, severity })));
const PATTERNS: [string, number, number, boolean][] = [["high", 0.8, 0.8, false], ["low", 0.2, 0.2, false], ["mixed-held", 0.5, 0.8, true]];

describe("synthetic palettes (B11)", () => {
  it("keeps every invariant in all 216 cases and reports the pass rate", () => {
    const lines: string[] = ["pair | observer | priorities | before -> after (target) | max shift | outcome | convergence"];
    const rate = new Map<string, { pass: number; need: number; clear: number; cases: number }>();
    let worsened = 0, notConverged = 0, cases = 0;
    for (const [name, a, b] of PAIRS) {
      for (const observer of OBSERVERS) {
        for (const [pattern, wa, wb, held] of PATTERNS) {
          const palette: PaletteColour[] = [
            { key: "a", rgb: fromSrgb8(a), weight: wa, held, lamp: false, area: 0.1 },
            { key: "b", rgb: fromSrgb8(b), weight: wb, held: false, lamp: false, area: 0.1 }];
          const got = correctPalette(palette, observer), sim = machado(observer);
          cases++;
          for (const c of got.colours) {
            expect(c.corrected.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)).toBe(true);
            // recomputed from the colours, not read from the solver
            expect(deltaE(c.rgb, c.corrected)).toBeLessThanOrEqual(MAX_SHIFT + 1e-6);
            if (c.held) expect(c.corrected).toEqual(c.rgb);
          }
          const before = deltaE(sim(palette[0].rgb), sim(palette[1].rgb));
          const after = deltaE(sim(got.colours[0].corrected), sim(got.colours[1].corrected));
          const target = targetOf(deltaE(palette[0].rgb, palette[1].rgb));
          if (before >= PROTECT_DE && after < PROTECT_DE - 1e-6) worsened++;
          expect(got.pairs).toHaveLength(1);
          expect(got.pairs[0].after).toBeCloseTo(after, 6);
          const status = got.pairs[0].status;
          expect(status === "separated by colour").toBe(before < target && after >= target);
          if (got.status !== "converged") notConverged++;
          const k = `${observer.kind} ${observer.severity}`, r = rate.get(k) ?? { pass: 0, need: 0, clear: 0, cases: 0 };
          r.cases++;
          if (before >= target) r.clear++; else { r.need++; if (after >= target) r.pass++; }
          rate.set(k, r);
          lines.push(`${name} | ${k} | ${pattern} | ${before.toFixed(1)} -> ${after.toFixed(1)} (${target.toFixed(1)}) | ${got.shift.max.toFixed(1)} | ${status} | ${got.status}`);
        }
      }
    }
    lines.push("observer | cases | already clear | needed correction | separated by colour");
    for (const [k, r] of rate) lines.push(`${k} | ${r.cases} | ${r.clear} | ${r.need} | ${r.pass} (${r.need ? Math.round((100 * r.pass) / r.need) : 0}%)`);
    lines.push(`cases ${cases}; clear pairs worsened ${worsened}; not converged ${notConverged}`);
    process.stdout.write(lines.join("\n") + "\n");
    expect(cases).toBe(216);
    expect(worsened).toBe(0);
  }, 300_000);
});

describe("palette rules", () => {
  const protan: Observer = { kind: "protan", severity: 1 };
  const o = (id: string, rgb: P8, priority = 0.8, held = false, lamp = false) => ({ id, rgb: fromSrgb8(rgb), priority, held, lamp, area: 0.01 });

  it("clusters within 2 dE00, lamps and held colours apart, at most 60", () => {
    const got = buildPalette([o("a", [200, 40, 40], 0.9), o("b", [201, 41, 40], 0.2), o("c", [200, 40, 40], 0.5, true), o("d", [200, 40, 40], 0.5, false, true)]);
    expect(got.palette).toHaveLength(3);
    expect(got.palette[0].weight).toBe(0.9);
    const many = Array.from({ length: 300 }, (_, i) => o(`n${i}`, [(i * 37) % 256, (i * 91) % 256, (i * 53) % 256]));
    const big = buildPalette(many);
    expect(big.palette).toHaveLength(60);
    expect(big.dropped).toBeGreaterThan(0);
  });
  it("protects every clear pair of a crowded palette, and at object level", () => {
    const objects = Array.from({ length: 80 }, (_, i) => o(`n${i}`, [(i * 37) % 256, (i * 91) % 200 + 20, (i * 53) % 256], (i % 5) / 5 + 0.2, i % 7 === 0));
    for (const observer of OBSERVERS) {
      const got = correctObjects(objects, observer);
      expect(evaluatePairs(objects, got.colours, observer).worsened).toBe(0);
      for (const x of objects) {
        const shown = got.colours.get(x.id);
        if (x.held) expect(shown).toBeUndefined();
        if (shown) expect(deltaE(x.rgb, shown)).toBeLessThanOrEqual(MAX_SHIFT + 1e-3);
      }
    }
  }, 300_000);
  it("keeps a safety lamp in its hue family", () => {
    const lamps = [o("red", [230, 30, 20], 0.8, false, true), o("green", [20, 200, 90], 0.8, false, true)];
    for (const c of correctPalette(buildPalette(lamps).palette, protan).colours) {
      const hue = (x: Rgb) => { const [, a, b] = linearToOklab(x); return (Math.atan2(b, a) * 180) / Math.PI; };
      expect(Math.abs(hue(c.corrected) - hue(c.rgb))).toBeLessThanOrEqual(12.5);
    }
  });
  it("warm starts, and caps the change per update", () => {
    const pair = buildPalette([o("a", [200, 40, 40]), o("b", [40, 140, 40])]).palette;
    const first = correctPalette(pair, protan), again = correctPalette(pair, protan, previousOf(first));
    expect(again.warm).toBe(true);
    again.colours.forEach((c, i) => expect(deltaE(c.corrected, first.colours[i].corrected)).toBeLessThanOrEqual(UPDATE_CAP + 1e-6));
    const raised = correctPalette(pair.map((c) => ({ ...c, weight: 0.2 })), protan, previousOf(first));
    raised.colours.forEach((c, i) => expect(deltaE(c.corrected, first.colours[i].corrected)).toBeLessThanOrEqual(UPDATE_CAP + 1e-6));
  });
  it("ranks key pairs by the lower priority and never pads them", () => {
    const objects = [o("a", [200, 40, 40], 0.9), o("b", [40, 140, 40], 0.7), o("white", [235, 235, 235], 1)];
    const got = evaluatePairs(objects, new Map(), { kind: "deutan", severity: 1 });
    expect(got.key.length).toBeLessThanOrEqual(1);
    expect(got.key.every((k) => k.rank === 0.7 && k.outcome !== "colour")).toBe(true);
    expect(got.worsened).toBe(0);
  });
});
