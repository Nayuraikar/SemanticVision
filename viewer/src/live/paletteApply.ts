// The bridge between a request snapshot and the pure corrector: lit colours in, material overrides out (docs/
// CORRECTION.md, "Applying to materials"). No shader change: albedo and emission only.
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { isSafetyLamp } from "../sim/scope";
import { clamp01, type Observer, type Rgb } from "./colour";
import { correctObjects, type ObjectCorrection, type PaletteObject, type Previous } from "./paletteCorrector";
import { litter } from "./pairs";

/** `priority`: by object id, from the displayed ranking's engine */
export function paletteObjects(sent: Snapshot, priority: (id: string) => number): PaletteObject[] {
  const lit = litter(sent);
  return (sent.objects ?? []).map((o) => ({ id: o.id, rgb: lit.before(o), priority: priority(o.id), held: !!o.hold,
    lamp: isSafetyLamp(o), area: o.screen_area }));
}

/** albedo and emission whose modelled lit colour is exactly `target` */
export function realise(o: SceneObject, lit: Rgb, target: Rgb, E: Rgb, exposure: number): { albedo: Rgb; emissive: Rgb } {
  const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
  const albedo = [0, 1, 2].map((k) => {
    const wanted = lit[k] > 1e-5 ? clamp01((o.albedo_rgb[k] * target[k]) / lit[k]) : clamp01(o.albedo_rgb[k]);
    const most = E[k] * exposure > 1e-6 ? target[k] / (E[k] * exposure) : wanted;
    return Math.min(wanted, most);
  }) as Rgb;
  const emissive = [0, 1, 2].map((k) => {
    const rest = target[k] / exposure - albedo[k] * E[k];
    // an object that emitted nothing and needs nothing stays exactly dark
    return rest < 1e-9 && em[k] === 0 ? 0 : Math.max(0, rest);
  }) as Rgb;
  return { albedo, emissive };
}

export function toOverrides(sent: Snapshot, colours: ReadonlyMap<string, Rgb>): Overrides {
  const lit = litter(sent);
  const palette = (sent.objects ?? []).flatMap((o) => {
    const target = colours.get(o.id);
    return target ? [{ id: o.id, ...realise(o, lit.before(o), target, lit.light(o) as Rgb, lit.exposure) }] : [];
  });
  return { schema_version: "1.0", frame: sent.frame, palette_overrides: palette, cues: [], confusion_pairs: [] } as unknown as Overrides;
}

/** the modelled lit colour of every object the overrides change: what is judged, for any path */
export function shownColours(sent: Snapshot, ov: Overrides): Map<string, Rgb> {
  const lit = litter(sent), changed = new Set((ov.palette_overrides ?? []).map((p) => p.id));
  return new Map((sent.objects ?? []).filter((o) => changed.has(o.id)).map((o) => [o.id, lit.after(o, ov)]));
}

export interface PaletteReply extends ObjectCorrection { overrides: Overrides }
export function correctSnapshot(
  sent: Snapshot, observer: Observer, priority: (id: string) => number, previous: readonly Previous[] = [],
): PaletteReply {
  const got = correctObjects(paletteObjects(sent, priority), observer, previous);
  return { ...got, overrides: toOverrides(sent, got.colours) };
}
