// B1 (Phase 3): a faithful port of the offline maximin palette assignment eval_v2/methods/b1.py, with its problem definition
// (eval_v2/methods/common.Prob) and hard-constraint repair (eval_v2/constraints.py). The offline file is the reference; parity is tested
// against its outputs (eval_v2/b1_parity.py -> fixtures/b1, paletteCorrectorB1.test.ts). Pure: no scene, no renderer, no engine.
// Layers: (1) colour primitives exactly as eval/colours.py + colour-science 0.4.7; (2) the solver (runB1), one shot, object level;
// (3) validateB1: hard constraints re-checked on the output, violating objects restored and reported; (4) adapters from the app's objects
// (pairs from the rendered id buffer, as eval/objects.pairs_near, or from view boxes) and correctObjectsB1, which returns the app's
// Correction shape so the engine's apply / rollback / hold machinery works unchanged. Rendered-colour input (Phase 4) enters as B1Object.rgb.
import { machadoMatrix, type CvdKind } from "../cvd";
import { ciede2000 } from "../sim/deltaE";
import { linearToLab, linearToOklab, type Observer, type Rgb, type Triple } from "./colour";
import { isTier1, naturalnessOf, type CorrectionEnh, type Naturalness, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { buildEntries, HUE_LIMIT, HUE_TOLERANCE, huePermitted, isSafetyColour, type Solved, type View } from "./paletteCorrectorV2";

// ---- (1) colour primitives (eval/colours.py: XYZ by the 4-digit sRGB matrix of eval/observers.SRGB2XYZ; Lab white = D65 from its xy) ----
const SRGB2XYZ = [[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]];
const WHITE: Triple = [0.9504559270516716, 1.0, 1.0890577507598784];
const OK_M1 = [[0.8189330101, 0.3618667424, -0.1288597137], [0.0329845436, 0.9293118715, 0.0361456387], [0.0482003018, 0.2643662691, 0.633851707]];
const OK_M2 = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
function inv3(m: number[][]): number[][] {
  const [[a, b, c], [d, e, f], [g, h, i]] = m, A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g, det = a * A + b * B + c * Cc;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [Cc / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
const XYZ2SRGB = inv3(SRGB2XYZ), OK_M1I = inv3(OK_M1), OK_M2I = inv3(OK_M2);
const mul = (m: number[][], v: readonly number[]): Triple => [m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
const spow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
const pmod = (v: number, m: number) => ((v % m) + m) % m;
export const xyzB1 = (l: readonly number[]) => mul(SRGB2XYZ, l);
export function labB1(l: readonly number[]): Triple {
  const [fx, fy, fz] = xyzB1(l).map((v, i) => { const t = v / WHITE[i]; return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116; });
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export const oklabB1 = (l: readonly number[]): Triple => mul(OK_M2, mul(OK_M1, xyzB1(l)).map((v) => spow(v, 1 / 3)));
export const oklabToLinB1 = (o: readonly number[]): Triple => mul(XYZ2SRGB, mul(OK_M1I, mul(OK_M2I, o).map((v) => spow(v, 3))));
export const de00B1 = (a: readonly number[], b: readonly number[]) => ciede2000(labB1(a), labB1(b));
export const hueApartB1 = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
/** eval/observers.m1_apply: linear sRGB @ Machado(kind, severity)^T, clipped. Severity 0 is the identity */
export function observerB1(o: Observer): (rgb: readonly number[]) => Rgb {
  if (o.severity <= 0) return (rgb) => [rgb[0], rgb[1], rgb[2]].map((v) => Math.min(1, Math.max(0, v))) as Rgb;
  const M = machadoMatrix(o.kind as CvdKind, o.severity);
  return (c) => [0, 1, 2].map((r) => Math.min(1, Math.max(0, M[3 * r] * c[0] + M[3 * r + 1] * c[1] + M[3 * r + 2] * c[2]))) as Rgb;
}

// ---- constraints.py ----
export const DL = 0.25, HUE = 90.0, VEG_HUE: [number, number] = [85.0, 175.0], LIGHT_HUE = 10.0, VEG_KEEP = 5.0, GREY_C = 0.08, HUELESS = 0.02, MARGIN_DEG = 1.0;
export const lchB1 = (ok: readonly number[]): Triple => [ok[0], Math.hypot(ok[1], ok[2]), pmod((Math.atan2(ok[2], ok[1]) * 180) / Math.PI + 360, 360)];
export const okFrom = (L: number, c: number, h: number): Triple => { const r = (h * Math.PI) / 180; return [L, c * Math.cos(r), c * Math.sin(r)]; };
const inGamut = (l: readonly number[], eps = 1e-6) => l.every((v) => v >= -eps && v <= 1 + eps);
const clampHue = (h: number, h0: number, w: number) => { const d = pmod(h - h0 + 180, 360) - 180; return pmod(h0 + Math.min(w, Math.max(-w, d)), 360); };
const npClip = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
/** constraints.repair_one: project a candidate Oklab colour onto the allowed set for an object with original ok0 and naturalness nat; linear sRGB out */
export function repairOne(ok: readonly number[], ok0: readonly number[], nat: Naturalness, hueCap = HUE, dl = DL): Rgb {
  const [L0, c0, h0] = lchB1(ok0);
  let [L, c, h] = lchB1(ok);
  L = npClip(L, Math.max(0.02, L0 - dl), Math.min(0.98, L0 + dl));
  if (!Number.isFinite(c + h)) { c = c0; h = h0; }
  if (c0 < HUELESS) {
    c = Math.min(c, GREY_C);
    if (c >= HUELESS && nat === "veg") h = npClip(h, VEG_HUE[0] + 0.5, VEG_HUE[1] - 0.5);
    if (c >= HUELESS && nat === "light") c = HUELESS - 1e-3;
  } else if (nat === "light") h = clampHue(h, h0, LIGHT_HUE - MARGIN_DEG);
  else {
    h = clampHue(h, h0, hueCap - MARGIN_DEG);
    if (nat === "veg" && c >= HUELESS && !(VEG_HUE[0] <= h && h <= VEG_HUE[1])) {
      const hb = npClip(h, VEG_HUE[0] + 0.5, VEG_HUE[1] - 0.5);
      h = hueApartB1(h, h0) < VEG_KEEP || hueApartB1(hb, h0) > hueCap - MARGIN_DEG ? h0 : hb;
    }
  }
  let lo = 0, hi = c, lin = oklabToLinB1(okFrom(L, c, h));
  if (!inGamut(lin)) {
    for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (inGamut(oklabToLinB1(okFrom(L, mid, h)))) lo = mid; else hi = mid; }
    c = lo; lin = oklabToLinB1(okFrom(L, c, h));
  }
  return lin.map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}
export interface Violations { tier1: number; nat: number; cap: number; nan: number; n_t2: number }
/** constraints.violations for one object: which hard constraint (if any) the output breaks */
export function violationOf(a: readonly number[], d: readonly number[], nat: Naturalness, tier1: boolean): "tier1" | "nat" | "cap" | "nan" | null {
  if (d.some((v) => Number.isNaN(v))) return "nan";
  if (tier1) return Math.max(...d.map((v, i) => Math.abs(v - a[i]))) > 1e-6 ? "tier1" : null;
  if (Math.max(...d.map((v, i) => Math.abs(v - a[i]))) <= 1e-4) return null;
  const [LA, cA, hA] = lchB1(oklabB1(a)), [LD, cD, hD] = lchB1(oklabB1(d)), dh = hueApartB1(hA, hD);
  if (Math.abs(LD - LA) > DL + 1e-3 || (cA >= HUELESS && cD >= HUELESS && dh > HUE + 1e-3)) return "cap";
  if (nat === "light" && cA >= HUELESS && cD >= HUELESS && dh >= LIGHT_HUE + 1e-3) return "nat";
  if (nat === "veg" && cD >= HUELESS && !(VEG_HUE[0] <= hD && hD <= VEG_HUE[1]) && !(cA >= HUELESS && dh < VEG_KEEP + 1e-3)) return "nat";
  if (!d.every((v) => v >= -1e-6 && v <= 1 + 1e-6)) return "cap";
  return null;
}

// ---- (2) the solver: common.Prob + b1.run ----
export interface B1Params { nL: number; nH: number; cboost: number; lam: number; passes: number; cap: number; order: "area" | "degree" }
/** eval_v2/results/best_params.json "B1" (tuned offline on DEV scenes, M1, deutan/protan 0.5/0.7; not re-tuned here) */
export const B1_PARAMS: B1Params = { nL: 6, nH: 6, cboost: 1.266633688795898, lam: 26.13176462604729, passes: 2, cap: 21.019389378170914, order: "degree" };
export const PAIR_TYP = 10.0, TARGET_MIN = 12.0, TARGET_MAX = 25.0, MARGIN = 1.0, T_MAIN = 12.0;
export interface B1Object { id: string; rgb: Rgb; /** never moved (Tier 1; in the app also held) */ tier1: boolean; nat: Naturalness; /** eroded pixel count (order "area") */ cnt?: number; visible?: boolean }
export interface B1Problem {
  n: number; vis: number[]; A: Rgb[]; ok0: Triple[]; movable: boolean[];
  /** kept pairs: both visible, typical dE00 >= 10, at least one movable */
  P: [number, number][]; typ: number[]; simA: number[]; target: number[]; conf: boolean[]; area: number[];
}
export function linspace(a: number, b: number, n: number): number[] {
  if (n === 1) return [a];
  const step = (b - a) / (n - 1);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? b : i * step + a));
}
export function problemB1(objects: readonly B1Object[], pairs: readonly (readonly [number, number])[], observer: Observer): B1Problem {
  const n = objects.length, sim = observerB1(observer), A = objects.map((o) => [...o.rgb] as Rgb);
  const vis = objects.flatMap((o, k) => (o.visible === false ? [] : [k])), isVis = objects.map((o) => o.visible !== false);
  const ok0 = objects.map((o, k) => (isVis[k] ? oklabB1(o.rgb) : [0, 0, 0] as Triple));
  const movable = objects.map((o, k) => isVis[k] && !o.tier1);
  const P: [number, number][] = [], typ: number[] = [];
  for (const [i, j] of pairs) {
    if (!isVis[i] || !isVis[j]) continue;
    const t = de00B1(A[i], A[j]);
    if (t >= PAIR_TYP && (movable[i] || movable[j])) { P.push([i, j]); typ.push(t); }
  }
  const simA = P.map(([i, j]) => de00B1(sim(A[i]), sim(A[j])));
  const target = typ.map((t) => Math.min(TARGET_MAX, Math.max(TARGET_MIN, t)) + MARGIN);
  const conf = simA.map((s) => s < TARGET_MIN && observer.severity > 0);
  const total = Math.max(vis.reduce((s, k) => s + (objects[k].cnt ?? 0), 0), 1);
  return { n, vis, A, ok0, movable, P, typ, simA, target, conf, area: objects.map((o) => (o.cnt ?? 0) / total) };
}
/** Prob.components: movable objects joined by confusable pairs. Members ascending. Order: ascending smallest member (the reference iterates a
 *  CPython set; b1_parity.py records that the order changed no fixture output) */
export function componentsB1(p: B1Problem): number[][] {
  const par = new Map<number, number>();
  p.movable.forEach((m, k) => { if (m) par.set(k, k); });
  const f = (a: number) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a)!)!); a = par.get(a)!; } return a; };
  const used = new Set<number>();
  p.P.forEach(([i, j], q) => {
    if (!p.conf[q]) return;
    if (p.movable[i]) used.add(i);
    if (p.movable[j]) used.add(j);
    if (p.movable[i] && p.movable[j]) par.set(f(i), f(j));
  });
  const comps = new Map<number, number[]>();
  for (const k of used) { const r = f(k); if (!comps.has(r)) comps.set(r, []); comps.get(r)!.push(k); }
  return [...comps.values()].map((c) => c.sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
}
/** b1.candidates: Oklab grid around the original (lightness x hue offset x chroma factor), each repaired; the original last */
export function candidatesB1(p: B1Problem, k: number, nat: Naturalness, prm: B1Params): Rgb[] {
  const [L0, c0, h0] = lchB1(p.ok0[k]), out: Rgb[] = [];
  for (const dl of linspace(-DL, DL, prm.nL))
    for (const dh of c0 >= HUELESS ? linspace(-HUE, HUE, prm.nH) : [0])
      for (const cf of c0 >= HUELESS ? [1.0, prm.cboost] : [1.0]) out.push(repairOne(okFrom(L0 + dl, c0 * cf, h0 + dh), p.ok0[k], nat));
  out.push([...p.A[k]] as Rgb);
  return out;
}
/** numpy argmax (first index of the maximum) with ties within TIE_EPS: candidates that reach the same capped worst case at the same displacement
 *  are exact ties in the reference but differ in the last bits here; the lowest index wins in both */
