import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { zeros } from "../../../adapters/threejs/lighting";
import { darkFloor, luminance } from "./darkFloor";

const coeffs = zeros();
coeffs[0] = [1, 1, 1];
const object = (id: string, cls = "object") => ({ id, class: cls, albedo_rgb: [0.5, 0.5, 0.5], emissive_rgb: [0, 0, 0] });
const sent = { objects: [object("a"), object("b"), object("c", "light"), object("d")], lighting: { kind: "sh2", coeffs, exposure: 1 } } as unknown as Snapshot;
const to = (id: string, v: number) => ({ id, albedo: [v, v, v], emissive: [0, 0, 0] });

it("refuses only non-lamp overrides that darken by more than 30%", () => {
  const ov = { frame: 0, palette_overrides: [to("a", 0.34), to("b", 0.36), to("c", 0.01), to("d", 0.9)] } as unknown as Overrides;
  const r = darkFloor(sent, ov);
  expect(r.rejected).toEqual(["a"]);
  expect(r.overrides.palette_overrides!.map((p) => p.id)).toEqual(["b", "c", "d"]);
  expect(ov.palette_overrides).toHaveLength(4);
});

// a real reply: SV_DARK_SENT=<snapshot.json> SV_DARK_REPLY=<overrides.json>
const { SV_DARK_SENT, SV_DARK_REPLY } = process.env;
it.skipIf(!SV_DARK_SENT || !SV_DARK_REPLY)("on a saved reply", () => {
  const s = JSON.parse(readFileSync(SV_DARK_SENT!, "utf8")) as Snapshot;
  const o = JSON.parse(readFileSync(SV_DARK_REPLY!, "utf8")) as Overrides;
  const r = darkFloor(s, o);
  // albedo luminance weighted by screen area (these scenes emit little, so it tracks the lit colour)
  const mean = (ov: Overrides) => {
    const po = new Map((ov.palette_overrides ?? []).map((p) => [p.id, p.albedo]));
    let sum = 0, area = 0;
    for (const x of s.objects!) { sum += x.screen_area * luminance(po.get(x.id) ?? x.albedo_rgb!); area += x.screen_area; }
    return sum / area;
  };
  const [authored, raw, floored] = [mean({ frame: 0 }), mean(o), mean(r.overrides)];
  process.stdout.write(`DARK overrides=${o.palette_overrides!.length} rejected=${r.rejected.length} areaAlbedoY authored=${
    authored.toFixed(4)} reply=${raw.toFixed(4)} floored=${floored.toFixed(4)}\n`);
  expect(floored).toBeGreaterThanOrEqual(raw);
});
