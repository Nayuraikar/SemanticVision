// What is on screen, judged by docs/CORRECTION_V2.md B, E, F, I: one selection from the ORIGINAL colours for every
// correction path.
import { deltaLab, linearToLab, machado, type Observer, type Rgb } from "./colour";
import { PROTECT_DE, buildEntries, countCategories, floorOf, judge, selectPairs, worsenedPairs, type Category, type Judged, type ObjectV2, type View } from "./paletteCorrectorV2";
import { proxyDiscriminability } from "./proxy";
import type { RenderedColours } from "./rendered";

export type Outcome = "colour" | "cue" | "unresolved" | "model-dependent" | "clear";
const OUTCOME: Record<Category, Outcome> = { robust: "colour", unchecked: "colour", clear: "clear", cue: "cue",
  "model-dependent": "model-dependent", unresolved: "unresolved" };

export interface Row extends Omit<Judged, "rendered"> {
  outcome: Outcome;
  /** the rendered level where measured, else the palette level */
  before: number; after: number;
  rendered: { before: number; after: number } | null;
  proxy: { before: number; after: number };
  states: [string, string];
}
export interface EvaluationV2 {
  /** the key pairs that are not already clear */
  key: Row[];
  lamps: Row[];
  /** every key pair, already clear ones included: m */
  rows: Row[];
  counts: Record<Category, number>;
  /** protection-set pairs made worse: at palette level over all objects in view, rendered over the measured ones */
  worsenedPalette: number; worsenedRendered: number; worsened: number;
  renderedWorst: [string, string][];
  changed: number;
  shift: { mean: number; max: number };
  /** summed luminance of the measured objects, corrected / original; null without a readback */
  litY: number | null;
  /** mean proxy discriminability over the pairs not already clear (NOT human performance); null: none */
  proxy: { before: number; after: number } | null;
  flagged: number;
  measured: number;
  /** rendered protection pairs with a changed member, clearly above their floor and within 1.5 of it (D3 d) */
  safe: string[]; tight: string[];
}

export interface EvaluateInput {
  objects: ObjectV2[];
  /** colour shown at palette level, for the changed objects */
  shown: ReadonlyMap<string, Rgb>;
  observer: Observer;
  view: View;
  rendered: RenderedColours | null;
  /** ids whose cue tag is on screen */
  placed: ReadonlySet<string>;
  /** the path's own palette level when it is not albedo/emissive: v1 and the old path judge modelled lit colours */
  native?: { original: ReadonlyMap<string, Rgb>; shown: ReadonlyMap<string, Rgb> };
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export const NEAR_FLOOR = 1.5;

export function evaluateV2({ objects, shown, observer, view, rendered, placed, native }: EvaluateInput): EvaluationV2 {
  const sim = machado(observer), seen = (c: Rgb) => linearToLab(sim(c));
  const visible = rendered ? new Set(rendered.keys()) : view.visible;
  const { entries } = buildEntries(objects);
  const selection = selectPairs(entries, observer, { ...view, visible,
    rendered: rendered ? new Map([...rendered].map(([id, r]) => [id, r.before] as [string, Rgb])) : undefined });
  const byId = new Map(objects.map((o) => [o.id, o]));
  const chosen = [...selection.key, ...selection.clear.filter((c) => !selection.key.includes(c))];
  const rows: Row[] = chosen.map((p) => {
    const pair: [ObjectV2, ObjectV2] = [byId.get(p.a)!, byId.get(p.b)!];
    const own = native && pair.map((o) => native.shown.get(o.id) ?? native.original.get(o.id) ?? o.rgb) as [Rgb, Rgb];
    const j = judge(p, pair, shown, observer, rendered, (id) => placed.has(id), own);
    const level = (when: "before" | "after") => pair.map((o) => {
      const r = rendered?.get(o.id);
      return seen(r ? r[when] : when === "after" ? shown.get(o.id) ?? o.rgb : o.rgb);
    });
    const proxyAt = (when: "before" | "after") => { const [a, b] = level(when); return proxyDiscriminability(a, b); };
    return { ...j, outcome: OUTCOME[j.category], before: (j.rendered ?? j.palette).before, after: (j.rendered ?? j.palette).after,
      proxy: { before: proxyAt("before"), after: proxyAt("after") }, states: [pair[0].state, pair[1].state] };
  });
  const paletteBefore = objects.map((o) => seen(native?.original.get(o.id) ?? o.rgb));
  const paletteAfter = objects.map((o, i) => { const c = (native?.shown ?? shown).get(o.id); return c ? seen(c) : paletteBefore[i]; });
  const worsenedPalette = worsenedPairs(objects.map((o) => o.id), paletteBefore, paletteAfter, 0).length;
  let renderedWorst: [string, string][] = [], litY: number | null = null;
  const safe: string[] = [], tight: string[] = [];
  if (rendered) {
    const ids = [...rendered.keys()];
    // only the objects whose colour changed can have moved a pair on their own account; the others carry reflections
    const before = ids.map((id) => seen(rendered.get(id)!.before));
    const after = ids.map((id, i) => (shown.has(id) ? seen(rendered.get(id)!.after) : before[i]));
    renderedWorst = worsenedPairs(ids, before, after, 1);
    for (let i = 0; i < ids.length; i++) {
      if (!shown.has(ids[i])) continue;
      for (let k = 0; k < ids.length; k++) {
        if (i === k || (k < i && shown.has(ids[k]))) continue;
        const was = deltaLab(before[i], before[k]);
        if (was >= PROTECT_DE) (deltaLab(after[i], after[k]) > floorOf(was) + NEAR_FLOOR ? safe : tight).push([ids[i], ids[k]].sort().join("|"));
      }
    }
    let was = 0, now = 0;
    for (const id of ids) { const r = rendered.get(id)! as { before: Rgb; after: Rgb; pixels?: number }, n = r.pixels ?? 1; was += n * luminance(r.before); now += n * luminance(r.after); }
    litY = was > 0 ? now / was : null;
  }
  let changed = 0, sum = 0, max = 0;
  for (const o of objects) {
    const c = shown.get(o.id);
    const d = c ? deltaLab(linearToLab(o.rgb), linearToLab(c)) : 0;
    if (d > 1e-2) { changed++; sum += d; max = Math.max(max, d); }
  }
  const open = rows.filter((r) => r.category !== "clear");
  const mean = (f: (r: Row) => number) => open.reduce((s, r) => s + f(r), 0) / open.length;
  return { rows, key: open, lamps: rows.filter((r) => r.lamp), counts: countCategories(rows), worsenedPalette,
    worsenedRendered: renderedWorst.length, worsened: worsenedPalette + renderedWorst.length, renderedWorst, changed,
    shift: { mean: changed ? sum / changed : 0, max }, litY,
    proxy: open.length ? { before: mean((r) => r.proxy.before), after: mean((r) => r.proxy.after) } : null,
    flagged: rows.filter((r) => r.flagged).length, measured: rendered?.size ?? 0, safe, tight };
}
