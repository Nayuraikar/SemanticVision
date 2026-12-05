// "Enhanced (two-tier)" corrector: a separate extension on top of v2 (docs/PROJECT_DESCRIPTION.md section 5.3).
// Tier 1 (signals, signs, lamps, emergency items) is exactly what v2 gives. Tier 2 (everything else) is moved along the
// axes the observer still sees (lightness + blue-yellow for protan/deutan, lightness + red-green for tritan) until each
// confusable pair reaches its v2 target (docs/CORRECTION_V2.md: target = min(25, max(12, normal DE00)), + MARGIN 1.0,
// simulated Machado DE00) or the per-object limits below. Pure: no scene, no renderer. Simulated DE00 only.
import { deltaLab, linearToLab, linearToOklab, machado, oklabToLinear, gamutRgb, type Observer, type Rgb, type Triple } from "./colour";
import {
  MARGIN, PAIR_TYP, PROTECT_DE, VIEW_DISTANCE, applySolved, buildEntries, correctObjectsV2, entryIndexOf, floorOf, hueApart, meaningOf, targetOf,
  type Box, type Correction, type Entry, type HardObjectPair, type ObjectV2, type Previous, type View,
} from "./paletteCorrectorV2";

/** "b1": experimental, the port of the offline B1 solver (paletteCorrectorB1.ts); not the default */
export type CorrectionVariant = "standard" | "enhanced" | "b1";
export const ENH_DL = 0.25, ENH_HUE = 90, ENH_RANGE = 0.3, ENH_STEP = 0.02, ENH_GREY_CHROMA = 0.08, ENH_HUELESS = 0.02;
export const ENH_MAX_PAIRS = 80, ENH_SWEEPS = 6, ENH_MIN_GAIN = 0.5;
const EPS = 1e-6;
const VEG_HUE: [number, number] = [85, 175];

export interface ObjectEnh extends ObjectV2 { /** class noun, for the tier and naturalness rules */ cls?: string }
const EMERGENCY = /fire|extinguisher|alarm|emergency|siren|ambulance|police|defibrillator|first.?aid|sign|signal|traffic.?light|brake/i;
const VEG = /plant|tree|grass|bush|hedge|foliage|leaf|leaves|shrub|lawn|flower|vegetation|palm/i;
const LIGHT_ONLY = /sky|road|asphalt|street|ground|floor|pavement|sidewalk|walkway|path|lane|wall|building|roof|ceiling|house|facade|terrain|soil|dirt|concrete|rail|track|ballast|platform/i;

/** Tier 1: meaning-bearing. Cones, bollards and other hazard-role objects are Tier 2 unless the class says emergency */
export const isTier1 = (o: ObjectEnh) => o.lamp || o.role === "status_indicator" || o.role === "wayfinding" || EMERGENCY.test(o.cls ?? "");
export type Naturalness = "light" | "veg" | "free";
export function naturalnessOf(o: ObjectEnh): Naturalness {
  const c = o.cls ?? "";
  if (VEG.test(c)) return "veg";
  if (LIGHT_ONLY.test(c) || o.role === "surface_path") return "light";
  return "free";
}
const ORDER: Naturalness[] = ["light", "veg", "free"];

const lch = ([L, a, b]: Triple): Triple => [L, Math.hypot(a, b), (((Math.atan2(b, a) * 180) / Math.PI) + 360) % 360];
const inGamut = (c: readonly number[]) => c.every((v) => v >= -1e-6 && v <= 1 + 1e-6);
const near = (a: Box, b: Box, aspect: number) =>
  Math.hypot((a.x + a.w / 2 - b.x - b.w / 2) * aspect, a.y + a.h / 2 - b.y - b.h / 2) < VIEW_DISTANCE * Math.hypot(aspect, 1);

export interface EnhPair {
  i: number; j: number; a: string; b: string; rank: number; typ: number; target: number; need: number; before: number;
  /** final simulated DE00 and verdict */
  after: number; met: boolean; limited: boolean;
}
export interface EnhResult {
  /** per entry (parallel to Correction.entries): the colour Enhanced shows; null = Tier 1 or held, v2's colour stands */
  final: (Rgb | null)[];
  tier1: boolean[];
  mode: Naturalness[];
  pairs: EnhPair[];
  dropped: number;
}
export interface CorrectionEnh extends Correction { enh?: EnhResult }

