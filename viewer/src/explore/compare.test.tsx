// @vitest-environment jsdom
// The compare switch never sticks, and Explore never leaves a black canvas without saying why.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThreePanels } from "../panels";
import { PrefsProvider } from "../ui/prefs";
import { DEFAULT_VIEW, layoutTiles } from "../sim/view/layout";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";

let frames: FrameRequestCallback[] = [], ms = 0;
beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); frames = []; });
const step = () => act(async () => { const run = frames; frames = []; ms += 200; run.forEach((f) => f(ms)); });

async function open(spawnAt: [number, number, number], draw?: (camera: THREE.Camera, uncorrected: boolean) => void, onReload = () => {}) {
  const scene = await loadGLB(glb(["car", "exit_sign"]));
  scene.spawn = new THREE.Object3D(); // looks along -z
  scene.spawn.position.set(...spawnAt);
  const renderer: Renderer = {
    resize: () => {}, setOverrides: () => {}, dispose: () => {},
    render: (_s, camera, _t, _w, fx) => draw?.(camera, !!fx?.uncorrected),
  };
  render(
    <PrefsProvider>
      <Explore scene={scene} labels={scene.labels} observerId="tr-0-000" makeRenderer={() => renderer}
        post={async (s) => ({ frame: s.frame })} onReload={onReload} />
    </PrefsProvider>,
  );
  return scene;
}

it.each([
  ["window blur", () => fireEvent.blur(window)],
  ["visibilitychange", () => fireEvent(document, new Event("visibilitychange"))],
  ["route change", () => fireEvent(window, new Event("hashchange"))],
])("a held Space is dropped on %s, even though no keyup arrives", async (_name, leave) => {
  const draws: boolean[] = [];
  await open([1, 0.5, 5], (_c, u) => draws.push(u));
  fireEvent.keyDown(window, { key: " " });
  await step();
  expect(draws.at(-1)).toBe(true);
  expect(screen.getByText("Original colours")).toBeTruthy();
  act(() => { leave(); });
  await step();
  expect(draws.at(-1)).toBe(false);
  expect(screen.queryByText("Original colours")).toBeNull();
});

it("draws the original image when comparing with only view C shown", () => {
  const targets: unknown[] = [];
  const target = () => ({ width: 1, height: 1, texture: {}, setSize() {} });
  const rtOrig = target(), rtCorr = target();
  const gl = {
    info: { reset() {} }, toneMapping: 0, autoClear: true, clear() {}, render() {},
    setRenderTarget: (t: unknown) => targets.push(t), setScissorTest() {}, setViewport() {}, setScissor() {},
    getClearColor: (c: unknown) => c, getClearAlpha: () => 1, setClearColor() {},
  };
  const self = {
    clearWas: new THREE.Color(), renderer: gl, rtOrig, rtCorr, ratio: 1, h: 100, w: 100, post: null, show() {}, qScene: {}, qCam: {},
    mat: { uniforms: { uTex: { value: null }, uSim: { value: 0 } } },
  };
  const tiles = layoutTiles({ ...DEFAULT_VIEW, mode: "single", source: "corrected" }, 100, 100).filter((t) => t.pane === "C");
  ThreePanels.prototype.render.call(self as never, new THREE.Scene(), new THREE.PerspectiveCamera(), tiles, 100,
    { overlay: null, cinematic: false, uncorrected: true });
  expect(targets).toContain(rtOrig);
  expect(self.mat.uniforms.uTex.value).toBe(rtOrig.texture);
});

it("an empty first view is logged and the camera re-aimed from the spawn point", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const looks: THREE.Vector3[] = [];
  await open([1, 0.5, -5], (c) => looks.push(c.getWorldDirection(new THREE.Vector3()))); // faces away
  await step();
  await step();
  expect(warn.mock.calls[0][0]).toMatch(/camera \(.*scene box \(.*lights \d+/);
  expect(looks[0].z).toBeLessThan(0);
  expect(looks[1].z).toBeGreaterThan(0.9);
  expect(screen.queryByText(/Scene failed to render/)).toBeNull();
});

it("says why when nothing can be seen", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const scene = await open([1, 0.5, 5]);
  for (const m of scene.meshes.values()) m.visible = false;
  await step();
  expect(screen.getByRole("alert").textContent).toMatch(/^Scene failed to render: no mesh is visible/);
});

it("says why when rendering throws, and offers a reload", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const reload = vi.fn();
  await open([1, 0.5, 5], () => { throw new Error("boom"); }, reload);
  await step();
  expect(screen.getByRole("alert").textContent).toContain("Scene failed to render: boom");
  fireEvent.click(screen.getByRole("button", { name: "Reload scene" }));
  expect(reload).toHaveBeenCalled();
});
