import { describe, expect, it } from "vitest";
import { authoredLabel } from "./authored";
import { labelFor } from "./naming";
import { certainty, displayNoun, sourceName } from "./state";
import { DEMO_SCENES } from "../library/Library";
import { ALL_MANIFESTS } from "../library";
import { ROLE_OF_NOUN } from "./vocabulary";
import { AUTHORED } from "./authored";

const blank = { class: "x", state: "default", task_tags: [] as string[] };
describe("authored labels", () => {
  it("maps names per scene, only for that scene", () => {
    expect(authoredLabel("hospital", ["icu_bay_2_monitor_alarm_lamp"])).toEqual({ noun: "lamp", role: "status_indicator" });
    expect(authoredLabel("industrial", ["annunciator_panel_3_lamp_1_red"])?.noun).toBe("lamp");
    expect(authoredLabel("railway", ["mezz_departure_board_row2_status_lamp"])?.noun).toBe("lamp");
    expect(authoredLabel("railway", ["icu_bay_2_pillow_grey"])).toBeNull();
    expect(authoredLabel(undefined, ["x_lamp"])).toBeNull();
  });
  it("every authored noun is in the vocabulary", () => {
    for (const rules of Object.values(AUTHORED)) for (const [, n] of rules) expect(ROLE_OF_NOUN.has(n), n).toBe(true);
  });
  it("merges indicator light into lamp", () => {
    const l = labelFor({ node: "valve_1_indicator_x", mesh: "", parent: "", material: "" }, { valve_1_indicator_x: { noun: "indicator light", confidence: 1, via: "word" } }, blank, () => "normal")!;
    expect(l.noun).toBe("lamp");
  });
  it("CLIP-only results are uncertain and say CLIP", () => {
    const l = labelFor({ node: "zz", mesh: "", parent: "", material: "" }, { zz: { noun: "gauge", confidence: 0.9, via: "clip" } }, blank, () => "normal")!;
    expect(l.source).toBe("clip");
    expect(certainty(l)).toBe("uncertain");
    expect(sourceName(l)).toBe("CLIP");
    expect(sourceName({ ...blank, source: "authored" })).toBe("authored");
    expect(sourceName({ ...blank, source: "file" }, true)).toBe("built-in");
    expect(displayNoun({ ...blank, noun: "vehicle indicator" })).toBe("lamp");
  });
  it("the library shows only the four demo scenes", () => {
    expect(DEMO_SCENES).toEqual(["road", "industrial", "railway", "hospital"]);
    expect(ALL_MANIFESTS.length).toBeGreaterThan(4);
  });
});
