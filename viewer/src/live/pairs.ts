// Modelled lit colours of a snapshot, in-view colour groups, and the OLD path's viewer-side separation of confusable
// safety lamps. (The pair report is keyPairs.ts.)
import { irradiance, litColor } from "../../../adapters/threejs/lighting";
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { hex } from "../activities/compare";
import { simulateCpu, type CvdUniforms } from "../cvd";
import { colourName } from "./colourName";
import { CONFUSABLE_DE } from "../explore/scope";
import { ciede2000, srgb8ToLab } from "../sim/deltaE";
import { isSafetyLamp } from "../sim/scope";

type Rgb = [number, number, number];
/** typical vision tells a pair apart at least this well */
export const DISTINCT_DE = 15;
/** objects this close in lit colour count as one colour */
const SAME_DE = 5;
const MAX_GROUPS = 40, MAX_MEMBERS = 8, LIT = 0.05;

const srgb = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};
export const labOf = (c: readonly number[]) => srgb8ToLab([srgb(c[0]), srgb(c[1]), srgb(c[2])]);
export const difference = (a: readonly number[], b: readonly number[]) => ciede2000(labOf(a), labOf(b));
export const seenDifference = (o: CvdUniforms, a: readonly number[], b: readonly number[]) =>
  difference(simulateCpu(o, a as number[]), simulateCpu(o, b as number[]));

export { colourName };

export function litter(sent: Snapshot) {
  const L = sent.lighting as Parameters<typeof irradiance>[0];
  const light = (o: SceneObject) => irradiance(L, (o.normal ?? null) as Rgb | null, (o.position ?? null) as Rgb | null, o.shadow_vis ?? null);
  const exposure = L.exposure ?? 1;
  return {
    light, exposure,
    before: (o: SceneObject) => litColor(o.albedo_rgb as Rgb, (o.emissive_rgb ?? [0, 0, 0]) as Rgb, light(o), exposure),
    after: (o: SceneObject, ov: Overrides) => {
      const p = ov.palette_overrides?.find((x) => x.id === o.id);
      const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
      return litColor((p?.albedo ?? o.albedo_rgb) as Rgb, (p?.emissive ?? em) as Rgb, light(o), exposure);
    },
  };
}

/** the modelled lit colours of two objects, authored and with the overrides */
export function litColours(sent: Snapshot, ov: Overrides, objects: readonly [SceneObject, SceneObject]) {
  const lit = litter(sent);
  return { before: objects.map(lit.before), after: objects.map((o) => lit.after(o, ov)) };
}

export interface Group { name: string; lamp: boolean; colour: Rgb; area: number; members: SceneObject[] }

/** in-view objects of one lit colour (lamps apart from the rest), lamps first, then by area */
export function colourGroups(sent: Snapshot, objects: readonly SceneObject[]): Group[] {
  const lit = litter(sent);
  const sorted = [...objects].sort((a, b) => Number(isSafetyLamp(b)) - Number(isSafetyLamp(a)) || b.screen_area - a.screen_area
    || a.id.localeCompare(b.id));
  const groups: Group[] = [];
  for (const o of sorted) {
    const colour = lit.before(o), lamp = isSafetyLamp(o);
    const home = groups.find((g) => g.lamp === lamp && difference(g.colour, colour) < SAME_DE);
    if (home) { home.members.push(o); home.area += o.screen_area; }
    else if (groups.length < MAX_GROUPS) groups.push({ name: colourName(colour), lamp, colour, area: o.screen_area, members: [o] });
  }
  return groups;
}

export const inView = (sent: Snapshot) => (sent.objects ?? []).filter((o) => o.screen_area > 0);

// ---- safety lamps ------------------------------------------------------------------------------------------
const D65 = [0.95047, 1, 1.08883];
function labToLinear([L, a, b]: readonly number[]): Rgb {
  const fy = (L + 16) / 116, f = [fy + a / 500, fy, fy - b / 200];
  const [x, y, z] = f.map((v, i) => D65[i] * (v ** 3 > 0.008856 ? v ** 3 : (v - 16 / 116) / 7.787));
  return [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z];
}
/** same hue angle; chroma is reduced until the colour is displayable */
export function sameHue(colour: readonly number[], dL: number, chroma: number): Rgb {
  const [L, a, b] = labOf(colour);
  const to = Math.min(95, Math.max(22, L + dL));
  for (let k = chroma; k >= 0; k -= 0.05) {
    const rgb = labToLinear([to, a * k, b * k]);
    if (rgb.every((v) => v >= -0.002 && v <= 1.002)) return rgb.map((v) => Math.min(1, Math.max(0, v))) as Rgb;
  }
  return labToLinear([to, 0, 0]).map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}

const STEPS_L = [0, -10, 10, -20, 20, -30, 30, -40], CHROMA = [1, 0.8, 1.2, 0.6, 0.45];
const AIM = 25;

/** Safety lamps in view, in core's sense of a pair that carries a distinction (different emission, one of them lit).
 *  Confusable pairs are pushed apart in lightness and saturation, hue kept, one change per lit lamp colour; any lamp
 *  colour may also go back to its authored one. Core holds a lit lamp near its colour, so this runs here, after the
 *  reply. As core's gate intends, no confusable pair may end up closer than the original, nor a distinct one confusable. */
