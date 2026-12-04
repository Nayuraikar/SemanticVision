// @vitest-environment jsdom
// Explore follows the saved view settings, keys 1-4 and H change them, and it says when it waits for a correction.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides } from "../../../adapters/threejs/protocol.gen";
import { PREFS_KEY, PrefsProvider, loadPrefs } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("starts in the saved view mode, saves key changes, and shows the wait for the first reply", async () => {
  const store = new Map([[PREFS_KEY, JSON.stringify({ viewMode: 3 })]]);
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  let frames: FrameRequestCallback[] = [], ms = 0;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  const step = () => act(async () => { const run = frames; frames = []; ms += 200; run.forEach((f) => f(ms)); });
  const scene = await loadGLB(glb(["car", "exit_sign"]));
  scene.spawn = new THREE.Object3D();
  scene.spawn.position.set(1, 0.5, 5);
  const panes: string[] = [];
  const renderer: Renderer = {
    resize: () => {}, dispose: () => {}, setOverrides: () => {},
    render: (_s, _c, tiles) => panes.push(tiles.map((t) => `${t.pane}:${t.sim}`).join()),
  };
  let reply!: (o: Overrides) => void;
  render(<PrefsProvider><Explore scene={scene} labels={scene.labels} observerId="tr-0-000" makeRenderer={() => renderer}
    post={() => new Promise<Overrides>((r) => { reply = r; })} loadObservers={async () => ({ presets: [], profiles: [] })} /></PrefsProvider>);
  await step();
  expect(panes.at(-1)).toBe("A:1");
  expect(screen.getByLabelText("correction progress")).toBeTruthy();
  await act(async () => { reply({ frame: 0 }); });
  expect(screen.queryByLabelText("correction progress")).toBeNull();
  fireEvent.keyDown(window, { key: "4" });
  fireEvent.keyDown(window, { key: "h" });
  await step();
  expect(panes.at(-1)).toBe("C:1");
  expect(loadPrefs()).toMatchObject({ viewMode: 4, highlight: true });
});
