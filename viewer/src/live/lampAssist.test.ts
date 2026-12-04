import { describe, expect, it } from "vitest";
import { LAMP_RGB, assisted, pulse, split } from "./lampAssist";
import { linearToOklab } from "./colour";

describe("lamp assist", () => {
  it("moves lightness: red darker, green lighter, amber unchanged", () => {
    const L = (k: "red" | "amber" | "green") => linearToOklab(split(LAMP_RGB[k], k))[0] - linearToOklab(LAMP_RGB[k])[0];
    expect(L("red")).toBeLessThan(-0.05); expect(L("green")).toBeGreaterThan(0.0); expect(Math.abs(L("amber"))).toBeLessThan(1e-3);
  });
  it("pulses red 2 Hz, amber 1 Hz, green never; reduced motion stops it", () => {
    expect(pulse("red", 0)).toBe(1); expect(pulse("red", 0.25)).toBeCloseTo(0.65, 6); expect(pulse("red", 0.5)).toBeCloseTo(1, 6);
    expect(pulse("amber", 0.5)).toBeCloseTo(0.65, 6); expect(pulse("green", 0.3)).toBe(1); expect(pulse("red", 0.25, false)).toBe(1);
  });
  it("never leaves the display range", () => {
    for (const k of ["red", "amber", "green"] as const) for (const t of [0, 0.1, 0.25, 0.4]) for (const v of assisted(LAMP_RGB[k], k, t)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
});
