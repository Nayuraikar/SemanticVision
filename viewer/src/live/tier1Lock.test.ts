// Phase 2 engine-level tests of the experimental Tier-1 lock (docs/AUDIT_PHASE0.md): road stand-in, headless.
// The renderer is a SOFTWARE stand-in: one flat patch per object, before = authored colour, after = the colour the engine applied
// (emissive where the object emits, else albedo; unlit). It exercises the engine's readback -> audit plumbing; it has no lighting, shadows or bleed.
// SV_COMPARE=<dir> additionally runs the locked / unlocked / Standard comparison and writes CSVs there.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildCvdUniforms } from "../cvd";
import { freeExplore } from "../library/common";
import { manifestById } from "../library";
import { buildTrafficScene } from "../library/traffic";
import { deltaLab, linearToLab, machado, type Rgb } from "./colour";
import { createEngine, type Report, type Settings } from "./engine";
import { directRunner } from "./jobs";
import { Simulation } from "./simulation";
import type { CorrectionVariant } from "./paletteCorrectorEnhanced";

type Kind = "protan" | "deutan" | "tritan";
interface Ov { id: string; albedo?: number[]; emissive?: number[] | null }
const W = 1602, H = 506, PATCH = 20;

type Engine = ReturnType<typeof createEngine>;
/** `watch`: called every frame once the damage is in; true stops the run. `transient`: the damage disappears at the first rollback */
interface RunOpts { watch?: (t: { engine: Engine; overrides: ReadonlyMap<string, Ov>; report: Report; i: number }) => boolean | void; transient?: boolean }
async function run(kind: Kind, severity: number, variant: CorrectionVariant, lock: boolean, damage?: (r: { report: Report; overrides: ReadonlyMap<string, Ov>; freeze(): void }) => Map<string, string>, frames = 500, tail = 3, opts: RunOpts = {}) {
  let tamper: ReadonlyMap<string, string> = new Map(), damaged = false, after = 0;
  const scene = await buildTrafficScene();
  scene.library = { id: "road", standIn: true };
  const sim = new Simulation(scene, scene.labels, manifestById("road"));
  const ids = [...sim.scene.meshes.keys()];
  const original = new Map<string, Rgb>(ids.map((id) => { const m = sim.scene.meshes.get(id)!.material as { color?: { toArray(): number[] }; emissive?: { toArray(): number[] }; emissiveIntensity?: number };
    const a = m.color?.toArray() ?? [0, 0, 0], e = m.emissive?.toArray() ?? [0, 0, 0], k = 1; return [id, (Math.max(...e) > 1e-6 ? e.slice(0, 3) : a.slice(0, 3)).map((v) => v * (Math.max(...e) > 1e-6 ? k : 1)) as Rgb]; }));
  let latest: Report | null = null, overrides = new Map<string, Ov>();
  const renderer = {
    setOverrides: (_s: unknown, ov: { palette_overrides?: Ov[] }) => { overrides = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p])); },
    render: () => {},
    readLevels: (_r: unknown, _c: unknown, meshes: { userData: { sv?: { id: string } } }[]) => {
      const cols = Math.floor(W / PATCH), n = meshes.length, w = W, h = Math.ceil(n / cols) * PATCH + 2 * PATCH;
      const idsImg = new Uint32Array(w * h), before = new Float32Array(4 * w * h), after = new Float32Array(4 * w * h);
      meshes.forEach((m, k) => {
        const id = m.userData.sv!.id, o = overrides.get(id), b = original.get(id) ?? ([0.2, 0.2, 0.2] as Rgb);
        const shade = (q: Ov): Rgb => ((q.emissive && Math.max(...q.emissive) > 1e-6 ? q.emissive : q.albedo ?? [0, 0, 0]).slice(0, 3) as Rgb);
        let a: Rgb = o ? shade(o) : b;
        const copy = tamper.get(id);
        if (copy && o) a = original.get(copy) ?? b; // the damage: a recoloured object is drawn with the colour of the object it must stay apart from
        const x0 = (k % cols) * PATCH, y0 = Math.floor(k / cols) * PATCH + PATCH;
        for (let y = y0; y < y0 + PATCH; y++) for (let x = x0; x < x0 + PATCH; x++) {
          const at = y * w + x; idsImg[at] = k + 1;
          for (let c = 0; c < 3; c++) { before[4 * at + c] = b[c]; after[4 * at + c] = a[c]; }
        }
      });
      return { ids: idsImg, width: w, height: h, before, after };
    },
  };
  const model = { model: "machado", kind, severity } as const;
  const settings = (): Settings => ({ step: "experience", activity: freeExplore(), observerId: "t", uniforms: buildCvdUniforms(model), correct: "whole", path: "v2",
    variant, lockTier1: lock, observer: { kind, severity }, strength: 1, held: false, view: "three", split: 0.5, only: null, colourOf: () => "#777" });
  const engine = createEngine(sim, renderer as never, settings, (r) => { latest = r; }, directRunner());
  let frame = engine.frame(0.05, W, H);
  for (let i = 0; i < frames; i++) {
    frame = engine.frame(0.05, W, H);
    await new Promise((r) => setTimeout(r, 0));
    const r = latest as Report | null;
    const settledNow = !!r && !r.busy && !!r.reply && !!r.pairs && !!r.tier1 && i > 40;
    if (damage && !damaged && settledNow) { tamper = damage({ report: r!, overrides, freeze: () => { (sim.scene.driver as { update: (n: unknown) => void } | undefined) && ((sim.scene.driver as { update: (n: unknown) => void }).update = () => {}); } }); damaged = true; continue; }
    if (damaged && opts.transient && engine.rollbacks.length) tamper = new Map();
    if (damaged && opts.watch) { if (opts.watch({ engine, overrides, report: r!, i })) break; continue; }
    if (damaged ? engine.rollbacks.length >= 2 : settledNow) { if (damaged && ++after < tail) continue; break; }
  }
  const out = { frozen: damage !== undefined, rollbackList: [...engine.rollbacks], report: latest as unknown as Report, frame, overrides, original, measured: engine.measuredColours, rollbacks: engine.rollbacks.length };
  engine.dispose(); sim.dispose();
  return out;
}

