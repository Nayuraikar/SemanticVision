// @vitest-environment jsdom
// Failed /correct is visible, diagnostics count only real changes, keys 1-4 pick the render path (renderer mocked).
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { zeros } from "../../../adapters/threejs/lighting";
import { PrefsProvider } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { summarise } from "./diagnostics";
import { Explore, type Renderer } from "./Explore";

let frames: FrameRequestCallback[] = [], ms = 0;
beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); frames = []; });
const step = () => act(async () => { const run = frames; frames = []; ms += 200; run.forEach((f) => f(ms)); });
const OBS = { id: "tr-0-000", split: "train", model: "machado", kind: "deutan", severity: 0.8 };

async function open(post: (s: Snapshot) => Promise<Overrides>) {
  // the whole correction, not only the default "critical" scope, which drops these two non-lamps
  // "sv.dev": the D chip is a dev tool (devTools.ts)
  vi.stubGlobal("localStorage", { getItem: (k: string) => (k === "sv.dev" ? "1" : JSON.stringify({ scope: "whole" })), setItem: () => {} });
  const scene = await loadGLB(glb(["car", "exit_sign"]));
  scene.spawn = new THREE.Object3D();
  scene.spawn.position.set(1, 0.5, 5);
  const drawn: { tiles: string; uncorrected: boolean; boxes: number }[] = [];
  const renderer: Renderer = {
    resize: () => {}, dispose: () => {}, setOverrides: vi.fn(), setObserver: vi.fn(),
    render: (_s, _c, tiles, _w, fx) => drawn.push({
      tiles: tiles.map((t) => `${t.pane}:${t.sim}`).join(), uncorrected: !!fx?.uncorrected, boxes: fx?.overlay?.children.length ?? 0,
    }),
  };
  render(
    <PrefsProvider>
      <Explore scene={scene} labels={scene.labels} observerId={OBS.id} makeRenderer={() => renderer} post={post}
        loadObservers={async () => ({ presets: [OBS], profiles: [] })} onObserver={() => {}} />
    </PrefsProvider>,
  );
  return { renderer, drawn };
}
const key = (k: string) => fireEvent.keyDown(window, { key: k });

it("a failed /correct shows the banner, and the diagnostics carry the error", async () => {
  await open(async () => { throw new Error("POST /correct 500"); });
  await step();
  expect(screen.getByRole("alert").textContent).toBe("Correction server unreachable: POST /correct 500");
  key("d");
  expect(screen.getByLabelText("correction diagnostics").textContent).toContain("failed: POST /correct 500");
});

it("counts only changes above 1 dE00", () => {
  const coeffs = zeros();
  coeffs[0] = [3.5449, 3.5449, 3.5449]; // irradiance 1
  const object = (id: string) => ({ id, albedo_rgb: [0.5, 0.2, 0.2], emissive_rgb: [0, 0, 0], normal: [0, 0, 1] });
  const sent = { lighting: { kind: "sh2", coeffs, exposure: 1 }, objects: ["same", "tiny", "big"].map(object) } as unknown as Snapshot;
  const out = summarise(sent, {
    frame: 0,
    palette_overrides: [
      { id: "same", albedo: [0.5, 0.2, 0.2] }, { id: "tiny", albedo: [0.502, 0.2, 0.2] }, { id: "big", albedo: [0.2, 0.2, 0.5] },
    ],
    confusion_pairs: [{ ids: ["same", "big"], de00_before: 3, de00_after: 25, feasible: true }],
  }, 12, 10);
  expect(out.overrides).toBe(3);
  expect(out.changed).toEqual(["big"]);
  expect(out.maxDe).toBeGreaterThan(10);
  expect([out.before, out.after, out.pairs]).toEqual([1, 0, 1]);
});

it("keys 1-4 pick the render path, 2 by default; H highlights changes", async () => {
  const { renderer, drawn } = await open(async (s) => ({
    // brighter than authored: darkFloor refuses a change that darkens a non-lamp
    frame: s.frame, palette_overrides: s.objects!.map((o) => ({ id: o.id, albedo: [0.2, 0.7, 1] as [number, number, number] })),
  }));
  await step();
  expect(drawn.at(-1)).toEqual({ tiles: "C:0", uncorrected: false, boxes: 0 });
  expect(renderer.setObserver).toHaveBeenCalledWith(OBS);
  for (const [k, tiles, name] of [
    ["1", "A:0", "1 Original"], ["3", "A:1", "3 Original as the observer sees it"],
    ["4", "C:1", "4 Corrected as the observer sees it"], ["2", "C:0", "2 Corrected"],
  ]) {
    key(k);
    await step();
    expect(drawn.at(-1)!.tiles).toBe(tiles);
    expect(screen.getByText(new RegExp(`^${name}( ·|$)`))).toBeTruthy();
  }
  key("h");
  await step();
  expect(drawn.at(-1)!.boxes).toBeGreaterThan(0);
  key("p");
  expect(screen.getByText(/paused/)).toBeTruthy();
});
