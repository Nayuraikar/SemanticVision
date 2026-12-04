// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { parseHash } from "../appState";
import { Root } from "../Root";
import { PrefsProvider } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";
import { fakeIndexedDB } from "./fakeIndexedDB";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); location.hash = ""; });

it("shows the corrected view, holds Space to compare, toasts a reason, and has no mission UI", async () => {
  let frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  const scene = await loadGLB(glb(["traffic_light_red", "exit_sign", "car"]));
  scene.spawn = new THREE.Object3D(); // in front of the row of test triangles, looking at it
  scene.spawn.position.set(2, 0.5, 5);
  const draws: boolean[] = [], panes: string[] = [], sent: Snapshot[] = [];
  const renderer: Renderer = {
    resize: () => {}, setOverrides: vi.fn(), dispose: vi.fn(),
    render: (_s, _c, tiles, _w, fx) => { draws.push(!!fx?.uncorrected); panes.push(tiles.map((t) => `${t.pane}:${t.sim}`).join()); },
  };
  const post = async (s: Snapshot): Promise<Overrides> => { sent.push(s); return { frame: s.frame }; };
  const view = render(
    <PrefsProvider>
      <Explore scene={scene} labels={scene.labels} observerId="tr-0-000" makeRenderer={() => renderer} post={post} />
    </PrefsProvider>,
  );
  let ms = 0;
  const step = () => act(async () => { const run = frames; frames = []; ms += 200; run.forEach((f) => f(ms)); });
  await step();
  expect(draws.at(-1)).toBe(false);
  expect(panes.at(-1)).toBe("C:0");
  expect(screen.getByRole("status").textContent).toMatch(/^default lighting added · You stopped to look: prioritising \S+/);
  expect(renderer.setOverrides).toHaveBeenCalled();
  expect(sent[0].objects!.some((o) => o.task_tags!.length)).toBe(true);
  fireEvent.keyDown(window, { key: " " });
  await step();
  expect(draws.at(-1)).toBe(true);
  expect(screen.getByText("Original colours")).toBeTruthy();
  fireEvent.keyUp(window, { key: " " });
  await step();
  expect(draws.at(-1)).toBe(false);
  fireEvent.keyDown(window, { key: " " });
  fireEvent.blur(window);
  await step();
  expect(draws.at(-1)).toBe(false);
  expect(view.container.textContent).not.toMatch(/mission|correct\/|log|beep/i);
  expect(screen.queryByRole("button")).toBeNull();
  view.unmount();
  expect(renderer.dispose).toHaveBeenCalled();
});

it("with nothing saved, #/explore redirects to the upload page with a message", async () => {
  expect(parseHash("#/explore")).toEqual({ name: "explore" });
  vi.stubGlobal("localStorage", { getItem: () => "tr-0-000", setItem: () => {}, removeItem: () => {} });
  vi.stubGlobal("indexedDB", fakeIndexedDB());
  location.hash = "#/explore";
  render(<Root />);
  expect((await screen.findByRole("alert", {}, { timeout: 3000 })).textContent).toMatch(/no saved scene/i);
  expect(location.hash).toBe("#/upload-scene");
});