/** the damage used by the rollback tests: two disjoint pairs, clear in the original, whose first member is recoloured by the solve;
 *  that member is then drawn with the colour of the other (the engine judges the rendered colour of recoloured objects only) */
const damage2 = (got: (hit: [string, string][]) => void) => ({ report, overrides, freeze }: { report: Report; overrides: ReadonlyMap<string, Ov>; freeze(): void }) => {
  // a paused view, as in the earlier validations: with moving traffic the engine re-solves every 1.5 s, never settles, and protect() is not reached
  freeze();
  const rows = report.pairs!.rows.filter((q) => q.outcome === "clear" && overrides.has(q.a) && q.before >= 14);
  const used = new Set<string>();
  let hit: [string, string][] = [];
  for (const q of rows) if (!used.has(q.a) && !used.has(q.b)) { hit.push([q.a, q.b]); used.add(q.a); used.add(q.b); }
  hit = hit.slice(0, 2);
  got(hit);
  return new Map(hit.map(([a, b]) => [a, b] as [string, string]));
};

describe("rollback, engine level", () => {
  it("one update damages two independent pairs: the real engine rolls both back and the picture heals", async () => {
    let hit: [string, string][] = [];
    const r = await run("deutan", 1, "standard", false, damage2((h) => { hit = h; }), 200);
    expect(hit.length).toBe(2);
    const keys = r.rollbackList.map((x) => x.reverted);
    console.info(`ROLLBACK damaged=${JSON.stringify(hit)} reverted=${JSON.stringify(keys)} worsenedPairsJudged=${r.report.pairs?.renderedWorst.length}`);
    // one protect call answers every damaged member of every worsened pair (the two designed damages also worsen other pairs):
    // at least the two independent damages, each entry once, and far fewer entries than worsened pairs
    expect(keys.length).toBeGreaterThanOrEqual(2);
    expect(new Set(keys).size).toBe(keys.length);
    // far fewer rollbacks than worsened pairs: pairs that share an offending entry are answered by one revert
    expect(r.report.pairs!.renderedWorst.length).toBeGreaterThan(keys.length);
    // right after the rollback neither damaged object is still recoloured in what the scene shows
    for (const [victim] of hit) expect(r.overrides.has(victim)).toBe(false);
  }, 1_500_000);
  it("final state: after the rollback is verified and the scene settles, no damaged pair is worsened and no victim is recoloured", async () => {
    let hit: [string, string][] = [];
    const r = await run("deutan", 1, "standard", false, damage2((h) => { hit = h; }), 260, 90);
    expect(hit.length).toBe(2);
    const worst = r.report.pairs!.renderedWorst;
    for (const [a, b] of hit) {
      expect(worst.some(([x, y]) => (x === a && y === b) || (x === b && y === a))).toBe(false);
      expect(r.overrides.has(a)).toBe(false);
    }
    console.info(`ROLLBACKFINAL reverted=${r.rollbackList.length} worstLeft=${worst.length} err=${r.report.error}`);
  }, 1_500_000);
  it("no damaged pair: the engine takes nothing back", async () => {
    const r = await run("deutan", 1, "standard", false, ({ freeze }) => { freeze(); return new Map(); }, 140, 60);
    expect(r.rollbackList).toHaveLength(0);
    expect(r.report.pairs!.renderedWorst).toEqual([]);
  }, 600_000);
});

