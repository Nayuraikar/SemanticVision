// What /correct actually did: colour change per object, from the sent snapshot and the returned overrides.
import { irradiance, litColor } from "../../../adapters/threejs/lighting";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { ciede2000, srgb8ToLab } from "../sim/deltaE";

export const CHANGE_DE = 1;
type Rgb = [number, number, number];
const srgb255 = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};
const lab = (c: Rgb) => srgb8ToLab(c.map(srgb255) as Rgb);

/** dE00 per overridden object between its lit colour as sent and with the override, same lighting. */
export function colourChanges(sent: Snapshot, ov: Overrides): Map<string, number> {
  const L = sent.lighting as Parameters<typeof irradiance>[0];
  const po = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p]));
  const out = new Map<string, number>();
  for (const o of sent.objects ?? []) {
    const p = po.get(o.id);
    if (!p) continue;
    const E = irradiance(L, (o.normal ?? null) as Rgb | null, (o.position ?? null) as Rgb | null, o.shadow_vis ?? null);
    const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
    const lit = (a: Rgb, e: Rgb) => lab(litColor(a, e, E, L.exposure ?? 1));
    out.set(o.id, ciede2000(lit(o.albedo_rgb as Rgb, em), lit(p.albedo as Rgb, (p.emissive ?? em) as Rgb)));
  }
  return out;
}

export interface SolveInfo {
  ok: boolean; error: string; ms: number; overrides: number; changed: string[]; maxDe: number;
  tier: string; tiers: Record<string, number>; pairs: number; before: number; after: number;
  /** safety lamps whose proposed change the lamp gate rejected */
  lampExcluded: number;
  /** overrides the viewer refused because they darkened a non-lamp object too much (darkFloor.ts) */
  darkRejected?: number;
}

export const failedSolve = (error: string, ms: number): SolveInfo =>
  ({ ok: false, error, ms, overrides: 0, changed: [], maxDe: 0, tier: "none", tiers: {}, pairs: 0, before: 0, after: 0, lampExcluded: 0 });

/** `confusableDe`: a reported pair closer than this counts as confusable. */
export function summarise(sent: Snapshot, ov: Overrides, ms: number, confusableDe: number): SolveInfo {
  const changes = [...colourChanges(sent, ov)];
  const pairs = ov.confusion_pairs ?? [];
  return {
    ok: true, error: "", ms, overrides: ov.palette_overrides?.length ?? 0,
    changed: changes.filter(([, d]) => d > CHANGE_DE).map(([id]) => id),
    maxDe: changes.reduce((m, [, d]) => Math.max(m, d), 0),
    tier: ov.diagnostics?.solver_tier ?? "none", tiers: ov.diagnostics?.tier_counts ?? {},
    pairs: pairs.length, before: pairs.filter((p) => p.de00_before < confusableDe).length,
    after: pairs.filter((p) => p.de00_after < confusableDe).length,
    // core.gate flag "lamp_gate:confusing=..,kept=..,reverted=N,unmet=.."; absent when there is no safety lamp
    lampExcluded: Number(ov.diagnostics?.fallback_flags?.map((f) => /^lamp_gate:.*reverted=(\d+)/.exec(f)?.[1]).find(Boolean) ?? 0),
  };
}
