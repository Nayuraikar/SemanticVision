// The constrained palette correction of docs/CORRECTION_V2.md B, C, D and I. Pure: no scene, no renderer.
import { clamp01, deltaLab, gamutRgb, linearToLab, linearToOklab, machado, srgbDecode, srgbEncode, type Observer, type Rgb, type Triple } from "./colour";
import { colourName } from "./colourName";
import { cueSpec, distinctCues } from "./cuesV2";
import { secondSimulator } from "./secondSim";

export const TARGET_MIN = 12, TARGET_MAX = 25, MARGIN = 1.0, PAIR_TYP = 10, VIEW_DISTANCE = 0.5, NONLAMP_KEY = 20;
export const CLUSTER_DE = 2, MAX_PALETTE = 60, SHIFT_LIGHT = 30, SHIFT_OTHER = 20, BASE_WEIGHT = 0.25;
export const HUE_LIMIT = 15, HUE_TOLERANCE = 0.5, HUELESS = 0.02, PROTECT_DE = 8, PROTECT_CAP = 12, RENDER_SLACK = 1;
export const MAX_SWEEPS = 40, BISECTIONS = 14, UPDATE_CAP = 6;
const SAFETY = new Set(["RED", "ORANGE", "AMBER", "YELLOW", "GREEN"]);
const EPS = 1e-6;

export const targetOf = (typ: number) => Math.min(TARGET_MAX, Math.max(TARGET_MIN, typ));
export const floorOf = (before: number) => Math.min(before, PROTECT_CAP);

export type ProfileSource = "screening_estimate" | "clinician_assessed" | "manual";
export interface Profile extends Observer { subtype: string; source: ProfileSource }
export const profileOf = (o: Observer, source: ProfileSource): Profile =>
  ({ ...o, source, subtype: `${o.kind}${o.severity >= 1 ? "opia" : "omaly"}` });

export interface Box { x: number; y: number; w: number; h: number }
export interface ObjectV2 {
  id: string; rgb: Rgb; priority: number; held: boolean; lamp: boolean; area: number;
  role: string; state: string;
  /** view box, 0..1 of the view; only needed with geometry */
  box?: Box;
}
export const meaningOf = (o: Pick<ObjectV2, "role" | "state">) => `${o.role}|${o.state}`;

export interface Entry {
  key: string; rgb: Rgb; weight: number; held: boolean; lamp: boolean; role: string; state: string; area: number;
  members: ObjectV2[];
}

export function buildEntries(objects: readonly ObjectV2[]) {
  const order = [...objects].sort((a, b) => b.priority - a.priority || b.area - a.area || a.id.localeCompare(b.id));
  const entries: Entry[] = [], labs: Triple[] = [];
  let dropped = 0;
  for (const o of order) {
    const lab = linearToLab(o.rgb);
    const at = entries.findIndex((e, k) => e.lamp === o.lamp && e.held === o.held && meaningOf(e) === meaningOf(o)
      && deltaLab(labs[k], lab) <= CLUSTER_DE);
    if (at >= 0) { entries[at].members.push(o); entries[at].area += o.area; }
    else if (entries.length < MAX_PALETTE) {
      entries.push({ key: o.id, rgb: o.rgb, weight: o.priority, held: o.held, lamp: o.lamp, role: o.role, state: o.state,
        area: o.area, members: [o] });
      labs.push(lab);
    } else dropped++;
  }
  return { entries, dropped };
}

export interface View {
  aspect: number; /** objects the rendered reader can measure; absent: not known yet */ visible?: ReadonlySet<string>;
  /** v2.1: rendered "before" colour per measured object (docs/CORRECTION_V2_1.md 1) */
  rendered?: ReadonlyMap<string, Rgb>;
}
export interface KeyPair {
  i: number; j: number;
  /** the representative objects, of entry i and of entry j */
  a: string; b: string;
  lamp: boolean; rank: number; typ: number; before: number; target: number;
  /** v2.1: target - rendered before, for a pair clear at palette level but not as rendered; else 0 */
  deficit: number;
}
/** v2.1 (3): a rendered pair that must keep this palette-level difference; i, j entries */
export interface HardPair { i: number; j: number; need: number }
export interface Selection { key: KeyPair[]; /** already clear at palette and rendered level */ clear: KeyPair[]; hard?: HardPair[] }
export const needOf = (p: Pick<KeyPair, "target"> & { deficit?: number }) => p.target + (p.deficit ?? 0) + MARGIN;

const near = (a: Box, b: Box, aspect: number) =>
  Math.hypot((a.x + a.w / 2 - b.x - b.w / 2) * aspect, a.y + a.h / 2 - b.y - b.h / 2) < VIEW_DISTANCE * Math.hypot(aspect, 1);

