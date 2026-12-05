// Phase 3E: whole-image metrics for the REAL rendered frames (evaluation code only; no corrector imports it). Ports of the offline definitions:
//   SSIM       eval/colours.to8 + skimage.metrics.structural_similarity(to8(A), to8(D), channel_axis=2, data_range=255): 7x7 uniform window, sample
//              covariance, K1 0.01, K2 0.03, border of 3 px cropped, mean over channels.
//   contrast   eval/addendum2.layered_contrast: Gaussian layers sigma 1,2,4,8 px of linear luminance, bands = layer(s-1) - layer(s); per band
//              ldr_diff, ratio, reversal; summary = mean over bands.
// Inputs are RGBA linear-sRGB float buffers (the two renders of ThreePanels.readLevels, before the observer pass). Parity against a scipy reference
// on fixed images: imageMetrics.test.ts + fixtures/image/*.json (eval_v2/image_parity.py).

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** eval/colours.to8 */
export const toSrgb8 = (l: number) => { const x = clamp01(l), e = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return Math.floor(e * 255 + 0.5); };

/** scipy 'reflect' (half-sample symmetric) index */
const reflect = (i: number, n: number) => { if (n === 1) return 0; const p = 2 * n; i = ((i % p) + p) % p; return i < n ? i : p - i - 1; };

/** 1-D correlation with the given centred kernel along x (axis 1) or y (axis 0), scipy 'reflect' boundary */
function filter1d(src: Float64Array, w: number, h: number, k: readonly number[], axis: 0 | 1): Float64Array {
  const r = (k.length - 1) >> 1, out = new Float64Array(src.length);
  if (axis === 1) {
    const idx = new Int32Array(w + 2 * r); for (let i = -r; i < w + r; i++) idx[i + r] = reflect(i, w);
    for (let y = 0; y < h; y++) { const row = y * w; for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < k.length; j++) s += k[j] * src[row + idx[x + j]]; out[row + x] = s; } }
  } else {
    const idx = new Int32Array(h + 2 * r); for (let i = -r; i < h + r; i++) idx[i + r] = reflect(i, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < k.length; j++) s += k[j] * src[idx[y + j] * w + x]; out[y * w + x] = s; }
  }
  return out;
}
const uniform = (src: Float64Array, w: number, h: number, size: number) => { const k = new Array(size).fill(1 / size); return filter1d(filter1d(src, w, h, k, 1), w, h, k, 0); };
/** scipy.ndimage.gaussian_filter (truncate 4, mode reflect) */
export function gaussian(src: Float64Array, w: number, h: number, sigma: number): Float64Array {
  const r = Math.floor(4 * sigma + 0.5), k: number[] = []; let t = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-0.5 * (i * i) / (sigma * sigma)); k.push(v); t += v; }
  const n = k.map((v) => v / t);
  return filter1d(filter1d(src, w, h, n, 1), w, h, n, 0);
}

/** channel `c` of an RGBA float buffer as 8-bit sRGB values (float64) */
const plane8 = (rgba: ArrayLike<number>, n: number, c: number) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = toSrgb8(rgba[4 * i + c]); return o; };

/** mean SSIM over the three channels of the two renders, as the offline ssim_ab computes it on 8-bit sRGB */
export function ssim8(a: ArrayLike<number>, b: ArrayLike<number>, w: number, h: number, win = 7): number {
  const n = w * h, np = win * win, cov = np / (np - 1), R = 255, C1 = (0.01 * R) ** 2, C2 = (0.03 * R) ** 2, pad = (win - 1) >> 1;
  if (w <= 2 * pad || h <= 2 * pad) return NaN;
  let total = 0;
  for (let c = 0; c < 3; c++) {
    const x = plane8(a, n, c), y = plane8(b, n, c), xx = new Float64Array(n), yy = new Float64Array(n), xy = new Float64Array(n);
    for (let i = 0; i < n; i++) { xx[i] = x[i] * x[i]; yy[i] = y[i] * y[i]; xy[i] = x[i] * y[i]; }
    const ux = uniform(x, w, h, win), uy = uniform(y, w, h, win), uxx = uniform(xx, w, h, win), uyy = uniform(yy, w, h, win), uxy = uniform(xy, w, h, win);
    let s = 0, m = 0;
    for (let j = pad; j < h - pad; j++) for (let i = pad; i < w - pad; i++) {
      const q = j * w + i, vx = cov * (uxx[q] - ux[q] * ux[q]), vy = cov * (uyy[q] - uy[q] * uy[q]), vxy = cov * (uxy[q] - ux[q] * uy[q]);
      s += ((2 * ux[q] * uy[q] + C1) * (2 * vxy + C2)) / ((ux[q] * ux[q] + uy[q] * uy[q] + C1) * (vx + vy + C2)); m++;
    }
    total += s / m;
  }
  return total / 3;
}

export interface LayeredContrast { ldr_diff: number; ratio: number; reversal: number; bands: { sigma: number; ldr_diff: number; ratio: number; reversal: number }[] }
/** eval/addendum2.layered_contrast on the luminance of the two renders (linear) */
export function layeredContrast(a: ArrayLike<number>, d: ArrayLike<number>, w: number, h: number, sig: readonly number[] = [1, 2, 4, 8]): LayeredContrast {
  const n = w * h, ya = new Float64Array(n), yd = new Float64Array(n);
  for (let i = 0; i < n; i++) { ya[i] = 0.2126 * a[4 * i] + 0.7152 * a[4 * i + 1] + 0.0722 * a[4 * i + 2]; yd[i] = 0.2126 * d[4 * i] + 0.7152 * d[4 * i + 1] + 0.0722 * d[4 * i + 2]; }
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { if (ya[i] < lo) lo = ya[i]; if (ya[i] > hi) hi = ya[i]; }
  const range = Math.max(hi - lo, 1e-6), bands: LayeredContrast["bands"] = [];
  let pa: Float64Array = ya, pd: Float64Array = yd;
  for (const s of sig) {
    const ca = gaussian(ya, w, h, s), cd = gaussian(yd, w, h, s);
    let ma = 0, md = 0, diff = 0, cnt = 0, rev = 0;
    const ba = new Float64Array(n), bd = new Float64Array(n);
    for (let i = 0; i < n; i++) { ba[i] = pa[i] - ca[i]; bd[i] = pd[i] - cd[i]; ma += Math.abs(ba[i]); md += Math.abs(bd[i]); diff += Math.abs(bd[i] - ba[i]); }
    const m = ma / n + 1e-12;
    for (let i = 0; i < n; i++) if (Math.abs(ba[i]) > 0.01 * range) { cnt++; if (Math.sign(bd[i]) !== Math.sign(ba[i])) rev++; }
    bands.push({ sigma: s, ldr_diff: diff / n / m, ratio: md / n / m, reversal: cnt ? rev / cnt : 0 });
    pa = ca; pd = cd;
  }
  const mean = (f: (b: LayeredContrast["bands"][number]) => number) => bands.reduce((t, b) => t + f(b), 0) / bands.length;
  return { ldr_diff: mean((b) => b.ldr_diff), ratio: mean((b) => b.ratio), reversal: mean((b) => b.reversal), bands };
}
