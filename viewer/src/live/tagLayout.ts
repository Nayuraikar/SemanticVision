// Tag layout, shared by the cue tags (corrected panel) and the box names (first panel). Layout only.
// A tag is clamped inside its bounds and kept off its own object, the keep-off areas and every other tag. When the
// text does not fit a free place, a SHORTER form of it is used (name only, then the shape or dot alone), and the
// full text goes in the tooltip; tags that are not beside their object get a leader line to it. Text is cut with an
// ellipsis only when one word is wider than the panel. A tag with no place at all is hidden and counted.
import type { Rect } from "../sim/view/layout";
import { CHIP_H, CUEBAR_H, GUIDE_H } from "./cues";
import { fitText, textWidth } from "./textWidth";

export interface Variant { text: string; w: number }
export interface PlaceItem {
  key: string;
  /** the object the tag belongs to */
  rect: Rect;
  /** longest first */
  variants: Variant[];
  /** true: this place is not allowed (e.g. it covers another small cued object) */
  veto?: (tag: Rect) => boolean;
}
export interface Placed { key: string; variant: number; text: string; tag: Rect; /** point on the object, when the tag is not touching it */ leader: { x: number; y: number } | null }

const GAP = 2, RINGS = 11, NEAR = 1;
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, o: Rect) => a.x >= o.x - 1e-6 && a.y >= o.y - 1e-6 && a.x + a.w <= o.x + o.w + 1e-6 && a.y + a.h <= o.y + o.h + 1e-6;

export function placeTags(items: readonly PlaceItem[], bounds: Rect, h: number, avoid: readonly Rect[] = []): { placed: Placed[]; hidden: string[] } {
  const placed: Placed[] = [], hidden: string[] = [];
  for (const it of items) {
    const r = it.rect;
    let got: Placed | null = null;
    // near (touching, or one tag away) with the longest text that fits, then far with a leader line
    for (const maxRing of [NEAR, RINGS - 1]) {
      for (let v = 0; v < it.variants.length && !got; v++) {
        const w = Math.min(it.variants[v].w, Math.floor(bounds.w));
        const cx = (x: number) => Math.min(Math.max(x, bounds.x), Math.max(bounds.x, bounds.x + bounds.w - w));
        const cy = (y: number) => Math.min(Math.max(y, bounds.y), Math.max(bounds.y, bounds.y + bounds.h - h));
        for (let ring = maxRing === NEAR ? 0 : NEAR + 1; ring <= maxRing && !got; ring++) {
          const out = GAP + ring * (h + GAP);
          const above = r.y - h - out, below = r.y + r.h + out, right = r.x + r.w + out, left = r.x - w - out;
          const spots = [
            { x: cx(r.x + r.w / 2 - w / 2), y: above }, { x: cx(r.x + r.w / 2 - w / 2), y: below },
            { x: right, y: cy(r.y + r.h / 2 - h / 2) }, { x: left, y: cy(r.y + r.h / 2 - h / 2) },
            { x: cx(r.x), y: above }, { x: cx(r.x + r.w - w), y: below }, { x: cx(r.x + r.w - w), y: above }, { x: cx(r.x), y: below },
            { x: right, y: cy(r.y) }, { x: right, y: cy(r.y + r.h - h) }, { x: left, y: cy(r.y) }, { x: left, y: cy(r.y + r.h - h) },
          ];
          for (const s of spots) {
            const tag = { ...s, w, h };
            if (!inside(tag, bounds) || overlaps(tag, r) || avoid.some((a) => overlaps(tag, a)) || it.veto?.(tag) || placed.some((p) => overlaps(tag, p.tag))) continue;
            const c = { x: tag.x + w / 2, y: tag.y + h / 2 };
            got = { key: it.key, variant: v, text: it.variants[v].text, tag,
              leader: ring === 0 ? null : { x: Math.min(Math.max(c.x, r.x), r.x + r.w), y: Math.min(Math.max(c.y, r.y), r.y + r.h) } };
            break;
          }
        }
      }
    }
    if (got) placed.push(got); else hidden.push(it.key);
  }
  return { placed, hidden };
}

// ---- box names (the first panel) ----
export const TAG_FONT_PX = 10.5, BOX_TAG_H = 15;
/** padding 2 x 5, border 2 x 1, dot 7, gap 4 (live.css .lv-tag) */
const CHROME = 23, DOT_ONLY = 19;
export const BOX_TAG_FONT = `600 ${TAG_FONT_PX}px ui-monospace, monospace`;
export const boxTagText = (label: string, count: number) => `${label}${count > 1 ? ` ×${count}` : ""}`;
export const boxTagWidth = (text: string) => Math.ceil(textWidth(text, BOX_TAG_FONT, TAG_FONT_PX)) + CHROME;

export interface TagIn { key: string; rect: Rect; label: string; count: number }
export interface TagOut { key: string; x: number; y: number; w: number; text: string; full: string; shortened: boolean; cut: boolean; leader: { x: number; y: number } | null }

/** longest first: the name, its last word, the dot alone */
export function boxVariants(label: string, count: number, maxW: number): Variant[] {
  const full = boxTagText(label, count), last = boxTagText(label.trim().split(/\s+/).pop() ?? label, count);
  const out: Variant[] = [{ text: full, w: boxTagWidth(full) }];
  if (last !== full) out.push({ text: last, w: boxTagWidth(last) });
  out.push({ text: "", w: DOT_ONLY });
  // one word wider than the panel: the only case for an ellipsis
  if (out[0].w > maxW) { const text = fitText(full, maxW - CHROME, (s) => textWidth(s, BOX_TAG_FONT, TAG_FONT_PX)); out[0] = { text, w: maxW }; }
  return out;
}

/** x, y relative to the panel; `hidden`: the keys with no place */
/** what a panel's names keep off, in panel coordinates: its name chip, and the key box and controls hint at the foot of the stage */
export function paneAvoid(pane: Rect & { name: string }, stageH: number, named: boolean): Rect[] {
  const chipW = Math.ceil(textWidth(pane.name, "600 12px system-ui, sans-serif", 12)) + 20;
  const band = { x: -pane.x, y: stageH - GUIDE_H - CUEBAR_H - pane.y, w: 1e6, h: GUIDE_H + CUEBAR_H };
  return [...(named ? [{ x: (pane.w - chipW) / 2, y: pane.h - 8 - CHIP_H, w: chipW, h: CHIP_H }] : []), band];
}

export function layoutBoxTags(tags: readonly TagIn[], pane: { w: number; h: number }, avoid: readonly Rect[] = [], tagH = BOX_TAG_H): { tags: TagOut[]; hidden: string[] } {
  const items = tags.map((t) => ({ key: t.key, rect: t.rect, variants: boxVariants(t.label, t.count, pane.w) }));
  const got = placeTags(items, { x: 0, y: 0, w: pane.w, h: pane.h }, tagH, avoid);
  const by = new Map(tags.map((t) => [t.key, t]));
  return {
    hidden: got.hidden,
    tags: got.placed.map((p) => {
      const t = by.get(p.key)!, full = boxTagText(t.label, t.count);
      return { key: p.key, x: p.tag.x, y: p.tag.y, w: p.tag.w, text: p.text, full, shortened: p.text !== full, cut: p.text.endsWith("…"), leader: p.leader };
    }),
  };
}
