// docs/CORRECTION_V2.md E: the rendered-level reader. This file is the pure part; renderedReader.ts reads the GPU.
import { clamp01, type Rgb } from "./colour";

export const MIN_PIXELS = 4;
/** what one readback gives for each measurable object: median linear colour before the observer pass */
export type RenderedColours = ReadonlyMap<string, { before: Rgb; after: Rgb; pixels: number }>;
export interface RenderedReader { read(): RenderedColours }

/** `ids`: per pixel, 0 = nothing, k = names[k-1]. `before`/`after`: RGBA linear floats of the two renders.
 *  Edge pixels are dropped (3x3 erosion); objects left with fewer than MIN_PIXELS are not measurable. */
/** quickselect: afterwards a[k] is the k-th smallest and a[0..k) <= a[k] <= a(k..] */
function select(a: Float64Array, k: number) {
  let l = 0, r = a.length - 1;
  while (l < r) {
    const pivot = a[(l + r) >> 1]; let i = l, j = r;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    }
    if (k <= j) r = j; else if (k >= i) l = i; else return;
  }
}

export function maskMedians(
  ids: ArrayLike<number>, width: number, height: number, names: readonly string[],
  before: ArrayLike<number>, after: ArrayLike<number>,
): Map<string, { before: Rgb; after: Rgb; pixels: number }> {
  const inside: number[][] = names.map(() => []);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x, id = ids[at];
      if (!id) continue;
      let whole = true;
      for (let dy = -1; dy <= 1 && whole; dy++) for (let dx = -1; dx <= 1; dx++) if (ids[at + dy * width + dx] !== id) { whole = false; break; }
      if (whole) inside[id - 1]?.push(at);
    }
  }
  const out = new Map<string, { before: Rgb; after: Rgb; pixels: number }>();
  inside.forEach((pixels, k) => {
    if (pixels.length < MIN_PIXELS) return;
    const median = (data: ArrayLike<number>) => [0, 1, 2].map((c) => {
      const v = new Float64Array(pixels.length);
      for (let i = 0; i < pixels.length; i++) v[i] = data[4 * pixels[i] + c];
      const mid = v.length >> 1;
      select(v, mid);                                  // exact: the same value a full sort would put at `mid`
      if (v.length % 2) return clamp01(v[mid]);
      let lo = -Infinity; for (let i = 0; i < mid; i++) if (v[i] > lo) lo = v[i]; // after select, v[0..mid) are all <= v[mid]
      return clamp01((lo + v[mid]) / 2);
    }) as Rgb;
    out.set(names[k], { before: median(before), after: median(after), pixels: pixels.length });
  });
  return out;
}
