// The palette-level correction of docs/CORRECTION.md: pure, no scene, no renderer. Inspired by Kuhn et al. 2008,
// Lau et al. 2011 and Machado and Oliveira 2010; not a replication.
import { clamp01, deltaLab, gamutRgb, linearToLab, linearToOklab, machado, type Observer, type Rgb, type Triple } from "./colour";
import { colourName } from "./colourName";

export const ALPHA = 1.0, BETA = 1.0;
export const TARGET_MIN = 12, TARGET_MAX = 25, PAIR_TYP = 10;
export const CLUSTER_DE = 2, MAX_PALETTE = 60, MAX_SHIFT = 20, PROTECT_DE = 10, UPDATE_CAP = 8;
export const GAMMA_HOLD = 4.0, GAMMA_HIGH = 0.5, GAMMA_BASE = 1.0, LOW_P = 0.3, HIGH_P = 0.7;
export const STEPS = [0.08, 0.04, 0.02, 0.01], HUE_STEPS = [4, 2, 1, 0.5], HUE_LIMIT = 12, SWEEPS = 6;
const SAFETY = new Set(["RED", "ORANGE", "AMBER", "YELLOW", "GREEN"]);
const MIN_GAIN = 1e-9, EPS = 1e-6;

export const targetOf = (typ: number) => Math.min(TARGET_MAX, Math.max(TARGET_MIN, typ));

export interface PaletteColour { key: string; rgb: Rgb; weight: number; held: boolean; lamp: boolean; area: number }
export type PairStatus = "already clear" | "separated by colour" | "needs cue" | "unresolved";
export interface PairResult { i: number; j: number; typ: number; before: number; after: number; target: number; status: PairStatus }
export type Convergence = "converged" | "iteration cap" | "update cap";
export interface Previous { original: Rgb; corrected: Rgb; lamp: boolean }
export interface Solved {
  colours: (PaletteColour & { corrected: Rgb; shift: number; gamma: number })[];
  /** every correction pair (typ >= 10) */
  pairs: PairResult[];
  shift: { mean: number; max: number };
  status: Convergence;
  warm: boolean;
  loss: number;
  sweeps: number;
}

interface State { x: Triple; rgb: Rgb; lab: Triple; sim: Triple; shift: number }

export function pairStatus(before: number, after: number, target: number, a: readonly number[], b: readonly number[]): PairStatus {
  if (before >= target) return "already clear";
  if (after >= target) return "separated by colour";
  return colourName(a) !== colourName(b) ? "needs cue" : "unresolved";
}