export const TIE_EPS = 1e-9;
export function argmaxB1(v: readonly number[]) { const m = Math.max(...v); return v.findIndex((x) => x >= m - TIE_EPS); }
export interface B1Run { colours: Rgb[]; problem: B1Problem; components: number[][] }
/** b1.run: per component, greedy graph colouring for `passes` passes: each object takes the candidate that maximises the smallest (capped)
 *  simulated dE00 to its current neighbours minus lam x Oklab displacement */
export function runB1(objects: readonly B1Object[], pairs: readonly (readonly [number, number])[], observer: Observer, prm: B1Params = B1_PARAMS): B1Run {
  const p = problemB1(objects, pairs, observer), cur = p.A.map((c) => [...c] as Rgb), comps = componentsB1(p), sim = observerB1(observer);
  if (!comps.length) return { colours: cur, problem: p, components: comps };
  const deg = new Array(p.n).fill(0);
  for (const [i, j] of p.P) { deg[i]++; deg[j]++; }
  for (const comp of comps) {
    const order = [...comp].sort((a, b) => (prm.order === "area" ? p.area[b] - p.area[a] : deg[b] - deg[a]));
    const cand = new Map(comp.map((k) => [k, candidatesB1(p, k, objects[k].nat, prm)]));
    const simc = new Map(comp.map((k) => [k, cand.get(k)!.map(sim)]));
    const candLab = new Map(comp.map((k) => [k, simc.get(k)!.map(labB1)]));
    const cost = new Map(comp.map((k) => [k, cand.get(k)!.map((c) => { const o = oklabB1(c); return Math.hypot(o[0] - p.ok0[k][0], o[1] - p.ok0[k][1], o[2] - p.ok0[k][2]); })]));
    const nbr = new Map(comp.map((k) => [k, p.P.flatMap(([i, j]) => (i === k ? [j] : j === k ? [i] : []))]));
    for (let pass = 0; pass < prm.passes; pass++) {
      for (const k of order) {
        const labs = candLab.get(k)!, worst = new Array(labs.length).fill(1e9);
        for (const j of nbr.get(k)!) {
          const sj = labB1(sim(cur[j]));
          for (let c = 0; c < labs.length; c++) worst[c] = Math.min(worst[c], Math.min(ciede2000(labs[c], sj), prm.cap));
        }
        const cs = cost.get(k)!, score = worst.map((w, c) => (w === 1e9 ? 0 : w) - prm.lam * cs[c]);
        cur[k] = [...cand.get(k)![argmaxB1(score)]] as Rgb;
      }
    }
  }
  return { colours: cur, problem: p, components: comps };
}