/** `view` null: headless, every pair of the palette is a candidate. Objects must already be the visible ones. */
export function selectPairs(entries: readonly Entry[], observer: Observer, view: View | null): Selection {
  const sim = machado(observer);
  const lab = entries.map((e) => linearToLab(e.rgb)), seen = entries.map((e) => linearToLab(sim(e.rgb)));
  const found: KeyPair[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const x = entries[i], y = entries[j], lamp = x.lamp && y.lamp;
      if (meaningOf(x) === meaningOf(y) || (x.role === "neutral" && y.role === "neutral")) continue;
      const typ = deltaLab(lab[i], lab[j]);
      if (view && !lamp && typ < PAIR_TYP) continue;
      const hidden = (o: ObjectV2) => !!view?.visible && !view.visible.has(o.id);
      let a: ObjectV2 | undefined, b: ObjectV2 | undefined, rank = -1;
      for (const m of x.members) {
        if (Math.min(m.priority, y.weight) <= rank) break; // members are in priority order
        if (hidden(m)) continue;
        for (const n of y.members) {
          const low = Math.min(m.priority, n.priority);
          if (low <= rank) break;
          if (hidden(n)) continue;
          if (view && !lamp && !(m.box && n.box && near(m.box, n.box, view.aspect))) continue;
          a = m; b = n; rank = low;
          break;
        }
      }
      if (!a || !b) continue;
      const before = deltaLab(seen[i], seen[j]), target = targetOf(typ);
      const ra = view?.rendered?.get(a.id), rb = view?.rendered?.get(b.id);
      const rendered = ra && rb ? deltaLab(linearToLab(sim(ra)), linearToLab(sim(rb))) : Infinity;
      const deficit = !lamp && before >= target && rendered < target ? target - rendered : 0;
      found.push({ i, j, a: a.id, b: b.id, lamp, rank, typ, before, target, deficit });
    }
  }
  found.sort((p, q) => q.rank - p.rank || p.before - q.before || p.a.localeCompare(q.a) || p.b.localeCompare(q.b));
  const clear = found.filter((p) => p.before >= p.target && !p.lamp && !p.deficit);
  let others = 0;
  const key = found.filter((p) => p.lamp || ((p.before < p.target || p.deficit > 0) && others++ < NONLAMP_KEY));
  return { key, clear };
}

interface State { x: Triple; rgb: Rgb; lab: Triple; sim: Triple; shift: number }
/** `partial`: shown mid-way by the update cap; the next solve then starts cold and only the cap ties it to what is shown */
export interface Previous { original: Rgb; corrected: Rgb; lamp: boolean; meaning: string; partial?: boolean }
export type Convergence = "converged" | "sweep cap" | "update cap";
export interface SolvedPair extends KeyPair {
  after: number;
  /** the constraint (target + MARGIN) holds */
  met: boolean;
  /** the largest pair difference seen among admissible colours */
  best: number;
}
export interface Solved {
  entries: (Entry & { corrected: Rgb; shift: number })[];
  pairs: SolvedPair[];
  clear: KeyPair[];
  shift: { mean: number; max: number };
  status: Convergence; sweeps: number; warm: boolean;
}

