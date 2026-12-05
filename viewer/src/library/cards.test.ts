import { describe, expect, it } from "vitest";
import { visibleCards } from "./Library";

describe("library cards", () => {
  it("demo build: Road, Industrial, Railway, Hospital only", () => {
    expect(visibleCards(false).map((m) => m.id)).toEqual(["road", "industrial", "railway", "hospital"]);
  });
  it("dev switch: also Airport, Supermarket and the cards awaiting a model", () => {
    const ids = visibleCards(true).map((m) => m.id);
    for (const id of ["road", "industrial", "railway", "hospital", "airport", "supermarket", "theatre", "atc", "substation"]) expect(ids).toContain(id);
  });
});

import { focusCards, focusExamples } from "./Library";
describe("temporary example filter (Phase 3F): the original curated cards are unchanged", () => {
  it("curated cards are not filtered: demo build and dev switch show exactly what they showed before", () => {
    expect(focusCards(visibleCards(false)).map((m) => m.id)).toEqual(["road", "industrial", "railway", "hospital"]);
    expect(focusCards(visibleCards(true))).toEqual(visibleCards(true));
  });
  it("examples: generated gNN scenes, test and the template are hidden; City street and any user scene stay", () => {
    const all = ["_template", "city_street", "gen_g01", "gen_g15", "test", "mine"].map((slug) => ({ slug }));
    expect(focusExamples(all).map((e) => e.slug)).toEqual(["city_street", "mine"]);
  });
});