// ---- (3) validation ----
export type B1Reason = "tier1" | "nat" | "cap" | "nan" | "safety";
export interface B1Validation {
  colours: Rgb[]; rejected: { k: number; reason: B1Reason }[]; violations: Violations;
  simAfter: number[]; resolved: number; confusable: number;
  /** confusable pairs still below T_MAIN under the solver's observer */
  unresolved: [number, number][];
  /** kept pairs clear before (>= T_MAIN) and below T_MAIN after: B1's constraints do not forbid this (reported, not changed) */
  worsened: [number, number][];
  /** sum over component members of b1's per-object objective at the final palette */
  objective: number;
}
/** every hard constraint re-checked on the solver's output; an object that breaks one is restored to its original colour (never relaxed) and
 *  reported. `safety`: app rule on top of B1's: a lamp, or a safety-coloured object, is never moved and a safety hue stays within the v2 hue lock */
export function validateB1(objects: readonly B1Object[], run: B1Run, observer: Observer, prm: B1Params = B1_PARAMS, safety?: (k: number) => boolean): B1Validation {
  const { problem: p } = run, sim = observerB1(observer), colours = run.colours.map((c) => [...c] as Rgb), rejected: B1Validation["rejected"] = [];
  const v: Violations = { tier1: 0, nat: 0, cap: 0, nan: 0, n_t2: 0 };
  for (const k of p.vis) {
    const o = objects[k], why = violationOf(o.rgb, colours[k], o.nat, o.tier1);
    if (!o.tier1) v.n_t2++;
    if (why) v[why]++;
    const moved = colours[k].some((x, i) => Math.abs(x - o.rgb[i]) > 1e-9);
    const unsafe = moved && !!safety?.(k) && !huePermittedB1(o.rgb, colours[k]);
    if (why || unsafe) { rejected.push({ k, reason: why ?? "safety" }); colours[k] = [...o.rgb] as Rgb; }
  }
  for (const k of p.vis) if (Number.isNaN(colours[k][0])) colours[k] = [...objects[k].rgb] as Rgb;
  const simAfter = p.P.map(([i, j]) => de00B1(sim(colours[i]), sim(colours[j])));
  const unresolved = p.P.flatMap((q, n) => (p.conf[n] && simAfter[n] < T_MAIN ? [q] : []));
  const worsened = p.P.flatMap((q, n) => (p.simA[n] >= T_MAIN && simAfter[n] < T_MAIN ? [q] : []));
  let objective = 0;
  for (const k of [...new Set(run.components.flat())].sort((a, b) => a - b)) {
    const nb = p.P.flatMap(([i, j]) => (i === k ? [j] : j === k ? [i] : []));
    const sk = sim(colours[k]), w = nb.length ? Math.min(...nb.map((j) => Math.min(de00B1(sk, sim(colours[j])), prm.cap))) : 0;
    const o = oklabB1(colours[k]);
    objective += w - prm.lam * Math.hypot(o[0] - p.ok0[k][0], o[1] - p.ok0[k][1], o[2] - p.ok0[k][2]);
  }
  return { colours, rejected, violations: v, simAfter, resolved: p.conf.filter((c, n) => c && simAfter[n] >= T_MAIN).length, confusable: p.conf.filter(Boolean).length, unresolved, worsened, objective };
}
/** the v2 safety hue lock (HUE_LIMIT + HUE_TOLERANCE on the 8-bit stored colour, paletteCorrectorV2.huePermitted) */
export function huePermittedB1(original: readonly number[], next: readonly number[]) {
  const o = linearToOklab(original), hue0 = pmod((Math.atan2(o[2], o[1]) * 180) / Math.PI, 360);
  return huePermitted(hue0, next as Rgb);
}
export { HUE_LIMIT, HUE_TOLERANCE };