export function shiftLimit(from: Triple, to: Triple) {
  return Math.abs(to[0] - from[0]) >= Math.hypot(to[1] - from[1], to[2] - from[2]) ? SHIFT_LIGHT : SHIFT_OTHER;
}
export function hueApart(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
const lch = ([L, a, b]: Triple): Triple => [L, Math.hypot(a, b), (Math.atan2(b, a) * 180) / Math.PI];
// a lamp is emissive: what colourName reads as BROWN (dim, orange-to-amber hue) is a dim amber lamp, and keeps the hue lock
export const isSafetyColour = (e: Pick<Entry, "lamp" | "rgb">) => { if (!e.lamp) return false; const n = colourName(e.rgb); return SAFETY.has(n) || n === "BROWN"; };
/** the hue lock on the colour as it is stored: its Oklab hue within HUE_LIMIT + HUE_TOLERANCE of `hue0` (or hueless) */
export const huePermitted = (hue0: number, rgb: Rgb) => { const [, c, h] = lch(linearToOklab(quantised(rgb))); return c < HUELESS || hueApart(h, hue0) <= HUE_LIMIT + HUE_TOLERANCE; };
/** the colour as it is stored: 8-bit sRGB per channel */
export const quantised = (rgb: Rgb): Rgb => rgb.map((v) => srgbDecode(Math.round(clamp01(srgbEncode(clamp01(v))) * 255) / 255)) as Rgb;
const range = (step: number, limit: number) => {
  const n = Math.round(limit / step);
  return Array.from({ length: 2 * n + 1 }, (_, k) => (k - n) * step);
};
const factors = (step: number) => Array.from({ length: Math.round(1.6 / step) + 1 }, (_, k) => k * step);

export function solvePalette(
  entries: readonly Entry[], selection: Selection, observer: Observer, previous: readonly Previous[] = [],
): Solved {
  const sim = machado(observer), n = entries.length;
  const lab0 = entries.map((e) => linearToLab(e.rgb));
  const ok0 = entries.map((e) => linearToOklab(e.rgb)), lch0 = ok0.map(lch);
  const safety = entries.map(isSafetyColour);
  const originals: State[] = entries.map((e, i) => ({ x: ok0[i], rgb: e.rgb, lab: lab0[i], sim: linearToLab(sim(e.rgb)), shift: 0 }));
  const before = originals.map((a) => originals.map((b) => deltaLab(a.sim, b.sim)));
  const floors = before.map((row) => row.map(floorOf));
  const hard = selection.hard ?? [];
  for (const h of hard) { floors[h.i][h.j] = floors[h.j][h.i] = Math.max(floors[h.i][h.j], h.need); }
  const isHard = (i: number, j: number) => hard.some((h) => (h.i === i && h.j === j) || (h.i === j && h.j === i));
  const guarded = entries.map((_, i) => entries.map((__, j) => j).filter((j) => j !== i && (before[i][j] >= PROTECT_DE || isHard(i, j))));
  const pairs = selection.key;
  const pairsOf = entries.map((_, i) => pairs.map((p, k) => (p.i === i || p.j === i ? k : -1)).filter((k) => k >= 0));
  const best = pairs.map((p) => p.before);

  const stateOf = (rgb: Rgb): State => {
    const lab = linearToLab(rgb);
    return { x: linearToOklab(rgb), rgb, lab, sim: linearToLab(sim(rgb)), shift: 0 };
  };
  /** the entry's colour limits; sets the shift */
  const within = (i: number, s: State) => {
    s.shift = deltaLab(lab0[i], s.lab);
    if (s.shift > shiftLimit(lab0[i], s.lab) + EPS) return false;
    if (!safety[i]) return true;
    // the hue of the colour as stored (8-bit), not of the real-valued candidate: quantising a saturated dark channel moves the hue
    return huePermitted(lch0[i][2], s.rgb);
  };
  let states = originals.slice();

  // warm start: the previous colour of the same entry, kept where limits and protection allow
  const prior: (State | null)[] = entries.map((e, i) => {
    const hit = previous.find((p) => p.lamp === e.lamp && p.meaning === meaningOf(e) && deltaLab(linearToLab(p.original), lab0[i]) <= CLUSTER_DE);
    return hit && !e.held ? stateOf(hit.corrected) : null;
  });
  const protectedOk = (i: number, s: State, all: readonly State[]) =>
    guarded[i].every((j) => deltaLab(s.sim, all[j].sim) >= floors[i][j] - EPS);
  let warm = false;
  const midWay = previous.some((p) => p.partial);
  prior.forEach((s, i) => {
    if (!midWay && s && within(i, s) && s.shift > EPS && protectedOk(i, s, states)) { states[i] = s; warm = true; }
  });

  const other = (p: KeyPair, i: number) => (p.i === i ? p.j : p.i);
  const apart = (k: number, all: readonly State[] = states) => deltaLab(all[pairs[k].i].sim, all[pairs[k].j].sim);
  const met = (k: number) => apart(k) >= needOf(pairs[k]) - EPS;
  /** limits, protection against the others as they are, and every already satisfied key pair of i */
  const admissible = (i: number, s: State, satisfied: readonly number[]) => within(i, s) && protectedOk(i, s, states)
    && satisfied.every((k) => deltaLab(s.sim, states[other(pairs[k], i)].sim) >= needOf(pairs[k]) - EPS);
  const satisfiedOf = (i: number, except = -1) => pairsOf[i].filter((k) => k !== except && met(k));

  /** candidate colours of the two stages */
  function* stages(i: number): Generator<Rgb[]> {
    const [L, a, b] = states[i].x, second = observer.kind === "tritan" ? 1 : 2;
    const at = (dL: number, d: number) => {
      const x: Triple = [L + dL, a, b];
      x[second] += d;
      return gamutRgb(x);
    };
    const safe = (dL: number, factor: number, dh: number) => {
      const c = lch0[i][1] * factor, h = ((lch0[i][2] + dh) * Math.PI) / 180;
      return gamutRgb([L + dL, c * Math.cos(h), c * Math.sin(h)]);
    };
    if (safety[i]) {
      yield range(0.01, 1).map((d) => gamutRgb([L + d, a, b]));
      yield factors(0.05).map((f) => safe(0, f, 0));
      yield range(0.04, 0.6).flatMap((dL) => factors(0.1).flatMap((f) => [-15, -7.5, 0, 7.5, 15].map((dh) => safe(dL, f, dh))));
    } else {
      yield range(0.01, 1).map((d) => at(d, 0));
      yield range(0.005, 0.3).map((d) => at(0, d));
      yield range(0.04, 0.6).flatMap((dL) => range(0.02, 0.3).map((d) => at(dL, d)));
    }
  }
  const blend = (from: State, to: State, k: number) => stateOf(gamutRgb(from.x.map((v, c) => v + (to.x[c] - v) * k) as Triple));
  /** the nearest point to `from` on the segment to `to` that passes; `to` passes */
  const project = (from: State, to: State, passes: (s: State) => boolean) => {
    let lo = 0, hi = 1, found = to;
    for (let k = 0; k < BISECTIONS; k++) {
      const mid = (lo + hi) / 2, s = blend(from, to, mid);
      if (passes(s)) { hi = mid; found = s; } else lo = mid;
    }
    return found;
  };

  /** moves entry i so that pair k meets its constraint; false: no admissible colour does */
  const solveOne = (i: number, k: number): boolean => {
    if (entries[i].held) return false;
    const partner = states[other(pairs[k], i)], need = needOf(pairs[k]), satisfied = satisfiedOf(i, k);
    const passes = (s: State) => deltaLab(s.sim, partner.sim) >= need - EPS && admissible(i, s, satisfied);
    for (const candidates of stages(i)) {
      let winner: State | null = null;
      for (const rgb of candidates) {
        const s = stateOf(rgb), d = deltaLab(s.sim, partner.sim);
        if (d < need && d <= best[k]) continue;
        if (!admissible(i, s, satisfied)) continue;
        if (d > best[k]) best[k] = d;
        if (d >= need - EPS && (!winner || s.shift < winner.shift)) winner = s;
      }
      if (winner) { states[i] = project(states[i], winner, passes); return true; }
    }
    return false;
  };
  const farthest = (i: number, k: number): State | null => {
    const partner = states[other(pairs[k], i)], satisfied = satisfiedOf(i, k);
    let found: State | null = null, most = apart(k);
    for (const candidates of stages(i)) {
      for (const rgb of candidates) {
        const s = stateOf(rgb), d = deltaLab(s.sim, partner.sim);
        if (d > most + EPS && admissible(i, s, satisfied)) { found = s; most = d; }
      }
    }
    return found;
  };

  let sweeps = 0, changed = true;
  // a pair that failed is not searched again until one of its colours, or a neighbour, has moved
  const failedAt = new Map<number, number>();
  let version = 0;
  while (changed && sweeps < MAX_SWEEPS) {
    changed = false; sweeps++;
    for (let k = 0; k < pairs.length; k++) {
      if (met(k) || failedAt.get(k) === version) continue;
      const { i, j } = pairs[k];
      const [low, high] = entries[i].weight < entries[j].weight
        || (entries[i].weight === entries[j].weight && entries[i].key.localeCompare(entries[j].key) > 0) ? [i, j] : [j, i];
      let done = solveOne(low, k) || solveOne(high, k);
      if (!done && !entries[low].held && !entries[high].held) {
        const saved = states.slice(), step = farthest(low, k);
        if (step) {
          states[low] = step;
          done = solveOne(high, k);
          if (!done) states = saved;
        }
      }
      if (done) { changed = true; version++; } else failedAt.set(k, version);
    }
  }

  // back towards the originals, lowest priority first, while everything satisfied stays satisfied
  const byPriority = entries.map((_, i) => i).sort((a, b) => entries[a].weight - entries[b].weight || entries[b].key.localeCompare(entries[a].key));
  for (const i of byPriority) {
    if (states[i] === originals[i]) continue;
    const satisfied = satisfiedOf(i);
    const home = stateOf(entries[i].rgb);
    if (admissible(i, home, satisfied)) states[i] = originals[i];
    else states[i] = project(originals[i], states[i], (s) => admissible(i, s, satisfied));
  }

  // update cap: no colour moves far from where it was shown; the next update continues (docs/CORRECTION_V2_1.md 2)
  let capped = false;
  if (previous.length) {
    const solved = states.slice();
    const cap = (i: number) => (prior[i] ? deltaLab(prior[i]!.lab, solved[i].lab) : 0);
    const over = solved.some((_, i) => cap(i) > UPDATE_CAP + EPS);
    if (over) {
      capped = true;
      // all colours move together by one fraction of their way, the largest whose biggest step is within the cap.
      // Protection is judged on the finished solve: a protected pair can dip on the way (moving one colour alone, or
      // all together, may pass below its floor before it recovers), so a capped step is not tested for it
      const reach = (i: number) => {
        let lo = 0, hi = 1;
        for (let k = 0; k < BISECTIONS; k++) {
          const mid = (lo + hi) / 2;
          if (deltaLab(prior[i]!.lab, blend(prior[i]!, solved[i], mid).lab) <= UPDATE_CAP) lo = mid; else hi = mid;
        }
        return lo;
      };
      const tMax = Math.min(1, ...solved.map((_, i) => (cap(i) > UPDATE_CAP + EPS ? reach(i) : 1)));
      states = solved.map((s, i) => (prior[i] && cap(i) > EPS ? blend(prior[i]!, s, tMax) : s));
      // an entry still over its own cap (blend rounding) goes back to its previous colour
      states = states.map((s, i) => (prior[i] && deltaLab(prior[i]!.lab, s.lab) > UPDATE_CAP + 1e-3 ? prior[i]! : s));
    }
  }
  const shown = states.map((s, i) => {
    const shift = deltaLab(lab0[i], s.lab);
    return shift > 1e-3 ? { rgb: s.rgb, shift } : { rgb: entries[i].rgb, shift: 0 };
  });
  return {
    entries: entries.map((e, i) => ({ ...e, corrected: shown[i].rgb, shift: shown[i].shift })),
    pairs: pairs.map((p, k) => ({ ...p, after: apart(k), met: met(k), best: Math.max(best[k], apart(k)) })),
    clear: selection.clear,
    status: capped ? "update cap" : changed ? "sweep cap" : "converged", sweeps, warm,
    shift: { mean: n ? shown.reduce((s, c) => s + c.shift, 0) / n : 0, max: shown.reduce((m, c) => Math.max(m, c.shift), 0) },
  };
}

/** the capped updates of one solve, run until no further update changes anything (docs/CORRECTION_V2_1.md 2) */
export function solveSequence(entries: readonly Entry[], selection: Selection, observer: Observer, maxUpdates = 60): { solved: Solved; updates: number } {
  let solved = solvePalette(entries, selection, observer), updates = 1;
  while (solved.status === "update cap" && updates < maxUpdates) {
    const was = JSON.stringify(solved.entries.map((e) => e.corrected));
    const next = solvePalette(entries, selection, observer, previousOfV2(solved));
    updates++;
    solved = next;
    if (JSON.stringify(next.entries.map((e) => e.corrected)) === was) break;
  }
  return { solved, updates };
}

export const previousOfV2 = (s: Solved): Previous[] =>
  s.entries.map((e) => ({ original: e.rgb, corrected: e.corrected, lamp: e.lamp, meaning: meaningOf(e), partial: s.status === "update cap" }));

// ---- members and objects ----------------------------------------------------------------------------------------
function offsetColour(own: Rgb, offset: Triple, k: number): Rgb {
  const base = linearToOklab(own), lab = linearToLab(own);
  const at = (f: number) => gamutRgb(base.map((v, c) => v + offset[c] * f) as Triple);
  const fits = (rgb: Rgb) => { const to = linearToLab(rgb); return deltaLab(lab, to) <= shiftLimit(lab, to) + EPS; };
  let rgb = at(k);
  if (fits(rgb)) return rgb;
  let lo = 0, hi = k;
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (fits(at(mid))) lo = mid; else hi = mid; }
  rgb = at(lo);
  return fits(rgb) ? rgb : own;
}

