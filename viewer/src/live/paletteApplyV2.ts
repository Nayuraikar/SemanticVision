// The bridge between a request snapshot and the v2 corrector (docs/CORRECTION_V2.md A, H): albedo, and emission for
// lit lamps. No shader change.
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { textureMean, type SVMesh } from "../../../adapters/threejs/snapshot";
import { lampStateFrom } from "../explore/lamps";
import type { Labels } from "../uploadScene/uploadedScene";
import { isSafetyLamp } from "../sim/scope";
import type { Rgb } from "./colour";
import type { ObjectV2 } from "./paletteCorrectorV2";

export const LIT = 0.05;
type Override = NonNullable<Overrides["palette_overrides"]>[number];

const emissionOf = (o: SceneObject) => (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
export const litLamp = (o: SceneObject, lamp: boolean) => lamp && Math.max(...emissionOf(o)) > LIT;
const scaleOf = (em: Rgb) => Math.max(1, ...em);

/** the colour that is corrected: albedo, or what a lit lamp emits */
export function paletteColourOf(o: SceneObject, lamp: boolean, override?: Override): Rgb {
  if (!litLamp(o, lamp)) return (override?.albedo ?? o.albedo_rgb) as Rgb;
  const em = emissionOf(o), k = scaleOf(em);
  return ((override?.emissive ?? em) as number[]).map((v) => Math.min(1, Math.max(0, v / k))) as Rgb;
}

export interface Seen {
  priority(id: string): number;
  labels: Labels;
  role(id: string): string;
  /** a lamp's health, when the perception knows it */
  health(id: string): string | null;
  /** per-vertex colours cannot be set without a shader edit: held */
  unsupported?(id: string): boolean;
}

const EMITTED: Record<string, string> = { red: "stop", amber: "caution", green: "go" };

export function objectsV2(sent: Snapshot, seen: Seen): ObjectV2[] {
  return (sent.objects ?? []).map((o) => {
    const role = seen.role(o.id), lamp = role === "status_indicator" || isSafetyLamp(o);
    const health = seen.health(o.id), em = emissionOf(o);
    const state = !lamp ? seen.labels[o.id]?.state || "default"
      : health === "warning" || health === "critical" ? health
        : Math.max(...em) > LIT ? EMITTED[lampStateFrom(em)] ?? "on" : "off";
    return { id: o.id, rgb: paletteColourOf(o, lamp), priority: seen.priority(o.id), held: !!o.hold || !!seen.unsupported?.(o.id),
      lamp, area: o.screen_area, role, state, box: o.bbox,
      cls: seen.labels[o.id]?.noun ?? seen.labels[o.id]?.class ?? o.class };
  });
}

export function overrideFor(o: SceneObject, lamp: boolean, colour: Rgb): { id: string; albedo: Rgb; emissive: Rgb } {
  const em = emissionOf(o);
  if (!litLamp(o, lamp)) return { id: o.id, albedo: colour, emissive: em };
  const peak = Math.max(...colour), k = peak > 1e-6 ? Math.max(...o.albedo_rgb) / peak : 0;
  return { id: o.id, albedo: colour.map((v) => Math.min(1, v * k)) as Rgb, emissive: colour.map((v) => v * scaleOf(em)) as Rgb };
}

export function toOverridesV2(sent: Snapshot, objects: readonly ObjectV2[], colours: ReadonlyMap<string, Rgb>): Overrides {
  const lamp = new Map(objects.map((o) => [o.id, o.lamp]));
  const palette = (sent.objects ?? []).flatMap((o) => {
    const c = colours.get(o.id);
    return c ? [overrideFor(o, !!lamp.get(o.id), c)] : [];
  });
  return { schema_version: "1.0", frame: sent.frame, palette_overrides: palette, cues: [], confusion_pairs: [] } as unknown as Overrides;
}

/** the palette colour every overridden object shows */
export function shownPaletteColours(sent: Snapshot, objects: readonly ObjectV2[], ov: Overrides): Map<string, Rgb> {
  const lamp = new Map(objects.map((o) => [o.id, o.lamp])), by = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p]));
  return new Map((sent.objects ?? []).flatMap((o) => {
    const p = by.get(o.id);
    return p ? [[o.id, paletteColourOf(o, !!lamp.get(o.id), p)] as [string, Rgb]] : [];
  }));
}

// ---- H. material coverage ----------------------------------------------------------------------------------------
export type MaterialClass = "plain" | "shared" | "emissive" | "textured" | "vertex-coloured";
export const SUPPORT: Record<MaterialClass, "corrected" | "approximate" | "unsupported"> = {
  plain: "corrected", shared: "corrected", emissive: "corrected", textured: "approximate", "vertex-coloured": "unsupported",
};
export const vertexColoured = (m: SVMesh) => !!m.material.vertexColors && !!m.geometry.getAttribute("color");

/** one class per mesh, the most limiting first. `shared`: the file gave several meshes one material */
export function materialClasses(meshes: ReadonlyMap<string, SVMesh>): Map<string, MaterialClass> {
  const users = new Map<number, number>();
  for (const m of meshes.values()) {
    const k = m.material.userData.svGltfMaterial as number | undefined;
    if (k !== undefined) users.set(k, (users.get(k) ?? 0) + 1);
  }
  return new Map([...meshes].map(([id, m]) => {
    const e = m.material.emissive, k = m.material.userData.svGltfMaterial as number | undefined;
    return [id, vertexColoured(m) ? "vertex-coloured" : m.material.map || textureMean(m) ? "textured"
      : e && Math.max(e.r, e.g, e.b) * m.material.emissiveIntensity > LIT ? "emissive"
        : k !== undefined && users.get(k)! > 1 ? "shared" : "plain"] as [string, MaterialClass];
  }));
}
export type Coverage = Record<MaterialClass, number>;
export function coverageOf(classes: ReadonlyMap<string, MaterialClass>, ids: Iterable<string>): Coverage {
  const out: Coverage = { plain: 0, shared: 0, emissive: 0, textured: 0, "vertex-coloured": 0 };
  for (const id of ids) { const c = classes.get(id); if (c) out[c]++; }
  return out;
}
