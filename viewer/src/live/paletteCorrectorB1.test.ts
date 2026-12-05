// Phase 3: B1 port. (a) numerical parity with the offline reference (fixtures written by eval_v2/b1_parity.py from the UNMODIFIED methods/b1.py);
// (b) safety / validation / adapters. Tolerances: primitives 1e-9; solver output colours 1e-6 (linear sRGB, max abs per channel); objective 1e-6.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { machadoMatrix, type CvdKind } from "../cvd";
import { machado, type Rgb } from "./colour";
import {
  B1_PARAMS, candidatesB1, coloursB1, componentsB1, correctObjectsB1, de00B1, labB1, observerB1, oklabB1, oklabToLinB1, pairsFromBoxes, pairsFromIds,
  problemB1, repairOne, runB1, validateB1, type B1Object, type B1Params,
} from "./paletteCorrectorB1";
import type { ObjectEnh } from "./paletteCorrectorEnhanced";
import type { Naturalness } from "./paletteCorrectorEnhanced";

const DIR = path.join(__dirname, "fixtures", "b1");
const load = (f: string) => JSON.parse(readFileSync(path.join(DIR, f), "utf8"));
const maxAbs = (a: number[][], b: number[][]) => Math.max(0, ...a.flatMap((r, i) => r.map((v, j) => Math.abs(v - b[i][j]))));
interface Fixture {
  name: string; kind: CvdKind; severity: number; params: B1Params; objects: (B1Object & { cls: string; role: string; lamp: boolean })[]; pairs: [number, number][];
  machado: number[][];
  expected: { colours: number[][]; components: number[][]; kept_pairs: number[][]; typ: number[]; sim_before: number[]; target: number[]; conf: boolean[];
    candidates: Record<string, number[][]>; ok0: number[][]; objective: number; sim_after: number[]; resolved: number; confusable: number; unresolved: number[][];
    tier1_changed: number; violations: { tier1: number; nat: number; cap: number; nan: number; n_t2: number }; order_sensitive: boolean };
}
const index: string[] = load("index.json");

describe("B1 parity: colour primitives against colour-science (eval/colours.py)", () => {
  const p = load("primitives.json");
  it("CIEDE2000, Lab, Oklab and its inverse agree to 1e-9", () => {
    expect(maxAbs(p.a.map((a: number[], i: number) => [de00B1(a, p.b[i])]), p.de00.map((d: number) => [d]))).toBeLessThan(1e-9);
    expect(maxAbs(p.a.map(labB1), p.lab)).toBeLessThan(1e-9);
    expect(maxAbs(p.a.map(oklabB1), p.oklab)).toBeLessThan(1e-9);
    expect(maxAbs(p.oklab.map(oklabToLinB1), p.back)).toBeLessThan(1e-9);
  });
  it("constraints.repair_one agrees to 1e-9 (free, light and vegetation classes)", () => {
    const got = p.okc.map((c: number[], i: number) => repairOne(c, p.ok0[i], p.nat[i] as Naturalness));
    expect(maxAbs(got, p.repair)).toBeLessThan(1e-9);
  });
  it("the app's Machado matrices equal colour-science's matrix_cvd_Machado2009 (M1) at grid severities; off-grid colour-science extrapolates", () => {
    for (const [key, m] of Object.entries(p.machado as Record<string, number[][]>)) {
      const kind = key.replace(/[0-9.]+$/, "") as CvdKind, sev = Number(key.slice(kind.length));
      const mine = machadoMatrix(kind, sev), grid = Math.abs(sev * 10 - Math.round(sev * 10)) < 1e-9;
      // colour-science 0.4.7 takes the interval [a, b] with a = first tabulated severity >= s, so for 0.05 it extrapolates from [0.1, 0.2];
      // the app interpolates [0, 0.1]. Every evaluation severity (0.3, 0.5, 0.7, 1.0) is on the grid, where the two are identical
      if (grid) expect(maxAbs([mine], [m.flat()])).toBeLessThan(1e-9);
      else expect(maxAbs([mine], [m.flat()])).toBeGreaterThan(1e-4);
      if (sev > 0) {
        const a = machado({ kind, severity: sev }), b = observerB1({ kind, severity: sev });
        expect(maxAbs(p.a.slice(0, 50).map((c: number[]) => a(c)), p.a.slice(0, 50).map((c: number[]) => b(c)))).toBeLessThan(1e-9);
      }
    }
  });
});

