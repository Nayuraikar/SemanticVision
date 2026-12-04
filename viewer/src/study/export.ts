// CSV / JSON export. Anonymous codes only; no names, emails or free text from participants.
import { computeMetrics } from "./stats";
import type { Participant, Trial } from "./types";

const guard = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const cell = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  const s = guard(typeof v === "object" ? JSON.stringify(v) : String(v));
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv<T extends object>(rows: readonly T[], columns: readonly (keyof T & string)[]): string {
  return [columns.join(","), ...rows.map((r) => columns.map((c) => cell((r as Record<string, unknown>)[c])).join(","))].join("\n") + "\n";
}

export const PARTICIPANT_COLUMNS = ["code", "group", "category", "simulatedArm", "correctionKind", "correctionSeverity", "conditionOrder", "pilot", "startedAt", "completedAt", "bankHash", "seed"] as const;
export const TRIAL_COLUMNS = ["participant", "index", "block", "condition", "questionId", "sceneId", "category", "difficulty", "critical", "targetId", "targetLabel", "optionOrder",
  "answer", "answerLabel", "correct", "confidence", "responseMs", "inputMode", "stimulus", "valid", "invalidReason", "shownAt"] as const;

export interface ExportBundle { participantsCsv: string; trialsCsv: string; practiceCsv: string; metricsJson: string; allJson: string }
export function buildExport(participants: readonly Participant[], trials: readonly Trial[], at: number): ExportBundle {
  const main = trials.filter((t) => !t.practice), practice = trials.filter((t) => t.practice);
  const metrics = computeMetrics(participants, trials);
  const note = "Local export. Self-reported categories are not clinically verified. Pilot data is not a formal result.";
  return {
    participantsCsv: toCsv(participants, PARTICIPANT_COLUMNS),
    trialsCsv: toCsv(main, TRIAL_COLUMNS),
    practiceCsv: toCsv(practice, TRIAL_COLUMNS),
    metricsJson: JSON.stringify({ exportedAt: at, note, metrics }, null, 2),
    allJson: JSON.stringify({ exportedAt: at, note, participants, trials }, null, 2),
  };
}

export function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
