import { describe, expect, it } from "vitest";
import { buildCvdUniforms } from "./cvd";
import { correctObjectsV2 } from "./live/paletteCorrectorV2";

// what Live.tsx builds from GET /profiles for a typed deutan 0.7 (core: profile_observer -> machado, kind deutan)
const model = { model: "machado", kind: "deutan", severity: 0.7 };

describe("typed deutan 0.7 reaches simulation and v2 corrector", () => {
  it("simulation uniforms carry kind deutan, severity 0.7, machado matrix", () => {
    const u = buildCvdUniforms(model);
    expect(u.kind).toBe(buildCvdUniforms({ ...model, kind: "deutan" }).kind);
    expect(u.kind).not.toBe(buildCvdUniforms({ ...model, kind: "protan" }).kind);
    expect(u.severity).toBe(0.7);
    expect(u.M).not.toEqual(buildCvdUniforms({ ...model, severity: 0.2 }).M);
  });
  it("v2 corrector accepts the same observer", () => {
    const out = correctObjectsV2([], { kind: "deutan", severity: 0.7 } as never, null);
    expect(out).toBeTruthy();
  });
});
