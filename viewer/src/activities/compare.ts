// Pure geometry and text for the comparison view: tiles, changed-object boxes, before/after colours.
import * as THREE from "three";
import { irradiance, litColor } from "../../../adapters/threejs/lighting";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { simulateCpu, type CvdUniforms } from "../cvd";
import { TILE_GAP, clamp, layoutTiles, DEFAULT_VIEW, type Rect, type Tile } from "../sim/view/layout";

export type CompareView = "divider" | "three";
export const COMPARE_NAMES: Record<CompareView, string> = {
  divider: "Original + draggable divider", three: "Three panels side by side",
};
export type HighlightStyle = "box" | "dot" | "off";
export const HIGHLIGHT_NAMES: Record<HighlightStyle, string> = {
  box: "Boxes around changed objects", dot: "Dots on changed objects", off: "Selected object only",
};

/** "divider": two equal frames, left = original, right = as seen | corrected, split at `divider` (0..1).
 *  `strength` scales the colour-blind simulation of the two "as you see it" views; display only. */
export function compareTiles(mode: CompareView, divider: number, strength: number, w: number, h: number): Tile[] {
  const s = clamp(strength, 0, 1);
  if (mode === "three") return layoutTiles(DEFAULT_VIEW, w, h).map((t) => ({ ...t, sim: t.sim * s }));
  const half = (w - TILE_GAP) / 2, x = half + TILE_GAP, cut = clamp(divider, 0, 1) * half;
  const right: Rect = { x, y: 0, w: half, h };
  return [
    { pane: "A", view: { x: 0, y: 0, w: half, h }, clip: { x: 0, y: 0, w: half, h }, sim: 0 },
    { pane: "B", view: right, clip: { x, y: 0, w: cut, h }, sim: s },
    { pane: "C", view: right, clip: { x: x + cut, y: 0, w: half - cut, h }, sim: s },
  ];
}

/** the object's box in canvas px inside the corrected tile; null if it is behind the camera or outside the clip */
export function screenRect(object: THREE.Object3D, camera: THREE.Camera, tile: Tile): Rect | null {
  const box = new THREE.Box3().setFromObject(object), p = new THREE.Vector3();
  if (box.isEmpty()) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
      .applyMatrix4(camera.matrixWorldInverse);
    if (p.z > -1e-3) continue;
    p.applyMatrix4(camera.projectionMatrix);
    const x = tile.view.x + ((p.x + 1) / 2) * tile.view.w, y = tile.view.y + ((1 - p.y) / 2) * tile.view.h;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 = Math.max(x0, tile.clip.x); x1 = Math.min(x1, tile.clip.x + tile.clip.w);
  y0 = Math.max(y0, tile.clip.y); y1 = Math.min(y1, tile.clip.y + tile.clip.h);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

type Rgb = [number, number, number];
export const hex = (c: readonly number[]) => `#${c.map((v) => {
  const x = Math.min(1, Math.max(0, v));
  return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0");
}).join("")}`;

export interface Swatches { before: string; after: string; beforeSeen: string; afterSeen: string }

/** the object's lit colour as sent and with the override, plain and through the observer model */
export function swatches(sent: Snapshot, applied: Overrides, id: string, observer: CvdUniforms): Swatches | null {
  const o = sent.objects?.find((x) => x.id === id), p = applied.palette_overrides?.find((x) => x.id === id);
  if (!o || !p) return null;
  const L = sent.lighting as Parameters<typeof irradiance>[0];
  const E = irradiance(L, (o.normal ?? null) as Rgb | null, (o.position ?? null) as Rgb | null, o.shadow_vis ?? null);
  const em = (o.emissive_rgb ?? [0, 0, 0]) as Rgb;
  const before = litColor(o.albedo_rgb as Rgb, em, E, L.exposure ?? 1);
  const after = litColor(p.albedo as Rgb, (p.emissive ?? em) as Rgb, E, L.exposure ?? 1);
  return {
    before: hex(before), after: hex(after),
    beforeSeen: hex(simulateCpu(observer, before)), afterSeen: hex(simulateCpu(observer, after)),
  };
}
