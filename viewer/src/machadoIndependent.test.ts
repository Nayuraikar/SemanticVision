// Independent check: viewer Machado simulation vs colour-science published matrices (artifacts/final-validation/phase3/machado_ref.json,
// made by scripts/f_machado_ref.py). The reference is NOT generated from this repo's code.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { buildCvdUniforms, machadoMatrix, simulateCpu, type CvdKind } from "./cvd";

const file = path.resolve(__dirname, "../../artifacts/final-validation/phase3/machado_ref.json");
const ref = JSON.parse(fs.readFileSync(file, "utf8")) as { colors: number[][]; cases: { kind: CvdKind; severity: number; M: number[][]; out: number[][] }[] };

describe("viewer Machado vs independent published matrices", () => {
  it("matrix and simulated colours agree for every kind and severity 0..1 step 0.1", () => {
    let maxM = 0, maxC = 0;
    const per: Record<string, { M: number; C: number }> = {};
    for (const c of ref.cases) {
      const M = machadoMatrix(c.kind, c.severity), want = c.M.flat();
      const em = Math.max(...M.map((v, i) => Math.abs(v - want[i])));
      const u = buildCvdUniforms({ model: "machado", kind: c.kind, severity: c.severity });
      const ec = Math.max(...ref.colors.flatMap((rgb, i) => simulateCpu(u, rgb).map((v, k) => Math.abs(v - c.out[i][k]))));
      per[`${c.kind}@${c.severity}`] = { M: em, C: ec };
      maxM = Math.max(maxM, em); maxC = Math.max(maxC, ec);
    }
    fs.writeFileSync(path.resolve(__dirname, "../../artifacts/final-validation/phase3/machado_vitest.json"), JSON.stringify({ maxM, maxC, per }, null, 1));
    expect(maxM).toBeLessThan(2e-6);
    expect(maxC).toBeLessThan(2e-6);
  });
});
