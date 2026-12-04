// One tiny synthetic file per accepted labels.json format.
import { describe, expect, it } from "vitest";
import { PROMPTS } from "./classes";
import { parseTruth } from "./evaluate";

const lamp = { class: "lamp", role: PROMPTS.roles.lamp };
const parse = (v: unknown) => parseTruth(JSON.stringify(v));
const entry = (junk_name: string, true_name: string, is_mesh = true) =>
  ({ node_index: 0, junk_name, true_name, is_mesh, material_true: null, base_hex: null, emissive_hex: null });

describe("labels.json formats", () => {
  it("keyed, class string", () => {
    expect(parse({ a: "lamp" })).toEqual({ a: lamp });
  });

  it("keyed, class object", () => {
    expect(parse({ a: { class: "lamp" } })).toEqual({ a: lamp });
  });

  it("keyed, true name", () => {
    expect(parse({ a: { name: "desk_lamp" }, b: { name: "thing" } })).toEqual({ a: lamp, b: null });
  });

  it("generator list: keyed by junk_name, non-meshes dropped", () => {
    expect(parse([entry("n1", "desk_lamp"), entry("n2", "thing"), entry("n3", "ceiling_lamp", false)]))
      .toEqual({ n1: lamp, n2: null });
  });

  it("rejects anything else, saying what was found and what is expected", () => {
    expect(() => parse("x")).toThrow(/found a string; expected an object keyed by mesh id, or .*junk_name/);
    expect(() => parse(null)).toThrow(/found null; expected/);
    expect(() => parse([{ id: "a" }])).toThrow(/entry 0 is an object with keys \[id\]; expected/);
    expect(() => parse([entry("n1", "a"), entry("n1", "b")])).toThrow(/repeats a junk_name at entry 1; expected/);
    expect(() => parse([])).toThrow(/no labels; expected/);
    expect(() => parse({ a: { material: "x" } })).toThrow(/found an object with keys \[material\]; class must be/);
  });
});