export interface Correction {
  entries: Entry[];
  /** only the objects whose colour changed */
  colours: Map<string, Rgb>;
  solved: Solved;
  dropped: number;
  guard: { halved: number; removed: number };
}

/** v2.1 (3): an object pair of the rendered picture and the palette-level difference it must keep */
export interface HardObjectPair { a: string; b: string; need: number }
/** the entry of an object: a member, else the entry of its meaning and colour */
export function entryIndexOf(entries: readonly Entry[], o: ObjectV2): number {
  const at = entries.findIndex((e) => e.members.some((m) => m.id === o.id));
  if (at >= 0) return at;
  const lab = linearToLab(o.rgb);
  return entries.findIndex((e) => e.lamp === o.lamp && e.held === o.held && meaningOf(e) === meaningOf(o) && deltaLab(linearToLab(e.rgb), lab) <= CLUSTER_DE);
}
export function hardEntries(entries: readonly Entry[], objects: readonly ObjectV2[], hard: readonly HardObjectPair[]): HardPair[] {
  const by = new Map(objects.map((o) => [o.id, o]));
  return hard.flatMap((h) => {
    const x = by.get(h.a), y = by.get(h.b);
    if (!x || !y) return [];
    const i = entryIndexOf(entries, x), j = entryIndexOf(entries, y);
    return i >= 0 && j >= 0 && i !== j ? [{ i, j, need: h.need }] : [];
  });
}

