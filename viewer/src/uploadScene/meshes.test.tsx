// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { afterEach, expect, it } from "vitest";
import { UploadSceneApp } from "./UploadScene";
import { configureDecoders, DRACO_PATH } from "./decoders";
import { loadGLB } from "./GLBLoader";
import { loadSummary, prepareMeshes, type SkipCounts } from "./meshPrep";
import { glb } from "./testGlb";
import { snapshotUploaded } from "./uploadedScene";

afterEach(cleanup);

/** two primitives: a standard one and an unlit one */
const MIXED = {
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }, { attributes: { POSITION: 0 }, material: 1 }] }],
  materials: [{}, { extensions: { KHR_materials_unlit: {} } }],
  extensionsUsed: ["KHR_materials_unlit"],
};

it("counts loaded and skipped meshes and shows them", async () => {
  const s = await loadGLB(glb(["a"], MIXED));
  expect(loadSummary(s.meshes.size, s.skipped)).toBe("1 meshes loaded, 1 skipped (1 × non-PBR material, e.g. unlit)");
  render(<UploadSceneApp />);
  fireEvent.change(screen.getByLabelText("GLB file"), { target: { files: [glb(["a"], MIXED)] } });
  expect((await screen.findByText(/^1 meshes loaded, 1 skipped \(1 × non-PBR/)).getAttribute("role")).toBe("status");
  expect(loadSummary(2, {})).toBe("2 meshes loaded, 0 skipped");
});

it("reports lines and meshes outside the default scene", async () => {
  const s = await loadGLB(glb(["a"], {
    scenes: [{ nodes: [0] }, { nodes: [1] }],
    nodes: [{ name: "a", mesh: 0 }, { name: "b", mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }, { attributes: { POSITION: 0 }, mode: 1 }] }],
  }));
  expect(s.meshes.size).toBe(1);
  expect(s.skipped).toEqual({ "line geometry": 1, "not in the default scene": 2 });
});

it("expands instances into separate objects", async () => {
  const file = glb(["car"], {
    extensionsUsed: ["EXT_mesh_gpu_instancing"],
    nodes: [{ name: "car", mesh: 0, translation: [0, 2, 0], extensions: { EXT_mesh_gpu_instancing: { attributes: { TRANSLATION: 1 } } } }],
    accessors: [[1, 1, 0], [4, 0, 0]].map((max, i) => ({ bufferView: i, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max })),
    bufferViews: [{ buffer: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 36 }],
  }, [0, 0, 0, 2, 0, 0, 4, 0, 0]);
  const s = await loadGLB(file);
  expect([...s.meshes.keys()]).toEqual(["car#0", "car#1", "car#2"]);
  expect(new Set([...s.meshes.values()].map((m) => m.material)).size).toBe(3);
  expect(s.skipped).toEqual({});
  const objs = snapshotUploaded(s, s.labels, 0, "obs", 500).objects!;
  expect(objs.map((o) => o.class)).toEqual(["car", "car", "car"]);
  const x = objs.map((o) => o.position![0]);
  expect(x[1] - x[0]).toBeCloseTo(2);
  expect(x[2] - x[0]).toBeCloseTo(4);
  expect(objs[0].position![1]).toBeCloseTo(2.5);
});

// GLTFLoader emits one mesh per primitive, so grouped geometry is built directly
it("splits a multi-material mesh per material group", () => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0], 3));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  [0, 1, 7].forEach((mat, k) => geo.addGroup((k % 2) * 3, 3, mat));
  const mesh = new THREE.Mesh(geo, [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()]);
  mesh.name = "sign";
  mesh.position.set(0, 3, 0);
  const model = new THREE.Group().add(mesh);
  const skipped: SkipCounts = {};
  prepareMeshes(model, skipped);
  const wrapper = model.children[0];
  expect(wrapper.position.y).toBe(3);
  expect(wrapper.children.map((c) => c.name)).toEqual(["sign/0", "sign/1"]);
  const boxes = wrapper.children.map((c) => new THREE.Box3().setFromBufferAttribute(
    (c as THREE.Mesh).geometry.getAttribute("position") as THREE.BufferAttribute));
  expect(boxes.map((b) => [b.min.x, b.max.x])).toEqual([[0, 1], [5, 6]]);
  expect(skipped).toEqual({ "material group without a material": 1 });
});

it("configures both decoders from local files", async () => {
  const loader = configureDecoders(new GLTFLoader()) as unknown as { dracoLoader: { decoderPath: string }; meshoptDecoder: unknown };
  expect(loader.meshoptDecoder).toBe(MeshoptDecoder);
  await MeshoptDecoder.ready;
  expect(loader.dracoLoader.decoderPath).toBe(DRACO_PATH);
  for (const name of ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"]) {
    const copy = readFileSync(path.resolve(`public${DRACO_PATH}${name}`));
    expect(copy.equals(readFileSync(path.resolve("node_modules/three/examples/jsm/libs/draco/gltf", name)))).toBe(true);
  }
});
