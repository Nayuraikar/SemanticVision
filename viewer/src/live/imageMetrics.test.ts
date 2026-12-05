// Phase 3E: imageMetrics.ts against the scipy reference (eval_v2/image_parity.py -> fixtures/image/cases.json) and basic invariants.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gaussian, layeredContrast, ssim8, toSrgb8 } from "./imageMetrics";

const fx = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "image", "cases.json"), "utf8")) as {
  skimage_cross_checked: boolean; cases: { w: number; h: number; a: number[]; d: number[]; ssim: number; contrast: Record<string, number> }[] };

describe("image metrics: parity with the scipy reference", () => {
  fx.cases.forEach((c, k) => {
    it(`case ${k} (${c.w}x${c.h}): SSIM and layered local contrast agree to 1e-9`, () => {
      expect(Math.abs(ssim8(c.a, c.d, c.w, c.h) - c.ssim)).toBeLessThan(1e-9);
      const r = layeredContrast(c.a, c.d, c.w, c.h);
      for (const q of ["ldr_diff", "ratio", "reversal"] as const) expect(Math.abs(r[q] - c.contrast[q])).toBeLessThan(1e-9);
      r.bands.forEach((b) => { for (const q of ["ldr_diff", "ratio", "reversal"] as const) expect(Math.abs(b[q] - c.contrast[`${q}_s${b.sigma}`])).toBeLessThan(1e-9); });
    });
  });
  it("identical images: SSIM 1, ldr_diff 0, ratio 1, reversal 0; to8 matches the offline rounding", () => {
    const c = fx.cases[0];
    expect(ssim8(c.a, c.a, c.w, c.h)).toBeCloseTo(1, 12);
    const r = layeredContrast(c.a, c.a, c.w, c.h);
    expect(r.ldr_diff).toBe(0); expect(r.reversal).toBe(0); expect(r.ratio).toBeCloseTo(1, 9);   // the reference adds 1e-12 to the denominator
    expect([toSrgb8(0), toSrgb8(1), toSrgb8(0.5), toSrgb8(-1), toSrgb8(2)]).toEqual([0, 255, 188, 0, 255]);
  });
  it("gaussian filter keeps a constant image constant and conserves the mean (reflect boundary)", () => {
    const w = 20, h = 15, f = new Float64Array(w * h).fill(0.37), g = gaussian(f, w, h, 2);
    expect(Math.max(...g.map((v) => Math.abs(v - 0.37)))).toBeLessThan(1e-12);
  });
});
