import { describe, expect, it } from "vitest";
import { cellText, certainty, cssColor, linearToSrgb, mapGrid, patchPx, sliderLabel, type MapCell } from "./calibLib";

describe("calibration helpers", () => {
  it("encodes linear RGB to sRGB (known points, clamped)", () => {
    expect(linearToSrgb(0)).toBe(0);
    expect(linearToSrgb(1)).toBeCloseTo(1, 6);
    expect(linearToSrgb(0.2140411)).toBeCloseTo(0.5, 3);
    expect(linearToSrgb(-1)).toBe(0);
    expect(cssColor([1, 0, 0])).toBe("rgb(255, 0, 0)");
    expect(cssColor([0.2140411, 2, -1])).toMatch(/^rgb\(12[78], 255, 0\)$/);
  });
  it("sizes patches and labels slider", () => {
    expect(patchPx(2)).toBe(80);
    expect(sliderLabel(0)).toBe("identical");
    expect(sliderLabel(1)).toBe("very different");
  });
  it("builds the map grid and text", () => {
    const cells: MapCell[] = ["protan", "lightness"].flatMap((axis) =>
      [0.4, 0.08].map((Y) => ({ axis, Y, delta50: axis === "protan" ? null : 0.1, lo: 0.05, hi: null, resolvable: 1 })));
    const g = mapGrid(cells);
    expect(g.levels).toEqual([0.08, 0.4]);
    expect(g.rows.map((r) => r.axis)).toEqual(["protan", "lightness"]);
    expect(g.rows[1].cells[0].Y).toBe(0.08);
    expect(cellText(cells[0])).toBe("not resolvable");
    expect(cellText(cells[2])).toBe("10% (5–∞)");
  });
  it("maps width to wording", () => {
    expect([certainty(0.2), certainty(0.3), certainty(0.9)]).toEqual(["high", "moderate", "low"]);
  });
});

import { caveats } from "./calibLib";
describe("caveats", () => {
  const base = { dominant: "deutan", params: {} as never };
  it("flags typical vision, protan/deutan ambiguity and strong-severity underestimate", () => {
    expect(caveats({ ...base, type_probs: { normal: 0.3, deutan: 0.6, protan: 0.1, tritan: 0 }, effective_severity: [0.05, 0.2, 0] }).length).toBe(1);
    expect(caveats({ ...base, type_probs: { normal: 0, deutan: 0.6, protan: 0.4, tritan: 0 }, effective_severity: [0.2, 0.5, 0] }).length).toBe(1);
    expect(caveats({ ...base, type_probs: { normal: 0, deutan: 0.95, protan: 0.05, tritan: 0 }, effective_severity: [0, 0.8, 0] }).length).toBe(1);
    expect(caveats({ ...base, type_probs: { normal: 0, deutan: 0.95, protan: 0.05, tritan: 0 }, effective_severity: [0, 0.5, 0] })).toEqual([]);
  });
});

import { refine } from "./calibLib";
describe("refine (inverse mapping, held-out checked)", () => {
  it("says no deficiency for a near-zero estimate with some normal probability", () => {
    expect(refine({ type_probs: { normal: 0.24, protan: 0.06, deutan: 0.1, tritan: 0.6 }, effective_severity: [0.06, 0.09, 0.21] }).noDeficiency).toBe(true);
  });
  it("raises a strong estimate and lists two close types", () => {
    const r = refine({ type_probs: { normal: 0, protan: 0.45, deutan: 0.5, tritan: 0.05 }, effective_severity: [0.5, 0.55, 0] });
    expect(r.noDeficiency).toBe(false); expect(r.severity).toBeCloseTo(0.114 + 1.038 * 0.55, 6); expect(r.types).toEqual(["deutan", "protan"]);
  });
});
