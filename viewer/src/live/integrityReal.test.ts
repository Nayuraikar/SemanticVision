// Phase 3F: the integrity decision on REAL WebGL data. Fixture = one console capture of the Road scene (DEV split), Enhanced, Whole scene, by the user's browser
// (per object: original, shown, before, after, mask pixels, material). Not a validation on VAL: that needs a City street capture of the same kind.
import { describe, expect, it } from "vitest";
import type { Rgb } from "./colour";
import { INTEGRITY_DE, INTEGRITY_MIN_PX, integrityAudit, predictedAfter } from "./b1Protection";
import dump from "./fixtures/phase3f/road_enhanced_dev.json";

type Row = { id: string; original: Rgb; shown?: Rgb; before: Rgb; after: Rgb; px: number };
const rows = (dump.rows as unknown as Row[]).filter((r) => r.shown && r.shown.some((v, i) => Math.abs(v - r.original[i]) > 1e-6));
const judged = rows.filter((r) => r.px >= INTEGRITY_MIN_PX);
const audit = (r: Row, after: Rgb) => integrityAudit([{ id: r.id, rgb: r.original }], new Map([[r.id, r.shown!]]), new Map([[r.id, { before: r.before, after, pixels: r.px }]]))[0];

describe("integrity decision on the real Road capture (DEV, real WebGL, Enhanced draw)", () => {
  it("fixture is the capture that was analysed", () => { expect(rows.length).toBe(36); expect(judged.length).toBe(17); });
  it("natural draws: the old point predictor flagged 2 of 17 correct objects (veh21, hedge_sw_e), the bracket flags none", () => {
    const pt = judged.filter((r) => audit(r, r.after).dePoint! > INTEGRITY_DE).map((r) => r.id).sort();
    expect(pt).toEqual(["hedge_sw_e", "veh21"]);
    expect(judged.filter((r) => audit(r, r.after).verdict === "failure")).toEqual([]);
    expect(Math.max(...judged.map((r) => audit(r, r.after).de!))).toBeLessThan(1);
  });
  it("injected wrong colour (another object's colour drawn on this one): the bracket detects as many as the point predictor did", () => {
    const wrong = (r: Row, i: number): Rgb => predictedAfter(r.before, r.original, judged[(i + 1) % judged.length].shown!);
    const point = judged.filter((r, i) => audit(r, wrong(r, i)).dePoint! > INTEGRITY_DE).length, br = judged.filter((r, i) => audit(r, wrong(r, i)).verdict === "failure").length;
    console.info(`REAL swap detection: point ${point}/${judged.length}, bracket ${br}/${judged.length}`);
    expect(br).toBeGreaterThanOrEqual(point - 1);
    expect(br).toBeGreaterThanOrEqual(14);
  });
  it("override not applied (after == before): not flagged by photometry (documented loss; object keeps its authored colour = safe fallback)", () => {
    const point = judged.filter((r) => audit(r, r.before).dePoint! > INTEGRITY_DE).length;
    console.info(`REAL not-applied: point flagged ${point}/${judged.length}; bracket ${judged.filter((r) => audit(r, r.before).verdict === "failure").length}`);
    expect(judged.filter((r) => audit(r, r.before).verdict === "failure")).toEqual([]);
  });
});