describe("B1 parity: solver against the offline reference, fixture by fixture", () => {
  for (const f of index) {
    it(f, () => {
      const fx: Fixture = load(f), obs = { kind: fx.kind, severity: fx.severity }, e = fx.expected;
      const prob = problemB1(fx.objects, fx.pairs, obs);
      expect(prob.P).toEqual(e.kept_pairs);
      expect(maxAbs([prob.typ, prob.simA, prob.target], [e.typ, e.sim_before, e.target])).toBeLessThan(1e-9);
      expect(prob.conf).toEqual(e.conf);
      expect(maxAbs(prob.ok0, e.ok0)).toBeLessThan(1e-9);
      // same components; order is the port's (ascending), the reference's CPython order was recorded as not changing the output
      expect(componentsB1(prob).map((c) => c.join(",")).sort()).toEqual(e.components.map((c) => [...c].sort((a, b) => a - b).join(",")).sort());
      expect(e.order_sensitive).toBe(false);
      for (const [k, cand] of Object.entries(e.candidates)) expect(maxAbs(candidatesB1(prob, Number(k), fx.objects[Number(k)].nat, fx.params), cand)).toBeLessThan(1e-9);
      const run = runB1(fx.objects, fx.pairs, obs, fx.params), val = validateB1(fx.objects, run, obs, fx.params);
      const diff = maxAbs(run.colours, e.colours);
      expect(diff).toBeLessThan(1e-6);
      expect(Math.abs(val.objective - e.objective)).toBeLessThan(1e-6);
      expect(maxAbs([val.simAfter], [e.sim_after])).toBeLessThan(1e-6);
      expect(val.resolved).toBe(e.resolved);
      expect(val.confusable).toBe(e.confusable);
      expect(val.unresolved).toEqual(e.unresolved);
      expect(val.violations).toEqual(e.violations);
      expect(val.rejected).toEqual([]);
      const t1 = fx.objects.filter((o, k) => o.tier1 && run.colours[k].some((v, i) => v !== o.rgb[i])).length;
      expect(t1).toBe(e.tier1_changed);
      expect(t1).toBe(0);
    });
  }
});

// ---- Stage D / F: safety and behaviour ----
const s8 = (r: number, g: number, b: number): Rgb => [r, g, b].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as Rgb;
const ob = (id: string, rgb: Rgb, o: Partial<B1Object> = {}): B1Object => ({ id, rgb, tier1: false, nat: "free", ...o });
const all = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (__, j) => [i, i + j + 1] as [number, number])).flat();
const scene = () => [
  ob("car_red", s8(200, 60, 40)), ob("car_olive", s8(110, 120, 40)), ob("crate", s8(150, 90, 40)), ob("van", s8(120, 110, 50)),
  ob("sign_red", s8(214, 19, 13), { tier1: true }), ob("sign_green", s8(22, 163, 74), { tier1: true }), ob("lamp_amber", s8(232, 160, 16), { tier1: true }),
  ob("wall", s8(170, 70, 60), { nat: "light" }), ob("bush", s8(90, 140, 60), { nat: "veg" }),
];

