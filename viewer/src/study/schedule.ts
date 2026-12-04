// Trial plan: counterbalanced condition order, equivalent (stratified) question sets per condition, seeded
// randomisation, a practice block drawn from questions that are never used in the main blocks, and no target
// object shown twice to the same participant.
import { fnv, mulberry32, shuffled } from "./rng";
import type { Bank, Condition, Group, Question, StudyScene } from "./types";

export const PRACTICE_PER_CONDITION = 1;

/** the conditions a participant sees. A participant with CVD never gets a simulated one (it would double-simulate). */
export function conditionsFor(group: Group, simulatedArm: boolean): Condition[] {
  if (group === "cvd") {
    if (simulatedArm) throw new Error("simulated-CVD conditions are for normal-colour-vision participants only");
    return ["uncorrected", "corrected"];
  }
  return simulatedArm ? ["uncorrected", "corrected", "sim_uncorrected", "sim_corrected"] : ["uncorrected", "corrected"];
}

/** row i of a balanced Latin square (n even: each condition precedes each other equally often; n odd: plain rotation) */
export function balancedLatin(n: number, row: number): number[] {
  const r = ((row % n) + n) % n;
  if (n % 2) return Array.from({ length: n }, (_, k) => (r + k) % n);
  const first: number[] = [0];
  for (let k = 1, lo = 1, hi = n - 1; k < n; k++) first.push(k % 2 ? lo++ : hi--);
  return first.map((v) => (v + r) % n);
}
/** `index`: how many participants of this group came before (persisted by the store), so the rows rotate */
export const orderFor = (conditions: readonly Condition[], index: number): Condition[] => balancedLatin(conditions.length, index).map((i) => conditions[i]);

const stratum = (q: Question) => `${q.category}|${q.difficulty}|${q.critical ? 1 : 0}`;

/** deal questions of one scene into k sets, round-robin within strata, so the sets are matched on category, difficulty and criticality */
export function equivalentSets(qs: readonly Question[], k: number, seed: number): Question[][] {
  const sets: Question[][] = Array.from({ length: k }, () => []);
  const strata = new Map<string, Question[]>();
  for (const q of [...qs].sort((a, b) => (a.id < b.id ? -1 : 1))) strata.set(stratum(q), [...(strata.get(stratum(q)) ?? []), q]);
  let next = 0;
  for (const key of [...strata.keys()].sort()) {
    for (const q of shuffled(strata.get(key)!, mulberry32(seed ^ fnv(key)))) { sets[next % k].push(q); next++; }
  }
  return sets;
}

export interface PlannedTrial { index: number; block: number; practice: boolean; condition: Condition; question: Question; optionOrder: string[] }
export interface Plan { practice: PlannedTrial[]; main: PlannedTrial[]; scenes: StudyScene[]; skipped: { sceneId: StudyScene; reason: string }[] }

export interface PlanInput { bank: Bank; conditions: Condition[]; participantIndex: number; seed: number; loaded: readonly StudyScene[]; practicePerCondition?: number }

export function planSession(p: PlanInput): Plan {
  const { bank, conditions, participantIndex, seed } = p;
  const order = orderFor(conditions, participantIndex);
  const rand = mulberry32(seed);
  const scenes = shuffled(p.loaded, rand);
  const skipped = bank.shortages.filter((s) => s.have === 0).map((s) => ({ sceneId: s.sceneId, reason: s.reason }));
  const used = new Set<string>(); // target objects already used by this participant
  const take = (q: Question) => { used.add(`${q.sceneId}|${q.targetId}`); return q; };

  // practice: the easiest questions per scene, held out of the main pool
  const practiceN = p.practicePerCondition ?? PRACTICE_PER_CONDITION;
  const practiceQs = new Map<StudyScene, Question[]>();
  for (const sc of scenes) {
    const pool = bank.questions.filter((q) => q.sceneId === sc).sort((a, b) => b.minSimDe - a.minSimDe || (a.id < b.id ? -1 : 1));
    const picked: Question[] = [], cats = new Set<string>();
    for (const q of pool) if (picked.length < practiceN * conditions.length && !cats.has(q.category)) { picked.push(q); cats.add(q.category); }
    practiceQs.set(sc, picked);
  }
  const practiceIds = new Set([...practiceQs.values()].flat().map((q) => q.id));
  const practice: PlannedTrial[] = [];
  const practiceScene = scenes[0];
  if (practiceScene) {
    const qs = practiceQs.get(practiceScene) ?? [];
    qs.forEach((q, i) => practice.push({ index: i, block: -1, practice: true, condition: order[i % order.length], question: take(q), optionOrder: shuffled(q.optionIds, rand) }));
  }

  const main: PlannedTrial[] = [];
  let block = 0;
  for (const sc of scenes) {
    const qs = bank.questions.filter((q) => q.sceneId === sc && !practiceIds.has(q.id));
    const sets = equivalentSets(qs, conditions.length, seed ^ fnv(sc));
    // rotate which set goes to which condition with the participant, so every question is seen in every condition across participants
    const setOf = (c: Condition) => sets[(conditions.indexOf(c) + participantIndex + fnv(sc)) % conditions.length];
    for (const c of order) {
      for (const q of shuffled(setOf(c).filter((x) => x.conditions.includes(c)), rand)) {
        if (used.has(`${q.sceneId}|${q.targetId}`)) continue;
        main.push({ index: main.length, block, practice: false, condition: c, question: take(q), optionOrder: shuffled(q.optionIds, rand) });
      }
      block++;
    }
  }
  return { practice, main, scenes, skipped };
}