export function correctPalette(palette: readonly PaletteColour[], observer: Observer, previous: readonly Previous[] = []): Solved {
  const sim = machado(observer), n = palette.length;
  const lab0 = palette.map((c) => linearToLab(c.rgb)), sim0 = palette.map((c) => linearToLab(sim(c.rgb)));
  const typ = lab0.map((a) => lab0.map((b) => deltaLab(a, b)));
  const before = sim0.map((a) => sim0.map((b) => deltaLab(a, b)));
  const partners = palette.map((_, i) => palette.map((__, j) => j).filter((j) => j !== i && typ[i][j] >= PAIR_TYP));
  const guarded = palette.map((_, i) => palette.map((__, j) => j).filter((j) => j !== i && before[i][j] >= PROTECT_DE));
  const weight = (i: number, j: number) => Math.min(palette[i].weight, palette[j].weight);
  const gamma = palette.map((c, i) => (c.held || c.weight < LOW_P || !partners[i].some((j) => before[i][j] < targetOf(typ[i][j]))
    ? GAMMA_HOLD : c.weight >= HIGH_P ? GAMMA_HIGH : GAMMA_BASE));
  const safety = palette.map((c) => c.lamp && SAFETY.has(colourName(c.rgb)));
  // search variables: OKLab, or OKLCh (hue in degrees) for safety colours
  const toX = (rgb: readonly number[], i: number): Triple => {
    const [L, a, b] = linearToOklab(rgb);
    return safety[i] ? [L, Math.hypot(a, b), (Math.atan2(b, a) * 180) / Math.PI] : [L, a, b];
  };
  const toRgb = (x: Triple, i: number): Rgb => {
    if (!safety[i]) return gamutRgb(x);
    const h = (x[2] * Math.PI) / 180;
    return gamutRgb([x[0], x[1] * Math.cos(h), x[1] * Math.sin(h)]);
  };
  const stateOf = (x: Triple, rgb: Rgb, i: number): State => {
    const lab = linearToLab(rgb);
    return { x, rgb, lab, sim: linearToLab(sim(rgb)), shift: deltaLab(lab0[i], lab) };
  };
  const home = x0();
  function x0() { return palette.map((c, i) => toX(c.rgb, i)); }
  const originals: State[] = palette.map((c, i) => ({ x: home[i], rgb: c.rgb, lab: lab0[i], sim: sim0[i], shift: 0 }));

  // warm start from the previous solution of the same colour
  const prior: (State | null)[] = palette.map((c, i) => {
    if (c.held) return null;
    const hit = previous.find((p) => p.lamp === c.lamp && deltaLab(linearToLab(p.original), lab0[i]) <= CLUSTER_DE);
    if (!hit) return null;
    const x = toX(hit.corrected, i);
    return stateOf(x, hit.corrected, i);
  });
  const valid = (states: readonly State[]) => states.every((s, i) => s.shift <= MAX_SHIFT + EPS
    && guarded[i].every((j) => deltaLab(s.sim, states[j].sim) >= PROTECT_DE - EPS)
    && (!safety[i] || hueApart(s.x[2], home[i][2]) <= HUE_LIMIT + EPS || s.x[1] < 0.01));
  let states: State[] = originals.map((s, i) => prior[i] ?? s);
  const warm = prior.some(Boolean) && valid(states);
  if (!warm) states = originals.slice();

  const local = (i: number, s: State) => {
    let pairs = 0;
    for (const j of partners[i]) pairs += weight(i, j) * Math.max(0, targetOf(typ[i][j]) - deltaLab(s.sim, states[j].sim));
    return (ALPHA * pairs) / 25 + BETA * gamma[i] * (s.shift / MAX_SHIFT) ** 2;
  };
  const order = palette.map((_, i) => i).filter((i) => !palette[i].held)
    .sort((a, b) => palette[b].weight - palette[a].weight || a - b);
  const first = observer.kind === "tritan" ? [0, 1] : [0, 2];
  let moved = false, cappedAt = false, sweeps = 0;
  for (let level = 0; level < STEPS.length; level++) {
    for (const phase of [0, 1]) {
      for (let sweep = 0; sweep < SWEEPS; sweep++) {
        moved = false; cappedAt = false; sweeps++;
        for (const i of order) {
          const axes = safety[i] ? (phase ? [0, 1, 2] : [0, 1]) : phase ? [0, 1, 2] : first;
          let current = local(i, states[i]);
          for (const axis of axes) {
            const step = safety[i] && axis === 2 ? HUE_STEPS[level] : STEPS[level];
            for (const sign of [1, -1]) {
              const x = states[i].x.slice() as Triple;
              x[axis] += sign * step;
              if (safety[i]) {
                if (x[1] < 0) continue;
                if (hueApart(x[2], home[i][2]) > HUE_LIMIT + EPS) continue;
              }
              const next = stateOf(x, toRgb(x, i), i);
              if (next.shift > MAX_SHIFT) continue;
              const loss = local(i, next);
              if (loss >= current - MIN_GAIN) continue;
              if (guarded[i].some((j) => deltaLab(next.sim, states[j].sim) < PROTECT_DE)) continue;
              const was = prior[i];
              if (was && deltaLab(was.lab, next.lab) > UPDATE_CAP) { cappedAt = true; continue; }
              states[i] = next; current = loss; moved = true;
              break;
            }
          }
        }
        if (!moved) break;
      }
    }
  }
  const status: Convergence = cappedAt ? "update cap" : moved ? "iteration cap" : "converged";
  const pairs: PairResult[] = [];
  let loss = 0;
  for (let i = 0; i < n; i++) {
    loss += BETA * gamma[i] * (states[i].shift / MAX_SHIFT) ** 2;
    for (const j of partners[i]) {
      if (j < i) continue;
      const after = deltaLab(states[i].sim, states[j].sim), target = targetOf(typ[i][j]);
      loss += (ALPHA * weight(i, j) * Math.max(0, target - after)) / 25;
      pairs.push({ i, j, typ: typ[i][j], before: before[i][j], after, target,
        status: pairStatus(before[i][j], after, target, palette[i].rgb, palette[j].rgb) });
    }
  }
  const colours = palette.map((c, i) => ({ ...c, corrected: states[i].shift > EPS ? states[i].rgb : c.rgb, shift: states[i].shift, gamma: gamma[i] }));
  return { colours, pairs, status, warm, loss, sweeps,
    shift: { mean: n ? colours.reduce((s, c) => s + c.shift, 0) / n : 0, max: colours.reduce((m, c) => Math.max(m, c.shift), 0) } };
}

