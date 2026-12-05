// Phase 2: Tier-1 protection, material level and rendered level reported separately.
import { describe, expect, it } from "vitest";
import { fromSrgb8, type Rgb } from "./colour";
import { correctObjectsEnhanced, coloursEnhanced, isTier1, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { auditTier1, lockTier1, type TierObject } from "./tier1";

const c = (a: number[]) => fromSrgb8(a);
const objs: TierObject[] = [{ id: "lamp", tier1: true, rgb: c([230, 40, 40]) }, { id: "sign", tier1: true, rgb: c([40, 140, 60]) },
  { id: "road", tier1: false, rgb: c([120, 120, 125]) }, { id: "twin", tier1: false, rgb: c([40, 140, 60]) }];
const px = (before: Rgb, after: Rgb, pixels = 400) => ({ before, after, pixels });

describe("auditTier1", () => {
  it("no override: exact, even if the rendered median moved (bleed is reported, not counted as a change)", () => {
    const r = new Map([["lamp", px(c([230, 40, 40]), c([200, 60, 60]))], ["road", px(c([120, 120, 125]), c([60, 60, 60]))]]);
    const a = auditTier1(objs, new Map(), r);
    expect(a.materialChanged).toEqual([]);
    expect(a.renderedChanged.map((x) => x.cause)).toEqual(["bleed"]);
    expect(a.exact).toBe(true);
  });
  it("a changed Tier-1 material is a violation at both levels", () => {
    const applied = new Map([["lamp", c([255, 20, 100])]]);
    const a = auditTier1(objs, applied, new Map([["lamp", px(c([230, 40, 40]), c([255, 20, 100]))]]));
    expect(a.materialChanged).toEqual(["lamp"]);
    expect(a.renderedChanged[0].cause).toBe("material");
    expect(a.exact).toBe(false);
  });
  it("a 1e-3 material change still counts (exact, not tolerant)", () => {
    const rgb = c([230, 40, 40]), moved: Rgb = [rgb[0] + 1e-3, rgb[1], rgb[2]];
    expect(auditTier1(objs, new Map([["lamp", moved]]), null).exact).toBe(false);
  });
  it("thin masks and colour twins of a moved non-Tier-1 object are labelled mask contamination", () => {
    const r = new Map([["lamp", px(c([230, 40, 40]), c([180, 80, 80]), 40)],
      ["sign", px(c([40, 140, 60]), c([90, 90, 150]))], ["twin", px(c([40, 140, 60]), c([90, 90, 150]))]]);
    const a = auditTier1(objs, new Map(), r);
    expect(a.renderedChanged.map((x) => x.cause).sort()).toEqual(["mask", "mask"]);
    expect(a.exact).toBe(true);
  });
});

describe("lockTier1", () => {
  const mk = (id: string, cls: string, role: string, srgb: [number, number, number], priority: number, i: number, extra: Partial<ObjectEnh> = {}): ObjectEnh =>
    ({ id, cls, role, rgb: fromSrgb8(srgb), priority, held: false, lamp: false, area: 0.01, state: "default", box: { x: 0.05 * i, y: 0.4, w: 0.04, h: 0.1 }, ...extra });
  const scene = (): ObjectEnh[] => [
    mk("ped", "person", "agent", [200, 40, 40], 0.9, 0), mk("car", "car", "agent", [125, 125, 40], 0.6, 1), mk("coat", "coat", "neutral", [60, 150, 60], 0.4, 2),
    mk("lampR", "traffic light", "status_indicator", [230, 40, 40], 1, 3, { lamp: true, state: "stop" }),
    mk("lampG", "traffic light", "status_indicator", [60, 180, 80], 1, 4, { lamp: true, state: "go" }),
    mk("sign", "sign", "wayfinding", [40, 140, 60], 0.8, 5),
  ];
  for (const kind of ["protan", "deutan", "tritan"] as const) for (const severity of [0.5, 0.7, 1]) {
    it(`${kind} ${severity}: every Tier-1 object is exactly unchanged after the lock, Tier 2 still moves where it did`, () => {
      const s = scene(), ob = { kind, severity }, corr = correctObjectsEnhanced(s, ob, { aspect: 1.5 });
      const raw = coloursEnhanced(s, corr, ob), tier = s.map((o) => ({ id: o.id, tier1: isTier1(o), rgb: o.rgb }));
      const unlocked = auditTier1(tier, raw, null).materialChanged.length;
      console.info(`TIER1 unlocked ${kind} ${severity}: ${unlocked} Tier-1 material changes`);
      const locked = lockTier1(raw, tier), a = auditTier1(tier, locked, null);
      expect(a.materialChanged).toEqual([]);
      expect(a.exact).toBe(true);
      for (const o of s.filter((x) => !isTier1(x))) expect(locked.get(o.id)).toEqual(raw.get(o.id));
    });
  }
});
