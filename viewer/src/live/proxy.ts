// docs/CORRECTION_V2.md F: "proxy discriminability". A noisy nearest-centroid choice between the two simulated
// colours of a pair. NOT a measure of human performance.
import { deltaLab, type Triple } from "./colour";

export const SIGMA = 1.5, TRIALS = 1000, SEED = 20261202;
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** `a`, `b`: the observer-simulated colours in CIELAB */
export function proxyDiscriminability(a: Triple, b: Triple, seed = SEED): number {
  const random = mulberry32(seed);
  const noise = () => SIGMA * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let right = 0;
  for (let k = 0; k < TRIALS; k++) {
    const own = k < TRIALS / 2 ? a : b, other = own === a ? b : a;
    const sample: Triple = [own[0] + noise(), own[1] + noise(), own[2] + noise()];
    const d = deltaLab(sample, own), e = deltaLab(sample, other);
    right += d < e ? 1 : d === e ? 0.5 : 0;
  }
  return right / TRIALS;
}