/** `reverted`: entry keys whose correction a rendered-level rollback removed (D2) */
export function correctObjectsV2(
  objects: readonly ObjectV2[], observer: Observer, view: View | null, previous: readonly Previous[] = [],
  reverted: ReadonlySet<string> = new Set(), hard: readonly HardObjectPair[] = [],
): Correction {
  const { entries, dropped } = buildEntries(objects);
  const selection = selectPairs(entries, observer, view);
  selection.hard = hardEntries(entries, objects, hard);
  const solved = solvePalette(entries, selection, observer, previous);
  return { ...applySolved(objects, entries, solved, observer, reverted), entries, solved, dropped };
}

/** member colours and the object-level guard. Also what a rendered-level rollback goes through, so protection at
 *  palette level still holds after it. `entries`: those of the solve; an object outside them takes a matching one */
export function applySolved(
  objects: readonly ObjectV2[], entries: readonly Entry[], solved: Solved, observer: Observer, reverted: ReadonlySet<string> = new Set(),
): { colours: Map<string, Rgb>; guard: { halved: number; removed: number } } {
  const sim = machado(observer);
  const offsets = solved.entries.map((e) => {
    if (e.shift <= EPS || reverted.has(e.key)) return null;
    const a = linearToOklab(e.rgb);
    return linearToOklab(e.corrected).map((v, k) => v - a[k]) as Triple;
  });
  const scale = offsets.map(() => 1);
  const entryOf = new Map<string, number>();
  entries.forEach((e, k) => e.members.forEach((m) => entryOf.set(m.id, k)));
  // an object that appeared since the solve, or changed state: the entry it matches
  const labs = entries.map((e) => linearToLab(e.rgb));
  for (const o of objects) {
    const k = entryOf.get(o.id);
    if (k !== undefined && entries[k].lamp === o.lamp && meaningOf(entries[k]) === meaningOf(o)
      && deltaLab(labs[k], linearToLab(o.rgb)) <= CLUSTER_DE) continue;
    entryOf.delete(o.id);
    const at = entries.findIndex((e, n) => e.lamp === o.lamp && e.held === o.held && meaningOf(e) === meaningOf(o)
      && deltaLab(labs[n], linearToLab(o.rgb)) <= CLUSTER_DE);
    if (at >= 0) entryOf.set(o.id, at);
  }
  const first = new Set(entries.map((e) => e.members[0]));
  const now = objects.map((o) => o.rgb), seen0 = objects.map((o) => linearToLab(sim(o.rgb))), seen = seen0.slice();
  const apply = (index: number) => {
    const o = objects[index], k = entryOf.get(o.id);
    now[index] = k === undefined || !offsets[k] || !scale[k] || o.held ? o.rgb
      : first.has(o) && scale[k] === 1 ? solved.entries[k].corrected : offsetColour(o.rgb, offsets[k]!, scale[k]);
    seen[index] = now[index] === o.rgb ? seen0[index] : linearToLab(sim(now[index]));
  };
  objects.forEach((_, i) => apply(i));
  const guard = { halved: 0, removed: 0 };
  const shiftOf = (x: number) => {
    const k = entryOf.get(objects[x].id);
    return k === undefined || now[x] === objects[x].rgb ? -1 : solved.entries[k].shift * scale[k];
  };
  for (;;) {
    let blame = -1;
    for (let i = 0; i < objects.length && blame < 0; i++) {
      if (now[i] === objects[i].rgb) continue;
      for (let j = 0; j < objects.length; j++) {
        if (i === j) continue;
        const was = deltaLab(seen0[i], seen0[j]);
        if (was < PROTECT_DE || deltaLab(seen[i], seen[j]) >= floorOf(was) - EPS) continue;
        blame = entryOf.get(objects[shiftOf(i) >= shiftOf(j) ? i : j].id)!;
        break;
      }
    }
    if (blame < 0) break;
    if (scale[blame] === 1) { scale[blame] = 0.5; guard.halved++; } else { scale[blame] = 0; guard.removed++; }
    objects.forEach((o, i) => { if (entryOf.get(o.id) === blame) apply(i); });
  }
  const colours = new Map<string, Rgb>();
  objects.forEach((o, i) => { if (now[i] !== o.rgb) colours.set(o.id, now[i]); });
  return { colours, guard };
}

