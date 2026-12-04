// When Explore asks for a correction: only for a changed snapshot, at least MIN_INTERVAL_S apart, once the snapshot has
// been still for DEBOUNCE_S, or after MIN_INTERVAL_S of continuous change. The first one (and after reset) goes at once.
import type { Snapshot } from "../../../adapters/threejs/protocol.gen";

export const MIN_INTERVAL_S = 1, DEBOUNCE_S = 0.3;
const EPS = 1e-6;
const rounded = (digits: number) => (_k: string, v: unknown) => (typeof v === "number" ? Number(v.toFixed(digits)) : v);

/** what a correction depends on (frame, time and velocity left out), at the server cache's roundings */
export function snapshotKey(s: Snapshot): string {
  return JSON.stringify([s.observer_id, JSON.stringify(s.lighting, rounded(3)), (s.objects ?? []).map((o) => [
    o.id, o.class, o.state, o.task_tags, JSON.stringify([o.albedo_rgb, o.emissive_rgb], rounded(3)),
    // off-screen lamps carry placeholder boxes, which depend only on their order
    o.screen_area ? JSON.stringify([o.bbox, o.normal, o.shadow_vis], rounded(2)) : null,
  ])]);
}

export function createSchedule() {
  let sentKey: string | null = null, seen: string | null = null, sentAt = -Infinity, changedAt = 0;
  let dirtySince: number | null = null;
  return {
    due(key: string, t: number): boolean {
      if (key !== seen) { seen = key; changedAt = t; }
      if (key === sentKey) { dirtySince = null; return false; }
      dirtySince ??= t;
      if (sentAt === -Infinity) return true;
      if (t - sentAt < MIN_INTERVAL_S - EPS) return false;
      return t - changedAt >= DEBOUNCE_S - EPS || t - dirtySince >= MIN_INTERVAL_S - EPS;
    },
    sent(key: string, t: number) { sentKey = key; sentAt = t; dirtySince = null; },
    /** the reply failed or was not final: the same snapshot may be asked again, still rate limited */
    retry() { sentKey = null; },
    reset() { sentKey = null; sentAt = -Infinity; dirtySince = null; },
  };
}
