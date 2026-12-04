// The cross-check observer of docs/CORRECTION_V2.md A: Vienot 1999 (protan, deutan) and Brettel 1997 (tritan), with
// the constants of the public-domain DaltonLens reference implementation (libDaltonLens.c). Never optimised against.
import { clamp01, type Observer, type Rgb, type Simulate } from "./colour";

export const VIENOT = {
  protan: [0.11238, 0.88762, 0.0, 0.11238, 0.88762, -0.0, 0.00401, -0.00401, 1.0],
  deutan: [0.29275, 0.70725, 0.0, 0.29275, 0.70725, -0.0, -0.02234, 0.02234, 1.0],
} as const;
export const BRETTEL_TRITAN = {
  plane1: [1.01277, 0.13548, -0.14826, -0.01243, 0.86812, 0.14431, 0.07589, 0.805, 0.11911],
  plane2: [0.93678, 0.18979, -0.12657, 0.06154, 0.81526, 0.1232, -0.37562, 1.12767, 0.24796],
  normal: [0.03901, -0.02788, -0.01113],
} as const;

const apply = (m: readonly number[], v: readonly number[]) =>
  [0, 1, 2].map((r) => clamp01(m[3 * r] * v[0] + m[3 * r + 1] * v[1] + m[3 * r + 2] * v[2])) as Rgb;

/** null below severity 1.0: there is no cross-check there */
export function secondSimulator(o: Observer): Simulate | null {
  if (o.severity < 1) return null;
  if (o.kind !== "tritan") { const m = VIENOT[o.kind]; return (rgb) => apply(m, rgb); }
  const { plane1, plane2, normal } = BRETTEL_TRITAN;
  return (rgb) => apply(rgb[0] * normal[0] + rgb[1] * normal[1] + rgb[2] * normal[2] >= 0 ? plane1 : plane2, rgb);
}