describe("B1 safety and behaviour", () => {
  it("multiple confusable pairs, multiple Tier-1 objects: Tier 1 exact, every hard constraint holds, several pairs resolved", () => {
    for (const [kind, severity] of [["deutan", 1], ["protan", 1], ["tritan", 1], ["deutan", 0.5]] as const) {
      const objs = scene(), obs = { kind, severity }, run = runB1(objs, all(objs.length), obs), val = validateB1(objs, run, obs);
      objs.forEach((o, k) => { if (o.tier1) expect(val.colours[k]).toEqual(o.rgb); });
      expect(val.violations.tier1 + val.violations.cap + val.violations.nat + val.violations.nan).toBe(0);
      expect(val.rejected).toEqual([]);
      expect(val.confusable).toBeGreaterThan(1);
      expect(val.resolved).toBeGreaterThan(0);
      expect(val.resolved + val.unresolved.length).toBe(val.confusable);
    }
  });
  it("observer-specific: protan, deutan and tritan give different palettes; confusable sets follow the observer", () => {
    const objs = scene(), out = (["protan", "deutan", "tritan"] as const).map((kind) => runB1(objs, all(objs.length), { kind, severity: 1 }));
    expect(JSON.stringify(out[0].colours)).not.toBe(JSON.stringify(out[1].colours));
    expect(JSON.stringify(out[1].colours)).not.toBe(JSON.stringify(out[2].colours));
    expect(out.map((r) => r.problem.conf.join())).not.toEqual([out[0].problem.conf.join(), out[0].problem.conf.join(), out[0].problem.conf.join()]);
  });
  it("severity zero: nothing confusable, nothing moved", () => {
    const objs = scene(), run = runB1(objs, all(objs.length), { kind: "deutan", severity: 0 });
    expect(run.components).toEqual([]);
    expect(run.colours).toEqual(objs.map((o) => o.rgb));
  });
  it("hue boundaries: light class stays within 10 deg (minus margin), others within 90 deg, L within 0.25", () => {
    const objs = scene();
    for (const kind of ["protan", "deutan", "tritan"] as const) {
      const run = runB1(objs, all(objs.length), { kind, severity: 1 });
      objs.forEach((o, k) => {
        const a = oklabB1(o.rgb), d = oklabB1(run.colours[k]);
        const h = (v: number[]) => ((Math.atan2(v[2], v[1]) * 180) / Math.PI + 360) % 360, ap = Math.abs(h(a) - h(d)) % 360, dh = Math.min(ap, 360 - ap);
        expect(Math.abs(d[0] - a[0])).toBeLessThanOrEqual(0.25 + 1e-9);
        // constraints.violations thresholds: repair targets cap - 1 deg; gamut bisection may move the hue by a few 1e-5 deg
        if (Math.hypot(a[1], a[2]) >= 0.02 && Math.hypot(d[1], d[2]) >= 0.02) expect(dh).toBeLessThanOrEqual((o.nat === "light" ? 10 : 90) + 1e-3);
      });
    }
  });
  it("previously distinguishable pairs that B1 makes confusable are reported, not hidden (B1's constraints do not forbid them)", () => {
    const objs = scene(), obs = { kind: "deutan" as const, severity: 1 }, val = validateB1(objs, runB1(objs, all(objs.length), obs), obs);
    const p = problemB1(objs, all(objs.length), obs);
    for (const [i, j] of val.worsened) { const n = p.P.findIndex((q) => q[0] === i && q[1] === j); expect(p.simA[n]).toBeGreaterThanOrEqual(12); expect(val.simAfter[n]).toBeLessThan(12); }
  });
  it("unresolved pairs are reported when the solver keeps the originals (displacement cost far above any separation gain)", () => {
    const tight: B1Params = { ...B1_PARAMS, lam: 1e6 };
    const objs = [ob("a", s8(200, 60, 40)), ob("b", s8(110, 120, 40))], obs = { kind: "deutan" as const, severity: 1 };
    const val = validateB1(objs, runB1(objs, [[0, 1]], obs, tight), obs, tight);
    expect(val.confusable).toBe(1);
    expect(val.unresolved).toEqual([[0, 1]]);
  });
  it("invalid candidate palettes are rejected object by object: Tier-1 change, cap breach, naturalness breach, NaN, safety hue", () => {
    const objs = scene(), obs = { kind: "deutan" as const, severity: 1 }, run = runB1(objs, all(objs.length), obs);
    const bad = { ...run, colours: run.colours.map((c) => [...c] as Rgb) };
    bad.colours[4] = s8(214, 60, 13);                                  // Tier 1 moved
    bad.colours[0] = s8(40, 60, 220);                                  // red car to blue: hue > 90
    bad.colours[7] = s8(170, 120, 60);                                 // light-class wall: hue 10..90 deg away
    bad.colours[1] = [NaN, 0, 0];
    const val = validateB1(objs, bad, obs);
    expect(val.rejected.map((r) => [r.k, r.reason]).sort()).toEqual([[0, "cap"], [1, "nan"], [4, "tier1"], [7, "nat"]].sort());
    for (const k of [0, 1, 4, 7]) expect(val.colours[k]).toEqual(objs[k].rgb);
    // safety: a lamp marked movable (not the app's rule: there every lamp is Tier 1) may not leave the v2 hue lock
    const lampFree = scene(); lampFree[6] = { ...lampFree[6], tier1: false };
    const r2 = runB1(lampFree, all(lampFree.length), obs), b2 = { ...r2, colours: r2.colours.map((c) => [...c] as Rgb) };
    b2.colours[6] = s8(232, 60, 16);
    const v2 = validateB1(lampFree, b2, obs, B1_PARAMS, (k) => k === 6);
    expect(v2.rejected).toContainEqual({ k: 6, reason: "safety" });
    expect(v2.colours[6]).toEqual(lampFree[6].rgb);
  });
  it("deterministic: same input, same output", () => {
    const objs = scene(), obs = { kind: "protan" as const, severity: 0.7 };
    expect(runB1(objs, all(objs.length), obs).colours).toEqual(runB1(objs, all(objs.length), obs).colours);
  });
});

