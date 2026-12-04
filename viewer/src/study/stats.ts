// Metrics. Accuracy = correct / valid responses x 100. Every figure carries its valid and missing counts. Groups are
// never pooled: CVD and normal-vision participants, pilot and formal data, and simulated conditions are separate rows.
import { mulberry32 } from "./rng";
import { isSimulated, type Condition, type Participant, type Trial } from "./types";

export const MIN_PAIRED_FOR_INFERENCE = 10;
export const MIN_VALID_PER_CELL = 5;

/** `skipped`: valid trials with no answer (skip / time-out); `pctStrict` counts them as wrong, as a guard against skipping hard items */
export interface Acc { correct: number; valid: number; missing: number; skipped: number; pct: number | null; pctStrict: number | null; ci: [number, number] | null }
/** Wilson 95% interval, in percent */
export function wilson(k: number, n: number): [number, number] | null {
  if (n === 0) return null;
  const z = 1.96, p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(100 * (c - m)) / d, (100 * (c + m)) / d];
}
export const isValidResponse = (t: Trial) => !t.practice && t.valid && t.answer !== null && t.correct !== null;
export function accuracy(ts: readonly Trial[]): Acc {
  const rows = ts.filter((t) => !t.practice), valid = rows.filter(isValidResponse);
  const correct = valid.filter((t) => t.correct).length, skipped = rows.filter((t) => t.valid && t.answer === null).length;
  return { correct, valid: valid.length, missing: rows.length - valid.length, skipped, pct: valid.length ? (100 * correct) / valid.length : null,
    pctStrict: valid.length + skipped ? (100 * correct) / (valid.length + skipped) : null, ci: wilson(correct, valid.length) };
}
export interface Num { n: number; mean: number | null; median: number | null }
export function describe(xs: readonly number[]): Num {
  if (!xs.length) return { n: 0, mean: null, median: null };
  const s = [...xs].sort((a, b) => a - b), mid = s.length >> 1;
  return { n: s.length, mean: s.reduce((a, b) => a + b, 0) / s.length, median: s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2 };
}
const by = <T, K extends string>(xs: readonly T[], key: (x: T) => K) => {
  const m = new Map<K, T[]>();
  for (const x of xs) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return m;
};

export interface Paired {
  nPaired: number; meanDiff: number | null; ci: [number, number] | null; p: number | null;
  /** why no p-value / interval is given */
  note: string;
  perParticipant: { code: string; uncorrected: number; corrected: number }[];
}
const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** participant-level paired comparison of accuracy (pct points); inference only when enough participants are paired */
export function pairedComparison(trials: readonly Trial[], from: Condition, to: Condition, seed = 1): Paired {
  const per = new Map<string, Record<string, Trial[]>>();
  for (const t of trials) if (!t.practice && (t.condition === from || t.condition === to)) {
    const r = per.get(t.participant) ?? {}; (r[t.condition] ??= []).push(t); per.set(t.participant, r);
  }
  const rows: Paired["perParticipant"] = [];
  for (const [code, r] of [...per].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const a = accuracy(r[from] ?? []), b = accuracy(r[to] ?? []);
    if (a.valid >= MIN_VALID_PER_CELL && b.valid >= MIN_VALID_PER_CELL) rows.push({ code, uncorrected: a.pct!, corrected: b.pct! });
  }
  const d = rows.map((r) => r.corrected - r.uncorrected), n = d.length;
  if (n === 0) return { nPaired: 0, meanDiff: null, ci: null, p: null, note: "no participant has enough valid responses in both conditions", perParticipant: rows };
  const meanDiff = meanOf(d);
  if (n < MIN_PAIRED_FOR_INFERENCE) return { nPaired: n, meanDiff, ci: null, p: null,
    note: `insufficient sample for inference (n paired = ${n} < ${MIN_PAIRED_FOR_INFERENCE}); descriptive difference only`, perParticipant: rows };
  const rand = mulberry32(seed), boots: number[] = [];
  for (let b = 0; b < 4000; b++) boots.push(meanOf(d.map(() => d[Math.floor(rand() * n)])));
  boots.sort((x, y) => x - y);
  const ci: [number, number] = [boots[Math.floor(0.025 * boots.length)], boots[Math.floor(0.975 * boots.length) - 1]];
  // exact sign-flip permutation test (two-sided) on the mean paired difference; Monte Carlo above n = 16
  const obs = Math.abs(meanDiff);
  let hits = 0, total = 0;
  if (n <= 16) {
    for (let mask = 0; mask < 1 << n; mask++) { let s = 0; for (let i = 0; i < n; i++) s += mask & (1 << i) ? -d[i] : d[i]; if (Math.abs(s / n) >= obs - 1e-12) hits++; total++; }
  } else {
    for (let r = 0; r < 20000; r++) { let s = 0; for (let i = 0; i < n; i++) s += rand() < 0.5 ? -d[i] : d[i]; if (Math.abs(s / n) >= obs - 1e-12) hits++; total++; }
  }
  return { nPaired: n, meanDiff, ci, p: hits / total, note: "participant-level paired difference; bootstrap 95% CI; exact sign-flip permutation test", perParticipant: rows };
}

