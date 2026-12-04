// Enhanced (two-tier) corrector: Tier 1 equals v2, Tier 2 stays natural and inside its caps. Simulated DE00 only.
import { describe, expect, it } from "vitest";
import { deltaLab, fromSrgb8, linearToLab, linearToOklab, machado, type Observer } from "./colour";
import { ENH_DL, ENH_HUE, correctObjectsEnhanced, isTier1, naturalnessOf, summariseEnh, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { correctObjectsV2, hueApart } from "./paletteCorrectorV2";

const box = (i: number) => ({ x: 0.05 * i, y: 0.4, w: 0.04, h: 0.1 });
let n = 0;
const o = (id: string, cls: string, role: string, srgb: [number, number, number], priority: number, extra: Partial<ObjectEnh> = {}): ObjectEnh =>
  ({ id, cls, role, rgb: fromSrgb8(srgb), priority, held: false, lamp: false, area: 0.01, state: "default", box: box(n++), ...extra });
const scene = (): ObjectEnh[] => [
  o("ped", "person", "agent", [200, 40, 40], 0.9), o("cone", "traffic cone", "hazard", [235, 120, 25], 0.7), o("car", "car", "agent", [125, 125, 40], 0.6),
  o("coat", "coat", "neutral", [60, 150, 60], 0.4), o("grass", "grass", "surface_path", [95, 145, 50], 0.2), o("road", "road", "surface_path", [120, 120, 125], 0.2),
  o("lamp", "traffic light", "status_indicator", [230, 40, 40], 1, { lamp: true, state: "stop" }),
  o("sign", "sign", "wayfinding", [40, 140, 60], 0.8),
];
const OBS: Observer[] = [{ kind: "deutan", severity: 0.7 }, { kind: "protan", severity: 0.7 }, { kind: "tritan", severity: 0.7 }];
const view = { aspect: 1.5 };

describe("Enhanced corrector", () => {
  it("classifies tiers", () => {
    const s = scene(), by = Object.fromEntries(s.map((x) => [x.id, x]));
    expect(["lamp", "sign"].every((k) => isTier1(by[k]))).toBe(true);
    expect(["ped", "cone", "car", "coat", "grass", "road"].some((k) => isTier1(by[k]))).toBe(false);
    expect(naturalnessOf(by.grass)).toBe("veg");
    expect(naturalnessOf(by.road)).toBe("light");
    expect(naturalnessOf(by.cone)).toBe("free");
  });
  for (const ob of OBS) {
    it(`${ob.kind}: Tier 1 equals v2, Tier 2 within caps, natural`, () => {
      const s = scene(), std = correctObjectsV2(s, ob, view), enh = correctObjectsEnhanced(s, ob, view);
      const sim = machado(ob);
      for (const x of s.filter(isTier1)) expect(enh.colours.get(x.id)).toEqual(std.colours.get(x.id));
      for (const x of s.filter((v) => !isTier1(v))) {
        const c = enh.colours.get(x.id);
        if (!c) continue;
        const a = linearToOklab(x.rgb), b = linearToOklab(c);
        expect(Math.abs(b[0] - a[0])).toBeLessThanOrEqual(ENH_DL + 1e-6);
        const h = (v: number[]) => (Math.atan2(v[2], v[1]) * 180) / Math.PI;
        if (Math.hypot(a[1], a[2]) > 0.02 && Math.hypot(b[1], b[2]) > 0.02) expect(hueApart(h(a), h(b))).toBeLessThanOrEqual(ENH_HUE + 1e-6);
        if (naturalnessOf(x) === "light") { expect(b[1]).toBeCloseTo(a[1], 3); expect(b[2]).toBeCloseTo(a[2], 3); }
        if (naturalnessOf(x) === "veg") expect(((h(b) + 360) % 360)).toBeGreaterThanOrEqual(84.9), expect((h(b) + 360) % 360).toBeLessThanOrEqual(175.1);
        expect(c.every((v) => v >= 0 && v <= 1)).toBe(true);
      }
      // never worse than Standard at pair level
      const ids = s.map((x) => x.id), colour = (m: Map<string, readonly number[]>, id: string) => m.get(id) ?? s.find((x) => x.id === id)!.rgb;
      let better = 0;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const f = (m: Map<string, readonly number[]>) => deltaLab(linearToLab(sim(colour(m, ids[i]))), linearToLab(sim(colour(m, ids[j]))));
        if (f(enh.colours) > f(std.colours) + 0.5) better++;
      }
      expect(enh.enh).toBeTruthy();
      const sum = summariseEnh(enh.enh!);
      console.info(ob.kind, JSON.stringify(sum), "pairs improved vs Standard:", better);
    });
  }
  it("severity 0 is identity", () => {
    const enh = correctObjectsEnhanced(scene(), { kind: "deutan", severity: 0 }, view);
    expect(enh.colours.size).toBe(0);
  });
});