// ---- classification (I) -------------------------------------------------------------------------------------------
export type Category = "clear" | "robust" | "model-dependent" | "unchecked" | "cue" | "unresolved";
export interface Levels { before: number; after: number }
export interface Judged {
  a: string; b: string; lamp: boolean; names: [string, string]; target: number;
  category: Category;
  palette: Levels; rendered: Levels | null;
  /** second model; null below severity 1.0 */
  second: { palette: number; rendered: number | null } | null;
  /** palette and rendered "after" differ by more than 3 */
  flagged: boolean;
}

export interface PairColours { a: [Rgb, Rgb]; b: [Rgb, Rgb] } // a: [first, second] before; b: after

export function judge(
  pair: Pick<KeyPair, "a" | "b" | "lamp" | "target">, objects: [ObjectV2, ObjectV2], shown: ReadonlyMap<string, Rgb>,
  observer: Observer, rendered: ReadonlyMap<string, { before: Rgb; after: Rgb }> | null,
  /** live: whether both cue tags could be placed */
  placed: (id: string) => boolean = () => true,
  /** another path's own palette-level "after"; "before" is always the original palette colours, the same for every path */
  paletteAfter?: [Rgb, Rgb],
): Judged {
  const sim = machado(observer), second = secondSimulator(observer);
  const de = (f: (c: readonly number[]) => Rgb, x: Rgb, y: Rgb) => deltaLab(linearToLab(f(x)), linearToLab(f(y)));
  const [x, y] = objects, after: [Rgb, Rgb] = [shown.get(x.id) ?? x.rgb, shown.get(y.id) ?? y.rgb];
  const shownAt = paletteAfter ?? after;
  const palette = { before: de(sim, x.rgb, y.rgb), after: de(sim, shownAt[0], shownAt[1]) };
  const rx = rendered?.get(x.id), ry = rendered?.get(y.id);
  const read = rx && ry ? { before: de(sim, rx.before, ry.before), after: de(sim, rx.after, ry.after) } : null;
  const cross = second ? { palette: de(second, shownAt[0], shownAt[1]), rendered: rx && ry ? de(second, rx.after, ry.after) : null } : null;
  const names: [string, string] = [colourName(x.rgb), colourName(y.rgb)];
  const t = pair.target;
  let category: Category;
  if (palette.before >= t && (!read || read.before >= t)) category = "clear";
  else if (palette.after >= t + MARGIN - EPS && (!read || read.after >= t)) {
    category = !cross ? "unchecked" : cross.palette >= t && (cross.rendered === null || cross.rendered >= t) ? "robust" : "model-dependent";
  } else {
    category = distinctCues(cueSpec(x, names[0]), cueSpec(y, names[1])) && placed(x.id) && placed(y.id) ? "cue" : "unresolved";
  }
  return { a: x.id, b: y.id, lamp: pair.lamp, names, target: t, category, palette, rendered: read, second: cross,
    flagged: !!read && Math.abs(read.after - palette.after) > 3 };
}

