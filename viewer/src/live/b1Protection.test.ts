// Phase 3D: the B1 protection policy and the rejection path, at engine level (road stand-in, SOFTWARE stand-in renderer, paused traffic) plus pure
// tests of the policy functions. The renderer draws exactly what it is told, so these tests prove plumbing and policy, not real rendering.
import { describe, expect, it } from "vitest";
import type { Rgb } from "./colour";
import { objectScores } from "./b1Metrics";
import { INTEGRITY_DE, b1Violations, predictedAfter, renderIntegrity, tier1Violations } from "./b1Protection";
import { observerB1 } from "./paletteCorrectorB1";
import { isTier1, naturalnessOf, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { standIn } from "./standIn.testkit";
import type { Runner } from "./jobs";

const near = (a: readonly number[] | undefined, b: readonly number[], tol = 1e-6) => !!a && a.every((v, i) => Math.abs(v - b[i]) <= tol);

describe("B1 protection policy: pure functions", () => {
  const orig: Rgb = [0.5, 0.2, 0.1];
  it("predictedAfter scales the object's own before-colour by new/original (same lighting in both draws) and is exact without lighting", () => {
    expect(predictedAfter(orig, orig, [0.25, 0.4, 0.1])).toEqual([0.25, 0.4, 0.1]);
    const lit = predictedAfter([0.25, 0.1, 0.05], orig, [0.25, 0.4, 0.1]);                  // half the light
    expect(near(lit, [0.125, 0.2, 0.05])).toBe(true);
    expect(near(predictedAfter([0, 0.2, 0.1], [0, 0.2, 0.1], [0.1, 0.2, 0.1]), [0.1, 0.2, 0.1])).toBe(true);   // a channel the original lacks: additive
  });
  const rendered = (after: Rgb, pixels = 300) => new Map([["x", { before: orig, after, pixels }]]);
  it("renderIntegrity: a draw equal to the prediction passes; the colour of another object fails; thin masks and ineligible objects are not judged", () => {
    const o = [{ id: "x", rgb: orig }], shown = new Map<string, Rgb>([["x", [0.25, 0.4, 0.1]]]);
    expect(renderIntegrity(o, shown, rendered([0.25, 0.4, 0.1]))).toEqual([]);
    const bad = renderIntegrity(o, shown, rendered([0.05, 0.05, 0.6]));
    expect(bad).toHaveLength(1);
    expect(bad[0].de).toBeGreaterThan(INTEGRITY_DE);
    expect(renderIntegrity(o, shown, rendered([0.05, 0.05, 0.6], 10))).toEqual([]);            // thin mask: too noisy to judge
    expect(renderIntegrity(o, shown, rendered([0.05, 0.05, 0.6]), () => false)).toEqual([]);   // textured / vertex-coloured: prediction does not hold
    expect(renderIntegrity(o, new Map(), rendered([0.05, 0.05, 0.6]))).toEqual([]);            // not changed: nothing to predict
    expect(renderIntegrity(o, shown, null)).toEqual([]);                                       // no readback
  });
  it("only a Tier-1 object changed by its OWN material is a violation; rendered bleed / mask stay reports", () => {
    const audit = (cause: "material" | "bleed" | "mask", mat: string[] = []) => ({ materialChanged: mat, measured: 3, renderedChanged: [{ id: "t", de: 5, cause }], exact: false });
    expect(tier1Violations(audit("material"))).toEqual(["t"]);
    expect(tier1Violations(audit("bleed"))).toEqual([]);
    expect(tier1Violations(audit("mask"))).toEqual([]);
    expect(tier1Violations(audit("bleed", ["u"]))).toEqual(["u"]);
    expect(tier1Violations(null)).toEqual([]);
    expect([...b1Violations(audit("material"), [{ id: "t", de: 9 }, { id: "w", de: 9 }])]).toEqual([["t", "tier1"], ["w", "integrity"]]);   // Tier 1 wins for the same object
  });
});

/** two independent pairs, clear in the original, whose first member is recoloured; that member is drawn with the other's colour */
function pairDamage(t: Awaited<ReturnType<typeof standIn>>, n = 2) {
  const rows = t.state.report!.pairs!.rows.filter((q) => q.outcome === "clear" && t.state.overrides.has(q.a) && q.before >= 14), used = new Set<string>(), hit: [string, string][] = [];
  for (const q of rows) if (!used.has(q.a) && !used.has(q.b)) { hit.push([q.a, q.b]); used.add(q.a); used.add(q.b); }
  const pick = hit.slice(0, n);
  t.state.tamper = new Map(pick);
  return pick;
}
const settleB1 = async (t: Awaited<ReturnType<typeof standIn>>) => { expect(await t.until(() => t.settled() && t.engine.b1?.pairsFrom === "ids")).toBe(true); await t.step(60); };

describe("B1 protection policy: engine level", () => {
  it("B1 is not rolled back or rejected because pairs it does not optimise become less separated; hard constraints and Tier 1 hold on what is drawn", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    await settleB1(t);
    const r = t.state.report!, b1 = t.engine.b1!;
    // the never-worse rule WOULD flag pairs here (it did: the pre-fix evaluation rolled back 10 times and rejected the candidate)
    const flagged = r.pairs!.renderedWorst.length;
    console.info(`B1POLICY neverWorseWouldFlag=${flagged} rollbacks=${t.engine.rollbacks.length} protection=${JSON.stringify(t.engine.protection)}`);
    expect(flagged).toBeGreaterThan(0);
    expect(t.engine.rollbacks).toHaveLength(0);
    expect(t.engine.protection).toMatchObject({ rejections: 0, restored: 0, phase: "none", violations: { tier1: 0, integrity: 0, invalid: 0 } });
    expect(t.engine.rollbackHold).toBeNull();
    expect(r.error).not.toMatch(/rejected/i);
    expect([...t.state.overrides.keys()].sort()).toEqual([...b1.colours.keys()].sort());           // every B1 colour is drawn, nothing else
    for (const [id, c] of b1.colours) expect(near(t.state.overrides.get(id)?.albedo, c, 1e-5)).toBe(true);
    // B1's hard constraints on the colours actually shown (constraints.violations rules), Tier 1 exact at both levels
    const lc = t.engine.lastCheck!, objs = lc.objects as ObjectEnh[], sim = observerB1({ kind: "deutan", severity: 1 });
    const s = objectScores(objs.map((o) => ({ id: o.id, rgb: o.rgb, tier1: isTier1(o), nat: naturalnessOf(o) })), objs.map((o) => lc.shown.get(o.id) ?? o.rgb), [], [sim, sim, sim]);
    expect(s).toMatchObject({ viol_cap: 0, viol_nat: 0, viol_nan: 0, tier1_changed: 0 });
    expect(r.tier1!.materialChanged).toEqual([]);
    expect(r.tier1!.renderedChanged).toEqual([]);
    t.dispose();
  }, 600_000);

  it("a genuine Tier-1 violation (a corrected object becomes Tier 1) is restored at once, stays restored, and the other corrections stay", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    await settleB1(t);
    const b1 = t.engine.b1!, id = [...b1.colours.keys()].find((k) => t.sim.labels[k])!, solves = t.state.report!.reply!.n;
    const others = [...b1.colours.keys()].filter((k) => k !== id);
    t.sim.labels[id] = { ...t.sim.labels[id], noun: "fire extinguisher" };                           // Tier 1 by class from now on; its B1 colour is still on screen
    expect(await t.until(() => t.engine.protection.violations.tier1 > 0, 200)).toBe(true);
    console.info(`B1TIER1 id=${id} solvesBefore=${solves} solvesNow=${t.state.report!.reply!.n} protection=${JSON.stringify(t.engine.protection)}`);
    expect(t.engine.tier1!.materialChanged).toContain(id);                                           // the audit saw it
    await t.step(1);
    expect(t.state.overrides.has(id)).toBe(false);                                                   // restored on the next frame, no fade
    expect(t.engine.rollbackHold?.held.has(id)).toBe(true);
    expect(t.engine.rollbacks.length).toBeGreaterThan(0);
    await t.step(150);                                                                               // hold, probe, release (or a re-solve that now holds it)
    expect(t.state.overrides.has(id)).toBe(false);
    expect(t.engine.tier1!.materialChanged).toEqual([]);
    expect(t.engine.protection.rejections).toBe(0);
    const stillDrawn = others.filter((k) => t.state.overrides.has(k)).length;
    expect(stillDrawn).toBeGreaterThanOrEqual(others.length - 3);                                    // unrelated corrections are not destroyed (the object's entry-mates go with it)
    t.dispose();
  }, 600_000);

  it("a wrong draw (an overridden object shown with another object's colour) is rolled back from the next frame; once the draw is right the hold is verified and released", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    await settleB1(t);
    const before = new Set(t.state.overrides.keys()), hit = pairDamage(t, 2);
    expect(hit).toHaveLength(2);
    const victims = hit.map(([v]) => v);
    expect(await t.until(() => t.engine.protection.violations.integrity > 0, 200)).toBe(true);
    await t.step(1);
    for (const v of victims) expect(t.state.overrides.has(v)).toBe(false);                           // strict: the very next frame
    expect(t.engine.rollbacks.length).toBeGreaterThan(0);
    t.state.tamper = new Map();                                                                      // the renderer is fine again
    expect(await t.until(() => t.engine.rollbackHold === null, 300)).toBe(true);                     // hold -> probe -> verified
    await t.step(30);
    expect(t.engine.protection.rejections).toBe(0);
    const back = victims.filter((v) => t.state.overrides.has(v)).length;
    console.info(`B1INTEGRITY transient: victims=${victims.length} backAfterRelease=${back} drawn=${t.state.overrides.size}/${before.size} rollbacks=${t.engine.rollbacks.length}`);
    expect(back).toBe(victims.length);                                                                // released: B1's colours return
    expect(t.state.overrides.size).toBeGreaterThanOrEqual(before.size - 1);
    t.dispose();
  }, 600_000);

  it("a draw that stays wrong: the candidate is rejected, EVERY object of it goes back to its authored colour immediately, it cannot come back on a later solve, and no more rollbacks happen", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    await settleB1(t);
    const candidate = [...t.state.overrides.keys()], steps: { phase: string; overridden: Set<string>; rb: number; n: number }[] = [];
    const snap = () => steps.push({ phase: t.engine.protection.phase, overridden: new Set(t.state.overrides.keys()), rb: t.engine.rollbacks.length, n: t.state.report!.reply!.n });
    pairDamage(t, 2);
    for (let i = 0; i < 400 && t.engine.protection.phase !== "rejected"; i++) { await t.step(1); snap(); }
    expect(t.engine.protection.phase).toBe("rejected");
    await t.step(1); snap();
    const last = steps.at(-1)!;
    const stray = candidate.filter((id) => last.overridden.has(id));
    console.info(`B1REJECT candidate=${candidate.length} strayAfterRejection=${stray.length} protection=${JSON.stringify(t.engine.protection)} rollbacks=${t.engine.rollbacks.length}`);
    expect(stray).toEqual([]);                                                                       // no partially applied candidate stays
    expect(t.engine.protection.rejections).toBe(1);
    expect(t.engine.protection.restored).toBeGreaterThanOrEqual(candidate.length);
    expect(t.state.report!.error).toMatch(/rejected/i);
    const rb = t.engine.rollbacks.length;
    // a later solve under the same request (two objects of a key pair get the same meaning, so the pair set changes) cannot bring the rejected colours back
    const n0 = t.state.report!.reply!.n, kp = t.state.report!.pairs!.key[0];
    t.sim.labels[kp.a] = { ...t.sim.labels[kp.a], role: t.sim.labels[kp.b]?.role ?? "agent", state: t.sim.labels[kp.b]?.state };
    await t.step(150);
    expect(t.state.report!.reply!.n).toBeGreaterThan(n0);                                           // it did solve again
    for (const id of candidate) expect(t.state.overrides.has(id)).toBe(false);
    t.state.tamper = new Map();                                                                      // even with the renderer fine again
    await t.step(150);
    for (const id of candidate) expect(t.state.overrides.has(id)).toBe(false);
    expect(t.engine.rollbacks.length).toBe(rb);                                                      // bounded: nothing more is rolled back
    t.dispose();
  }, 900_000);

  it("invalid solver output never reaches a material: NaN, out-of-gamut and unknown-id colours are dropped and counted; valid ones stay", async () => {
    const wrap = (r: Runner): Runner => ({ dispose: () => r.dispose(), run: async (job) => {
      const out = await r.run(job);
      if (job.kind === "correct2" && "b1" in (out as object)) {
        const c = out as unknown as { colours: Map<string, Rgb>; b1?: { colours: Map<string, Rgb> } };
        const ids = [...c.colours.keys()];
        c.colours.set(ids[0], [NaN, 0.2, 0.2]); c.colours.set(ids[1], [1.5, 0.2, 0.2]); c.colours.set("ghost_object", [0.2, 0.2, 0.2]);
      }
      return out;
    } });
    const t = await standIn({ variant: "b1", freeze: true, wrapRunner: wrap });
    await settleB1(t);
    const ids = [...t.engine.b1!.colours.keys()];
    expect(t.engine.protection.violations.invalid).toBeGreaterThanOrEqual(3);
    for (const [id, o] of t.state.overrides) { expect(id).not.toBe("ghost_object"); expect((o.albedo ?? []).every((v) => Number.isFinite(v) && v >= -1e-6 && v <= 1 + 1e-6)).toBe(true); }
    expect(t.state.overrides.size).toBeGreaterThan(0);
    expect(ids.length).toBeGreaterThan(3);
    t.dispose();
  }, 600_000);

  it("Standard and Enhanced keep the never-worse rule: the same rendering damage rolls back, with no B1 guard involved", async () => {
    for (const variant of ["standard", "enhanced"] as const) {
      const t = await standIn({ variant, freeze: true });
      expect(await t.until(() => t.settled())).toBe(true);
      await t.step(60);
      const hit = pairDamage(t, 2);
      expect(hit.length).toBeGreaterThan(0);
      expect(await t.until(() => t.engine.rollbacks.length > 0, 300)).toBe(true);
      await t.step(1);
      for (const [v] of hit) expect(t.state.overrides.has(v)).toBe(false);
      console.info(`NEVERWORSE ${variant} rollbacks=${t.engine.rollbacks.length} worst=${t.state.report!.pairs!.renderedWorst.length} protection=${JSON.stringify(t.engine.protection)}`);
      expect(t.engine.protection.violations).toEqual({ tier1: 0, integrity: 0, invalid: 0 });         // the B1 guard never acted
      t.dispose();
    }
  }, 900_000);

  it("Standard -> B1 (rejected) -> Standard: no stale override and no protection state carried over", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    await settleB1(t);
    const candidate = new Map(t.engine.b1!.colours);
    pairDamage(t, 2);
    for (let i = 0; i < 400 && t.engine.protection.phase !== "rejected"; i++) await t.step(1);
    expect(t.engine.protection.phase).toBe("rejected");
    t.state.tamper = new Map();
    t.cfg.variant = "standard";
    expect(await t.until(() => t.settled() && t.engine.b1 === null && t.engine.protection.phase === "none", 500)).toBe(true);
    await t.step(60);
    expect(t.engine.protection).toMatchObject({ rejections: 0, restored: 0, phase: "none" });
    expect(t.engine.rollbackHold).toBeNull();
    const leftover = [...t.state.overrides].filter(([id, o]) => { const c = candidate.get(id); return !!c && near(o.albedo, c, 1e-6); });
    expect(leftover).toEqual([]);
    expect(t.state.report!.error).not.toMatch(/rejected/i);
    expect(t.state.overrides.size).toBeGreaterThan(0);                                                // Standard corrects again
    t.dispose();
  }, 900_000);
});