interface Step { i: number; rollbacks: number; hold: Engine["rollbackHold"]; overridden: Set<string>; n: number; error: string }
const tracer = (steps: Step[], stop: (all: Step[]) => boolean): RunOpts["watch"] => ({ engine, overrides, report, i }) => {
  steps.push({ i, rollbacks: engine.rollbacks.length, hold: engine.rollbackHold, overridden: new Set(overrides.keys()), n: report.reply?.n ?? 0, error: report.error });
  return stop(steps);
};
/** frame k shows what the engine decided by frame k-1: pairs (state the engine held after k-1, what frame k drew) from the first rollback on */
const drawnAfter = (steps: Step[]) => steps.flatMap((s, k) => (k && steps[k - 1].rollbacks ? [{ hold: steps[k - 1].hold, drawn: s, prev: steps[k - 1] }] : []));
const active = (h: Step["hold"]) => !!h && h.phase !== "probing";

describe("rollback hold, engine level (persistent damage: verification fails)", () => {
  let hit: [string, string][] = [], before = new Set<string>();
  const steps: Step[] = [];
  beforeAll(async () => {
    const rejectedFor = (all: Step[]) => { const k = all.findIndex((s) => s.hold?.phase === "rejected"); return k >= 0 ? all.length - k : 0; };
    await run("deutan", 1, "standard", false, (x) => { before = new Set(x.overrides.keys()); return damage2((h) => { hit = h; })(x); }, 520, 0,
      { watch: tracer(steps, (all) => rejectedFor(all) >= 80 || all.length >= 500) });
  }, 1_500_000);

  it("held objects show their restored colours from the first frame after the rollback and throughout verification", () => {
    expect(hit.length).toBe(2);
    const frames = drawnAfter(steps);
    expect(frames.length).toBeGreaterThan(0);
    // the first frame drawn after the first rollback: neither damaged object is recoloured (strict, immediate)
    for (const [victim] of hit) expect(frames[0].drawn.overridden.has(victim)).toBe(false);
    let checked = 0;
    for (const f of frames) if (active(f.hold)) for (const id of f.hold!.held.keys()) { expect(f.drawn.overridden.has(id)).toBe(false); checked++; }
    expect(checked).toBeGreaterThan(0);
  });
  it("the forced hard-pair re-solve lands during the hold and does not reapply the taken entries", () => {
    const solvesInHold = drawnAfter(steps).filter((f) => active(f.hold) && f.drawn.n > f.prev.n);
    console.info(`HOLD solvesDuringHold=${solvesInHold.length}`);
    expect(solvesInHold.length).toBeGreaterThan(0);
    for (const f of solvesInHold) for (const id of f.hold!.held.keys()) expect(f.drawn.overridden.has(id)).toBe(false);
  });
  it("unrelated objects keep receiving corrections while the hold is on", () => {
    const victims = new Set(hit.flat());
    let minKept = Infinity;
    for (const f of drawnAfter(steps)) {
      if (!active(f.hold) || f.hold!.phase === "rejected") continue;
      const unrelated = [...before].filter((id) => !f.hold!.held.has(id) && !victims.has(id));
      minKept = Math.min(minKept, unrelated.filter((id) => f.drawn.overridden.has(id)).length);
    }
    console.info(`HOLD unrelatedStillCorrected(min)=${minKept}`);
    expect(minKept).toBeGreaterThan(0);
    expect(minKept).not.toBe(Infinity);
  });
  it("Phase 3D issue 1: a rejected candidate restores EVERY object of it (not only the held ones), at once, and none returns", () => {
    const k = steps.findIndex((s) => s.hold?.phase === "rejected");
    expect(k).toBeGreaterThanOrEqual(0);
    const candidate = [...steps[k - 1].overridden];                              // what was drawn when the candidate was refused
    expect(candidate.length).toBeGreaterThan(6);                                   // the old stuck path held only the damaged pair's entries (6 of 30 here)
    const rejected = steps[k];                                                    // frame k is still the draw the decision was made on; the restore shows from k+1 (like every rollback)
    expect(candidate.filter((id) => !rejected.hold!.held.has(id))).toEqual([]);   // every object that was drawn is held at its authored colour
    for (const s of steps.slice(k + 1)) expect(candidate.filter((id) => s.overridden.has(id))).toEqual([]);
    console.info(`HOLD issue1 drawnBeforeRejection=${candidate.length} heldAtRejection=${rejected.hold!.held.size} framesChecked=${steps.length - k - 1}`);
  });
  it("failed verification escalates to rejection, reported, and stays bounded (no rollback after rejection)", () => {
    const phases = [...new Set(steps.map((s) => s.hold?.phase ?? "none"))];
    const k = steps.findIndex((s) => s.hold?.phase === "rejected");
    console.info(`HOLD phases=${JSON.stringify(phases)} rollbacks=${steps.at(-1)!.rollbacks} rejectedAtFrame=${k} framesAfter=${steps.length - k} error=${steps.at(-1)!.error}`);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(steps.length - k).toBeGreaterThanOrEqual(80);
    const last = steps.at(-1)!;
    expect(last.hold?.phase).toBe("rejected");
    expect(last.error).toMatch(/rejected/i);
    for (const s of steps.slice(k)) expect(s.rollbacks).toBe(steps[k].rollbacks); // nothing is rolled back once refused
    for (const [victim] of hit) expect(last.overridden.has(victim)).toBe(false);
  });
});

