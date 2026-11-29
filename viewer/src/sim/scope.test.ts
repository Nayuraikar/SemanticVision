import { describe, expect, it } from "vitest";
import type { Overrides, SceneObject } from "../../../adapters/threejs/protocol.gen";
import { scopeOverrides } from "./scope";

const obj = (id: string, cls: string, tags: string[]) => ({ id, class: cls, task_tags: tags }) as unknown as SceneObject;
const objects = [obj("red", "light", ["signal"]), obj("brake", "indicator", ["signal"]), obj("hedge", "vegetation", []),
  obj("lawn", "grass", []), obj("car", "car", ["hazard"]), obj("lamp_post", "light", [])];
const pair = (a: string, b: string) => ({ ids: [a, b], de00_before: 2, de00_after: 9, feasible: true });
const ov = {
  frame: 0,
  palette_overrides: objects.map((o) => ({ id: o.id, albedo: [0.1, 0.1, 0.1] })),
  cues: [{ id: "red", type: "outline" }, { id: "lawn", type: "hatch" }],
  confusion_pairs: [pair("red", "brake"), pair("hedge", "lawn"), pair("red", "hedge")],
} as unknown as Overrides;

describe("correction scope", () => {
  it("by default applies only safety-lamp corrections and reports what is actually shown", () => {
    const s = scopeOverrides(ov, objects, false);
    expect(s.palette_overrides!.map((p) => p.id)).toEqual(["red", "brake"]); // not the hazard car or an untagged light
    expect(s.cues!.map((c) => c.id)).toEqual(["red"]);
    expect(s.confusion_pairs).toEqual([
      pair("red", "brake"), { ids: ["hedge", "lawn"], de00_before: 2, de00_after: 2, feasible: false },
    ]);
  });

  it("whole-scene mode passes the server's correction through unchanged", () => {
    expect(scopeOverrides(ov, objects, true)).toBe(ov);
  });
});