/** pure; entries and v2's solve in, Tier 2 colours out */
export function enhanceEntries(
  objects: readonly ObjectEnh[], base: Correction, observer: Observer, view: View | null,
): EnhResult {
  const { entries, solved } = base, n = entries.length, sim = machado(observer);
  const byId = new Map(objects.map((o) => [o.id, o]));
  const tier1 = entries.map((e) => e.members.some((m) => isTier1(byId.get(m.id) ?? m)));
  const mode = entries.map((e) => e.members.map((m) => naturalnessOf(byId.get(m.id) ?? m)).reduce((a, b) => (ORDER.indexOf(b) < ORDER.indexOf(a) ? b : a), "free" as Naturalness));
  const movable = entries.map((e, i) => !tier1[i] && !e.held && !e.lamp);
  const ok0 = entries.map((e) => linearToOklab(e.rgb)), lch0 = ok0.map(lch);
  const lab0 = entries.map((e) => linearToLab(e.rgb));
  const sim0 = entries.map((e) => linearToLab(sim(e.rgb)));
  const before0 = sim0.map((a) => sim0.map((b) => deltaLab(a, b)));

  const valid = (i: number, x: Triple): boolean => {
    if (Math.abs(x[0] - ok0[i][0]) > ENH_DL + EPS) return false;
    if (!inGamut(oklabToLinear(x))) return false;
    const [, c, h] = lch(x), [, c0, h0] = lch0[i];
    if (c0 < ENH_HUELESS) { if (c > ENH_GREY_CHROMA) return false; }
    else if (c >= ENH_HUELESS && hueApart(h, h0) > ENH_HUE + EPS) return false;
    if (mode[i] === "veg" && c >= ENH_HUELESS && (h < VEG_HUE[0] || h > VEG_HUE[1]) && !(c0 >= ENH_HUELESS && hueApart(h, h0) < 5)) return false;
    return true;
  };

  // current colours: Tier 1 as v2 shows them; Tier 2 start at v2's colour if natural, else the original
  interface St { x: Triple; rgb: Rgb; sim: Triple }
  const stOf = (rgb: Rgb): St => ({ x: linearToOklab(rgb), rgb, sim: linearToLab(sim(rgb)) });
  const cur: St[] = entries.map((e, i) => {
    const v2 = solved.entries[i].corrected as Rgb;
    if (!movable[i]) return stOf(v2);
    const s = stOf(v2);
    return solved.entries[i].shift > 0 && valid(i, s.x) ? s : stOf(e.rgb);
  });

  // pairs (v2's candidate rules, without its 20-pair cap)
  const all: EnhPair[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const x = entries[i], y = entries[j];
      if (meaningOf(x) === meaningOf(y) || (x.role === "neutral" && y.role === "neutral")) continue;
      if (!movable[i] && !movable[j] && !(tier1[i] || tier1[j])) continue;
      const typ = deltaLab(lab0[i], lab0[j]);
      if (typ < PAIR_TYP) continue;
      const hidden = (o: ObjectV2) => !!view?.visible && !view.visible.has(o.id);
      let a: ObjectV2 | undefined, b: ObjectV2 | undefined, rank = -1;
      for (const m of x.members) {
        if (hidden(m)) continue;
        for (const q of y.members) {
          const low = Math.min(m.priority, q.priority);
          if (low <= rank || hidden(q)) continue;
          if (view && !(m.box && q.box && near(m.box, q.box, view.aspect))) continue;
          a = m; b = q; rank = low;
        }
      }
      if (!a || !b) continue;
      const target = targetOf(typ);
      all.push({ i, j, a: a.id, b: b.id, rank, typ, target, need: target + MARGIN, before: before0[i][j], after: before0[i][j], met: false, limited: false });
    }
  }
  const pairOf = entries.map((_, i) => all.filter((p) => p.i === i || p.j === i));
  const confusable = all.filter((p) => p.before < p.target && (movable[p.i] || movable[p.j]))
    .sort((p, q) => q.rank - p.rank || p.before - q.before || p.a.localeCompare(q.a));
  const dropped = Math.max(0, confusable.length - ENH_MAX_PAIRS);
  const work = confusable.slice(0, ENH_MAX_PAIRS);
  const apart = (p: EnhPair) => deltaLab(cur[p.i].sim, cur[p.j].sim);
  const other = (p: EnhPair, i: number) => (p.i === i ? p.j : p.i);

  /** protection + clear pairs stay clear + never worse against Tier 1 neighbours */
  const allowed = (i: number, s: St) => {
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const d = deltaLab(s.sim, cur[j].sim);
      if (before0[i][j] >= PROTECT_DE && d < floorOf(before0[i][j]) - EPS) return false;
    }
    for (const p of pairOf[i]) {
      const j = other(p, i), d = deltaLab(s.sim, cur[j].sim);
      if (apart(p) >= p.need - EPS && d < p.need - EPS) return false;
      if (tier1[j] && d < Math.min(p.before, p.need) - EPS && d < apart(p) - EPS) return false;
    }
    return true;
  };

  const grid = (i: number): Triple[] => {
    const [L, a, b] = ok0[i], second = observer.kind === "tritan" ? 1 : 2, out: Triple[] = [];
    const nL = Math.round(ENH_DL / ENH_STEP), nD = Math.round(ENH_RANGE / ENH_STEP);
    for (let l = -nL; l <= nL; l++) {
      for (let d = mode[i] === "light" ? 0 : -nD; d <= (mode[i] === "light" ? 0 : nD); d++) {
        const x: Triple = [L + l * ENH_STEP, a, b];
        x[second] += d * ENH_STEP;
        if (valid(i, x)) out.push(x);
      }
    }
    return out;
  };
  const cost = (i: number, x: Triple) => Math.hypot(x[0] - ok0[i][0], x[1] - ok0[i][1], x[2] - ok0[i][2]);

  /** moves entry i for pair p; "met": reached need, "partial": improved within the limits, false: nothing */
  const move = (i: number, p: EnhPair): "met" | "partial" | false => {
    const partner = cur[other(p, i)], start = apart(p);
    let best: { s: St; d: number; c: number } | null = null, reach: { s: St; c: number } | null = null;
    for (const x of grid(i)) {
      const s = stOf(gamutRgb(x)), d = deltaLab(s.sim, partner.sim);
      if (d < start + ENH_MIN_GAIN) continue;
      const c = cost(i, x);
      if (d >= p.need - EPS) { if (reach && reach.c <= c) continue; if (!allowed(i, s)) continue; reach = { s, c }; continue; }
      if (reach || (best && best.d >= d)) continue;
      if (!allowed(i, s)) continue;
      best = { s, d, c };
    }
    if (reach) { cur[i] = reach.s; return "met"; }
    if (best) { cur[i] = best.s; return "partial"; }
    return false;
  };

  const failed = new Set<EnhPair>();
  for (let sweep = 0; sweep < ENH_SWEEPS; sweep++) {
    let changed = false;
    for (const p of work) {
      if (apart(p) >= p.need - EPS || (failed.has(p) && sweep > 0 && !changed)) continue;
      const [lo, hi] = entries[p.i].weight < entries[p.j].weight || (entries[p.i].weight === entries[p.j].weight && entries[p.i].key > entries[p.j].key)
        ? [p.i, p.j] : [p.j, p.i];
      let did = false;
      for (const k of [lo, hi]) {
        if (!movable[k] || apart(p) >= p.need - EPS) continue;
        if (move(k, p)) did = true;
      }
      if (did) changed = true; else failed.add(p);
    }
    if (!changed) break;
  }
  for (const p of work) { p.after = apart(p); p.met = p.after >= p.need - EPS; p.limited = !p.met; }
  const final = entries.map((e, i) => (movable[i] ? (deltaLab(lab0[i], linearToLab(cur[i].rgb)) > 1e-3 ? cur[i].rgb : e.rgb) : null));
  return { final, tier1, mode, pairs: work, dropped };
}

