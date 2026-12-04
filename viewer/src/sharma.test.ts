// CIEDE2000 (viewer implementation) against the Sharma/Wu/Dalal 2005 test pairs (33 of 34; pair 14 is excluded in the
// source data for a hue-angle sign ambiguity). Data: artifacts/final-validation/phase3/sharma.json, from colour-science's
// test suite (scripts via python). Not generated from this repo.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ciede2000 } from "./sim/deltaE";

const d = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../artifacts/final-validation/phase3/sharma.json"), "utf8")) as { lab1: [number, number, number][]; lab2: [number, number, number][]; dE: number[] };
describe("CIEDE2000 vs Sharma pairs", () => {
  it("every pair within 1e-4", () => {
    const errs = d.dE.map((e, i) => Math.abs(ciede2000(d.lab1[i], d.lab2[i]) - e));
    fs.writeFileSync(path.resolve(__dirname, "../../artifacts/final-validation/phase3/sharma_ts.json"), JSON.stringify({ n: errs.length, maxErr: Math.max(...errs) }));
    expect(errs.length).toBe(33);
    expect(Math.max(...errs)).toBeLessThan(1e-4);
  });
});