function hueApart(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// ---- objects ---------------------------------------------------------------------------------------------------
export interface PaletteObject { id: string; rgb: Rgb; priority: number; held: boolean; lamp: boolean; area: number }

export function buildPalette(objects: readonly PaletteObject[]) {
  const order = [...objects].sort((a, b) => b.priority - a.priority || b.area - a.area || a.id.localeCompare(b.id));
  const palette: PaletteColour[] = [], labs: Triple[] = [], members: PaletteObject[][] = [];
  let dropped = 0;
  for (const o of order) {
    const lab = linearToLab(o.rgb);
    const at = palette.findIndex((c, k) => c.lamp === o.lamp && c.held === o.held && deltaLab(labs[k], lab) <= CLUSTER_DE);
    if (at >= 0) { members[at].push(o); palette[at].area += o.area; }
    else if (palette.length < MAX_PALETTE) {
      palette.push({ key: o.id, rgb: o.rgb, weight: o.priority, held: o.held, lamp: o.lamp, area: o.area });
      labs.push(lab); members.push([o]);
    } else dropped++;
  }
  return { palette, members, dropped };
}

/** a member's own colour moved by its palette colour's OKLab offset, scaled by `k`, never more than MAX_SHIFT */
function offsetColour(own: Rgb, offset: Triple, k: number): Rgb {
  const base = linearToOklab(own), lab = linearToLab(own);
  const at = (f: number) => gamutRgb(base.map((v, c) => v + offset[c] * f) as Triple);
  let rgb = at(k);
  if (deltaLab(lab, linearToLab(rgb)) <= MAX_SHIFT) return rgb;
  let lo = 0, hi = k;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (deltaLab(lab, linearToLab(at(mid))) <= MAX_SHIFT) lo = mid; else hi = mid;
  }
  rgb = at(lo);
  return rgb;
}

export interface ObjectCorrection {
  /** only the objects whose colour changed */
  colours: Map<string, Rgb>;
  solved: Solved;
  /** objects that did not fit the 60-colour palette */
  dropped: number;
  /** palette colours the object guard halved or removed */
  guard: { halved: number; removed: number };
}

export function correctObjects(objects: readonly PaletteObject[], observer: Observer, previous: readonly Previous[] = []): ObjectCorrection {
  const { palette, members, dropped } = buildPalette(objects);
  const solved = correctPalette(palette, observer, previous);
  const sim = machado(observer);
  const offsets = solved.colours.map((c) => {
    if (c.shift <= EPS) return null;
    const a = linearToOklab(c.rgb), b = linearToOklab(c.corrected);
    return b.map((v, k) => v - a[k]) as Triple;
  });
  const scale = offsets.map(() => 1);
  const colourOf = new Map<string, number>();
  members.forEach((list, k) => list.forEach((o) => colourOf.set(o.id, k)));
  const now = objects.map((o) => o.rgb), seen = objects.map((o) => linearToLab(sim(o.rgb)));
  const seen0 = seen.slice();
  const apply = (index: number) => {
    const o = objects[index], k = colourOf.get(o.id);
    now[index] = k === undefined || !offsets[k] || !scale[k] || o.held ? o.rgb : offsetColour(o.rgb, offsets[k]!, scale[k]);
    seen[index] = now[index] === o.rgb ? seen0[index] : linearToLab(sim(now[index]));
  };
  objects.forEach((_, i) => apply(i));
  const guard = { halved: 0, removed: 0 };
  // protection at object level
  for (;;) {
    let blame = -1;
    for (let i = 0; i < objects.length && blame < 0; i++) {
      if (now[i] === objects[i].rgb) continue;
      for (let j = 0; j < objects.length; j++) {
        if (i === j || deltaLab(seen[i], seen[j]) >= PROTECT_DE - EPS || deltaLab(seen0[i], seen0[j]) < PROTECT_DE) continue;
        const shiftOf = (x: number) => {
          const k = colourOf.get(objects[x].id);
          return k === undefined || now[x] === objects[x].rgb ? -1 : solved.colours[k].shift * scale[k];
        };
        blame = colourOf.get(objects[shiftOf(i) >= shiftOf(j) ? i : j].id)!;
        break;
      }
    }
    if (blame < 0) break;
    if (scale[blame] === 1) { scale[blame] = 0.5; guard.halved++; } else { scale[blame] = 0; guard.removed++; }
    objects.forEach((o, i) => { if (colourOf.get(o.id) === blame) apply(i); });
  }
  const colours = new Map<string, Rgb>();
  objects.forEach((o, i) => { if (now[i] !== o.rgb) colours.set(o.id, now[i].map(clamp01) as Rgb); });
  return { colours, solved, dropped, guard };
}

export const previousOf = (s: Solved): Previous[] =>
  s.colours.filter((c) => c.shift > EPS).map((c) => ({ original: c.rgb, corrected: c.corrected, lamp: c.lamp }));
