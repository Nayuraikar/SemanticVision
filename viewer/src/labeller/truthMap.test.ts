// Mocked labels file in the generator's format; no model.
import { describe, expect, it } from "vitest";
import { CLASSES, PROMPTS } from "./classes";
import type { LabelProposal } from "./CropLabeller";
import { parseTruth, score, toCSV } from "./evaluate";
import { RULES, truthFromName } from "./truthMap";

describe("truthMap", () => {
  it("only names classes of the prompt file, with its roles", () => {
    for (const [, c] of RULES) expect(CLASSES).toContain(c);
    expect(truthFromName("front_door")).toEqual({ class: "door", role: PROMPTS.roles.door });
  });

  it("goes by the head noun and ignores copy suffixes", () => {
    const cls = (n: string) => truthFromName(n)?.class ?? null;
    expect(cls("TrafficLight_red_bulb.001")).toBe("traffic signal");
    expect(cls("floor_lamp_02")).toBe("lamp");
    expect(cls("wall_sign_L")).toBe("sign");
    expect(cls("stall3_tables")).toBe("furniture");
    for (const n of ["sign_post", "traffic_light_pole", "food_stall_roof", "carpet", "awning", "Mesh_001", ""]) {
      expect(cls(n)).toBeNull();
    }
  });
});

const proposal = (id: string, cls: string): LabelProposal => ({
  id, class: cls, role: PROMPTS.roles[cls], state: "default", source: "clip", via: "crop", confidence: 0.9, top: [],
});

describe("truthMap bug fixes (2026-12-01)", () => {
  const cls = (n: string) => truthFromName(n)?.class ?? null;

  it("does not take the colour orange for a fruit", () => {
    for (const n of ["baggage_tag_orange", "valve_3_handle_orange", "book_2_orange", "crate_orange_b", "orange", "orange_cone"]) {
      expect(cls(n)).not.toBe("food");
    }
    for (const n of ["fruit_orange", "stall_vegetables_green_03", "cereal_box_stack_cereal", "soup_can_red"]) expect(cls(n)).toBe("food");
    expect(cls("trash_can")).toBeNull();
    expect(cls("pecan")).toBeNull();
  });

  it("strips colour words at either end of a name", () => {
    expect(cls("annunciator panel lamp red")).toBe("lamp");
    expect(cls("annunciator_panel_1_lamp_2_amber")).toBe("lamp");
    expect(cls("apron_edge_light_3_blue")).toBe("lamp");
    expect(cls("red_door_olive_green")).toBe("door");
    expect(cls("wire_harness_green_a")).toBe("wire");
    expect(cls("floor_light")).toBe("lamp");
    for (const n of ["junction_red_tee", "branch_red", "book_lime", "wall_art_paint_red", "table_lamp_1_base"]) {
      expect(cls(n)).toBeNull();
    }
  });
});

describe("generator labels.json", () => {
  const labels = JSON.stringify({
    Mesh_001: { name: "stall_lamp_01", material: "glass", extra: 1 },
    Mesh_002: { name: "wooden_table", material: "wood", class: "ignored generator field" },
    Mesh_003: { name: "awning_cloth", material: "lamp" },
    Mesh_005: { name: "unmatched_thing", material: "metal" },
    Mesh_999: { name: "back_wall", material: "brick" },
  });

  it("derives class and role from the name, null where no rule matches", () => {
    const t = parseTruth(labels);
    expect(t.Mesh_001).toEqual({ class: "lamp", role: "status_indicator" });
    expect(t.Mesh_002).toEqual({ class: "furniture", role: "structure_decor" });
    expect(t.Mesh_003).toBeNull();
    expect(() => parseTruth('{"a":{"material":"x"}}')).toThrow(/class must be/);
  });

  it("excludes no-truth meshes from every rate and reports the count", () => {
    const proposals = [
      proposal("Mesh_001", "lamp"), proposal("Mesh_002", "door"), proposal("Mesh_003", "unknown"),
      proposal("Mesh_004", "food"), proposal("Mesh_005", "unknown"),
    ];
    const r = score(proposals, parseTruth(labels), 1);
    expect([r.n, r.noTruth, r.unlabelledMeshes, r.missingIds]).toEqual([2, 2, 1, ["Mesh_999"]]);
    expect(r.classAccuracy).toBe(0.5);
    expect(r.unknownRate).toBe(0);
    const csv = toCSV(r, "s.glb").split("\n");
    expect(csv).toContain("excluded_no_truth,2");
    expect(csv).toContain("scored_meshes,2");
    expect(() => score(proposals, parseTruth('{"Mesh_001":{"name":"awning"}}'), 1)).toThrow(/has a truth/);
  });
});