export const countCategories = (rows: readonly Judged[]) => {
  const out: Record<Category, number> = { clear: 0, robust: 0, "model-dependent": 0, unchecked: 0, cue: 0, unresolved: 0 };
  for (const r of rows) out[r.category]++;
  return out;
};
export function headlineV2(rows: readonly Judged[]) {
  const c = countCategories(rows);
  const extra = c["model-dependent"] ? `, ${c["model-dependent"]} model-dependent` : "";
  const unchecked = c.unchecked ? `, ${c.unchecked} by colour but not cross-checked` : "";
  return `${c.robust} of ${rows.length} key pairs separated by colour (robust)${unchecked}${extra}, ${c.cue} cue-assisted, ${c.unresolved} unresolved, ${c.clear} already clear`;
}

/** protection-set pairs (before >= 8) that ended below their floor, with `slack` (0 at palette level, 1 rendered) */
export function worsenedPairs(
  ids: readonly string[], before: readonly Triple[], after: readonly Triple[], slack: number,
): [string, string][] {
  const out: [string, string][] = [];
  const moved = before.map((b, i) => b !== after[i] && deltaLab(b, after[i]) > 1e-3);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      if (!moved[i] && !moved[j]) continue;
      const was = deltaLab(before[i], before[j]);
      if (was >= PROTECT_DE && deltaLab(after[i], after[j]) < floorOf(was) - slack - 1e-6) out.push([ids[i], ids[j]]);
    }
  }
  return out;
}

/** The entry that made object `id`'s CURRENT colour, to take back. Identity first: the entry that lists `id` as a member is the only candidate
 *  when there is one. If that entry has no correction (shift 0) or is already taken back there is nothing to take back for this object: -1,
 *  never another object's entry that merely looks similar. Only an object no entry lists (it appeared, or changed state, since the solve; the solve
 *  gave it the colour of the matching entry) falls back to colour: the NEAREST usable entry of the same lamp / hold / meaning class within
 *  CLUSTER_DE, none if none. -1: unresolved object or nothing usable. */
