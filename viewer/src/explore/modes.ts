// Keys 1-4: which colours are drawn, and whether through the observer's vision (the existing CVD pass).
import { DEFAULT_VIEW, layoutTiles, type Tile } from "../sim/view/layout";

export type ViewKey = 1 | 2 | 3 | 4;
export const VIEW_MODES: Record<ViewKey, { name: string; source: "original" | "corrected"; feel: 0 | 1 }> = {
  1: { name: "Original", source: "original", feel: 0 },
  2: { name: "Corrected", source: "corrected", feel: 0 },
  3: { name: "Original as the observer sees it", source: "original", feel: 1 },
  4: { name: "Corrected as the observer sees it", source: "corrected", feel: 1 },
};

export function modeTiles(k: ViewKey, w: number, h: number): Tile[] {
  const { source, feel } = VIEW_MODES[k];
  const pane = source === "original" ? "A" : "C";
  return layoutTiles({ ...DEFAULT_VIEW, mode: "single", source, feel }, w, h).filter((t) => t.pane === pane);
}
