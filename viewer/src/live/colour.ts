// The colour conversions of docs/CORRECTION.md. All RGB is linear sRGB in [0,1]; Lab is CIELAB (D65).
import { buildCvdUniforms, simulateCpu, type CvdKind } from "../cvd";
import { ciede2000 } from "../sim/deltaE";

export type Rgb = [number, number, number];
export type Triple = [number, number, number];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const srgbEncode = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const srgbDecode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const fromSrgb8 = (p: readonly number[]) => p.map((v) => srgbDecode(v / 255)) as Rgb;
export const toHex = (c: readonly number[]) =>
  "#" + c.map((v) => Math.round(255 * srgbEncode(clamp01(v))).toString(16).padStart(2, "0")).join("");

const WHITE: Triple = [0.95047, 1, 1.08883];
export const linearToXyz = ([r, g, b]: readonly number[]): Triple => [
  0.4124 * r + 0.3576 * g + 0.1805 * b, 0.2126 * r + 0.7152 * g + 0.0722 * b, 0.0193 * r + 0.1192 * g + 0.9505 * b];
export function linearToLab(c: readonly number[]): Triple {
  const [fx, fy, fz] = linearToXyz(c).map((v, i) => {
    const t = v / WHITE[i];
    return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116;
  });
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function linearToOklab([r, g, b]: readonly number[]): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function oklabToLinear([L, a, b]: readonly number[]): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const inGamut = (c: readonly number[]) => c.every((v) => v >= -1e-6 && v <= 1 + 1e-6);
/** L clamped; out of gamut: chroma bisected at constant L and hue, then channels clipped */
export function gamutRgb([L, a, b]: readonly number[]): Rgb {
  const l = clamp01(L);
  let rgb = oklabToLinear([l, a, b]);
  if (!inGamut(rgb)) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) {
      const k = (lo + hi) / 2;
      if (inGamut(oklabToLinear([l, a * k, b * k]))) lo = k; else hi = k;
    }
    rgb = oklabToLinear([l, a * lo, b * lo]);
  }
  return rgb.map(clamp01) as Rgb;
}

export interface Observer { kind: CvdKind; severity: number }
export type Simulate = (rgb: readonly number[]) => Rgb;
/** the existing Machado simulation at the observer's type and severity */
export function machado(o: Observer): Simulate {
  const u = buildCvdUniforms({ model: "machado", kind: o.kind, severity: o.severity });
  return (rgb) => simulateCpu(u, rgb as number[]).map(clamp01) as Rgb;
}
export const deltaE = (a: readonly number[], b: readonly number[]) => ciede2000(linearToLab(a), linearToLab(b));
export const deltaLab = ciede2000;