export function separateLamps(sent: Snapshot, ov: Overrides, observer: CvdUniforms): { overrides: Overrides; separated: Set<string> } {
  const lit = litter(sent);
  // one colour = authored AND replied alike: lamps the reply treats differently are judged separately
  const groups = colourGroups(sent, inView(sent).filter((o) => isSafetyLamp(o))).flatMap((g) => {
    const split: Group[] = [];
    for (const o of g.members) {
      const home = split.find((s) => difference(lit.after(s.members[0], ov), lit.after(o, ov)) < 1);
      if (home) home.members.push(o); else split.push({ ...g, colour: lit.before(o), members: [o] });
    }
    return split;
  });
  const glows = groups.map((g) => g.members.some((o) => Math.max(...(o.emissive_rgb ?? [0])) > LIT));
  const pairs = groups.flatMap((a, i) => groups.slice(i + 1).map((b, k) => ({ i, j: i + 1 + k,
    original: seenDifference(observer, a.colour, b.colour), distinct: a.name !== b.name && difference(a.colour, b.colour) >= DISTINCT_DE })))
    .filter((p) => glows[p.i] || glows[p.j]);
  const current = groups.map((g) => lit.after(g.members[0], ov));
  const wanted = (p: (typeof pairs)[number]) => p.distinct && p.original < CONFUSABLE_DE;
  const broken = (p: (typeof pairs)[number]) =>
    seenDifference(observer, current[p.i], current[p.j]) < Math.min(p.original, CONFUSABLE_DE) - 1e-3;
  /** two lit lamps typical vision tells apart: how much of their separation (up to AIM) would be given up */
  const loss = (p: (typeof pairs)[number], d: number) => (p.distinct && glows[p.i] && glows[p.j] ? Math.max(0, Math.min(p.original, AIM) - d) : 0);
  const targets = pairs.filter((p) => wanted(p) || broken(p) || loss(p, seenDifference(observer, current[p.i], current[p.j])) > 1);
  const none = { overrides: ov, separated: new Set<string>() };
  if (!targets.length) return none;
  const involved = [...new Set(targets.flatMap((p) => [p.i, p.j]))];
  const options = groups.map((g, i) => {
    const kept = { colour: current[i], cost: -0.01, revert: false };
    if (!involved.includes(i)) return [kept];
    return [kept, { colour: g.colour, cost: 0, revert: true }, ...(!glows[i] ? [] : STEPS_L.flatMap((dL) => CHROMA.map((c) =>
      ({ colour: sameHue(g.colour, dL, c), cost: Math.abs(dL) / 400 + Math.abs(1 - c) / 10, revert: false }))))];
  });
  const pick = groups.map(() => 0);
  const score = (choice: number[]) => {
    const colour = choice.map((k, i) => options[i][k].colour);
    let violations = 0, passed = 0, sum = 0;
    for (const p of pairs) {
      const d = seenDifference(observer, colour[p.i], colour[p.j]);
      const floor = Math.min(p.original, CONFUSABLE_DE);
      if (d < floor - 1e-3) violations += floor - d;
      sum -= 8 * loss(p, d);
      if (wanted(p)) { passed += d >= CONFUSABLE_DE ? 1 : 0; sum += Math.min(d, AIM); }
    }
    return -1000 * violations + 100 * passed + sum - choice.reduce((s, k, i) => s + options[i][k].cost, 0);
  };
  let best = score(pick);
  // starting points: as replied, everything authored, and reds darker with greens lighter or the reverse
  for (const sign of [0, 2, 1, -1]) {
    const trial = groups.map((g, i) => {
      if (!sign || !involved.includes(i)) return 0;
      if (sign === 2 || !glows[i]) return 1;
      const dL = sign * (g.name === "RED" ? -20 : g.name === "GREEN" ? 20 : 0);
      return 2 + STEPS_L.indexOf(dL) * CHROMA.length;
    });
    let here = score(trial);
    for (let sweep = 0; sweep < 3; sweep++) {
      for (const i of involved) {
        for (let k = 0; k < options[i].length; k++) {
          const next = trial.slice(); next[i] = k;
          const s = score(next);
          if (s > here + 1e-9) { here = s; trial[i] = k; }
        }
      }
    }
    if (here > best) { best = here; pick.splice(0, pick.length, ...trial); }
  }
  const separated = new Set<string>(), palette = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p]));
  let touched = false;
  involved.forEach((i) => {
    if (!pick[i]) return;
    const chosen = options[i][pick[i]], T = chosen.colour;
    for (const o of groups[i].members) {
      if (chosen.revert) { touched = palette.delete(o.id) || touched; continue; }
      const E = lit.light(o);
      // a trace of reflectance, the rest emitted: the modelled lit colour is exactly T
      const albedo = T.map((t, k) => Math.min(0.08 * t, t / Math.max(E[k] * lit.exposure, 1e-6))) as Rgb;
      const emissive = T.map((t, k) => Math.max(0, t / lit.exposure - albedo[k] * E[k])) as Rgb;
      palette.set(o.id, { ...palette.get(o.id), id: o.id, albedo, emissive } as NonNullable<Overrides["palette_overrides"]>[number]);
      separated.add(o.id);
      touched = true;
    }
  });
  return touched ? { overrides: { ...ov, palette_overrides: [...palette.values()] }, separated } : none;
}

/** the override blended with the authored colours; 1 = as given */
export function withStrength(sent: Snapshot, ov: Overrides, strength: number): Overrides {
  if (strength >= 1) return ov;
  const by = new Map((sent.objects ?? []).map((o) => [o.id, o]));
  const mix = (a: readonly number[], b: readonly number[]) => a.map((v, k) => v + (b[k] - v) * strength) as Rgb;
  return { ...ov, palette_overrides: (ov.palette_overrides ?? []).flatMap((p) => {
    const o = by.get(p.id);
    if (!o) return [];
    const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
    return [{ ...p, albedo: mix(o.albedo_rgb, p.albedo), emissive: mix(em, (p.emissive ?? em) as Rgb) }];
  }) };
}
