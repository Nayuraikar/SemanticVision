// Test kit (imported by tests only): the road stand-in with the SOFTWARE stand-in renderer of tier1Lock.test.ts. One flat unlit patch per object
// (before = authored colour, after = applied override, emissive if emitting else albedo). Plumbing, not real rendering: no lighting, shadows or bleed.
import { buildCvdUniforms } from "../cvd";
import { freeExplore } from "../library/common";
import { manifestById } from "../library";
import { buildTrafficScene } from "../library/traffic";
import type { Rgb } from "./colour";
import { createEngine, type Report, type Settings } from "./engine";
import { directRunner, type Runner } from "./jobs";
import { Simulation } from "./simulation";
import type { CorrectionVariant } from "./paletteCorrectorEnhanced";
import type { CvdKind } from "../cvd";

export interface Ov { id: string; albedo?: number[]; emissive?: number[] | null }
export const W = 1602, H = 506, PATCH = 20;
export type Engine = ReturnType<typeof createEngine>;

export async function standIn(opts: { variant: CorrectionVariant; severity?: number; freeze?: boolean; kind?: CvdKind; /** wraps the job runner (fault injection into solver output) */ wrapRunner?: (r: Runner) => Runner }) {
  const scene = await buildTrafficScene();
  scene.library = { id: "road", standIn: true };
  const sim = new Simulation(scene, scene.labels, manifestById("road"));
  if (opts.freeze) { const d = sim.scene.driver as { update: (n: unknown) => void } | undefined; if (d) d.update = () => {}; }
  const ids = [...sim.scene.meshes.keys()];
  const original = new Map<string, Rgb>(ids.map((id) => { const m = sim.scene.meshes.get(id)!.material as { color?: { toArray(): number[] }; emissive?: { toArray(): number[] } };
    const a = m.color?.toArray() ?? [0, 0, 0], e = m.emissive?.toArray() ?? [0, 0, 0]; return [id, (Math.max(...e) > 1e-6 ? e : a).slice(0, 3) as Rgb]; }));
  const state = { report: null as Report | null, overrides: new Map<string, Ov>(), tamper: new Map<string, string>(), levels: null as { ids: Uint32Array; width: number; height: number; names: string[] } | null };
  const renderer = {
    setOverrides: (_s: unknown, ov: { palette_overrides?: Ov[] }) => { state.overrides = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p])); },
    render: () => {},
    readLevels: (_r: unknown, _c: unknown, meshes: { userData: { sv?: { id: string } } }[]) => {
      const cols = Math.floor(W / PATCH), w = W, h = Math.ceil(meshes.length / cols) * PATCH + 2 * PATCH;
      const idsImg = new Uint32Array(w * h), before = new Float32Array(4 * w * h), after = new Float32Array(4 * w * h);
      meshes.forEach((m, k) => {
        const id = m.userData.sv!.id, o = state.overrides.get(id), b = original.get(id) ?? ([0.2, 0.2, 0.2] as Rgb);
        let a: Rgb = o ? ((o.emissive && Math.max(...o.emissive) > 1e-6 ? o.emissive : o.albedo ?? [0, 0, 0]).slice(0, 3) as Rgb) : b;
        const copy = state.tamper.get(id); if (copy && o) a = original.get(copy) ?? b;
        const x0 = (k % cols) * PATCH, y0 = Math.floor(k / cols) * PATCH + PATCH;
        for (let y = y0; y < y0 + PATCH; y++) for (let x = x0; x < x0 + PATCH; x++) { const at = y * w + x; idsImg[at] = k + 1; for (let c = 0; c < 3; c++) { before[4 * at + c] = b[c]; after[4 * at + c] = a[c]; } }
      });
      state.levels = { ids: idsImg, width: w, height: h, names: meshes.map((m) => m.userData.sv!.id) };
      return { ids: idsImg, width: w, height: h, before, after };
    },
  };
  const cfg = { correct: "whole" as Settings["correct"], variant: opts.variant, severity: opts.severity ?? 1, kind: (opts.kind ?? "deutan") as CvdKind };
  const settings = (): Settings => ({ step: "experience", activity: freeExplore(), observerId: "t", uniforms: buildCvdUniforms({ model: "machado", kind: cfg.kind, severity: cfg.severity }),
    correct: cfg.correct, path: "v2", variant: cfg.variant, lockTier1: false, observer: { kind: cfg.kind, severity: cfg.severity }, strength: 1, held: false, view: "three", split: 0.5, only: null, colourOf: () => "#777" });
  const engine: Engine = createEngine(sim, renderer as never, settings, (r) => { state.report = r; }, opts.wrapRunner ? opts.wrapRunner(directRunner()) : directRunner());
  let frames = 0;
  const step = async (n = 1) => { for (let i = 0; i < n; i++) { engine.frame(0.05, W, H); frames++; await new Promise((r) => setTimeout(r, 0)); } };
  const until = async (f: () => boolean, max = 400) => { for (let i = 0; i < max && !f(); i++) await step(); return f(); };
  const settled = () => { const r = state.report; return !!r && !r.busy && !!r.reply && !!r.pairs && !!r.tier1; };
  return { sim, engine, state, cfg, original, step, until, settled, frames: () => frames, dispose: () => { engine.dispose(); sim.dispose(); } };
}
