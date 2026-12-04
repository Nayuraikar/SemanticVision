// Screen-space boxes and labels: projected from mesh bounds every frame. No detector.
import type { Rect } from "../sim/view/layout";

/** blue (low) -> yellow -> red (the activity's highest) */
export const heatColour = (priority: number, top: number) => {
  const h = top > 0 ? Math.min(1, Math.max(0, priority / top)) : 0;
  return `hsl(${Math.round(215 * (1 - h))}, 95%, 58%)`;
};

export interface Item { id: string; label: string; priority: number; colour: string }
export interface ScreenBox extends Item { rect: Rect; ids: string[] }

const touching = (a: Rect, b: Rect, pad: number) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const union = (a: Rect, b: Rect): Rect => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};

/** Neighbouring boxes with the same label merge into one cluster box. A cluster takes its first item's values.
 *  `items` must come most important first. */
export function clusterBoxes<T extends Item & { rect: Rect }>(items: readonly T[], pad = 6, limit = 24): (T & { ids: string[] })[] {
  const out: (T & { ids: string[] })[] = [];
  for (const item of items) {
    const home = out.find((b) => b.label === item.label && touching(b.rect, item.rect, pad));
    if (home) { home.rect = union(home.rect, item.rect); home.ids.push(item.id); }
    else if (out.length < limit) out.push({ ...item, ids: [item.id] });
  }
  return out;
}
