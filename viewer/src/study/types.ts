// Human-evaluation study: shared types. Nothing here identifies a person.
export type Group = "cvd" | "normal";
export type CvdCategory = "protan" | "deutan" | "tritan" | "unknown";
export type Condition = "uncorrected" | "corrected" | "sim_uncorrected" | "sim_corrected";
export const CONDITIONS: readonly Condition[] = ["uncorrected", "corrected", "sim_uncorrected", "sim_corrected"];
export const isSimulated = (c: Condition) => c === "sim_uncorrected" || c === "sim_corrected";
export const isCorrected = (c: Condition) => c === "corrected" || c === "sim_corrected";
export const STUDY_SCENES = ["road", "industrial", "railway", "supermarket"] as const;
export type StudyScene = (typeof STUDY_SCENES)[number];

export type Category =
  | "active_signal" | "signal_colour" | "danger_object" | "active_indicator"
  | "attention_object" | "distinguish_pair" | "instruction_control";
export type Difficulty = "easy" | "medium" | "hard";

/** a fixed camera: orbit parameters of the simulation (the world is paused, so the picture is identical per trial) */
export interface StudyView { id: string; target: [number, number, number]; radius: number; azimuth: number; elevation: number }

export interface Question {
  id: string;
  sceneId: StudyScene;
  view: StudyView;
  prompt: string;
  targetId: string;
  /** object ids offered, target included, in a fixed canonical order (shuffled per trial) */
  optionIds: string[];
  correctAnswer: string;
  category: Category;
  difficulty: Difficulty;
  role: string;
  /** safety-related: hazards, signals/indicators, vulnerable road users */
  critical: boolean;
  /** conditions this question may be shown in */
  conditions: Condition[];
  /** what the registry said when the bank was built; re-checked before every trial */
  expect: { noun: string; role: string; lamp: string };
  /** CVD-confusability of the closest distractor (CIEDE2000 under protan/deutan 1.0); a prior, never tuned */
  minSimDe: number;
}

export interface Shortage { sceneId: StudyScene; reason: string; have: number }
export interface Bank { version: 1; hash: string; seed: number; questions: Question[]; shortages: Shortage[] }

export interface Participant {
  code: string;                      // anonymous, generated or typed; never a name
  group: Group;
  category: CvdCategory;             // self-reported, not clinically verified
  consent: true;
  simulatedArm: boolean;             // normal-vision controls only
  /** the colour-vision profile the correction was computed for (researcher-set; recorded, not diagnosed) */
  correctionKind: "protan" | "deutan" | "tritan";
  correctionSeverity: number;
  conditionOrder: Condition[];
  pilot: boolean;
  startedAt: number;
  completedAt: number | null;
  bankHash: string;
  seed: number;
}

export interface Trial {
  participant: string;
  index: number;
  block: number;
  practice: boolean;
  condition: Condition;
  questionId: string;
  sceneId: StudyScene;
  category: Category;
  difficulty: Difficulty;
  critical: boolean;
  targetId: string;
  /** registry label (noun, lamp state) of the target and of the chosen object: for the confusion matrix */
  targetLabel: string;
  answerLabel: string | null;
  optionOrder: string[];
  /** null: skipped / timed out (missing, never counted as wrong) */
  answer: string | null;
  correct: boolean | null;
  confidence: number | null;
  responseMs: number | null;
  inputMode: "scene" | "list" | null;
  /** corrected conditions: what was visibly different when the question was shown */
  stimulus: { changedObjects: number; cues: number; ready: boolean } | null;
  valid: boolean;
  invalidReason: string;
  shownAt: number;
}
