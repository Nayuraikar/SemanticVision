// Viewer-side safety floor: an override that would lower a non-lamp object's lit luminance by more than MAX_DARKEN is
// not applied (the object keeps its authored colours). It does not repair other colour damage, and the server's
// reported "after" values still assume every override was applied.
import { irradiance, litColor } from "../../../adapters/threejs/lighting";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";

export const MAX_DARKEN = 0.3;
const MIN_Y = 1e-3; // darker originals have no meaningful ratio
type Rgb = [number, number, number];
export const luminance = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export function darkFloor(sent: Snapshot, ov: Overrides, maxDarken = MAX_DARKEN): { overrides: Overrides; rejected: string[] } {
  const L = sent.lighting as Parameters<typeof irradiance>[0];
  const objects = new Map((sent.objects ?? []).map((o) => [o.id, o]));
  const rejected: string[] = [];
  const kept = (ov.palette_overrides ?? []).filter((p) => {
    const o = objects.get(p.id);
    if (!o || o.class === "light" || o.class === "indicator") return true;
    const E = irradiance(L, (o.normal ?? null) as Rgb | null, (o.position ?? null) as Rgb | null, o.shadow_vis ?? null);
    const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
    const y = (a: Rgb, e: Rgb) => luminance(litColor(a, e, E, L.exposure ?? 1));
    const before = y(o.albedo_rgb as Rgb, em);
    const ok = before <= MIN_Y || y(p.albedo as Rgb, (p.emissive ?? em) as Rgb) >= (1 - maxDarken) * before;
    if (!ok) rejected.push(p.id);
    return ok;
  });
  return { overrides: rejected.length ? { ...ov, palette_overrides: kept } : ov, rejected };
}
