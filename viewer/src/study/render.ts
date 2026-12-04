// What is drawn for each condition. The shader's per-tile `sim` switch is the only thing that simulates colour vision.
import type { Tile, Rect } from "../sim/view/layout";
import { isCorrected, isSimulated, type Condition, type Group } from "./types";

export interface RenderConfig { pane: "B" | "C"; sim: 0 | 1; corrected: boolean }

/** B = authored colours, C = corrected colours; sim 1 only for the control group's simulated arm */
export function renderConfig(condition: Condition, group: Group): RenderConfig {
  if (isSimulated(condition) && group === "cvd") throw new Error("refusing to simulate colour vision for a participant with CVD (would double-simulate)");
  return { pane: isCorrected(condition) ? "C" : "B", sim: isSimulated(condition) ? 1 : 0, corrected: isCorrected(condition) };
}

export const fullTile = (cfg: RenderConfig, w: number, h: number): Tile => {
  const all: Rect = { x: 0, y: 0, w, h };
  return { pane: cfg.pane, view: all, clip: all, sim: cfg.sim };
};

/** the renderer the engine draws through: whatever tiles it asks for, one full-size tile of this condition is drawn */
export function conditionRenderer<R extends { render(scene: never, camera: never, tiles: Tile[], targetW: number, fx?: never): void }>(
  real: R, config: () => RenderConfig,
): R {
  return new Proxy(real, {
    get(target, key, recv) {
      if (key !== "render") return Reflect.get(target, key, recv);
      return (scene: never, camera: never, tiles: Tile[], targetW: number, fx?: never) => {
        const c = config(), view = tiles[tiles.length - 1].view;
        target.render(scene, camera, [fullTile(c, view.w, view.h)], targetW, fx);
      };
    },
  });
}
