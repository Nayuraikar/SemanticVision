// Phase 1 regressions (docs/AUDIT_PHASE0.md): multi-pair rollback, hue lock after 8-bit storage, dim amber lamps, default variant.
import { describe, expect, it } from "vitest";
import { fromSrgb8, gamutRgb, linearToOklab, srgbDecode, srgbEncode, type Rgb } from "./colour";
import { colourName } from "./colourName";
import { HUE_LIMIT, HUE_TOLERANCE, buildEntries, huePermitted, hueApart, isSafetyColour, planRollback, quantised, selectPairs, solvePalette, type ObjectV2 } from "./paletteCorrectorV2";
import { DEFAULT_PREFS } from "../ui/prefs";

const obj = (id: string, srgb: number[], o: Partial<ObjectV2> = {}): ObjectV2 =>
  ({ id, rgb: fromSrgb8(srgb), priority: 5, held: false, lamp: false, area: 0.01, role: "sign", state: "on", ...o });
const hueOf = (rgb: Rgb) => (Math.atan2(linearToOklab(rgb)[2], linearToOklab(rgb)[1]) * 180) / Math.PI;

describe("bug 3: lamp colour classes", () => {
  const lamp = (c: number[]) => ({ lamp: true, rgb: fromSrgb8(c) });
  it("bright amber, orange, yellow, red lamps are safety colours", () => {
    expect(colourName(fromSrgb8([255, 176, 0]))).toBe("AMBER");
    for (const c of [[255, 176, 0], [255, 120, 0], [255, 230, 0], [255, 40, 40]]) expect(isSafetyColour(lamp(c))).toBe(true);
  });
  it("a dim amber lamp is named BROWN but still hue-locked", () => {
    const dim = [120, 80, 0];
    expect(colourName(fromSrgb8(dim))).toBe("BROWN");
    expect(isSafetyColour(lamp(dim))).toBe(true);
  });
  it("brown decor (not a lamp) is not locked", () => {
    expect(isSafetyColour({ lamp: false, rgb: fromSrgb8([120, 80, 0]) })).toBe(false);
    expect(isSafetyColour({ lamp: false, rgb: fromSrgb8([255, 176, 0]) })).toBe(false);
  });
});

describe("bug 2: hue lock holds on the stored (8-bit) colour", () => {
  it("quantised() round-trips to 8-bit sRGB", () => {
    const q = quantised([0.2, 0.01, 0.5] as Rgb);
    q.forEach((v) => expect(srgbEncode(v) * 255).toBeCloseTo(Math.round(srgbEncode(v) * 255), 6));
    expect(srgbDecode(srgbEncode(0.3))).toBeCloseTo(0.3, 6);
  });
  it("boundary: huePermitted equals the 8-bit hue test either side of the 15.5 deg window", () => {
    const o0 = linearToOklab(fromSrgb8([255, 53, 52])), h0 = (Math.atan2(o0[2], o0[1]) * 180) / Math.PI, c0 = Math.hypot(o0[1], o0[2]);
    let inside = 0, outside = 0;
    for (let d = 14; d <= 17; d += 0.05) {
      const r = (h0 - d) * Math.PI / 180, rgb = gamutRgb([o0[0], c0 * Math.cos(r), c0 * Math.sin(r)]);
      const stored = hueApart(hueOf(quantised(rgb)), h0), ok = huePermitted(h0, rgb);
      expect(ok).toBe(stored <= HUE_LIMIT + HUE_TOLERANCE);
      ok ? inside++ : outside++;
    }
    expect(inside).toBeGreaterThan(0); expect(outside).toBeGreaterThan(0);
  });
  it("every solved red lamp stays within the window after quantisation, for all observers", () => {
    const window = HUE_LIMIT + HUE_TOLERANCE;
    for (const kind of ["protan", "deutan", "tritan"] as const) for (const severity of [0.5, 0.7, 1]) {
      const objects = [obj("red", [255, 53, 52], { lamp: true, role: "signal", state: "stop" }), obj("green", [30, 200, 60], { lamp: true, role: "signal", state: "go" }),
        obj("amber", [120, 80, 0], { lamp: true, role: "signal", state: "warn" }), obj("sign", [255, 120, 0])];
      const { entries } = buildEntries(objects), observer = { kind, severity };
      const solved = solvePalette(entries, selectPairs(entries, observer, null), observer);
      solved.entries.forEach((e, i) => {
        if (!isSafetyColour(e)) return;
        expect(hueApart(hueOf(quantised(e.corrected)), hueOf(entries[i].rgb))).toBeLessThanOrEqual(window + 1e-9);
      });
    }
  });
});

