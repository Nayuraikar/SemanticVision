import { writeFileSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCvdUniforms } from "../cvd";
import { freeExplore } from "../library/common";
import { manifestById } from "../library";
import { buildTrafficScene } from "../library/traffic";
import { createEngine, type Report, type Settings } from "./engine";
import { directRunner } from "./jobs";
import { Simulation } from "./simulation";

/** 1200 px gave 396 px panels with three; four panels of that width need 1602 */
const W = Number(process.env.SV_W ?? 1200);
type Kind = "protan" | "deutan" | "tritan";
interface Override { id: string; albedo?: number[]; emissive?: number[] | null }

/** road stand-in, headless, fixed frame step: what the engine shows after its first correction (or none) */
async function run(kind: Kind, severity: number, frames = 400) {
  const scene = await buildTrafficScene();
  scene.library = { id: "road", standIn: true };
  const sim = new Simulation(scene, scene.labels, manifestById("road"));
  let latest: Report | null = null, overrides: Override[] = [], setCalls = 0, corrections = 0;
  const renderer = {
    setOverrides: (_s: unknown, ov: { palette_overrides?: Override[] }) => { setCalls++; overrides = ov.palette_overrides ?? []; },
    render: () => {},
  };
  const runner = directRunner();
  const counting = { ...runner, run: (job: Parameters<typeof runner.run>[0]) => { corrections++; return runner.run(job); } } as typeof runner;
  const model = { model: "machado", kind, severity } as const;
  const settings = (): Settings => ({ step: "experience", activity: freeExplore(), observerId: "t", uniforms: buildCvdUniforms(model), correct: "whole", path: "v2",
    observer: { kind, severity }, strength: 1, held: false, view: "three", split: 0.5, only: null, colourOf: () => "#777" });
  const engine = createEngine(sim, renderer as never, settings, (r) => { latest = r; }, counting);
  let frame = engine.frame(0.05, W, 506);
  for (let i = 0; i < frames; i++) {
    frame = engine.frame(0.05, W, 506);
    await new Promise((r) => setTimeout(r, 0));
    const r = latest as Report | null;
    if (severity > 0 && r && !r.busy && r.reply && r.pairs) break;
  }
  const report = latest as unknown as Report;
  const out = { report, frame, overrides, setCalls, corrections };
  engine.dispose(); sim.dispose();
  return out;
}

describe("severity 0: no correction needed", () => {
  it("identity output, no solve, no pairs, no cues, flagged for the UI", async () => {
    const r = await run("deutan", 0, 40);
    expect(r.corrections).toBe(0);
    expect(r.overrides).toHaveLength(0);
    expect(r.report.reply).toBeNull();
    expect(r.report.pairs).toBeNull();
    expect(r.report.changed).toBe(0);
    expect(r.report.noCorrection).toBe(true);
    expect(r.frame.cues).toHaveLength(0);
  }, 60_000);
  it("a corrected observer is not flagged", async () => {
    const r = await run("protan", 1);
    expect(r.report.noCorrection).toBe(false);
    expect(r.report.reply).not.toBeNull();
  }, 120_000);
});

/** SV_DUMP=<file> writes the outputs, SV_CHECK=<file> compares them: 0.5 and 1.0 must not move with the guard */
const FILE = process.env.SV_DUMP ?? process.env.SV_CHECK;
const summary = (r: Awaited<ReturnType<typeof run>>) => ({
  changed: r.report.changed, colours: r.report.reply?.colours, status: r.report.reply?.status, cues: r.frame.cues.map((c) => `${c.id}:${c.label}`).sort(),
  overrides: [...r.overrides].map((o) => ({ id: o.id, a: o.albedo?.map((v) => +v.toFixed(5)), e: o.emissive?.map((v) => +v.toFixed(5)) })).sort((a, b) => a.id.localeCompare(b.id)),
  pairs: r.report.pairs ? [r.report.pairs.counts, r.report.pairs.key.map((p) => [p.a, p.b, +p.after.toFixed(2)])] : null,
});
describe.skipIf(!FILE)("severity 0.5 and 1.0 outputs (dump / check)", () => {
  it("protan/deutan 0.5 and 1.0 road", async () => {
    const got: Record<string, unknown> = {};
    for (const [k, s] of [["protan", 0.5], ["protan", 1], ["deutan", 0.5], ["deutan", 1]] as const) got[`${k}-${s}`] = summary(await run(k, s));
    if (process.env.SV_DUMP) writeFileSync(process.env.SV_DUMP, JSON.stringify(got, null, 1));
    else expect(JSON.parse(JSON.stringify(got))).toEqual(JSON.parse(readFileSync(process.env.SV_CHECK!, "utf8")));
  }, 600_000);
});