describe("rollback hold, engine level (transient damage: verification succeeds)", () => {
  let hit: [string, string][] = [];
  const steps: Step[] = [];
  beforeAll(async () => {
    const releasedFor = (all: Step[]) => { const k = all.findIndex((s) => s.hold); if (k < 0) return 0; const j = all.findIndex((s, n) => n > k && !s.hold); return j < 0 ? 0 : all.length - j; };
    await run("deutan", 1, "standard", false, damage2((h) => { hit = h; }), 520, 0,
      { transient: true, watch: tracer(steps, (all) => releasedFor(all) >= 40 || all.length >= 500) });
  }, 1_500_000);

  it("verification succeeds: holding, then one probe, then the hold is released and corrections return", () => {
    expect(hit.length).toBe(2);
    const seq = steps.map((s) => s.hold?.phase ?? "none").filter((p, n, a) => n === 0 || p !== a[n - 1]);
    console.info(`HOLD transient sequence=${JSON.stringify(seq)} rollbacks=${steps.at(-1)!.rollbacks}`);
    expect(seq).toContain("holding");
    expect(seq).toContain("probing");
    expect(seq).not.toContain("rejected");
    expect(seq.at(-1)).toBe("none");
    expect(seq.indexOf("probing")).toBeGreaterThan(seq.indexOf("holding"));
    // during the hold the held objects stayed at their restored colours
    for (const f of drawnAfter(steps)) if (active(f.hold)) for (const id of f.hold!.held.keys()) expect(f.drawn.overridden.has(id)).toBe(false);
    // released: the solver's colours come back for at least one object that was held
    const lastHeld = [...steps].reverse().find((s) => s.hold)!.hold!.held;
    expect([...lastHeld.keys()].some((id) => steps.at(-1)!.overridden.has(id))).toBe(true);
    expect(steps.at(-1)!.error).not.toMatch(/rejected/i);
  });
});

