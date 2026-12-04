// Text width for tag layout. The browser measures with the tag's own font; without a canvas (tests) a width that errs wide.
type Measurer = { font: string; measureText(s: string): { width: number } };
let ctx: Measurer | null | undefined;
const cache = new Map<string, number>();

function measurer(): Measurer | null {
  if (ctx !== undefined) return ctx;
  ctx = null;
  try {
    if (typeof OffscreenCanvas !== "undefined") ctx = new OffscreenCanvas(1, 1).getContext("2d") as unknown as Measurer;
    else if (typeof document !== "undefined" && !/jsdom/i.test(globalThis.navigator?.userAgent ?? "")) ctx = document.createElement("canvas").getContext("2d");
  } catch { ctx = null; }
  return ctx;
}

/** wide estimate: capitals and digits count 0.74 em, other letters 0.62 em, spaces 0.3 em */
export function estimateWidth(text: string, px: number): number {
  let em = 0;
  for (const ch of text) em += /[A-Z0-9×]/.test(ch) ? 0.74 : ch === " " ? 0.3 : 0.62;
  return em * px;
}

/** width in px of `text` set in `font` (a CSS font shorthand whose size is `px`) */
export function textWidth(text: string, font: string, px: number): number {
  const key = `${font}|${text}`, hit = cache.get(key);
  if (hit !== undefined) return hit;
  const m = measurer();
  let w: number;
  if (m) { m.font = font; w = m.measureText(text).width; } else w = estimateWidth(text, px);
  if (cache.size > 2000) cache.clear();
  cache.set(key, w);
  return w;
}

/** the longest start of `text` that fits in `max` px with an ellipsis; text that fits is returned as it is */
export function fitText(text: string, max: number, widthOf: (s: string) => number): string {
  if (widthOf(text) <= max) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (widthOf(`${text.slice(0, mid)}…`) <= max) lo = mid; else hi = mid - 1; }
  return `${text.slice(0, lo).trimEnd()}…`;
}
