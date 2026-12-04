// Non-colour cues (docs/CORRECTION_V2.md G): shape + text from role and state, in the Corrected panel only, beside the
// object, sized by the panel, never over it.
import type { Rect } from "../sim/view/layout";
import type { EvaluationV2, Row } from "./evaluateV2";
import { cueSpec, GLYPH, type Shape } from "./cuesV2";
import type { ObjectV2 } from "./paletteCorrectorV2";
import { placeTags } from "./tagLayout";
import { textWidth } from "./textWidth";

/** the most cues that are not lamp cues; lamp cues are never dropped from the list */
export const MAX_CUES = 30, TAG_H = 16, GAP = 2;
/** reserved bands at the foot of the stage, in px: the controls hint (GUIDE_H, bottom) with the key box (CUEBAR_H) above it; and the panel-name chip. Tags keep off all three */
export const CUEBAR_H = 44, CHIP_H = 26, GUIDE_H = 36;
/** another cued object whose box fills more of the panel than this is background to a tag */
export const BACKGROUND = 0.2;
export interface Cue { id: string; name: string; shape: Shape; text: string; lamp: boolean }
/** `shown`: the shorter form used when the whole text found no free place (the label is then the tooltip); `leader`: a point on the object when the tag is not beside it */
export interface PlacedCue extends Cue { label: string; tag: Rect; shown?: string; leader?: { x: number; y: number } }
export const cueText = (c: Pick<Cue, "shape" | "text">) => `${GLYPH[c.shape]} ${c.text}`;
export const tagHeight = (paneHeight: number) => Math.round(Math.min(18, Math.max(12, 0.028 * paneHeight)));
/** the font the tag is drawn in (Overlay sets the same size); text is padded 6 px a side, plus its 1 px border */
export const cueFontPx = (h: number) => Math.round(h * 0.68);
export const cueFont = (h: number) => `600 ${cueFontPx(h)}px system-ui, sans-serif`;
const cuePad = (h: number) => Math.round(12 * (h / TAG_H)) + 2;
export const tagWidth = (label: string, h = TAG_H) => Math.ceil(textWidth(label, cueFont(h), cueFontPx(h))) + cuePad(h);

const NEEDS = new Set<Row["category"]>(["cue", "unresolved", "model-dependent"]);
/** v2.1 (4): decoration is not informational: no tag, whatever pair it is in */
const QUIET = new Set(["structure_decor", "surface_path", "neutral"]);
export const taggable = (o: Pick<ObjectV2, "lamp" | "role">) => o.lamp || !QUIET.has(o.role.replace(/ /g, "_"));

/** every lamp of a lamp-lamp key pair, always; then both objects of the other pairs colour does not settle */
export function cuesFor(e: Pick<EvaluationV2, "rows">, objects: readonly ObjectV2[]): Cue[] {
  const by = new Map(objects.map((o) => [o.id, o])), out = new Map<string, Cue>();
  let others = 0;
  for (const row of [...e.rows.filter((r) => r.lamp), ...e.rows.filter((r) => !r.lamp && NEEDS.has(r.category))]) {
    for (const [k, id] of [row.a, row.b].entries()) {
      const o = by.get(id);
      if (!o || out.has(id) || !taggable(o) || (!o.lamp && others >= MAX_CUES)) continue;
      if (!o.lamp) others++;
      const spec = cueSpec(o, row.names[k]);
      out.set(id, { id, name: row.names[k], shape: spec.shape, text: spec.text, lamp: o.lamp });
    }
  }
  return [...out.values()];
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** longest first: glyph + text, glyph + colour name, glyph alone. Lamp text is a one-word state already. */
export function cueVariants(c: Cue, h: number): { text: string; w: number }[] {
  const g = GLYPH[c.shape], texts = [cueText(c), c.lamp ? "" : `${g} ${c.name}`, g].filter((t, i, all) => t && all.indexOf(t) === i);
  return texts.map((text) => ({ text, w: tagWidth(text, h) }));
}

/**
 * Beside the object, nearest first: above, below, right, left. The whole text where it fits, else the colour name, else the
 * shape alone (the full text is the tooltip); a tag further than one tag from its object gets a leader line. `avoid`: areas
 * inside the bounds a tag may not cover (the panel's name chip). `omitted`: no place at all, the cue is hidden.
 */
export function placeCues(cues: readonly (Cue & { rect: Rect })[], bounds: Rect, h = TAG_H, avoid: readonly Rect[] = []): { placed: PlacedCue[]; omitted: number; omittedIds: string[] } {
  const small = (o: { rect: Rect }) => o.rect.w * o.rect.h <= BACKGROUND * bounds.w * bounds.h;
  const order = [...cues].sort((a, b) => Number(b.lamp) - Number(a.lamp));
  const got = placeTags(order.map((c) => ({ key: c.id, rect: c.rect, variants: cueVariants(c, h),
    veto: (t: Rect) => cues.some((o) => o !== c && small(o) && overlaps(t, o.rect)) })), bounds, h, avoid);
  const by = new Map(order.map((c) => [c.id, c]));
  const placed = got.placed.map((p): PlacedCue => {
    const { rect: _rect, ...cue } = by.get(p.key)!, label = cueText(cue);
    return { ...cue, label, tag: p.tag, ...(p.text !== label ? { shown: p.text } : {}), ...(p.leader ? { leader: p.leader } : {}) };
  });
  return { placed, omitted: got.hidden.length, omittedIds: got.hidden };
}
