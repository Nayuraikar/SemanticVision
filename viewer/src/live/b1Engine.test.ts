// Phase 3: B1 inside the real engine (road stand-in, headless). Renderer = the SOFTWARE stand-in of tier1Lock.test.ts: one flat unlit patch per
// object (before = authored colour, after = applied override). It checks plumbing (solve -> overrides -> scene objects -> readback -> audit,
// rollback/hold, variant switching), not real rendering: no lighting, shadows or bleed.
import { describe, expect, it } from "vitest";
import { standIn } from "./standIn.testkit";

const near = (a: readonly number[] | undefined, b: readonly number[], tol = 1e-6) => !!a && a.every((v, i) => Math.abs(v - b[i]) <= tol);

describe("B1 in the engine (software stand-in)", () => {
  it("the B1 palette is applied to the scene objects themselves; Tier 1 exact at material and rendered level; one shot", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    expect(await t.until(() => t.settled() && !!t.engine.b1 && t.engine.b1.pairsFrom === "ids")).toBe(true);
    await t.step(60);                                                   // the fade (0.3 s) and at least one more pair check (PAIR_S) after it
    const b1 = t.engine.b1!, r = t.state.report!;
    console.info(`B1ENGINE rollbacks=${t.engine.rollbacks.length} hold=${t.engine.rollbackHold?.phase ?? "none"} worstRendered=${r.pairs!.renderedWorst.length} err=${r.error} objects=${b1.ids.length} pairsFrom=${b1.pairsFrom} moved=${b1.colours.size} confusable=${b1.confusable} resolved=${b1.resolved} unresolved=${b1.unresolved.length} worsened=${b1.worsened.length} rejected=${b1.rejected.length} ms=${b1.ms.toFixed(1)} overrides=${t.state.overrides.size}`);
    expect(b1.colours.size).toBeGreaterThan(0);
    expect(r.reply!.status).toBe("converged");
    expect(r.tier1Lock).toBe(true);
    expect(r.tier1!.materialChanged).toEqual([]);
    expect(r.tier1!.renderedChanged).toEqual([]);
    // every override the scene draws is B1's colour for that object (non-lamp: albedo = palette colour), and every B1 colour reaches the scene
    let applied = 0;
    for (const [id, col] of b1.colours) {
      const ov = t.state.overrides.get(id);
      if (!ov) continue;
      expect(near(ov.albedo, col, 1e-5)).toBe(true);
      applied++;
    }
    for (const id of t.state.overrides.keys()) expect(b1.colours.has(id)).toBe(true);
    // B1 colours not drawn were taken back by the Phase 2 rendered protection (v2's never-worse floor, which B1's constraints do not include):
    // every one of them is in the rollback hold and shows its authored colour
    const missing = [...b1.colours.keys()].filter((id) => !t.state.overrides.has(id)), held = t.engine.rollbackHold?.held ?? new Map();
    console.info(`B1APPLIED solver=${b1.colours.size} drawn=${applied} takenBack=${missing.length} rollbacks=${t.engine.rollbacks.length}`);
    for (const id of missing) expect(held.has(id)).toBe(true);
    expect(applied + missing.length).toBe(b1.colours.size);
    expect(applied).toBeGreaterThan(0);
    t.dispose();
  }, 600_000);

  it("deterministic: two runs on the same paused scene give the same palette", async () => {
    const run = async () => { const t = await standIn({ variant: "b1", freeze: true }); await t.until(() => t.settled() && t.engine.b1?.pairsFrom === "ids"); const c = new Map(t.engine.b1!.colours); t.dispose(); return c; };
    const a = await run(), b = await run();
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [id, c] of a) expect(near(b.get(id), c, 1e-12)).toBe(true);
  }, 600_000);

  it("switching Standard -> B1 -> Standard: no stale overrides from the previous algorithm", async () => {
    const t = await standIn({ variant: "standard", freeze: true });
    expect(await t.until(() => t.settled())).toBe(true);
    await t.step(12);
    const std = new Map(t.state.overrides);
    expect(t.engine.b1).toBeNull();
    t.cfg.variant = "b1";
    expect(await t.until(() => t.settled() && t.engine.b1?.pairsFrom === "ids")).toBe(true);
    await t.step(12);
    const b1 = t.engine.b1!;
    for (const id of t.state.overrides.keys()) expect(b1.colours.has(id)).toBe(true);              // nothing of Standard's left
    for (const [id, c] of b1.colours) expect(near(t.state.overrides.get(id)?.albedo, c, 1e-5)).toBe(true);
    const b1Colours = new Map(b1.colours);
    t.cfg.variant = "standard";
    expect(await t.until(() => t.settled() && t.engine.b1 === null)).toBe(true);
    await t.step(12);
    const leftover = [...t.state.overrides].filter(([id, o]) => { const c = b1Colours.get(id); return !!c && near(o.albedo, c, 1e-6); });
    console.info(`B1SWITCH standard=${std.size} b1=${b1Colours.size} standardAgain=${t.state.overrides.size} leftoverB1=${leftover.length}`);
    expect(leftover).toEqual([]);
    expect(t.state.report!.tier1Lock).toBe(false);                     // Standard unchanged: no lock
    t.dispose();
  }, 900_000);

  it("severity 0: no B1 solve, nothing overridden", async () => {
    const t = await standIn({ variant: "b1", severity: 0, freeze: true });
    await t.step(80);
    expect(t.engine.b1).toBeNull();
    expect(t.state.overrides.size).toBe(0);
    t.dispose();
  }, 600_000);

  it("rendering damage under B1 (Phase 3D): the integrity guard rolls the damaged object back at once and holds it; the never-worse rule and its hard-pair re-solve are not involved", async () => {
    const t = await standIn({ variant: "b1", freeze: true });
    expect(await t.until(() => t.settled() && t.engine.b1?.pairsFrom === "ids")).toBe(true);
    await t.step(12);
    const r = t.state.report!, moved = t.engine.b1!.colours;
    const rows = r.pairs!.rows.filter((q) => q.outcome !== "unresolved" && moved.has(q.a) && !moved.has(q.b) && q.before >= 14);
    expect(rows.length).toBeGreaterThan(0);
    const victim = rows[0].a, other = rows[0].b;
    t.state.tamper = new Map([[victim, other]]);                        // the victim is drawn with the colour of the object it must stay apart from
    const before = t.engine.rollbacks.length;
    expect(await t.until(() => t.engine.rollbacks.length > before, 300)).toBe(true);
    await t.step(1);
    expect(t.state.overrides.has(victim)).toBe(false);                 // strict: the very next frame
    const hold = t.engine.rollbackHold;
    expect(hold).not.toBeNull();
    expect(hold!.held.has(victim)).toBe(true);
    expect(t.engine.protection.violations.integrity).toBeGreaterThan(0);
    expect(t.engine.rollbacks.every((q) => q.pair[0] === q.pair[1])).toBe(true);   // an object-level guard action, not a pair rollback of the never-worse rule
    // a change of phase (hold -> probe -> rejected) takes effect on the frame AFTER the readback that decided it, like every rollback: judge only frames that follow a frame already in the same phase
    let prev = t.engine.rollbackHold?.phase;
    for (let i = 0; i < 60; i++) {
      await t.step(1);
      const h = t.engine.rollbackHold, now = h?.phase;
      if (h && now === prev && now !== "probing" && h.held.has(victim)) expect(t.state.overrides.has(victim), `frame ${i} phase ${now}`).toBe(false);
      prev = now;
    }
    expect(t.engine.protection.phase).toBe("rejected");                  // the damage never went away: the candidate is refused whole
    expect(t.state.report!.retry.retried).toBe(0);
    console.info(`B1ROLLBACK rollbacks=${t.engine.rollbacks.length} phase=${t.engine.rollbackHold?.phase ?? "none"} error=${t.state.report!.error}`);
    t.dispose();
  }, 900_000);
});
