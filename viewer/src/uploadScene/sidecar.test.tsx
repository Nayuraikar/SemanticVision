// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeIndexedDB } from "../explore/fakeIndexedDB";
import { loadGLB, readBytes, type LoadStage } from "./GLBLoader";
import { readUpload, saveManifest, saveUpload } from "./persist";
import { restoreUpload } from "./restore";
import { applyLabelFile, applyManifest } from "./sidecar";
import { glb } from "./testGlb";
import { UploadSceneApp } from "./UploadScene";

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** the key set of the reference scene manifest, with made-up values */
const MANIFEST = {
  scene: "s", file: "test.glb", objects_with_mesh: 3, total_nodes: 3, materials: 1,
  clips: [{ name: "c", duration_s: 1, what: "w" }], extensionsUsed: [], eye_height_m: 1.7, units: "metres, +Y up",
  spawn: { node: "fp_camera_spawn", position: [-24, 1.8, 3.7], yaw_deg: -90 },
  walkable_rects_xz: {}, static_note: "n", confusable_pairs: [{ kind: "red/green" }],
};

it("uses only the manifest spawn and lists the rest", async () => {
  const scene = await loadGLB(glb(["car", "wall"]));
  const r = applyManifest(JSON.stringify(MANIFEST), scene, "test.glb");
  expect(scene.spawn!.position.toArray()).toEqual([-24, 1.8, 3.7]); // no such node in this file
  expect(scene.spawn!.rotation.y).toBeCloseTo(-Math.PI / 2);
  expect(r.used.map((t) => t.split(":")[0])).toEqual(["file", "objects_with_mesh", "spawn"]);
  expect(r.used[1]).toContain("3 listed; 2 meshes loaded");
  expect(r.ignored.find((t) => t.startsWith("confusable_pairs"))).toMatch(/ground truth/);
  expect(r.ignored.map((t) => t.split(":")[0])).toEqual(expect.arrayContaining(
    ["scene", "clips", "walkable_rects_xz", "eye_height_m", "static_note"]));
  expect(r.warnings).toEqual([]);
});

it("prefers the named node, and warns about another file or other units", async () => {
  const scene = await loadGLB(glb(["car", "start_here"]));
  const r = applyManifest(JSON.stringify({ file: "other.glb", units: "feet", spawn: { node: "start_here" } }), scene, "test.glb");
  expect(scene.spawn!.name).toBe("start_here");
  expect(r.warnings.join(" ")).toMatch(/other\.glb.*feet/);
  expect(() => applyManifest("[1]", scene, "test.glb")).toThrow(/expected a JSON object/);
});

it("applies the given label fields and reports what it left out", async () => {
  const { labels } = await loadGLB(glb(["thing", "other", "third"]));
  const got = applyLabelFile(JSON.stringify({
    thing: "sign", other: { state: "red", task_tags: ["signal"], role: "x" }, third: { name: "n" }, ghost: "car",
  }), labels);
  expect(got.labels.thing).toEqual({ ...labels.thing, class: "sign", source: "file" });
  expect(got.labels.other).toEqual({ class: labels.other.class, state: "red", task_tags: ["signal"], source: "file" });
  expect(got.labels.third).toEqual(labels.third);
  expect(labels.thing.class).toBe("object");
  expect(got.report.used[0]).toBe("2 of 3 meshes labelled from the file");
  expect(got.report.ignored.join("; ")).toMatch(/1 ids with no loaded mesh: ghost.*1 entries without.*third.*fields not used: name/);
});

it("reports the loading stages in order", async () => {
  const stages: LoadStage[] = [];
  await loadGLB(glb(["car"]), (s) => stages.push(s));
  expect([...new Set(stages.map((s) => s.name))]).toEqual(["reading", "parsing", "preparing"]);
});

it("a saved manifest is re-applied on restore and dropped with a new GLB", async () => {
  const file = glb(["car"]);
  await saveUpload(file.name, readBytes(file), (await loadGLB(file)).labels);
  await saveManifest(JSON.stringify(MANIFEST));
  expect((await restoreUpload())!.scene.spawn!.name).toBe("manifest spawn");
  await saveUpload(file.name, readBytes(file), {});
  expect((await readUpload())!.manifest).toBeNull();
});

it("the page shows what each optional file gave", async () => {
  render(<UploadSceneApp />);
  const choose = (label: string, f: File) => fireEvent.change(screen.getByLabelText(label), { target: { files: [f] } });
  expect(screen.getByLabelText("labels.json")).toBeTruthy(); // the optional slot is there before the GLB
  choose("GLB file", glb(["thing"]));
  await waitFor(() => expect(screen.getByLabelText("manifest.json")).toBeTruthy());
  choose("manifest.json", new File([JSON.stringify(MANIFEST)], "m.json"));
  const report = await screen.findByLabelText("manifest.json report");
  expect(report.textContent).toMatch(/Found and used.*spawn.*Ignored.*confusable_pairs/s);
  choose("labels.json", new File([JSON.stringify({ thing: { class: "sign", task_tags: ["info"] } })], "l.json"));
  await screen.findByLabelText("labels.json report");
  expect((screen.getByLabelText("class of thing") as HTMLInputElement).value).toBe("sign");
  expect((screen.getByLabelText("tags of thing") as HTMLInputElement).value).toBe("info");
  choose("labels.json", new File(["{oops"], "bad.json"));
  expect((await screen.findByText(/labels\.json: not valid JSON/)).getAttribute("role")).toBe("alert");
});

describe("labels.json role", () => {
  const cur = { a: { class: "lamp", state: "default", task_tags: [], role: "wayfinding" as const }, b: { class: "box", state: "default", task_tags: [] } };
  it("honours a valid role, like the examples slot", () => {
    const { labels, report } = applyLabelFile(JSON.stringify({ a: { class: "light", role: "status_indicator" } }), cur);
    expect(labels.a.role).toBe("status_indicator"); expect(report.warnings).toEqual([]); expect(report.ignored.join()).not.toMatch(/role/);
  });
  it("rejects an unknown role with a message and keeps the rest", () => {
    const { labels, report } = applyLabelFile(JSON.stringify({ a: { class: "light", role: "boss" } }), cur);
    expect(labels.a.class).toBe("light"); expect(labels.a.role).toBeUndefined(); expect(report.warnings.join()).toMatch(/role must be one of/);
  });
  it("a role alone is enough for an entry", () => {
    expect(applyLabelFile(JSON.stringify({ b: { role: "hazard" } }), cur).labels.b.role).toBe("hazard");
  });
});
