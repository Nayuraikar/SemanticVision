// The six manifests: objects are found by class, role and name keywords, so another GLB works without code changes.
import { describe, expect, it } from "vitest";
import { ALL_MANIFESTS, MANIFESTS, PENDING, manifestById, manifestForFile } from "./index";
import { descFromNames, discover, genericActivities, matches } from "./match";
import { keys } from "./common";

describe("library", () => {
  it("has exactly the six environments, each with a stand-in and Free explore", () => {
    expect(MANIFESTS.map((m) => m.id)).toEqual(["road", "airport", "supermarket", "industrial", "railway", "hospital"]);
    for (const m of MANIFESTS) expect(m.activities.at(-1)!.id).toBe("free_explore");
    expect(manifestById("road")!.standIn).toEqual({ kind: "traffic" });
    expect(manifestForFile("airport.glb")!.id).toBe("airport");
  });
  it("registers three more with no stand-in, labelled as fictional research simulations", () => {
    expect(PENDING.map((m) => m.id)).toEqual(["theatre", "atc", "substation"]);
    expect(ALL_MANIFESTS).toHaveLength(9);
    for (const m of PENDING) {
      expect(m.standIn).toEqual({ kind: "none" });
      expect(m.description).toContain("not operational or clinical guidance");
    }
  });
  it("matches whole words: a car is not a carousel", () => {
    expect(matches(keys("car"), descFromNames("carousel_slat_01"))).toBe(false);
    expect(matches(keys("car"), descFromNames("Blue_Cars.003"))).toBe(true);
  });
  it("offers activities for names it has never seen, and hides one with the reason", () => {
    const airport = manifestById("airport")!;
    const other = ["DepartureGate_B7_Sign", "BaggageCarousel-A", "Suitcase.012", "BoardingBridge_01", "walkway main"].map((n) => descFromNames(n));
    expect(discover(airport.activities, other).offered.map((a) => a.id)).toEqual(airport.activities.map((a) => a.id));
    const bare = discover(airport.activities, [descFromNames("BoardingBridge_01")]);
    expect(bare.hidden.find((h) => h.id === "collect_baggage")!.reason).toContain("baggage carousel");
    expect(bare.offered.map((a) => a.id)).toContain("board_flight");
  });
  it("without a floor every activity orbits; an upload offers only what its roles support", () => {
    expect(discover(manifestById("road")!.activities, [descFromNames("car_1")], false).offered.every((a) => a.control === "orbit")).toBe(true);
    const found = discover(genericActivities(), [descFromNames("status_lamp")]);
    expect(found.offered.map((a) => a.id)).toContain("read_indicators");
    expect(found.hidden.map((h) => h.id)).toEqual(expect.arrayContaining(["drive_ride", "operate_things", "avoid_moving_things"]));
  });
});
