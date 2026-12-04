import { runJob, type Job } from "./jobs";

const scope = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; job: Job }>) => void) | null; postMessage(m: unknown): void };
scope.onmessage = (e) => {
  try { scope.postMessage({ id: e.data.id, result: runJob(e.data.job) }); }
  catch (error) { scope.postMessage({ id: e.data.id, error: error instanceof Error ? error.message : String(error) }); }
};
