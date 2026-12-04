// Lamp assist: an extra, separate aid for red / amber / green lamps. NOT part of the (frozen) corrector: it never changes
// a scene colour, a label or a correction result. It draws a small overlay dot on the corrected panels only, using
//  - a luminance split (red darker, green lighter, in Oklab L: protan/deutan confuse red and green by hue, not by lightness),
//  - a pulse rate (red 2 Hz, amber 1 Hz, green steady; depth 0.35, below 3 Hz; off under "Reduce motion"),
//  - optionally a ring pattern (green single solid, amber dashed, red double).
import { gamutRgb, linearToOklab, type Rgb } from "./colour";

export type LampKind = "red" | "amber" | "green";
export const LAMP_KINDS: readonly LampKind[] = ["red", "amber", "green"];
export const LUMA_SPLIT: Record<LampKind, number> = { red: -0.12, amber: 0, green: 0.12 };
export const PULSE_HZ: Record<LampKind, number> = { red: 2, amber: 1, green: 0 };
export const PULSE_DEPTH = 0.35;
export type RingStyle = "double" | "dashed" | "solid";
export const RING: Record<LampKind, RingStyle> = { red: "double", amber: "dashed", green: "solid" };
/** reference lamp colours (linear) for the overlay dot */
export const LAMP_RGB: Record<LampKind, Rgb> = { red: [1, 0.05, 0.04], amber: [1, 0.45, 0.02], green: [0.05, 0.85, 0.15] };

export const isLampKind = (s: string): s is LampKind => s === "red" || s === "amber" || s === "green";

/** the luminance split alone: the colour of a lamp shown with its Oklab lightness moved by LUMA_SPLIT */
export function split(rgb: readonly number[], kind: LampKind): Rgb {
  const [L, a, b] = linearToOklab(rgb);
  return gamutRgb([Math.min(1, Math.max(0, L + LUMA_SPLIT[kind])), a, b]);
}

/** brightness factor of the pulse at time t seconds: 1 at the peak, 1 - PULSE_DEPTH at the trough; steady lamps stay 1 */
export function pulse(kind: LampKind, t: number, on = true): number {
  const hz = on ? PULSE_HZ[kind] : 0;
  return hz === 0 ? 1 : 1 - PULSE_DEPTH * (0.5 - 0.5 * Math.cos(2 * Math.PI * hz * t));
}

/** what the overlay dot shows for a lamp at time t (linear RGB) */
export function assisted(rgb: readonly number[], kind: LampKind, t: number, pulsing = true): Rgb {
  const k = pulse(kind, t, pulsing), c = split(rgb, kind);
  return [c[0] * k, c[1] * k, c[2] * k];
}

export interface LampSpot { id: string; kind: LampKind; rect: { x: number; y: number; w: number; h: number } }
