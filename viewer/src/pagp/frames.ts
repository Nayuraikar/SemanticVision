// Which frame is which, and whether it may be called current. Pure functions.
import type { Snapshot } from "../../../adapters/threejs";

/** A COPY of one snapshot the viewer exported for the solver, with the viewer state it was exported in. */
export interface LiveFrame {
  /** unique for this page session; the solver's own frame number restarts with every scene */
  id: string;
  snapshot: Snapshot; sceneId: string; environment: string; playMode: boolean; step: number; sceneObjects: number; at: number;
}

let lastId = 0;
export const newFrameId = () => `F${++lastId}`;

/** What the viewer shows. A frame or a result from another state never describes the screen. */
export interface StateKey { sceneId: string; observerId: string; environment: string; playMode: boolean }
export const sameState = (a: StateKey, b: StateKey) =>
  a.sceneId === b.sceneId && a.observerId === b.observerId && a.environment === b.environment && a.playMode === b.playMode;
export const frameState = (f: LiveFrame): StateKey =>
  ({ sceneId: f.sceneId, observerId: f.snapshot.observer_id, environment: f.environment, playMode: f.playMode });
export const stateText = (k: StateKey) => `${k.sceneId}|${k.observerId}|${k.environment}|${k.playMode ? "play" : "watch"}`;

/** Everything in a frame that the colour problem can depend on. Velocity is left out: it only reflects motion between
 *  two exports, so a paused scene keeps one signature. */
export function frameContent(f: LiveFrame): string {
  const objects = (f.snapshot.objects ?? []).map(({ velocity: _v, ...rest }) => rest);
  return `${stateText(frameState(f))}|${JSON.stringify([objects, f.snapshot.lighting])}`;
}

/** Corrections normally go out every 0.25 to 0.5 s; a frame older than this means they have stopped arriving. */
export const STALE_AFTER_MS = 1000;

export interface Freshness { kind: "none" | "other-state" | "fresh" | "stale" | "held"; ageMs: number; lag: number }

/** lag = playback steps since the frame. Seeks and loop restarts drop the frame in the viewer, so a frame "ahead" of
 *  playback can only be the few steps by which the displayed playback number trails the simulation: shown as 0.
 *  held: PAGP has paused the simulation, so age does not make the frame stale. */
export function freshness(frame: LiveFrame | null, now: StateKey, playbackStep: number, time: number, held: boolean): Freshness {
  if (!frame) return { kind: "none", ageMs: 0, lag: 0 };
  const ageMs = Math.max(0, time - frame.at), lag = Math.max(0, playbackStep - frame.step);
  if (!sameState(frameState(frame), now)) return { kind: "other-state", ageMs, lag };
  return { kind: held ? "held" : ageMs > STALE_AFTER_MS ? "stale" : "fresh", ageMs, lag };
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
