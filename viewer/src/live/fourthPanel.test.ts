import { describe, expect, it } from "vitest";
import { layoutPanes, PANE_NAMES } from "./engine";
import { paneUsesCorrected } from "../panels";

const s = { step: "experience", view: "three", split: 0.5 } as const;

describe("fourth panel: corrected colours without CVD simulation", () => {
  it("three view lays out A original, B as seen, C corrected as seen, D corrected unsimulated", () => {
    const { tiles, panes } = layoutPanes(s, 1600, 600);
    expect(tiles.map((t) => t.pane)).toEqual(["A", "B", "C", "D"]);
    expect(tiles.map((t) => t.sim)).toEqual([0, 1, 1, 0]);
    expect(panes.map((p) => p.name)).toEqual([...PANE_NAMES]);
    expect(PANE_NAMES).toHaveLength(4);
    expect(PANE_NAMES[3]).toMatch(/no simulation/i);
  });
  it("tiles are equal, side by side, inside the canvas without overlap", () => {
    const { panes } = layoutPanes(s, 1600, 600);
    for (let i = 1; i < panes.length; i++) expect(panes[i].x).toBeGreaterThanOrEqual(panes[i - 1].x + panes[i - 1].w);
    const last = panes[3];
    expect(last.x + last.w).toBeLessThanOrEqual(1600 + 1e-6);
    expect(new Set(panes.map((p) => Math.round(p.w))).size).toBe(1);
  });
  it("C and D sample the corrected render, A and B the original", () => {
    expect(["A", "B", "C", "D"].map((p) => paneUsesCorrected(p as never, false))).toEqual([false, false, true, true]);
    expect(["C", "D"].map((p) => paneUsesCorrected(p as never, true))).toEqual([false, false]); // hold-to-compare
  });
  it("split view and the original step are unchanged", () => {
    expect(layoutPanes({ ...s, view: "split" }, 1600, 600).tiles.map((t) => t.pane)).toEqual(["B", "C"]);
    expect(layoutPanes({ ...s, step: "original" }, 1600, 600).tiles.map((t) => t.pane)).toEqual(["B"]);
  });
});
