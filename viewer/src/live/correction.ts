// Correction parameters are cached per object AND per state of the object (what it authored colours are right now), so a
// cycling lamp gets its own correction back without a new request. A changed target is blended in, never switched.
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";

type Rgb = [number, number, number];
interface Colours { albedo: Rgb; emissive: Rgb }
/** a changed target is blended in linearly over this long */
export const BLEND_S = 0.3;
const SAME = 2e-3;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** the same buckets for a snapshot object and for a mesh. Coarse enough that a pulsing brightness comes back to a
 *  solved state instead of asking for every step of the pulse */
export const stateKey = (albedo: readonly number[], emissive: readonly number[]) =>
  [...albedo.map((v) => Math.round(clamp01(v) * 20)), ...emissive.map((v) => Math.ceil(Math.max(0, v) * 4 - 0.05))].join();

const authored = (m: SVMesh): Colours => {
  const c = originalColors(m);
  return { albedo: c.albedo.map(clamp01) as Rgb, emissive: c.emissive.map((v) => Math.max(0, v)) as Rgb };
};
const mix = (a: Rgb, b: Rgb, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Rgb;
const apart = (a: Colours, b: Colours) => Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(a.albedo[i] - b.albedo[i]), Math.abs(a.emissive[i] - b.emissive[i])]));

export interface Frame {
  overrides: Overrides;
  /** the authored colours each override belongs to, for ThreePanels' stale check */
  sent: { id: string; emissive_rgb: number[]; class: string; task_tags: string[] }[];
  /** something differs from the last frame */
  dirty: boolean;
}

export function createCorrectionCache() {
  /** id|state -> the corrected colours; null: solved, and left as authored */
  const known = new Map<string, Colours | null>();
  const shown = new Map<string, Colours & { state: string; from: Colours; to: Colours; age: number }>();
  let last = "";
  return {
    /** `reset`: the activity or the Correct: setting changed, so older parameters no longer apply */
    absorb(sent: Snapshot, ov: Overrides, reset: boolean) {
      if (reset) known.clear();
      const by = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p]));
      for (const o of sent.objects ?? []) {
        const e = (o.emissive_rgb ?? [0, 0, 0]) as Rgb, p = by.get(o.id);
        known.set(`${o.id}|${stateKey(o.albedo_rgb, e)}`,
          p ? { albedo: p.albedo as Rgb, emissive: (p.emissive ?? e) as Rgb } : null);
      }
    },
    /** whether an object as it is now has been solved */
    solved: (id: string, m: SVMesh) => { const c = originalColors(m); return known.has(`${id}|${stateKey(c.albedo, c.emissive)}`); },
    /** an object as it is now needs no correction */
    leave(id: string, m: SVMesh) { const c = originalColors(m), key = `${id}|${stateKey(c.albedo, c.emissive)}`; if (!known.has(key)) known.set(key, null); },
    clear() { known.clear(); },
    /** a rollback: these objects show their authored colours from the next frame, with no fade back through the damaged colour */
    restore(ids: Iterable<string>) { for (const id of ids) shown.delete(id); },
    /** an object that is not in the current snapshot (out of view) and must show its authored colour whenever it is next drawn: the entry that
     *  `absorb` would have written for it, written now (a rejected candidate must not reappear when the object comes into view) */
    settle(id: string, m: SVMesh) { const c = originalColors(m); known.set(`${id}|${stateKey(c.albedo, c.emissive)}`, null); },
    /** what to draw now, `strength` 0..1 of the way from the authored colours */
    frame(meshes: ReadonlyMap<string, SVMesh>, strength: number, dt: number): Frame {
      const step = Math.max(0, dt);
      const palette: NonNullable<Overrides["palette_overrides"]> = [], sent: Frame["sent"] = [];
      for (const [id, m] of meshes) {
        const base = authored(m), state = stateKey(base.albedo, base.emissive);
        let hit = known.get(`${id}|${state}`);
        // the server returns a held or unmoved object as an entry with its own colours: that is no correction
        if (hit && apart(hit, base) < SAME) hit = null;
        let now = shown.get(id);
        if (hit === undefined) { shown.delete(id); continue; }
        const target: Colours = hit === null ? base
          : { albedo: mix(base.albedo, hit.albedo, strength), emissive: mix(base.emissive, hit.emissive, strength) };
        if (!now && hit === null) continue;
        // a lamp that changed state takes the new state's colours at once: blending two states would show neither
        if (now && now.state !== state) now = { ...target, state, from: target, to: target, age: BLEND_S };
        else {
          if (!now) now = { ...base, state, from: base, to: target, age: 0 };
          else if (apart(now.to, target) >= SAME) now = { ...now, from: { albedo: now.albedo, emissive: now.emissive }, to: target, age: 0 };
          const age = Math.min(BLEND_S, now.age + step), k = age / BLEND_S;
          now = { state, from: now.from, to: target, age,
            albedo: mix(now.from.albedo, target.albedo, k), emissive: mix(now.from.emissive, target.emissive, k) };
        }
        if (hit === null && apart(now, base) < SAME) { shown.delete(id); continue; }
        shown.set(id, now);
        const sv = m.userData.sv as { cls: string; tags: string[] };
        palette.push({ id, albedo: now.albedo.map(clamp01) as Rgb, emissive: now.emissive });
        sent.push({ id, emissive_rgb: originalColors(m).emissive, class: sv.cls, task_tags: sv.tags });
      }
      for (const id of shown.keys()) if (!meshes.has(id)) shown.delete(id);
      const key = JSON.stringify([palette, sent.map((s) => s.emissive_rgb)], (_, v) => (typeof v === "number" ? Math.round(v * 1000) : v));
      const dirty = key !== last;
      last = key;
      return { overrides: { schema_version: "1.0", frame: 0, palette_overrides: palette, cues: [], confusion_pairs: [] } as unknown as Overrides, sent, dirty };
    },
  };
}
export type CorrectionCache = ReturnType<typeof createCorrectionCache>;
