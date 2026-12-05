// Phase 3 Stage G: the Track B object-level metrics (eval_v2/metrics2.py separability + relationship) and observers M1/M2/M3, in TypeScript, for
// evaluating corrections inside the app. Evaluation code only: no corrector imports it. M1 = Machado (observerB1); M2 = eval_v2/observers2.m2_vienot
// (published constants below); M3 = eval/observers.m2_apply, whose cone-space matrices come from colour-science and are passed in (M3Params,
// exported by eval_v2/b1_parity.py). Checked against the Python reference on the parity fixtures (paletteCorrectorB1.test.ts).
import type { CvdKind } from "../cvd";
import type { Observer, Rgb } from "./colour";
import { de00B1, labB1, observerB1, violationOf, T_MAIN, PAIR_TYP } from "./paletteCorrectorB1";
import { ciede2000 } from "../sim/deltaE";
import type { Naturalness } from "./paletteCorrectorEnhanced";

type M = number[][];
const mul = (m: M, v: readonly number[]) => [0, 1, 2].map((r) => m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2]);
const clip = (v: number[]) => v.map((x) => Math.min(1, Math.max(0, x))) as Rgb;
function inv3(m: M): M {
  const [[a, b, c], [d, e, f], [g, h, i]] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
const mm = (a: M, b: M): M => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const V99_RGB2LMS: M = [[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]];
const V99: Record<CvdKind, M> = { protan: [[0, 2.02344, -2.52581], [0, 1, 0], [0, 0, 1]], deutan: [[1, 0, 0], [0.494207, 0, 1.24827], [0, 0, 1]], tritan: [[1, 0, 0], [0, 1, 0], [-0.395913, 0.801109, 0]] };
/** observers2.m2_vienot */
export function m2Vienot(o: Observer): (rgb: readonly number[]) => Rgb {
  if (o.severity <= 0) return (x) => [...x] as Rgb;
  const full = mm(mm(inv3(V99_RGB2LMS), V99[o.kind as CvdKind]), V99_RGB2LMS), s = o.severity;
  return (x) => clip(mul(full, x).map((v, i) => (1 - s) * x[i] + s * v));
}
/** eval/observers._m2_full(kind, 0): R2L, L2R, P1, P2, nsep, s_a2 */
export type M3Params = [M, M, M, M, number[], number];
/** eval/observers.m2_apply (cone shift 0) */
export function m3Brettel(o: Observer, p: M3Params): (rgb: readonly number[]) => Rgb {
  if (o.severity <= 0) return (x) => [...x] as Rgb;
  const [R2L, L2R, P1, P2, nsep, s2] = p, s = o.severity;
  return (x) => {
    const lms = mul(R2L, x), use2 = (lms[0] * nsep[0] + lms[1] * nsep[1] + lms[2] * nsep[2]) * s2 >= 0, proj = mul(use2 ? P2 : P1, lms);
    return clip(mul(L2R, lms.map((v, i) => (1 - s) * v + s * proj[i])));
  };
}
export type Sim = (rgb: readonly number[]) => Rgb;
export const triple = (o: Observer, m3: M3Params): [Sim, Sim, Sim] => [observerB1(o), m2Vienot(o), m3Brettel(o, m3)];

/** scipy.stats.kendalltau (tau-b) */
export function kendallTauB(x: readonly number[], y: readonly number[]): number {
  let P = 0, Q = 0, tx = 0, ty = 0;
  for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) {
    const a = Math.sign(x[i] - x[j]), b = Math.sign(y[i] - y[j]);
    if (a === 0 && b === 0) continue;
    if (a === 0) tx++; else if (b === 0) ty++; else if (a === b) P++; else Q++;
  }
  const d = Math.sqrt((P + Q + tx) * (P + Q + ty));
  return d > 0 ? (P - Q) / d : NaN;
}

export interface EvalObject { id: string; rgb: Rgb; tier1: boolean; nat: Naturalness }
export interface ObjectScores {
  n_pairs: number; R_M1?: number; R_M2?: number; R_M3?: number; R_all?: number; kendall_sub?: number;
  /** confusable movable pairs not robust (all three models >= 12) after correction: colour-only, cues not counted */
  unresolved: number;
  tier1_changed: number; viol_cap: number; viol_nat: number; viol_nan: number;
}
/** metrics2.View.conf_pairs + separability (movable only) + relationship + constraints.violations, on per-object colours. `D`: colour shown per object */
export function objectScores(objects: readonly EvalObject[], D: readonly Rgb[], pairs: readonly (readonly [number, number])[], obs3: [Sim, Sim, Sim]): ObjectScores {
  const A = objects.map((o) => o.rgb), P: [number, number][] = [];
  for (const [i, j] of pairs) {
    if (de00B1(A[i], A[j]) < PAIR_TYP) continue;
    if (Math.min(...obs3.map((f) => de00B1(f(A[i]), f(A[j])))) < T_MAIN) P.push([i, j]);
  }
  const out: ObjectScores = { n_pairs: 0, unresolved: 0, tier1_changed: 0, viol_cap: 0, viol_nat: 0, viol_nan: 0 };
  objects.forEach((o, k) => { const v = violationOf(o.rgb, D[k], o.nat, o.tier1); if (v === "tier1") out.tier1_changed++; else if (v === "cap") out.viol_cap++; else if (v === "nat") out.viol_nat++; else if (v === "nan") out.viol_nan++; });
  // relationship: over every object in a confusable pair (before the movable filter), M1
  const S = [...new Set(P.flat())].sort((a, b) => a - b);
  if (S.length >= 3) {
    const u: number[] = [], v: number[] = [], sim = obs3[0], X = S.map((k) => labB1(sim(D[k]))), L = S.map((k) => labB1(A[k]));
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { u.push(ciede2000(L[a], L[b])); v.push(ciede2000(X[a], X[b])); }
    out.kendall_sub = kendallTauB(u, v);
  }
  const mv = P.filter(([i, j]) => !(objects[i].tier1 && objects[j].tier1));
  out.n_pairs = mv.length;
  if (!mv.length) return out;
  const simD = obs3.map((f) => mv.map(([i, j]) => de00B1(f(D[i]), f(D[j]))));
  const rate = (ok: boolean[]) => ok.filter(Boolean).length / ok.length;
  out.R_M1 = rate(simD[0].map((d) => d >= T_MAIN)); out.R_M2 = rate(simD[1].map((d) => d >= T_MAIN)); out.R_M3 = rate(simD[2].map((d) => d >= T_MAIN));
  const robust = mv.map((_, n) => simD.every((s) => s[n] >= T_MAIN));
  out.R_all = rate(robust); out.unresolved = robust.filter((r) => !r).length;
  return out;
}
