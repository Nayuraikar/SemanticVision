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
