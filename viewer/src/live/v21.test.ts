// docs/CORRECTION_V2_1.md: rendered-confusable pairs, capped continuation, hard-pair retry, cue noise.
import { describe, expect, it } from "vitest";
import { deltaE, deltaLab, fromSrgb8, linearToLab, machado, type Observer, type Rgb } from "./colour";
import { cuesFor } from "./cues";
import type { Row } from "./evaluateV2";
import { MARGIN, UPDATE_CAP, buildEntries, correctObjectsV2, needOf, previousOfV2, selectPairs, solvePalette, solveSequence,
  type ObjectV2 } from "./paletteCorrectorV2";

type P8 = [number, number, number];
const obj = (id: string, rgb: P8, role: string, x: number, priority = 0.6, state = "default"): ObjectV2 =>
  ({ id, rgb: fromSrgb8(rgb), priority, held: false, lamp: false, area: 0.01, role, state, box: { x, y: 0.5, w: 0.02, h: 0.02 } });
const KINDS: Observer[] = (["protan", "deutan", "tritan"] as const).map((kind) => ({ kind, severity: 1 }));
const PALETTE = [obj("a", [200, 40, 40], "hazard", 0.1), obj("b", [40, 140, 40], "wayfinding", 0.2), obj("c", [140, 85, 30], "agent", 0.3, 0.5),
  obj("d", [80, 115, 40], "interactive", 0.4, 0.4), obj("e", [225, 130, 160], "status_indicator", 0.5, 0.7), obj("f", [160, 160, 160], "agent", 0.6, 0.3)];

describe("v2.1 fix 1: rendered-confusable pairs", () => {
  const o: Observer = { kind: "protan", severity: 1 };
  const two = [obj("a", [30, 30, 200], "hazard", 0.1), obj("b", [230, 200, 40], "wayfinding", 0.2)];
  it("a pair clear in albedo but confusable as rendered is attempted, with its deficit", () => {
    const { entries } = buildEntries(two), sim = machado(o);
    const plain = selectPairs(entries, o, { aspect: 1 });
    expect(plain.clear.length).toBe(1);
    const dark = new Map<string, Rgb>([["a", fromSrgb8([60, 60, 60])], ["b", fromSrgb8([66, 66, 66])]]);
    const got = selectPairs(entries, o, { aspect: 1, rendered: dark });
    expect(got.clear.length).toBe(0);
    expect(got.key.length).toBe(1);
    const r = deltaLab(linearToLab(sim(dark.get("a")!)), linearToLab(sim(dark.get("b")!)));
    expect(got.key[0].deficit).toBeCloseTo(got.key[0].target - r, 6);
    expect(needOf(got.key[0])).toBeCloseTo(got.key[0].target + got.key[0].deficit + MARGIN, 9);
    // rendered clear too: stays already clear
    const ok = new Map<string, Rgb>([["a", fromSrgb8([20, 20, 20])], ["b", fromSrgb8([230, 230, 230])]]);
    expect(selectPairs(entries, o, { aspect: 1, rendered: ok }).clear.length).toBe(1);
  });
  it("the solve meets the raised requirement or reports it infeasible", () => {
    const { entries } = buildEntries(two), sel = selectPairs(entries, o, { aspect: 1, rendered: new Map([["a", fromSrgb8([60, 60, 60])], ["b", fromSrgb8([66, 66, 66])]]) });
    const solved = solvePalette(entries, sel, o);
    for (const p of solved.pairs) { if (p.met) expect(p.after).toBeGreaterThanOrEqual(needOf(p) - 1e-5); else expect(p.best).toBeLessThan(needOf(p)); }
  });
});

describe("v2.1 fix 2: update cap", () => {
  it("a cold solve and a capped sequential solve reach the same outcome, each update within the cap", () => {
    for (const o of KINDS) {
      const { entries } = buildEntries(PALETTE), sel = selectPairs(entries, o, null);
      const cold = solvePalette(entries, sel, o);
      let last = solvePalette(entries, sel, o), updates = 1;
      const shown = (s: typeof last) => s.entries.map((e) => e.corrected);
      // first update from the original colours, as the engine does (no previous: not capped), then capped continuation
      const identity = entries.map((e) => ({ original: e.rgb, corrected: e.rgb, lamp: e.lamp, meaning: `${e.role}|${e.state}` }));
      last = solvePalette(entries, sel, o, identity);
      while (last.status === "update cap" && updates < 80) {
        const prev = shown(last);
        last = solvePalette(entries, sel, o, previousOfV2(last));
        updates++;
        last.entries.forEach((e, i) => expect(deltaE(prev[i], e.corrected), o.kind).toBeLessThanOrEqual(UPDATE_CAP + 1e-3));
        if (JSON.stringify(shown(last)) === JSON.stringify(prev)) break;
      }
      expect(last.status, o.kind).not.toBe("update cap");
      expect(last.pairs.map((p) => p.met), o.kind).toEqual(cold.pairs.map((p) => p.met));
      expect(solveSequence(entries, sel, o).solved.pairs.map((p) => p.met), o.kind).toEqual(cold.pairs.map((p) => p.met));
    }
  }, 240_000);
});

describe("v2.1 fix 3: hard pair", () => {
  it("a hard object pair is kept at its palette-level difference or the correction moves elsewhere", () => {
    const o: Observer = { kind: "protan", severity: 1 }, sim = machado(o);
    const list = [...PALETTE.slice(0, 2), obj("g", [90, 110, 200], "interactive", 0.35, 0.4)];
    const base = correctObjectsV2(list, o, null);
    const need = 20;
    const hard = correctObjectsV2(list, o, null, [], new Set(), [{ a: "b", b: "g", need }]);
    const de = (c: ReturnType<typeof correctObjectsV2>) => deltaLab(linearToLab(sim(c.colours.get("b") ?? list[1].rgb)), linearToLab(sim(c.colours.get("g") ?? list[2].rgb)));
    expect(de(hard) >= need - 1e-5 || !hard.colours.has("b") && !hard.colours.has("g") || de(hard) >= de(base) - 1e-5).toBe(true);
  });
});

describe("v2.1 fix 4: cue noise", () => {
  const row = (a: string, b: string, category: Row["category"] = "unresolved"): Row => ({ a, b, names: ["RED", "GREEN"], lamp: false, category } as Row);
  it("decoration, path and neutral objects get no tag; a lamp pair always does", () => {
    const list = [obj("wall", [200, 40, 40], "structure_decor", 0.1), obj("road", [40, 140, 40], "surface_path", 0.2),
      obj("sign", [200, 40, 40], "wayfinding", 0.3), obj("car", [40, 140, 40], "agent", 0.4), obj("x", [10, 10, 10], "neutral", 0.5)];
    const got = cuesFor({ rows: [row("wall", "road"), row("sign", "car"), row("x", "car")] }, list);
    expect(got.map((c) => c.id).sort()).toEqual(["car", "sign"]);
    const lamps = [{ ...obj("l1", [230, 40, 40], "status_indicator", 0.1), lamp: true, state: "stop" }, { ...obj("l2", [30, 200, 90], "status_indicator", 0.2), lamp: true, state: "go" }];
    expect(cuesFor({ rows: [{ ...row("l1", "l2"), lamp: true }] }, lamps).length).toBe(2);
  });
});