export function correctObjectsEnhanced(
  objects: readonly ObjectEnh[], observer: Observer, view: View | null, previous: readonly Previous[] = [],
  reverted: ReadonlySet<string> = new Set(), hard: readonly HardObjectPair[] = [],
): CorrectionEnh {
  const base = correctObjectsV2(objects, observer, view, previous, reverted, hard);
  // severity 0 and an identity observer never reach here, but stay safe
  if (observer.severity <= 0) return base;
  const enh = enhanceEntries(objects, base, observer, view);
  const out: CorrectionEnh = { ...base, enh };
  return { ...out, colours: coloursEnhanced(objects, out, observer, reverted) };
}

/** member colours: v2's (with its object guard) for Tier 1, Enhanced's entry colours for Tier 2 */
export function coloursEnhanced(
  objects: readonly ObjectEnh[], c: CorrectionEnh, observer: Observer, reverted: ReadonlySet<string> = new Set(),
): Map<string, Rgb> {
  const colours = applySolved(objects, c.entries, c.solved, observer, reverted).colours;
  if (!c.enh) return colours;
  for (const o of objects) {
    if (o.held || o.lamp || isTier1(o)) continue;
    const k = entryIndexOf(c.entries, o);
    if (k < 0 || c.enh.tier1[k] || reverted.has(c.entries[k].key)) continue;
    const final = c.enh.final[k];
    if (!final) continue;
    const e = c.entries[k];
    if (final === e.rgb) { colours.delete(o.id); continue; }
    const a = linearToOklab(e.rgb), f = linearToOklab(final), own = linearToOklab(o.rgb);
    colours.set(o.id, o.rgb === e.rgb || o.rgb.every((v, q) => v === e.rgb[q]) ? final : gamutRgb(own.map((v, q) => v + f[q] - a[q]) as Triple));
  }
  return colours;
}

/** counts for a report: robust (met, colour only), cue-assisted and unresolved are decided by the caller's cue rule */
export const summariseEnh = (e: EnhResult) => ({
  pairs: e.pairs.length, met: e.pairs.filter((p) => p.met).length, limited: e.pairs.filter((p) => p.limited).length, dropped: e.dropped,
});
export type { Entry };