export function rollbackEntryOf(
  id: string, objects: readonly ObjectV2[], entries: readonly Entry[], shifts: readonly { shift: number }[], reverted: ReadonlySet<string>,
): number {
  const own = entries.findIndex((e) => e.members.some((m) => m.id === id));
  if (own >= 0) return !reverted.has(entries[own].key) && shifts[own].shift > 0 ? own : -1;
  const o = objects.find((x) => x.id === id);
  if (!o) return -1;
  const lab = linearToLab(o.rgb);
  let best = -1, bestDe = Infinity;
  entries.forEach((e, n) => {
    if (reverted.has(e.key) || !(shifts[n].shift > 0) || e.lamp !== o.lamp || e.held !== o.held || meaningOf(e) !== meaningOf(o)) return;
    const d = deltaLab(linearToLab(e.rgb), lab);
    if (d <= CLUSTER_DE && d < bestDe) { best = n; bestDe = d; }
  });
  return best;
}

export type PairIds = readonly [string, string];
/** a rollback being verified: the pairs it was meant to repair, and how many attempts have been made */
export interface RollbackState {
  pairs: PairIds[]; attempt: number;
  /** B1 guard (engine): the objects whose violation started this hold, and when the current phase began (sim seconds) */
  ids?: string[]; since?: number;
  /** keys of the entries this hold took back (B1 guard: put back for the probe) */
  taken?: string[];
  /** the temporary hold (engine): objects kept at their restored (original) colours while the pairs are verified */
  held?: ReadonlyMap<string, readonly [number, number, number]>;
  /** holding: the hold is applied; probing: released once, the next check must stay clean; rejected: the candidate is refused for good */
  phase?: "holding" | "probing" | "rejected";
}
export type RollbackStage = "none" | "damaged" | "members" | "reject";
export interface RollbackPlan {
  /** indices of the entries to take back together */
  take: number[]; state: RollbackState | null; stage: RollbackStage;
  /** a verified pair is still worsened and there is nothing left to take back */
  unrepaired: PairIds[];
}
const samePair = (a: PairIds, b: PairIds) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

/** Rollback of the rendered protection (docs/AUDIT_PHASE0.md, Phase 2). The entry to take back is the one that produced the
 *  CURRENT colour of each DAMAGED member of a worsened pair (`damaged`: the member's own rendered colour moved), not the entry
 *  with the largest shift. All entries are collected over all pairs and de-duplicated, so a shared entry is reverted once.
 *  `prior`: the state of the last rollback. Its pairs are re-checked: any still worsened escalates, first to both members'
 *  entries, then to rejecting the whole candidate (every recoloured entry), so an incompletely repaired rollback is never accepted. */
export function planRollback(
  worst: readonly PairIds[], objects: readonly ObjectV2[], entries: readonly Entry[], shifts: readonly { shift: number }[],
  reverted: ReadonlySet<string>, damaged: (id: string) => boolean, prior: RollbackState | null = null,
): RollbackPlan {
  const entryOf = (id: string) => rollbackEntryOf(id, objects, entries, shifts, reverted);
  const collect = (pairs: readonly PairIds[], pick: (id: string) => boolean) => {
    const out = new Set<number>();
    for (const pair of pairs) {
      let members = pair.filter(pick);
      if (!members.length) members = [...pair]; // no member can be told apart as damaged: take back both
      for (const id of members) { const k = entryOf(id); if (k >= 0) out.add(k); }
    }
    return [...out];
  };
  if (prior) {
    const remaining = worst.filter((p) => prior.pairs.some((q) => samePair(p, q)));
    if (remaining.length) {
      const attempt = prior.attempt + 1;
      const take = attempt === 1 ? collect(remaining, () => true) : entries.flatMap((e, n) => (!reverted.has(e.key) && shifts[n].shift > 0 ? [n] : []));
      return { take, state: take.length ? { pairs: remaining.map((p) => [p[0], p[1]] as PairIds), attempt } : null, stage: attempt === 1 ? "members" : "reject",
        unrepaired: take.length ? [] : remaining.map((p) => [p[0], p[1]] as PairIds) };
    }
  }
  if (!worst.length) return { take: [], state: null, stage: "none", unrepaired: [] };
  const take = collect(worst, damaged);
  return { take, state: take.length ? { pairs: worst.map((p) => [p[0], p[1]] as PairIds), attempt: 0 } : null, stage: take.length ? "damaged" : "none", unrepaired: [] };
}
