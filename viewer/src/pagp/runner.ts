// The one PAGP run that can be in progress. It lives outside the panel, so closing or reopening the panel (or leaving
// and re-entering the simulation screen) neither loses it nor allows a second one, and its outcome is always stored.
// The solver gate lives here for the same reason: a run still being measured must keep holding correction requests.
import type { Snapshot } from "../../../adapters/threejs";
import type { BackendId } from "./data";
import { frameContent, frameState, type LiveFrame, type StateKey } from "./frames";
import { SolverGate } from "./gate";
import { newRunId, postRun, sessionRuns, type RunReply } from "./liveClient";

export const FRAME_WAIT_MS = 8000;
export const pagpGate = new SolverGate();

export interface ActiveRun { id: string; phase: "capturing" | "measuring"; frameId: string | null; startedAt: number }
export interface RunnerState {
  active: ActiveRun | null;
  /** outcome of a run that ended while nobody was looking at the panel */
  unseen: "done" | "failed" | null;
}

let state: RunnerState = { active: null, unseen: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<RunnerState>) => { state = { ...state, ...patch }; listeners.forEach((f) => f()); };
let waiting: ((f: LiveFrame) => void) | null = null;
let panelOpen = false;

export interface StartOptions {
  asked: { key: StateKey; sceneTitle: string };
  backends: BackendId[];
  profileFor(observerId: string): Promise<unknown>;
  /** called if the service did not answer at all */
  onError?(error: unknown): void;
}

export const runner = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  get: () => state,
  /** true while the frame loop must hand over its next exported frame, whether or not the panel is open */
  get wantsFrame() { return waiting !== null; },
  offer(frame: LiveFrame) { waiting?.(frame); },
  panel(open: boolean) { panelOpen = open; if (open && state.unseen) set({ unseen: null }); },

  /** Start a run unless one is already in progress. Resolves when it has ended and been stored. */
  async start({ asked, backends, profileFor, onError }: StartOptions): Promise<void> {
    if (state.active) return;
    const id = newRunId();
    set({ active: { id, phase: "capturing", frameId: null, startedAt: Date.now() }, unseen: null });
    const resume = pagpGate.pause(); // first: the viewer then exports and corrects exactly the frame to be measured
    let target: LiveFrame | null = null;
    const record = (reply: RunReply | null, error: string | null) => sessionRuns.add({
      id, key: target ? frameState(target) : asked.key, sceneTitle: asked.sceneTitle, frameId: target?.id ?? null,
      step: target?.step ?? null, content: target ? frameContent(target) : null, reply, error,
      endedAt: new Date().toLocaleString("sv-SE"),
    });
    let failed = false;
    try {
      const since = Date.now();
      const frame = await new Promise<LiveFrame>((resolve, reject) => {
        const timer = setTimeout(() => { waiting = null; reject(new Error("no new frame arrived to measure: the viewer has to be on a scene and the correction server running")); }, FRAME_WAIT_MS);
        waiting = (f) => { if (f.at >= since) { clearTimeout(timer); waiting = null; resolve(f); } };
      });
      target = frame;
      set({ active: { ...state.active!, phase: "measuring", frameId: frame.id } });
      const snapshot: Snapshot = frame.snapshot;
      const reply = await pagpGate.exclusive(async () => postRun(snapshot, await profileFor(snapshot.observer_id), backends));
      failed = reply.results.some((r) => !r.ok);
      record(reply, null);
    } catch (e) {
      failed = true;
      record(null, e instanceof Error ? e.message : String(e));
      onError?.(e);
    } finally {
      waiting = null;
      resume();
      set({ active: null, unseen: panelOpen ? null : failed ? "failed" : "done" });
    }
  },
};
