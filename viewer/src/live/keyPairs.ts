// "Key pairs" and "clear pairs worsened" of docs/CORRECTION.md. One selection from the ORIGINAL colours, so every
// correction path is judged on the same pairs under the same Machado simulation.
import { deltaLab, linearToLab, machado, type Observer, type Rgb } from "./colour";
import { colourName } from "./colourName";
import { CLUSTER_DE, PAIR_TYP, PROTECT_DE, targetOf, type PaletteObject } from "./paletteCorrector";

export const KEY_PAIRS = 10, CONFUSABLE = 10;
export type Outcome = "colour" | "cue" | "unresolved";
export interface KeyPair {
  a: string; b: string;
  names: [string, string];
  lamp: boolean;
  /** the lower of the two priorities */
  rank: number;
  typ: number; before: number; after: number; target: number;
  outcome: Outcome;
}
export interface Evaluation {
  /** at most KEY_PAIRS, never padded */
  key: KeyPair[];
  lamps: KeyPair[];
  /** every confusable group pair that fails by colour and has different names: where cues go */
  rows: KeyPair[];
  counts: { alreadyClear: number; colour: number; cue: number; unresolved: number };
  worsened: number;
  changed: number;
  /** DE00 of the changed objects' lit colours */
  shift: { mean: number; max: number };
}

/** `after`: the colours shown, for the objects that changed. `objects`: those in view, with original colours */
export function evaluatePairs(objects: readonly PaletteObject[], after: ReadonlyMap<string, Rgb>, observer: Observer): Evaluation {
  const sim = machado(observer);
  const items = [...objects].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id)).map((o) => {
    const shown = after.get(o.id) ?? o.rgb;
    const lab = linearToLab(o.rgb), before = linearToLab(sim(o.rgb));
    return { o, lab, before, shown: shown === o.rgb ? lab : linearToLab(shown), after: shown === o.rgb ? before : linearToLab(sim(shown)) };
  });
  // groups of one original colour, lamps apart; members stay in priority order
  const groups: (typeof items)[] = [];
  for (const it of items) {
    const home = groups.find((g) => g[0].o.lamp === it.o.lamp && deltaLab(g[0].lab, it.lab) <= CLUSTER_DE);
    if (home) home.push(it); else groups.push([it]);
  }
  const rows: (KeyPair & { high: number })[] = [];
  let alreadyClear = 0;
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      // each group's first member has its highest priority: the pair with the highest lower priority
      const x = groups[i][0], y = groups[j][0];
      const typ = deltaLab(x.lab, y.lab);
      if (typ < PAIR_TYP) continue;
      const before = deltaLab(x.before, y.before), target = targetOf(typ);
      if (before >= target) { alreadyClear++; continue; }
      if (before >= CONFUSABLE) continue;
      const shown = deltaLab(x.after, y.after);
      const names: [string, string] = [colourName(x.o.rgb), colourName(y.o.rgb)];
      rows.push({ a: x.o.id, b: y.o.id, names, lamp: x.o.lamp && y.o.lamp, rank: Math.min(x.o.priority, y.o.priority),
        high: Math.max(x.o.priority, y.o.priority), typ, before, after: shown, target,
        outcome: shown >= target ? "colour" : names[0] !== names[1] ? "cue" : "unresolved" });
    }
  }
  rows.sort((p, q) => q.rank - p.rank || p.before - q.before || p.a.localeCompare(q.a) || p.b.localeCompare(q.b));
  const key = rows.slice(0, KEY_PAIRS);
  let worsened = 0, changed = 0, sum = 0, max = 0;
  const moved = items.filter((it) => it.shown !== it.lab);
  for (const it of moved) {
    const d = deltaLab(it.lab, it.shown);
    if (d > 1e-3) { changed++; sum += d; max = Math.max(max, d); }
  }
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.after === a.before && b.after === b.before) continue;
      if (deltaLab(a.before, b.before) >= PROTECT_DE && deltaLab(a.after, b.after) < PROTECT_DE - 1e-6) worsened++;
    }
  }
  return { key, rows, lamps: rows.filter((r) => r.lamp), worsened, changed,
    counts: { alreadyClear, colour: key.filter((k) => k.outcome === "colour").length,
      cue: key.filter((k) => k.outcome === "cue").length, unresolved: key.filter((k) => k.outcome === "unresolved").length },
    shift: { mean: changed ? sum / changed : 0, max } };
}
export const headline = (e: Pick<Evaluation, "key" | "counts">) => `${e.counts.colour} of ${e.key.length} key pairs pass`;
