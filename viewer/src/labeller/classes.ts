// The frozen prompt file, typed, plus the confidence rule.
import type { Role } from "../explore/context";
import prompts from "./prompts.json";

export const PROMPTS = prompts as unknown as {
  version: number; model: string; min_confidence: number;
  classes: Record<string, string[]>; roles: Record<string, Role>;
};
export const CLASSES = Object.keys(PROMPTS.classes);
export const UNKNOWN = "unknown";

export interface Scored { class: string; score: number }

/** one score per prompt phrase (softmax over all phrases) -> softmax over each class's mean logit */
export function classScores(phrases: { label: string; score: number }[]): Scored[] {
  const p = new Map(phrases.map((x) => [x.label, x.score]));
  const mean = CLASSES.map((c) => {
    const list = PROMPTS.classes[c];
    return list.reduce((sum, t) => {
      const v = p.get(t);
      if (v === undefined) throw new Error(`no score for prompt "${t}"`);
      return sum + Math.log(Math.max(v, 1e-30));
    }, 0) / list.length;
  });
  const top = Math.max(...mean), e = mean.map((m) => Math.exp(m - top)), z = e.reduce((a, b) => a + b, 0);
  return CLASSES.map((c, i) => ({ class: c, score: e[i] / z })).sort((a, b) => b.score - a.score);
}

/** below the threshold the answer is "unknown": never a guess */
export function decide(top: Scored[], min = PROMPTS.min_confidence): string {
  return top.length && top[0].score >= min ? top[0].class : UNKNOWN;
}