describe("Tier-1 lock, engine level", () => {
  it("lock on: no Tier-1 override reaches the scene, audit exact at both levels, Tier 2 still corrected", async () => {
    for (const [kind, sev] of [["deutan", 1], ["protan", 0.7]] as const) {
      const r = await run(kind, sev, "enhanced", true);
      expect(r.report.tier1Lock).toBe(true);
      expect(r.report.tier1).not.toBeNull();
      expect(r.report.tier1!.measured).toBeGreaterThan(1);               // several Tier-1 objects, not one
      expect(r.report.tier1!.materialChanged).toEqual([]);
      expect(r.report.tier1!.renderedChanged).toEqual([]);
      expect(r.report.tier1!.exact).toBe(true);
      expect(r.report.changed).toBeGreaterThan(0);
    }
  }, 240_000);
  it("lock off (default Enhanced and Standard): flag clear, behaviour unchanged by the option", async () => {
    const a = await run("deutan", 1, "enhanced", false), b = await run("deutan", 1, "standard", true);
    expect(a.report.tier1Lock).toBe(false);
    expect(b.report.tier1Lock).toBe(false); // the lock never applies to Standard
    console.info(`TIER1 unlocked Enhanced: ${a.report.tier1!.materialChanged.length} material changes of ${a.report.tier1!.measured}; Standard: ${b.report.tier1!.materialChanged.length}`);
  }, 240_000);
});

const DIR = process.env.SV_COMPARE;
const kendall = (x: number[], y: number[]) => { let c = 0, d = 0; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const s = Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j]); if (s > 0) c++; else if (s < 0) d++; } return c + d ? (c - d) / (c + d) : 1; };
describe.skipIf(!DIR)("locked vs unlocked Enhanced vs Standard, identical scene/observers/severities", () => {
  it("writes the comparison CSV", async () => {
    const rows: string[] = ["arm,kind,severity,tier1_measured,tier1_material_changed,tier1_rendered_changed,key_pairs,colour,cue,unresolved,worsened,lamp_pairs,lamp_cued_both,lamp_min_de_before,lamp_min_de_after,kendall_all,kendall_conf,changed_objects,rollbacks"];
    for (const [arm, variant, lock] of [["standard", "standard", false], ["enhanced", "enhanced", false], ["enhanced_lock", "enhanced", true]] as const) {
      for (const kind of ["protan", "deutan", "tritan"] as const) for (const sev of [0.5, 0.7, 1]) {
        const r = await run(kind, sev, variant, lock), p = r.report.pairs!, t = r.report.tier1!, sim = machado({ kind, severity: sev });
        const cols = r.measured, de = (a: Rgb, b: Rgb) => deltaLab(linearToLab(sim(a)), linearToLab(sim(b)));
        const bx: number[] = [], ax: number[] = [];
        for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) { bx.push(de(cols[i].before, cols[j].before)); ax.push(de(cols[i].after, cols[j].after)); }
        const conf = bx.map((v, k) => (v < 12 ? k : -1)).filter((k) => k >= 0);
        const lamps = p.lamps, cued = new Set(r.frame.cues.map((c) => c.id));
        rows.push([arm, kind, sev, t.measured, t.materialChanged.length, t.renderedChanged.length, p.key.length, p.counts.robust ?? 0, p.counts.cue ?? 0, p.counts.unresolved ?? 0, p.worsened,
          lamps.length, lamps.filter((l) => cued.has(l.a) && cued.has(l.b)).length, lamps.length ? Math.min(...lamps.map((l) => l.before)).toFixed(2) : "", lamps.length ? Math.min(...lamps.map((l) => l.after)).toFixed(2) : "",
          kendall(bx, ax).toFixed(3), conf.length > 1 ? kendall(conf.map((k) => bx[k]), conf.map((k) => ax[k])).toFixed(3) : "", r.report.changed, r.rollbacks].join(","));
      }
    }
    mkdirSync(DIR!, { recursive: true });
    writeFileSync(path.join(DIR!, "tier1_lock_compare.csv"), rows.join("\n") + "\n");
    expect(rows.length).toBe(28);
  }, 3_000_000);
});
