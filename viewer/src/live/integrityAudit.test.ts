// Phase 3F (code audit): the three-state integrity audit and its edge cases. Pure functions + one engine-level read-only check (SOFTWARE stand-in
// renderer). Nothing here is real-WebGL evidence. The "KNOWN LIMITATION" test records the CURRENT behaviour of the unchanged INTEGRITY_DE=6 point
// predictor on a physically plausible glossy / dark-albedo object; it is a characterisation, not an endorsement.
import { describe, expect, it } from "vitest";
import type { Rgb } from "./colour";
import { INTEGRITY_DE, INTEGRITY_MIN_PX, bracketAfter, integrityAudit, renderIntegrity } from "./b1Protection";
import { standIn } from "./standIn.testkit";

const orig: Rgb = [0.5, 0.2, 0.1], shownC: Rgb = [0.25, 0.4, 0.1], good: Rgb = [0.25, 0.4, 0.1];
const o = [{ id: "x", rgb: orig }], shown = new Map<string, Rgb>([["x", shownC]]);
const R = (after: Rgb, pixels = 300, before: Rgb = orig) => new Map([["x", { before, after, pixels }]]);
const verdict = (...a: Parameters<typeof integrityAudit>) => integrityAudit(...a)[0];

describe("integrity audit: three states, uncertain is never safe", () => {
  it("measured and matching = safe; measured and far = failure with the dE; thresholds unchanged", () => {
    expect(INTEGRITY_DE).toBe(6); expect(INTEGRITY_MIN_PX).toBe(150);
    expect(verdict(o, shown, R(good))).toMatchObject({ verdict: "safe" });
    const f = verdict(o, shown, R([0.05, 0.05, 0.6]));
    expect(f.verdict).toBe("failure"); expect(f.de!).toBeGreaterThan(INTEGRITY_DE);
  });
  it("every case the check cannot judge is `uncertain` with a reason, none is `safe`", () => {
    expect(verdict(o, shown, null)).toMatchObject({ verdict: "uncertain", reason: "no-readback" });
    expect(verdict(o, shown, new Map())).toMatchObject({ verdict: "uncertain", reason: "not-measured" });           // missing object id in the readback
    expect(verdict(o, shown, R(good, 0))).toMatchObject({ verdict: "uncertain", reason: "thin-mask" });              // empty mask
    expect(verdict(o, shown, R(good, INTEGRITY_MIN_PX - 1))).toMatchObject({ verdict: "uncertain", reason: "thin-mask" });
    expect(verdict(o, shown, R([0.05, 0.05, 0.6], INTEGRITY_MIN_PX - 1))).toMatchObject({ verdict: "uncertain" }); // a wrong colour on a thin mask is not judged either
    expect(verdict(o, shown, R(good), () => false)).toMatchObject({ verdict: "uncertain", reason: "ineligible-material" });
    expect(verdict(o, new Map([["x", orig]]), R(good))).toMatchObject({ verdict: "uncertain", reason: "unchanged" });
    expect(integrityAudit(o, new Map(), R(good))).toEqual([]);                                                       // not overridden: not this check's business
    for (const v of [null, new Map(), R(good, 0)]) expect(renderIntegrity(o, shown, v as never)).toEqual([]);     // uncertain raises no failure (and is not counted as verified)
  });
  it("non-finite measurements fail closed (before Phase 3F NaN > 6 was false: silently passed); a non-finite colour on a thin mask stays uncertain", () => {
    for (const bad of [[NaN, 0.2, 0.1], [0.2, Infinity, 0.1], [0.2, 0.2, -Infinity]] as Rgb[]) {
      expect(verdict(o, shown, R(bad))).toMatchObject({ verdict: "failure", reason: "non-finite" });
      expect(verdict(o, shown, R(good, 300, bad))).toMatchObject({ verdict: "failure", reason: "non-finite" });
      expect(renderIntegrity(o, shown, R(bad))).toHaveLength(1);
      expect(verdict(o, new Map([["x", bad]]), R(good))).toMatchObject({ verdict: "failure", reason: "non-finite" });
      expect(verdict(o, shown, R(bad, 10))).toMatchObject({ verdict: "uncertain", reason: "thin-mask" });
    }
    expect(verdict([{ id: "x", rgb: [NaN, 0, 0] as Rgb }], shown, R(good))).toMatchObject({ verdict: "failure", reason: "non-finite" });
  });
  it("same failures as before Phase 3F on finite data: matte (exact), shadowed (uniformly darker both draws), antialiasing-free interior", () => {
    const dark = (k: number): Rgb => orig.map((v) => v * k) as Rgb;                                   // shadow: the same fraction of light in both draws
    for (const k of [1, 0.5, 0.1]) expect(renderIntegrity(o, shown, R(predictedLike(dark(k), orig, shownC), 300, dark(k)))).toEqual([]);
  });
  it("Phase 3F: a glossy object with a very dark original channel is SAFE (the old point predictor called it a failure); a wrong colour still fails", () => {
    // rendered = albedo * D + S per channel, S = a fixed reflection that does not scale with albedo (dielectric specular / environment reflection)
    const a: Rgb = [0.8, 0.12, 0.01], a2: Rgb = [0.8, 0.12, 0.30], D = 1, S = 0.02;
    const draw = (alb: Rgb): Rgb => alb.map((v) => Math.min(1, v * D + S)) as Rgb;
    const obj = [{ id: "x", rgb: a }], sh = new Map<string, Rgb>([["x", a2]]);
    const out = integrityAudit(obj, sh, R(draw(a2), 500, draw(a)));
    expect(out[0].dePoint!).toBeGreaterThan(INTEGRITY_DE);                                            // the old decision would have been a false positive
    expect(out[0]).toMatchObject({ verdict: "safe", de: 0 });
    for (const S2 of [0, 0.02, 0.05, 0.15]) {                                                          // any reflection level, matte to glossy
      const dr = (alb: Rgb): Rgb => alb.map((v) => Math.min(1, v * 1.3 + S2)) as Rgb;
      expect(integrityAudit(obj, sh, R(dr(a2), 500, dr(a)))[0].verdict).toBe("safe");
    }
    expect(integrityAudit(obj, sh, R([0.05, 0.9, 0.05], 500, draw(a)))[0].verdict).toBe("failure");  // another object's colour
  });
  it("bracketAfter: in-bracket colours are unchanged, outside are clamped per channel; a channel the original lacks is bounded below only", () => {
    expect(bracketAfter([0.2, 0.2, 0.2], [0.1, 0.4, 0.2], [0.2, 0.2, 0.2], [0.3, 0.05, 0.2])).toEqual([0.3, 0.1, 0.2]);   // r = 2, 0.5, 1: [0.2,0.4] [0.1,0.2] [0.2,0.2]
    expect(bracketAfter([0.2, 0.2, 0.2], [0, 0.2, 0.2], [0.5, 0.2, 0.2], [0.1, 0.2, 0.2])[0]).toBe(0.2);                    // lacks the channel: >= before
    expect(bracketAfter([0.2, 0.2, 0.2], [0, 0.2, 0.2], [0.5, 0.2, 0.2], [0.9, 0.2, 0.2])[0]).toBe(0.9);                    // ... and no upper bound
  });
  it("characterisation: an override that was NOT applied (after == before) lies inside the bracket, so photometry alone does not flag it. Safe fallback: the object keeps its authored colour", () => {
    const v = verdict(o, shown, R(orig, 300, orig));
    expect(v.verdict).toBe("safe");
    expect(v.dePoint!).toBeGreaterThan(INTEGRITY_DE);                                                 // the old point predictor did flag it (shift larger than the threshold)
  });
});
function predictedLike(before: Rgb, original: Rgb, s: Rgb): Rgb { return before.map((b, i) => b * (s[i] / original[i])) as Rgb; }

describe("integrity audit: engine-level read-only record (software stand-in)", () => {
  it("B1 run: every overridden measured object has a verdict, none failed, and the record changes no decision", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    expect(await t.until(() => t.settled() && t.engine.b1?.pairsFrom === "ids")).toBe(true); await t.step(60);
    const v = t.engine.integrityVerdicts;
    expect(v.length).toBeGreaterThan(0);
    expect(v.every((x) => x.verdict !== "failure")).toBe(true);
    expect(v.filter((x) => x.verdict === "uncertain").every((x) => !!x.reason)).toBe(true);
    expect(v.some((x) => x.verdict === "safe")).toBe(true);
    expect(t.engine.protection).toMatchObject({ rejections: 0, phase: "none", violations: { integrity: 0 } });
    t.dispose();
  }, 600_000);
});
