// The two pure, slow jobs of the live screen, run in a worker so that the view, the camera and the animation never
// wait for them. Without Worker (tests) they run in place.
import type { Observer, Rgb } from "./colour";
import { evaluatePairs, type Evaluation } from "./keyPairs";
import { correctObjects, type ObjectCorrection, type PaletteObject, type Previous } from "./paletteCorrector";
import { evaluateV2, type EvaluateInput, type EvaluationV2 } from "./evaluateV2";
import { correctObjectsEnhanced, type CorrectionEnh, type CorrectionVariant } from "./paletteCorrectorEnhanced";
import { correctObjectsV2, type Correction, type HardObjectPair, type ObjectV2, type Previous as PreviousV2, type View } from "./paletteCorrectorV2";
import { correctObjectsB1, type B1Levels, type CorrectionB1 } from "./paletteCorrectorB1";

export type Job =
  | { kind: "correct"; objects: PaletteObject[]; observer: Observer; previous: Previous[] }
  | { kind: "evaluate"; objects: PaletteObject[]; shown: Map<string, Rgb>; observer: Observer }
  | { kind: "correct2"; objects: ObjectV2[]; observer: Observer; view: View; previous: PreviousV2[]; reverted: Set<string>; hard?: HardObjectPair[]; variant?: CorrectionVariant; /** B1: the last rendered id buffer, for its pair rule */ levels?: B1Levels | null }
  | ({ kind: "evaluate2" } & EvaluateInput);
export type Result<J extends Job> = J extends { kind: "correct" } ? ObjectCorrection : J extends { kind: "evaluate" } ? Evaluation
  : J extends { kind: "correct2" } ? CorrectionB1 : EvaluationV2;

export function runJob<J extends Job>(job: J): Result<J> {
  const j: Job = job;
  switch (j.kind) {
    case "correct": return correctObjects(j.objects, j.observer, j.previous) as Result<J>;
    case "evaluate": return evaluatePairs(j.objects, j.shown, j.observer) as Result<J>;
    case "correct2":
      if (j.variant === "b1") return correctObjectsB1(j.objects, j.observer, j.view, j.levels ?? null) as Result<J>;
      return (j.variant === "enhanced" ? correctObjectsEnhanced : correctObjectsV2)(j.objects, j.observer, j.view, j.previous, j.reverted, j.hard) as Result<J>;
    case "evaluate2": return evaluateV2(j) as Result<J>;
  }
}

export interface Runner { run<J extends Job>(job: J): Promise<Result<J>>; dispose(): void }
export const directRunner = (): Runner => ({ run: async (job) => runJob(job), dispose: () => {} });

export function createRunner(): Runner {
  if (typeof Worker === "undefined") return directRunner();
  const worker = new Worker(new URL("./jobs.worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, { resolve(v: never): void; reject(e: Error): void }>();
  let next = 0, broken = "";
  const failAll = (why: string) => { for (const w of waiting.values()) w.reject(new Error(why)); waiting.clear(); };
  worker.onmessage = (e: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
    const w = waiting.get(e.data.id);
    waiting.delete(e.data.id);
    if (e.data.error) w?.reject(new Error(e.data.error)); else w?.resolve(e.data.result as never);
  };
  worker.onerror = (e) => { broken = `the correction worker failed: ${e.message || "could not start"}`; failAll(broken); };
  return {
    run: (job) => new Promise((resolve, reject) => {
      if (broken) return reject(new Error(broken));
      const id = ++next;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, job });
    }),
    dispose() { worker.terminate(); failAll("request cancelled"); },
  };
}
