// Turns one presented trial into its record. Pure: scoring and timing are tested without a browser.
import type { PlannedTrial } from "./schedule";
import { isCorrected, type Participant, type Trial } from "./types";

export const TRIAL_LIMIT_S = 60;
export interface Outcome {
  answer: string | null; confidence: number | null; inputMode: "scene" | "list" | null;
  /** performance.now() when the question became answerable, and when it was answered; null when not shown */
  shownAtMs: number | null; answeredAtMs: number | null;
  stimulus: Trial["stimulus"]; labelOf(id: string): string; invalidReason?: string; now: number;
}

export function makeTrial(planned: PlannedTrial, participant: Pick<Participant, "code">, o: Outcome): Trial {
  const q = planned.question;
  if (o.answer !== null && !planned.optionOrder.includes(o.answer)) throw new Error(`answer ${o.answer} is not an option of ${q.id}`);
  if (o.confidence !== null && !(Number.isInteger(o.confidence) && o.confidence >= 1 && o.confidence <= 5)) throw new Error("confidence must be an integer 1-5");
  const timed = o.answer !== null && o.shownAtMs !== null && o.answeredAtMs !== null;
  const responseMs = timed ? Math.max(0, Math.round(o.answeredAtMs! - o.shownAtMs!)) : null;
  let invalidReason = o.invalidReason ?? "";
  // a corrected trial whose correction had not been drawn is not a Corrected trial: excluded, with the reason on record
  if (!invalidReason && isCorrected(planned.condition) && !o.stimulus?.ready) invalidReason = "corrected stimulus not ready";
  if (!invalidReason && o.answer !== null && responseMs! > TRIAL_LIMIT_S * 1000) invalidReason = "answered after the time limit";
  return {
    participant: participant.code, index: planned.index, block: planned.block, practice: planned.practice, condition: planned.condition,
    questionId: q.id, sceneId: q.sceneId, category: q.category, difficulty: q.difficulty, critical: q.critical, targetId: q.targetId,
    targetLabel: `${q.expect.noun}${q.expect.lamp !== "none" ? ` (${q.expect.lamp})` : ""}`,
    answerLabel: o.answer === null ? null : o.labelOf(o.answer), optionOrder: planned.optionOrder,
    answer: o.answer, correct: o.answer === null ? null : o.answer === q.correctAnswer, confidence: o.confidence,
    responseMs, inputMode: o.answer === null ? null : o.inputMode, stimulus: o.stimulus, valid: !invalidReason, invalidReason, shownAt: o.now,
  };
}
