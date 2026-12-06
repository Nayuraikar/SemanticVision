import type { StatsSnapshot } from "../stats";

export interface LivePerformanceSnapshot {
  stats: StatsSnapshot | null;
  latency: Record<string, number>;
  observerSplit: string | null;
  pairAccuracy: number | null;
}

let snapshot: LivePerformanceSnapshot | null = null;
const listeners = new Set<() => void>();

export function pairAccuracy(pairs: readonly { feasible: boolean }[], observerSplit: string | null): number | null {
  if (observerSplit !== "heldout" || pairs.length === 0) return null;
  return (100 * pairs.filter((pair) => pair.feasible).length) / pairs.length;
}

export const livePerformance = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => snapshot,
  publish(next: LivePerformanceSnapshot | null) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  },
};
