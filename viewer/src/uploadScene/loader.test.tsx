// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import { loadGLB } from "./GLBLoader";
import { glb } from "./testGlb";
import { LabelTable } from "./LabelTable";
import { labelFromName, snapshotUploaded, type Labels, type UploadedScene } from "./uploadedScene";

afterEach(cleanup);

const NAMES = ["traffic_light_red", "red_car", "thing"];

describe("loadGLB", () => {
  it("assigns stable unique ids and labels to each supported mesh", async () => {
    const a = await loadGLB(glb(["lamp", "lamp", "thing"]));
    const b = await loadGLB(glb(["lamp", "lamp", "thing"]));
    const ids = [...a.meshes.keys()];
    expect(new Set(ids).size).toBe(3);
    expect([...b.meshes.keys()]).toEqual(ids);
    expect(Object.keys(a.labels)).toEqual(ids);
    for (const [id, m] of a.meshes) {
      expect(m.userData.sv).toEqual({ id, cls: a.labels[id].class, state: a.labels[id].state, tags: a.labels[id].task_tags });
    }
  });

  it("clones materials per mesh so an override stays on one mesh", async () => {
    const s = await loadGLB(glb(NAMES));
    const list = [...s.meshes.values()];
    expect(new Set(list.map((m) => m.material)).size).toBe(3);
    const before = list[1].material.color.toArray();
    applyOverrides(s.root, { palette_overrides: [{ id: [...s.meshes.keys()][0], albedo: [0, 1, 0] }] } as never);
    expect(list[0].material.color.toArray()).toEqual([0, 1, 0]);
    expect(list[1].material.color.toArray()).toEqual(before);
  });

  it("reports malformed and unsupported files", async () => {
    await expect(loadGLB(new File(["not a model"], "bad.glb"))).rejects.toThrow(/Cannot load bad\.glb: not a binary glTF/);
    await expect(loadGLB(new File([(await bytes(glb(NAMES))).slice(0, 40)], "cut.glb"))).rejects.toThrow(/truncated/);
    await expect(loadGLB(glb(NAMES, { buffers: [{ byteLength: 36, uri: "https://example.com/a.bin" }] })))
      .rejects.toThrow(/external/);
    const unlit = { materials: [{ extensions: { KHR_materials_unlit: {} } }], extensionsUsed: ["KHR_materials_unlit"] };
    await expect(loadGLB(glb(NAMES, unlit))).rejects.toThrow(/no supported mesh/);
  });
});

const bytes = (f: File) => new Promise<ArrayBuffer>((done) => {
  const r = new FileReader();
  r.onload = () => done(r.result as ArrayBuffer);
  r.readAsArrayBuffer(f);
});

describe("labels", () => {
  it("labels by name", () => {
    expect(labelFromName("traffic_light_red")).toEqual({ class: "light", state: "red", task_tags: ["signal"] });
    expect(labelFromName("BrakeLight.001")).toEqual({ class: "light", state: "default", task_tags: ["signal"] });
    expect(labelFromName("red_car")).toEqual({ class: "car", state: "default", task_tags: [] });
    expect(labelFromName("cardboard")).toEqual({ class: "object", state: "default", task_tags: [] });
  });

  it("puts table edits into the generated snapshot", async () => {
    const s = await loadGLB(glb(NAMES));
    let latest: Labels = s.labels;
    function Host({ scene }: { scene: UploadedScene }) {
      const [labels, set] = useState(scene.labels);
      return <LabelTable labels={labels} onChange={(n) => { latest = n; set(n); }} />;
    }
    render(<Host scene={s} />);
    fireEvent.change(screen.getByLabelText("class of thing"), { target: { value: "indicator" } });
    fireEvent.change(screen.getByLabelText("state of thing"), { target: { value: "fault" } });
    fireEvent.change(screen.getByLabelText("tags of thing"), { target: { value: "hazard, signal" } });
    const snap = snapshotUploaded(s, latest, 3, "obs", 500);
    expect(snap).toMatchObject({ frame: 3, observer_id: "obs", budget_ms: 500 });
    expect(snap.objects!.map((o) => o.id)).toEqual(NAMES);
    expect(snap.objects![2]).toMatchObject({ class: "indicator", state: "fault", task_tags: ["hazard", "signal"] });
    expect(s.meshes.get("thing")!.userData.sv).toEqual({ id: "thing", cls: "indicator", state: "fault", tags: ["hazard", "signal"] });
    expect(Math.max(...snap.objects![2].lit_color!)).toBeGreaterThan(0);
  });
});
