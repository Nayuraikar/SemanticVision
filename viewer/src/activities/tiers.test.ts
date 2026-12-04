// Tier tags and holds of one correction request. The guided screen these tests also drove is gone: #/explore (live/)
// replaced it, and activity-dependent tags are checked in live/priority.test.ts.
import { describe, expect, it } from "vitest";
import type { SceneObject } from "../../../adapters/threejs/protocol.gen";
import { tierObject, type CorrectMode } from "./tiers";

describe("tier tags and holds", () => {
  const o = (cls: string, tags: string[], hold?: boolean) =>
    ({ id: "x", class: cls, task_tags: tags, ...(hold ? { hold } : {}) }) as unknown as SceneObject;
  it("recomputes activity tags, keeps other tags, and holds the tiers the mode leaves out", () => {
    for (const [mode, held] of [["top", [false, true, true]], ["medium", [false, false, true]], ["whole", [false, false, false]]] as const) {
      const got = [tierObject(o("car", ["info", "brand"]), "hazard", mode), tierObject(o("sign", ["signal"]), "info", mode),
        tierObject(o("wall", ["hazard", "brand"], true), undefined, mode)];
      expect(got.map((g) => g.tier)).toEqual([1, 2, 3]);
      expect(got.map((g) => !!g.object.hold)).toEqual(held);
      expect(got.map((g) => g.object.task_tags)).toEqual([["brand", "hazard"], ["info"], ["brand"]]);
      expect(got.every((g, i) => held[i] || !("hold" in g.object))).toBe(true);
    }
  });
  it("a safety lamp keeps its tags and is never held", () => {
    for (const mode of ["top", "medium", "whole"] as CorrectMode[]) {
      const got = tierObject(o("light", ["signal"]), undefined, mode);
      expect([got.tier, got.object.task_tags, got.object.hold]).toEqual([1, ["signal"], undefined]);
    }
  });
});