describe("B1 app adapters", () => {
  it("pairsFromIds = eval/objects.pairs_near: touching or eroded centroids within 0.25 x diagonal; < 30 eroded px invisible", () => {
    const W = 200, H = 100, ids = new Uint32Array(W * H);
    const rect = (id: number, x0: number, y0: number, w: number, h: number) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) ids[y * W + x] = id; };
    rect(1, 0, 0, 20, 20); rect(2, 20, 0, 20, 20); rect(3, 180, 80, 20, 20); rect(4, 100, 50, 4, 4);
    const r = pairsFromIds(ids, W, H, 4);
    expect(r.visible).toEqual([true, true, true, false]);
    expect(r.pairs).toEqual([[0, 1]]);             // 1-2 touch; 3 is far from both (> 0.25 x 223.6); 4 is too small
    expect(r.cnt[0]).toBe(19 * 19);                 // edge-padded erosion: the column next to object 2 and the row above empty pixels are lost
  });
  it("pairsFromBoxes: overlapping or near boxes pair, far boxes do not; missing boxes are invisible", () => {
    const r = pairsFromBoxes([{ x: 0, y: 0, w: 0.1, h: 0.1 }, { x: 0.1, y: 0, w: 0.1, h: 0.1 }, { x: 0.9, y: 0.9, w: 0.1, h: 0.1 }, undefined], 1.5);
    expect(r.pairs).toEqual([[0, 1]]);
    expect(r.visible).toEqual([true, true, true, false]);
  });
  const objsApp = (): ObjectEnh[] => [
    { id: "car_red", rgb: s8(200, 60, 40), priority: 5, held: false, lamp: false, area: 0.01, role: "agent", state: "default", cls: "car", box: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } },
    { id: "car_olive", rgb: s8(110, 120, 40), priority: 5, held: false, lamp: false, area: 0.01, role: "agent", state: "default", cls: "car", box: { x: 0.2, y: 0.1, w: 0.1, h: 0.1 } },
    { id: "lamp", rgb: s8(232, 160, 16), priority: 9, held: false, lamp: true, area: 0.001, role: "status_indicator", state: "amber", cls: "light", box: { x: 0.15, y: 0.3, w: 0.02, h: 0.02 } },
    { id: "exit", rgb: s8(22, 163, 74), priority: 9, held: false, lamp: false, area: 0.002, role: "wayfinding", state: "default", cls: "exit sign", box: { x: 0.3, y: 0.3, w: 0.05, h: 0.03 } },
    { id: "held_box", rgb: s8(150, 90, 40), priority: 1, held: true, lamp: false, area: 0.01, role: "decor", state: "default", cls: "crate", box: { x: 0.25, y: 0.25, w: 0.1, h: 0.1 } },
  ];
  it("correctObjectsB1: Tier 1 (lamp, wayfinding) and held objects never in the output; app Correction shape; one shot", () => {
    const c = correctObjectsB1(objsApp(), { kind: "deutan", severity: 1 }, { aspect: 1.5 });
    expect(c.b1!.pairsFrom).toBe("boxes");
    for (const id of ["lamp", "exit", "held_box"]) expect(c.colours.has(id)).toBe(false);
    expect(c.colours.size).toBeGreaterThan(0);
    expect(c.solved.status).toBe("converged");
    expect(c.b1!.rejected).toEqual([]);
    expect(c.entries.length).toBe(c.solved.entries.length);
    for (const [id] of c.colours) { const k = c.entries.findIndex((e) => e.members.some((m) => m.id === id)); expect(c.solved.entries[k].shift).toBeGreaterThan(0); }
  });
  it("correctObjectsB1 with an id buffer uses it (pairs_near rule); coloursB1 honours reverted entries", () => {
    const W = 120, H = 80, ids = new Uint32Array(W * H), names = ["car_red", "car_olive", "lamp", "exit", "held_box"];
    for (let y = 10; y < 40; y++) for (let x = 10; x < 40; x++) ids[y * W + x] = 1;
    for (let y = 10; y < 40; y++) for (let x = 40; x < 70; x++) ids[y * W + x] = 2;
    const objs = objsApp(), c = correctObjectsB1(objs, { kind: "deutan", severity: 1 }, { aspect: 1.5 }, { ids, width: W, height: H, names });
    expect(c.b1!.pairsFrom).toBe("ids");
    expect(c.b1!.components).toEqual([["car_red", "car_olive"]]);
    const all = coloursB1(objs, c), key = c.entries.find((e) => e.members.some((m) => m.id === "car_red"))!.key;
    expect(all.has("car_red")).toBe(true);
    expect(coloursB1(objs, c, new Set([key])).has("car_red")).toBe(false);
  });
});

