// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseHash } from "../appState";
import { ALL_MANIFESTS, MANIFESTS, PENDING, manifestById } from "../library";
import type * as THREE from "three";
import { checkCorrectedMaterials, fetchBundle, loadIntegration, type Fetcher } from "./load";
import { INTEGRATION_ID, integrationManifest } from "./manifest";
import { linearToSrgb, meshIdsByObject, parseBundle, recognitionConsistency } from "./artifacts";
import { rankForActivity } from "./priority";

const ROOT = path.resolve(__dirname, "../../public");
const fileFetch: Fetcher = async (url) => {
  const f = path.join(ROOT, url);
  const ok = fs.existsSync(f);
  const buf = ok ? fs.readFileSync(f) : Buffer.alloc(0);
  return { ok, status: ok ? 200 : 404, json: async () => JSON.parse(buf.toString()), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
};

describe("artifact parsing", () => {
  it("parses the exported bundle and cross-checks object ids", async () => {
    const b = await fetchBundle(fileFetch);
    expect(b.registry.length).toBe(26);
    expect(b.activities.filter((a) => a.accepted).length).toBe(11);
    expect(b.observer.subtype).toBe("deuteranomaly");
    expect(b.relationships.length).toBeGreaterThan(0);
  });
  it("rejects a relationship to an unknown object and an empty registry", async () => {
    const raw = JSON.parse(JSON.stringify(await fetchBundle(fileFetch)));
    expect(() => parseBundle({ ...raw, registry: [] })).toThrow(/empty/);
    expect(() => parseBundle({ ...raw, relationships: [{ source: "x", relation: "on", target: "y", provenance: "" }] })).toThrow(/unknown object/);
  });
  it("reports that the run log and the stored visual evidence disagree", async () => {
    const b = await fetchBundle(fileFetch);
    const r = recognitionConsistency(b);
    expect(b.runMeta?.degraded.some((d) => /visual recognition disabled/.test(d))).toBe(true);
    expect(r.consistent).toBe(false);
  });
});

describe("test asset in the viewer", () => {
  it("loads the corrected GLB, verifies its materials, labels meshes and maps every cue to a mesh", async () => {
    const i = await loadIntegration(fileFetch);
    expect(i.materialChecks.length).toBe(7);
    expect(i.missing).toEqual([]);
    expect(i.scene.library).toEqual({ id: INTEGRATION_ID, standIn: false });
    const ids = meshIdsByObject(i.bundle, i.nodeNames);
    for (const c of i.bundle.cues) for (const id of ids.get(c.object_id) ?? []) expect(i.scene.meshes.has(id)).toBe(true);
    expect(i.bundle.cues.every((c) => (ids.get(c.object_id) ?? []).length > 0)).toBe(true);
    expect(i.scene.labels["lamp_fault"].confidence).toBeGreaterThan(0.9);
    expect(manifestById(INTEGRATION_ID)).not.toBeNull();
  });
  it("material check is honest: the JSON colours do not match the shipped GLB, but the checker passes on the GLB's own values", async () => {
    const i = await loadIntegration(fileFetch);
    expect(i.materialChecks.some((m) => !m.ok)).toBe(true); // finding about the export, not a viewer bug
    const own = JSON.parse(JSON.stringify(i.bundle));
    for (const fix of own.materials.materials) {
      const mat = [...i.scene.meshes.values()].map((m) => m.material as THREE.MeshStandardMaterial).find((x) => x.name === fix.name)!;
      const c = fix.kind === "emissive" ? mat.emissive : mat.color;
      fix.intended_srgb = [c.r, c.g, c.b].map(linearToSrgb);
    }
    expect(checkCorrectedMaterials(i.scene, own).every((m) => m.ok)).toBe(true);
  });
  it("activity selection reaches the priority engine and safety floors survive", async () => {
    const b = await fetchBundle(fileFetch), m = integrationManifest(b);
    expect(m.activities.length).toBeGreaterThan(2);
    const top = (k: number) => rankForActivity(b, m.activities[k]);
    expect(top(0)[0].priority).toBeGreaterThanOrEqual(0.8);
    const estop = top(1).find((r) => r.id === "n6:EStop_button")!;
    expect(estop.safetyWhy).toBe("critical state");
    expect(top(0).map((r) => r.id)).not.toEqual(top(1).map((r) => r.id));
  });
});

describe("existing app is intact", () => {
  it("keeps six environments, three disabled cards, and the study and integration routes", () => {
    expect(MANIFESTS.map((m) => m.id)).toEqual(["road", "airport", "supermarket", "industrial", "railway", "hospital"]);
    expect(PENDING.map((m) => [m.id, m.standIn.kind])).toEqual([["theatre", "none"], ["atc", "none"], ["substation", "none"]]);
    expect(ALL_MANIFESTS).toHaveLength(9);
    expect(ALL_MANIFESTS.some((m) => m.id === INTEGRATION_ID)).toBe(false);
    expect(parseHash("#/study")).toEqual({ name: "study", results: false });
    expect(parseHash("#/study/results")).toEqual({ name: "study", results: true });
    expect(parseHash("#/integration")).toEqual({ name: "integration" });
  });
});