// ---- (4) app adapters ----
export const MIN_OBJ_PX = 30, NEAR_FRAC = 0.25;
/** eval/objects.pairs_near + medians' eroded counts on an id buffer (0 = nothing, k = object k-1): visible = >= MIN_OBJ_PX eroded pixels
 *  (3x3 whole neighbourhood, edge-padded); pair = both visible and (4-neighbour touching OR eroded centroids within NEAR_FRAC x diagonal) */
export function pairsFromIds(ids: ArrayLike<number>, width: number, height: number, n: number) {
  const at = (x: number, y: number) => ids[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  const cnt = new Array(n).fill(0), sy = new Array(n).fill(0), sx = new Array(n).fill(0), touch = new Set<number>();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const id = ids[y * width + x];
    if (x + 1 < width) { const b = ids[y * width + x + 1]; if (id && b && b !== id) touch.add(Math.min(id, b) * 65536 + Math.max(id, b)); }
    if (y + 1 < height) { const b = ids[(y + 1) * width + x]; if (id && b && b !== id) touch.add(Math.min(id, b) * 65536 + Math.max(id, b)); }
    if (!id || id > n) continue;
    let whole = true;
    for (let dy = -1; dy <= 1 && whole; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy) !== id) { whole = false; break; }
    if (whole) { cnt[id - 1]++; sy[id - 1] += y; sx[id - 1] += x; }
  }
  const visible = cnt.map((c) => c >= MIN_OBJ_PX), diag = Math.hypot(height, width), pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (!visible[i] || !visible[j]) continue;
    const t = touch.has((i + 1) * 65536 + (j + 1));
    if (t || Math.hypot(sy[i] / cnt[i] - sy[j] / cnt[j], sx[i] / cnt[i] - sx[j] / cnt[j]) <= NEAR_FRAC * diag) pairs.push([i, j]);
  }
  return { pairs, cnt, visible };
}
/** fallback before any readback: boxes (0..1 of the view) stand in for the id buffer. Touching = boxes overlap; centre distance in pixels-like
 *  units (x scaled by aspect) against NEAR_FRAC x diagonal. An approximation of pairs_near, used only until an id buffer exists */
