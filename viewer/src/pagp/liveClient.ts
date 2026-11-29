// Types and requests for the standalone PAGP live service (python -m bench.pagp_live), plus this browser session's
// measured runs. Runs are kept in memory only: they are never written over, or mixed into, the recorded benchmarks.
import type { Snapshot } from "../../../adapters/threejs";
import type { BackendId } from "./data";
import type { StateKey } from "./frames";
import { LIMITS, Unreachable, readReply, settledPost } from "./settle";

export const LIVE_URL = "http://localhost:8010";
export const API_VERSION = 4;
export { Unreachable };

export interface ServiceStatus {
  service: string; version?: number; available: BackendId[]; build_error: string | null; settings: Record<BackendId, string>;
  low_power_mode: string; power: string;
}
export interface ObserverInfo { id: string; split: string; model: string; kind: string; severity: number; k?: number; s_L?: number; s_C?: number }
export interface Description {
  frame: number; observer_id: string; objects: number; E: number; P: number; M: number; distances_per_candidate: number;
  observer: ObserverInfo; solver_observers: ObserverInfo[]; held_out_substitution: boolean; active_entries: number;
  adaptation: boolean; white_xyz: number[] | null; elapsed_ms: number;
}
export interface RunResult {
  backend: BackendId; setting: string; ok: boolean; error: string | null; median_ms: number | null; p95_ms: number | null;
  samples: number; speedup: number | null; threads_used: number | null; threads_requested: number | null;
  cpu_candidates: number | null; gpu_candidates: number | null; fallback_pairs: number | null;
  fallback_ms: number | null; gpu_ms: number | null; timed_output_verified: boolean;
  correctness: null | {
    passed: boolean; standard: "bit-identical" | "tolerance"; bit_identical: boolean; max_diff_seq_de00: number;
    outside_tolerance_vs_seq: number; failures_vs_python: number;
  };
}
export interface RunReply {
  frame: number; observer_id: string; measured_at: string; B: number; E: number; M: number; P: number; distances: number;
  batches: number; workload_ms: number; total_ms: number; workload_sha256: string; results: RunResult[];
  observer: ObserverInfo; solver_observers: ObserverInfo[]; held_out_substitution: boolean;
  conditions: { low_power_mode: string; power: string; load_before?: number[]; load_after?: number[] };
}

/** A request that starts no PAGP work, so giving up on it is safe. /describe and /run go through settledPost. */
async function get<T>(path: string, timeoutMs: number): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${LIVE_URL}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new Unreachable(timedOut
      ? `the PAGP service did not reply to ${path} within ${timeoutMs / 1000} s; it may still be working`
      : `no answer from the PAGP service at ${LIVE_URL} (${path}). It is not running, or the connection was refused`);
  }
  return readReply<T>(r, path);
}

export const fetchStatus = () => get<ServiceStatus>("/status", 120000); // /status itself never builds
export const postDescribe = (snapshot: Snapshot, profile: unknown) =>
  settledPost<Description>(LIVE_URL, "/describe", { snapshot, profile }, LIMITS.describeSlowMs);
export const postRun = (snapshot: Snapshot, profile: unknown, backends: BackendId[]) =>
  settledPost<RunReply>(LIVE_URL, "/run", { snapshot, profile, backends, reps: 5 }, LIMITS.runSlowMs);

/** One PAGP execution of this page session, with everything needed to say exactly what it ran on. A run that failed
 *  as a whole is kept too, with its reason and no reply. */
export interface SessionRun {
  /** unique across reloads */
  id: string;
  key: StateKey; sceneTitle: string;
  /** the measured frame; null if the run failed before one was captured */
  frameId: string | null; step: number | null;
  /** content of the frame that was measured: only an identical frame on screen "matches" this result */
  content: string | null;
  reply: RunReply | null;
  error: string | null;
  endedAt: string;
}
let runCount = 0;
export const newRunId = () => `R${Date.now().toString(36)}-${++runCount}`;

const MAX_RUNS = 8;
let runs: SessionRun[] = [];
const listeners = new Set<() => void>();
export const sessionRuns = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  get: () => runs,
  add(run: SessionRun) { runs = [run, ...runs].slice(0, MAX_RUNS); listeners.forEach((f) => f()); },
  clear() { runs = []; listeners.forEach((f) => f()); },
};