describe("bug 1: rollback restores the entry of each damaged member (planRollback)", () => {
  // six objects, six entries (distinct role|state); shifts chosen so that the LARGER-shift member is not the damaged one
  const ids = ["a", "b", "c", "d", "e", "f"];
  const objects = ids.map((id) => obj(id, [200, 100, 50], { role: id, state: id }));
  const entries = buildEntries(objects).entries;
  const key = (id: string) => entries.findIndex((e) => e.members.some((m) => m.id === id));
  const shifts = (v: Record<string, number>) => entries.map((e) => ({ shift: v[e.members[0].id] ?? 0 }));
  const keys = (take: number[]) => take.map((k) => entries[k].members.map((m) => m.id).join("+")).sort();
  const none = new Set<string>();
  it("two independent pairs, the larger-shift member is NOT the damaged one: the damaged members' entries are taken back", () => {
    const s = shifts({ a: 10, b: 2, c: 1, d: 9 });
    const plan = planRollback([["a", "b"], ["c", "d"]], objects, entries, s, none, (id) => id === "b" || id === "c");
    expect(keys(plan.take)).toEqual(["b", "c"]);
    expect(plan.stage).toBe("damaged");
  });
  it("damaged members sharing one correction entry: that entry once", () => {
    const twin = [obj("p", [200, 100, 50], { role: "r", state: "s" }), obj("q", [200, 100, 50], { role: "r", state: "s" }), obj("x", [10, 10, 200], { role: "x", state: "x" }), obj("y", [10, 200, 10], { role: "y", state: "y" })];
    const en = buildEntries(twin).entries, sh = en.map(() => ({ shift: 5 }));
    expect(en.find((e) => e.members.length === 2)).toBeDefined();
    const plan = planRollback([["p", "x"], ["q", "y"]], twin, en, sh, none, (id) => id === "p" || id === "q");
    expect(plan.take.length).toBe(1);
    expect(en[plan.take[0]].members.map((m) => m.id).sort()).toEqual(["p", "q"]);
  });
  it("one entry affecting several pairs: reverted once", () => {
    const plan = planRollback([["a", "b"], ["a", "c"], ["a", "d"]], objects, entries, shifts({ a: 4, b: 9, c: 9, d: 9 }), none, (id) => id === "a");
    expect(keys(plan.take)).toEqual(["a"]);
  });
  it("no worsened pair: nothing taken back, no state", () => {
    const plan = planRollback([], objects, entries, shifts({ a: 5, b: 5 }), none, () => true);
    expect(plan).toEqual({ take: [], state: null, stage: "none", unrepaired: [] });
  });
  it("an entry already reverted is not responsible again; unshifted entries are never taken back", () => {
    expect(planRollback([["a", "b"]], objects, entries, shifts({ a: 5, b: 5 }), new Set(entries.map((e) => e.key)), () => true).take).toEqual([]);
    expect(planRollback([["a", "b"]], objects, entries, shifts({}), none, () => true).take).toEqual([]);
  });
  it("no member can be told apart as damaged: both members' entries (conservative)", () => {
    expect(keys(planRollback([["a", "b"]], objects, entries, shifts({ a: 1, b: 1 }), none, () => false).take)).toEqual(["a", "b"]);
  });
  it("a rollback that leaves a violation escalates: damaged -> both members -> reject the whole candidate; never accepted silently", () => {
    const s = shifts({ a: 10, b: 2, c: 3, d: 1, e: 4 });
    const first = planRollback([["a", "b"], ["c", "d"]], objects, entries, s, none, (id) => id === "b" || id === "c");
    expect(first.stage).toBe("damaged");
    const reverted1 = new Set(first.take.map((k) => entries[k].key));
    // next evaluation: pair (a,b) is still worsened (the damaged member was b, but a drags it); (c,d) is repaired
    const second = planRollback([["a", "b"]], objects, entries, s, reverted1, (id) => id === "b", first.state);
    expect(second.stage).toBe("members");
    expect(keys(second.take)).toEqual(["a"]);   // b is already reverted: only a's entry is left to take back
    const reverted2 = new Set([...reverted1, ...second.take.map((k) => entries[k].key)]);
    // still worsened after both members were taken back: reject the candidate (every recoloured entry not yet reverted)
    const third = planRollback([["a", "b"]], objects, entries, s, reverted2, () => true, second.state);
    expect(third.stage).toBe("reject");
    expect(keys(third.take)).toEqual(["d", "e"]);
    // with every entry reverted and the pair still worsened: reported as unrepaired
    const all = new Set(entries.map((e) => e.key));
    const last = planRollback([["a", "b"]], objects, entries, s, all, () => true, third.state ?? second.state);
    expect(last.take).toEqual([]);
    expect(last.unrepaired).toEqual([["a", "b"]]);
  });
  it("a verified pair that is repaired clears the state", () => {
    const s = shifts({ a: 5, b: 5 });
    const first = planRollback([["a", "b"]], objects, entries, s, none, (id) => id === "b");
    expect(planRollback([], objects, entries, s, new Set(), () => true, first.state).state).toBeNull();
  });
});

describe("bug 4: default variant", () => {
  it("is Standard v2", () => { expect(DEFAULT_PREFS.correctionVariant).toBe("standard"); expect(DEFAULT_PREFS.correctionPath).toBe("v2"); });
});