export function pairsFromBoxes(boxes: readonly ({ x: number; y: number; w: number; h: number } | undefined)[], aspect: number) {
  const pairs: [number, number][] = [], diag = Math.hypot(aspect, 1);
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (!a || !b) continue;
    const overlap = a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
    const d = Math.hypot((a.x + a.w / 2 - b.x - b.w / 2) * aspect, a.y + a.h / 2 - b.y - b.h / 2);
    if (overlap || d <= NEAR_FRAC * diag) pairs.push([i, j]);
  }
  return { pairs, visible: boxes.map((b) => !!b), cnt: boxes.map((b) => (b ? b.w * b.h * aspect * 1e4 : 0)) };
}
/** the last rendered id buffer, names[k-1] = id of object k */
export interface B1Levels { ids: ArrayLike<number>; width: number; height: number; names: readonly string[] }
export interface B1Info {
  ms: number; pairsFrom: "ids" | "boxes"; ids: string[]; colours: Map<string, Rgb>; components: string[][];
  confusable: number; resolved: number; unresolved: [string, string][]; worsened: [string, string][];
  rejected: { id: string; reason: B1Reason }[]; violations: Violations; objective: number; params: B1Params;
}
export type CorrectionB1 = CorrectionEnh & { b1?: B1Info };
/** the app's whole B1 path: objects in, the app's Correction shape out (entries as v2 builds them; colours per object). Tier 1 = the app's isTier1
 *  (every lamp is Tier 1 here), held objects are fixed too. One shot: no warm start, no update cap, no hard pairs */