export interface Confusion { truth: string; chosen: string; count: number }
export function confusion(ts: readonly Trial[]): Confusion[] {
  const m = new Map<string, number>();
  for (const t of ts.filter((x) => isValidResponse(x) && !x.correct)) { const k = `${t.targetLabel}\u0000${t.answerLabel ?? "?"}`; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([k, count]) => { const [truth, chosen] = k.split("\u0000"); return { truth, chosen, count }; })
    .sort((a, b) => b.count - a.count || (a.truth + a.chosen < b.truth + b.chosen ? -1 : 1));
}

export interface Cell { key: string; acc: Acc }
const cells = (ts: readonly Trial[], key: (t: Trial) => string): Cell[] =>
  [...by(ts, key)].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => ({ key: k, acc: accuracy(v) }));

export interface Slice {
  /** "cvd" | "normal" x pilot|formal */
  label: string; group: Participant["group"]; pilot: boolean; simulated: boolean;
  participants: number; completedParticipants: number; trials: number;
  overall: Acc; byCondition: Cell[]; byScene: Cell[]; byCategory: Cell[]; byDifficulty: Cell[]; byCvdCategory: Cell[];
  critical: Acc; nonCritical: Acc; errorRatePct: number | null;
  responseMs: { all: Num; correct: Num; incorrect: Num; byCondition: { key: string; ms: Num }[] };
  confidence: { all: Num; byCondition: { key: string; c: Num }[]; missing: number };
  confusion: Confusion[];
  improvement: Paired; improvementSim: Paired;
  corrected: { trials: number; withVisibleChange: number; notReady: number };
  chance: number | null;
}
export interface Metrics { slices: Slice[]; totalParticipants: number; totalTrials: number }

export function computeMetrics(participants: readonly Participant[], trials: readonly Trial[]): Metrics {
  const pmap = new Map(participants.map((p) => [p.code, p]));
  const slices: Slice[] = [];
  // simulated conditions (normal-vision controls only) are their own slice: never pooled with natural viewing
  for (const group of ["cvd", "normal"] as const) for (const pilot of [true, false]) for (const simulated of [false, true]) {
    const ps = participants.filter((p) => p.group === group && p.pilot === pilot);
    const codes = new Set(ps.map((p) => p.code));
    const ts = trials.filter((t) => codes.has(t.participant) && !t.practice && isSimulated(t.condition) === simulated);
    if (!ps.length || (simulated && !ts.length)) continue;
    const valid = ts.filter(isValidResponse);
    const cond = (c: string) => ts.filter((t) => t.condition === c);
    const corrected = ts.filter((t) => t.condition === "corrected" || t.condition === "sim_corrected");
    const chance = (() => { const xs = valid.map((t) => 1 / Math.max(2, t.optionOrder.length)); return xs.length ? 100 * meanOf(xs) : null; })();
    slices.push({
      label: `${group === "cvd" ? "CVD participants" : "Normal colour vision"}${simulated ? " (SIMULATED CVD)" : ""} · ${pilot ? "PILOT" : "formal"}`, group, pilot, simulated,
      participants: ps.length, completedParticipants: ps.filter((p) => p.completedAt !== null).length, trials: ts.length,
      overall: accuracy(ts),
      byCondition: cells(ts, (t) => t.condition), byScene: cells(ts, (t) => t.sceneId), byCategory: cells(ts, (t) => t.category), byDifficulty: cells(ts, (t) => t.difficulty),
      byCvdCategory: group === "cvd" ? cells(ts, (t) => pmap.get(t.participant)?.category ?? "unknown") : [],
      critical: accuracy(ts.filter((t) => t.critical)), nonCritical: accuracy(ts.filter((t) => !t.critical)),
      errorRatePct: valid.length ? (100 * valid.filter((t) => !t.correct).length) / valid.length : null,
      responseMs: {
        all: describe(valid.map((t) => t.responseMs).filter((x): x is number => x !== null)),
        correct: describe(valid.filter((t) => t.correct).map((t) => t.responseMs).filter((x): x is number => x !== null)),
        incorrect: describe(valid.filter((t) => !t.correct).map((t) => t.responseMs).filter((x): x is number => x !== null)),
        byCondition: ["uncorrected", "corrected", "sim_uncorrected", "sim_corrected"].filter((c) => cond(c).length)
          .map((c) => ({ key: c, ms: describe(cond(c).filter(isValidResponse).map((t) => t.responseMs).filter((x): x is number => x !== null)) })),
      },
      confidence: {
        all: describe(valid.map((t) => t.confidence).filter((x): x is number => x !== null)),
        byCondition: ["uncorrected", "corrected", "sim_uncorrected", "sim_corrected"].filter((c) => cond(c).length)
          .map((c) => ({ key: c, c: describe(cond(c).filter(isValidResponse).map((t) => t.confidence).filter((x): x is number => x !== null)) })),
        missing: valid.filter((t) => t.confidence === null).length,
      },
      confusion: confusion(ts),
      improvement: pairedComparison(ts, "uncorrected", "corrected"),
      improvementSim: pairedComparison(ts, "sim_uncorrected", "sim_corrected"),
      corrected: { trials: corrected.length, withVisibleChange: corrected.filter((t) => t.stimulus && (t.stimulus.changedObjects > 0 || t.stimulus.cues > 0)).length,
        notReady: corrected.filter((t) => !t.stimulus?.ready).length },
      chance,
    });
  }
  return { slices, totalParticipants: participants.length, totalTrials: trials.filter((t) => !t.practice).length };
}
