// Phase 3D, Issue 2: rollback must find the entry of the EXACT object. Pure tests of rollbackEntryOf / planRollback.
import { describe, expect, it } from "vitest";
import { fromSrgb8, type Rgb } from "./colour";
import { deltaLab, linearToLab } from "./colour";
import { buildEntries, meaningOf, planRollback, rollbackEntryOf, type Entry, type ObjectV2 } from "./paletteCorrectorV2";

const obj = (id: string, srgb: number[], o: Partial<ObjectV2> = {}): ObjectV2 =>
  ({ id, rgb: fromSrgb8(srgb), priority: 5, held: false, lamp: false, area: 0.01, role: "agent", state: "default", ...o });
const shifts = (entries: { members: ObjectV2[] }[], moved: string[]) => entries.map((e) => ({ shift: e.members.some((m) => moved.includes(m.id)) ? 8 : 0 }));

describe("rollback entry lookup: object identity before colour similarity", () => {
  it("an object's own entry is found even when an earlier entry looks like the object's current colour", () => {
    // a and b are 3 dE apart in the solve (two entries); b's CURRENT colour has drifted next to a's entry
    const a = obj("a", [200, 60, 40], { priority: 9 }), b0 = obj("b", [190, 62, 44]);
    const { entries } = buildEntries([a, b0]);
    expect(entries).toHaveLength(2);
    const bNow = { ...b0, rgb: a.rgb as Rgb };                                     // looks exactly like a's entry now
    const sh = shifts(entries, ["a", "b"]);
    const k = rollbackEntryOf("b", [a, bNow], entries, sh, new Set());
    expect(entries[k].members.map((m) => m.id)).toEqual(["b"]);                    // the old lookup returned a's entry (index 0)
    expect(entries[rollbackEntryOf("a", [a, bNow], entries, sh, new Set())].members[0].id).toBe("a");
  });
  it("never reverts another object's entry: own entry has no correction, or is already taken back -> nothing", () => {
    const a = obj("a", [200, 60, 40], { priority: 9 }), b = obj("b", [200, 60, 40], { held: true });
    const { entries } = buildEntries([a, b]);                                       // same colour and meaning, held differs: two entries
    expect(entries).toHaveLength(2);
    const sh = shifts(entries, ["a"]);                                              // only a is recoloured; b is held (no correction)
    expect(rollbackEntryOf("b", [a, b], entries, sh, new Set())).toBe(-1);
    const keyA = entries.find((e) => e.members[0].id === "a")!.key;
    expect(rollbackEntryOf("a", [a, b], entries, sh, new Set([keyA]))).toBe(-1);   // taken back already
    // planRollback: b is the damaged member of the worsened pair; its own entry has no correction, so nothing of a is taken
    const plan = planRollback([["a", "b"]], [a, b], entries, sh, new Set(), (id) => id === "b");
    expect(plan.take).toEqual([]);
  });
  it("several objects with similar colours and distinct entries: each damaged member takes exactly its own entry, once", () => {
    const o1 = obj("o1", [200, 60, 40], { priority: 9 }), o2 = obj("o2", [190, 62, 44], { priority: 8 }), o3 = obj("o3", [180, 64, 48], { priority: 7 });
    const { entries } = buildEntries([o1, o2, o3]);
    expect(entries.length).toBeGreaterThanOrEqual(2);
    const sh = shifts(entries, ["o1", "o2", "o3"]), objs = [o1, o2, o3];
    const plan = planRollback([["o1", "o2"], ["o2", "o3"]], objs, entries, sh, new Set(), (id) => id !== "o1");
    const takenIds = plan.take.map((k) => entries[k].members.map((m) => m.id)).flat().sort();
    expect(takenIds).toEqual(["o2", "o3"]);                                         // the damaged members only, o1's entry untouched
    expect(new Set(plan.take).size).toBe(plan.take.length);
  });
  it("an object no entry lists falls back to the NEAREST usable entry of its class, none if none is close; unknown ids are unresolved", () => {
    const a = obj("a", [200, 60, 40], { priority: 9 }), c = obj("c", [100, 140, 60], { priority: 8 });
    const { entries } = buildEntries([a, c]);
    const sh = shifts(entries, ["a", "c"]);
    const newcomer = obj("new", [201, 60, 40]);                                     // appeared since the solve, a-coloured
    const far = obj("far", [20, 20, 220]);
    const objs = [a, c, newcomer, far];
    expect(entries[rollbackEntryOf("new", objs, entries, sh, new Set())].members[0].id).toBe("a");
    expect(rollbackEntryOf("far", objs, entries, sh, new Set())).toBe(-1);
    expect(rollbackEntryOf("ghost", objs, entries, sh, new Set())).toBe(-1);
    const held = obj("newheld", [201, 60, 40], { held: true });
    expect(rollbackEntryOf("newheld", [...objs, held], entries, sh, new Set())).toBe(-1);   // a held object never takes a non-held entry
  });
});

/** the Phase 2 lookup, copied verbatim as a reference: the first usable entry that lists the object OR looks like it */
const previousLookup = (id: string, objects: readonly ObjectV2[], entries: readonly Entry[], sh: readonly { shift: number }[], reverted: ReadonlySet<string>) => {
  const o = objects.find((x) => x.id === id);
  if (!o) return -1;
  const same = (e: Entry) => e.lamp === o.lamp && meaningOf(e) === meaningOf(o) && deltaLab(linearToLab(e.rgb), linearToLab(o.rgb)) <= 2;
  return entries.findIndex((e, n) => !reverted.has(e.key) && sh[n].shift > 0 && (e.members.some((m) => m.id === id) || same(e)));
};
describe("the two scenarios above fail with the previous lookup (the tests discriminate)", () => {
  it("drifted colour: the previous lookup returned the other object's entry; held mismatch: it returned a usable entry for a held object", () => {
    const a = obj("a", [200, 60, 40], { priority: 9 }), b0 = obj("b", [190, 62, 44]);
    const { entries } = buildEntries([a, b0]);
    const bNow = { ...b0, rgb: a.rgb as Rgb }, sh = shifts(entries, ["a", "b"]);
    expect(entries[previousLookup("b", [a, bNow], entries, sh, new Set())].members[0].id).toBe("a");                   // wrong object's entry
    const h = obj("h", [200, 60, 40], { held: true }), e2 = buildEntries([a, h]).entries, sh2 = shifts(e2, ["a"]);
    expect(previousLookup("h", [a, h], e2, sh2, new Set())).toBeGreaterThanOrEqual(0);                                // took a's entry for the held object
    expect(rollbackEntryOf("h", [a, h], e2, sh2, new Set())).toBe(-1);
  });
});