export function correctObjectsB1(objects: readonly ObjectEnh[], observer: Observer, view: View | null, levels: B1Levels | null = null, prm: B1Params = B1_PARAMS): CorrectionB1 {
  const t0 = performance.now(), ids = objects.map((o) => o.id);
  let from: B1Info["pairsFrom"] = "boxes", geo: { pairs: [number, number][]; visible: boolean[]; cnt: number[] };
  const usable = levels && ids.some((id) => levels.names.includes(id));
  if (usable) {
    const idx = new Map(ids.map((id, k) => [id, k + 1]));
    const remap = Uint32Array.from({ length: levels.ids.length }, (_, q) => { const v = levels.ids[q]; return v ? idx.get(levels.names[v - 1]) ?? 0 : 0; });
    geo = pairsFromIds(remap, levels.width, levels.height, ids.length); from = "ids";
  } else geo = pairsFromBoxes(objects.map((o) => o.box), view?.aspect ?? 1);
  const b1o: B1Object[] = objects.map((o, k) => ({ id: o.id, rgb: o.rgb, tier1: isTier1(o) || o.held, nat: naturalnessOf(o), cnt: geo.cnt[k], visible: geo.visible[k] }));
  const run = runB1(b1o, geo.pairs, observer, prm);
  const safety = (k: number) => isSafetyColour(objects[k]);
  const val = validateB1(b1o, run, observer, prm, safety);
  const colours = new Map<string, Rgb>();
  val.colours.forEach((c, k) => { if (c.some((x, i) => Math.abs(x - objects[k].rgb[i]) > 1e-9)) colours.set(ids[k], c); });
  const { entries, dropped } = buildEntries(objects);
  const shiftOf = (k: number) => Math.max(0, ...entries[k].members.map((m) => { const c = colours.get(m.id); return c ? ciede2000(linearToLab(m.rgb), linearToLab(c)) : 0; }));
  const solvedEntries = entries.map((e, k) => { const m = e.members.find((x) => colours.has(x.id)); return { ...e, corrected: m ? colours.get(m.id)! : e.rgb, shift: shiftOf(k) }; });
  const shifts = solvedEntries.filter((e) => e.shift > 0).map((e) => e.shift);
  const solved: Solved = { entries: solvedEntries, pairs: [], clear: [], shift: { mean: shifts.length ? shifts.reduce((a, b) => a + b, 0) / shifts.length : 0, max: Math.max(0, ...shifts) },
    status: "converged", sweeps: prm.passes, warm: false };
  const name = (q: readonly [number, number]): [string, string] => [ids[q[0]], ids[q[1]]];
  const b1: B1Info = { ms: performance.now() - t0, pairsFrom: from, ids, colours, components: run.components.map((c) => c.map((k) => ids[k])),
    confusable: val.confusable, resolved: val.resolved, unresolved: val.unresolved.map(name), worsened: val.worsened.map(name),
    rejected: val.rejected.map((r) => ({ id: ids[r.k], reason: r.reason })), violations: val.violations, objective: val.objective, params: prm };
  return { entries, colours: new Map(colours), solved, dropped, guard: { halved: 0, removed: 0 }, b1 };
}
/** colours to show after a rollback: B1's colour for every object whose entry was not taken back */
export function coloursB1(objects: readonly { id: string }[], c: CorrectionB1, reverted: ReadonlySet<string> = new Set()): Map<string, Rgb> {
  const out = new Map<string, Rgb>();
  if (!c.b1) return out;
  const entryOf = new Map<string, string>();
  c.entries.forEach((e) => e.members.forEach((m) => entryOf.set(m.id, e.key)));
  for (const o of objects) {
    const col = c.b1.colours.get(o.id), key = entryOf.get(o.id);
    if (col && !(key && reverted.has(key))) out.set(o.id, col);
  }
  return out;
}
