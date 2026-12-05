// Tier-1 protection audit, at two levels reported separately (docs/AUDIT_PHASE0.md, Phase 2):
//  material: the colour applied to the object itself vs its original (exact, tolerance 1e-6 per channel);
//  rendered: median of the object's eroded ID mask before vs after, changes > CHANGE_DE classified like eval_v2/diagnose_h2/classify.py
//    material  = the object's own material changed;
//    bleed     = material identical, rendered colour moved anyway (lighting/readback/neighbour change seen through the mask);
//    mask      = bleed on a thin mask (< THIN_PX) or a colour twin of a non-Tier-1 object whose rendered colour changed.
import { deltaE, type Rgb } from "./colour";

export const CHANGE_DE = 1.0, THIN_PX = 150, TWIN_DE = 1.0, EXACT = 1e-6;
export interface TierObject { id: string; tier1: boolean; rgb: Rgb }
export type Rendered = ReadonlyMap<string, { before: Rgb; after: Rgb; pixels: number }>;
export type Cause = "material" | "bleed" | "mask";
export interface Tier1Report {
  /** Tier-1 objects whose applied material differs from the original (the hard requirement) */
  materialChanged: string[];
  /** Tier-1 objects measured, and those whose rendered median moved, by cause */
  measured: number;
  renderedChanged: { id: string; de: number; cause: Cause }[];
  /** exact preservation: no material change and no rendered change caused by the object's own material */
  exact: boolean;
}

export const sameRgb = (a: Rgb, b: Rgb) => a.every((v, k) => Math.abs(v - b[k]) <= EXACT);

/** `applied`: id -> colour written to the object (absent = untouched). */
export function auditTier1(objects: readonly TierObject[], applied: ReadonlyMap<string, Rgb>, rendered: Rendered | null): Tier1Report {
  const materialChanged = objects.filter((o) => o.tier1 && applied.has(o.id) && !sameRgb(applied.get(o.id)!, o.rgb)).map((o) => o.id);
  const own = new Set(materialChanged);
  const renderedChanged: Tier1Report["renderedChanged"] = [];
  let measured = 0;
  if (rendered) {
    const movedOthers = objects.filter((o) => !o.tier1 && rendered.has(o.id) && deltaE(rendered.get(o.id)!.before, rendered.get(o.id)!.after) > CHANGE_DE);
    for (const o of objects) {
      const r = o.tier1 ? rendered.get(o.id) : undefined;
      if (!r) continue;
      measured++;
      const de = deltaE(r.before, r.after);
      if (de <= CHANGE_DE) continue;
      const twin = movedOthers.some((x) => deltaE(rendered.get(x.id)!.before, r.before) <= TWIN_DE);
      const cause: Cause = own.has(o.id) ? "material" : r.pixels < THIN_PX || twin ? "mask" : "bleed";
      renderedChanged.push({ id: o.id, de, cause });
    }
  }
  return { materialChanged, measured, renderedChanged, exact: !materialChanged.length && !renderedChanged.some((c) => c.cause === "material") };
}

/** The strict protection: drop every override of a Tier-1 object, so it keeps its authored colour. Pure. */
export function lockTier1<T>(overrides: ReadonlyMap<string, T>, objects: readonly TierObject[]): Map<string, T> {
  const out = new Map(overrides);
  for (const o of objects) if (o.tier1) out.delete(o.id);
  return out;
}
