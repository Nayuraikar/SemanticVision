// @vitest-environment jsdom
// Name tier, then the classifier on everything still unknown; a failed model is announced, never silent.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import { PROMPTS } from "../labeller/classes";
import { UNAVAILABLE, analyseScene, mergeAnalysis, unknownRate, type AnalysisDeps } from "./analysis";
import { loadGLB } from "./GLBLoader";
import { glb } from "./testGlb";
import { applyLabels } from "./uploadedScene";
import { UploadSceneApp } from "./UploadScene";
import { fakeIndexedDB } from "../explore/fakeIndexedDB";

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const NAMES = ["car", "pipe_7", "node_01", "node_02"];
// node_02 is another size, so it does not share node_01's cluster and is classified on its own
const NODES = NAMES.map((name, i) => ({ name, mesh: 0, translation: [i * 1.5, 0, 0], ...(name === "node_02" ? { scale: [1.3, 1.3, 1.3] } : {}) }));
const file = async () => new File([await glb(NAMES, { nodes: NODES }).arrayBuffer()], "t.glb");
const crops = () => ({ render: () => ({ width: 1, height: 1, data: new Uint8ClampedArray(4) }), dispose: () => {} });
const deps = (classify: (n: number) => Promise<string[]>, seen: number[] = []): AnalysisDeps => ({
  crops,
  classifier: () => ({
    classify: async (images) => { seen.push(images.length); return (await classify(images.length)).map((c) => [{ class: c, score: 0.8 }]); },
    dispose: () => {},
  }),
});

it("names first; only the unnamed are classified; classes, tags and roles reach the snapshot", async () => {
  const scene = await loadGLB(await file()), seen: number[] = [];
  const got = await analyseScene(scene, scene.labels, deps(async () => ["traffic signal", "unknown"], seen));
  expect(got.failure).toBeNull();
  expect(seen).toEqual([2]);
  expect(got.updates.car).toMatchObject({ class: "car", source: "name", role: "agent" });
  expect(got.updates.pipe_7).toMatchObject({ class: "pipe", source: "name", role: PROMPTS.roles.pipe });
  expect(got.updates.node_01).toMatchObject({ class: "light", source: "clip", confidence: 0.8, task_tags: ["signal"], role: "status_indicator" });
  expect(got.updates.node_02).toMatchObject({ class: "object", source: "clip", task_tags: [] });
  const labels = mergeAnalysis(scene.labels, scene.labels, got.updates);
  expect([unknownRate(scene.labels), unknownRate(labels)]).toEqual([0.75, 0.25]);
  applyLabels(scene, labels);
  scene.camera.position.set(2, 0.5, 8);
  scene.camera.lookAt(2, 0.5, 0);
  const snap = exportSnapshot(scene.root, scene.camera, { frame: 0, t: 0, observerId: "x", budgetMs: 100 });
  const sent = snap.objects!.find((o) => o.id === "node_01")!;
  expect([sent.class, sent.task_tags]).toEqual(["light", ["signal"]]);
  expect(scene.meshes.get("node_01")!.userData.sv.role).toBe("status_indicator");
});

it("a model that fails to load keeps both name tiers and says why", async () => {
  const scene = await loadGLB(await file());
  const got = await analyseScene(scene, scene.labels, deps(async () => { throw new Error("classifier failed: 404"); }));
  expect(got.failure).toMatch(/404/);
  expect(Object.keys(got.updates).sort()).toEqual(["car", "pipe_7"]);
});

it("a model that never answers fails after the stall limit", async () => {
  const scene = await loadGLB(await file());
  const got = await analyseScene(scene, scene.labels, { ...deps(() => new Promise<string[]>(() => {})), stallMs: 30 });
  expect(got.failure).toMatch(/did not respond/);
});

it("a hand edit made while analysis ran is kept", () => {
  const a = { class: "object", state: "default", task_tags: [] }, mine = { ...a, class: "wall" };
  expect(mergeAnalysis({ x: a }, { x: mine }, { x: { ...a, class: "car" } }).x).toBe(mine);
});

it.each([null, "classifier failed: offline"])("the upload page shows progress, source, confidence and any failure (%s)", async (failure) => {
  let finish = () => {};
  render(<UploadSceneApp analyse={(scene, labels, onProgress) => new Promise((resolve) => {
    onProgress({ stage: "classifying", done: 1, total: 2 });
    finish = () => resolve({ failure, updates: failure ? {} : { node_01: { ...labels.node_01, class: "light", source: "clip", confidence: 0.8 } } });
  })} />);
  fireEvent.change(screen.getByLabelText("GLB file"), { target: { files: [await file()] } });
  expect((await screen.findByLabelText("scene analysis")).getAttribute("value")).toBe("1");
  const explore = screen.getByRole("button", { name: "Open the scene" }) as HTMLButtonElement;
  expect(explore.disabled).toBe(true);
  finish();
  await waitFor(() => expect(explore.disabled).toBe(false));
  const row = screen.getByRole("rowheader", { name: "node_01" }).parentElement!;
  const cell = (c: string) => row.querySelector(`[data-col="${c}"]`)!.textContent;
  if (failure) {
    expect(screen.getByRole("alert").textContent).toContain(`${UNAVAILABLE} (${failure})`);
  } else {
    expect([cell("source"), cell("confidence")]).toEqual(["clip", "0.80"]);
    expect((screen.getByLabelText("class of node_01") as HTMLInputElement).value).toBe("light");
  }
});