// ---- Stage G evaluation code (b1Metrics.ts) against eval_v2/metrics2.py and the offline observers ----
import { kendallTauB, m2Vienot, m3Brettel, objectScores, triple, type M3Params } from "./b1Metrics";
describe("B1 evaluation metrics against the Python reference", () => {
  const p = load("primitives.json");
  it("M2 (Vienot) and M3 (Brettel, cone space) observers agree with eval_v2/observers2 to 1e-9", () => {
    for (const [k, ref] of Object.entries(p.obs23 as Record<string, number[][]>)) {
      const [m, rest] = k.split(":"), kind = rest.replace(/[0-9.]+$/, "") as CvdKind, severity = Number(rest.slice(kind.length));
      const f = m === "M2" ? m2Vienot({ kind, severity }) : m3Brettel({ kind, severity }, p.m3[kind] as M3Params);
      expect(maxAbs(p.a.slice(0, 60).map((c: number[]) => f(c)), ref)).toBeLessThan(1e-9);
    }
  });
  it("Kendall tau-b handles ties like scipy", () => {
    expect(kendallTauB([1, 2, 3, 4], [1, 2, 3, 4])).toBeCloseTo(1, 12);
    expect(kendallTauB([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1, 12);
    expect(kendallTauB([1, 1, 2, 3], [1, 2, 2, 3])).toBeCloseTo(0.8, 12);   // scipy.stats.kendalltau([1,1,2,3],[1,2,2,3]) = 0.8
  });
  for (const f of index) {
    it(`separability and relationship on ${f} equal metrics2.py`, () => {
      const fx: Fixture & { expected: { metrics: Record<string, number | null> } } = load(f), obs = { kind: fx.kind, severity: fx.severity };
      const run = runB1(fx.objects, fx.pairs, obs, fx.params);
      const s = objectScores(fx.objects, run.colours, fx.pairs, triple(obs, p.m3[fx.kind] as M3Params)), e = fx.expected.metrics;
      expect(s.n_pairs).toBe(e.n_pairs ?? 0);
      for (const k of ["R_M1", "R_M2", "R_M3", "R_all", "kendall_sub"] as const) {
        if (e[k] === undefined || e[k] === null) expect(s[k] === undefined || Number.isNaN(s[k])).toBe(true);
        else expect(Math.abs((s[k] as number) - (e[k] as number))).toBeLessThan(1e-9);
      }
    });
  }
});
