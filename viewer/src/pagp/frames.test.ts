import { describe, expect, it } from "vitest";
import { STALE_AFTER_MS, frameContent, freshness, newFrameId, type LiveFrame, type StateKey } from "./frames";

const snap = (velocity: [number, number], x = 0.1) => ({ observer_id: "t0", lighting: { kind: "sh2" },
  objects: [{ id: "a", velocity, bbox: { x } }] }) as unknown as LiveFrame["snapshot"];
const frame = (over: Partial<LiveFrame> = {}): LiveFrame => ({ id: "F1", snapshot: snap([0, 0]), sceneId: "toy", environment: "default",
  playMode: false, step: 100, sceneObjects: 1, at: 10_000, ...over });
const NOW: StateKey = { sceneId: "toy", observerId: "t0", environment: "default", playMode: false };

describe("frame identity and freshness", () => {
  it("numbers frames uniquely", () => expect(newFrameId()).not.toBe(newFrameId()));
  it("ignores velocity but not geometry in the content signature", () => {
    expect(frameContent(frame())).toBe(frameContent(frame({ snapshot: snap([3, 1]), step: 130, id: "F2" })));
    expect(frameContent(frame())).not.toBe(frameContent(frame({ snapshot: snap([0, 0], 0.2) })));
    expect(frameContent(frame())).not.toBe(frameContent(frame({ playMode: true })));
  });
  it("calls a frame stale by age, with its step lag", () => {
    expect(freshness(frame(), NOW, 126, 10_000 + STALE_AFTER_MS, false)).toEqual({ kind: "fresh", ageMs: STALE_AFTER_MS, lag: 26 });
    expect(freshness(frame(), NOW, 690, 10_000 + 8000, false)).toEqual({ kind: "stale", ageMs: 8000, lag: 590 });
  });
  it("does not age the frame PAGP paused on, and never shows a negative lag", () => {
    expect(freshness(frame(), NOW, 96, 60_000, true)).toEqual({ kind: "held", ageMs: 50_000, lag: 0 });
  });
  it("rejects frames of another scene, observer, lighting or mode", () => {
    for (const other of [{ sceneId: "traffic" }, { observerId: "t1" }, { environment: "night" }, { playMode: true }]) {
      expect(freshness(frame(), { ...NOW, ...other }, 100, 10_000, false).kind).toBe("other-state");
    }
    expect(freshness(null, NOW, 0, 0, false).kind).toBe("none");
  });
});
