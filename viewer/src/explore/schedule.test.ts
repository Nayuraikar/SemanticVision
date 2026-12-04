import { expect, it } from "vitest";
import type { Snapshot } from "../../../adapters/threejs/protocol.gen";
import { createSchedule, snapshotKey } from "./schedule";

/** drives a schedule at 10 Hz; keyAt(t) is the snapshot at time t; returns the send times */
function run(keyAt: (t: number) => string, seconds: number) {
  const s = createSchedule(), out: number[] = [];
  for (let i = 0; i <= seconds * 10; i++) {
    const t = i / 10, k = keyAt(t);
    if (s.due(k, t)) { s.sent(k, t); out.push(t); }
  }
  return out;
}

it("sends at once, then never for an unchanged snapshot", () => {
  expect(run(() => "a", 5)).toEqual([0]);
});
it("while changing, sends at least 1 s apart", () => {
  const at = run((t) => `${t}`, 10);
  expect(at.length).toBeGreaterThanOrEqual(8);
  for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(1 - 1e-6);
});
it("after a change settles, waits 300 ms", () => {
  expect(run((t) => (t < 3 ? "a" : "b"), 5)).toEqual([0, 3.3]);
});
it("a retry repeats the same snapshot, 1 s later; reset sends at once", () => {
  const s = createSchedule();
  s.due("a", 0); s.sent("a", 0); s.retry();
  expect(s.due("a", 0.5)).toBe(false);
  expect(s.due("a", 1)).toBe(true);
  s.sent("a", 1); s.reset();
  expect(s.due("a", 1.1)).toBe(true);
});
it("the key ignores frame, time, velocity and sub-rounding noise, not colour or state", () => {
  const o = { id: "x", class: "light", state: "red", albedo_rgb: [0.5, 0, 0], emissive_rgb: [1, 0, 0], screen_area: 0.1,
    bbox: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 }, velocity: [0, 0] };
  const snap = (frame: number, patch: object) => ({ frame, t: frame, observer_id: "o", lighting: {}, objects: [{ ...o, ...patch }] }) as unknown as Snapshot;
  const key = snapshotKey(snap(0, {}));
  expect(snapshotKey(snap(9, { velocity: [1, 1], bbox: { ...o.bbox, x: 0.1001 } }))).toBe(key);
  expect(snapshotKey(snap(0, { state: "green" }))).not.toBe(key);
  expect(snapshotKey(snap(0, { emissive_rgb: [0, 1, 0] }))).not.toBe(key);
});
