// @vitest-environment jsdom
// 2000 ms budget; while a later request is in flight: "Correcting…" shows and the last overrides stay applied.
import { act, cleanup, render } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { PrefsProvider } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("keeps the last result and shows Correcting… until the reply arrives", async () => {
  let frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.spyOn(console, "info").mockImplementation(() => {});
  const scene = await loadGLB(glb(["crate_0", "crate_1", "traffic_light_red_0"]));
  const asked: { snap: Snapshot; reply: () => void }[] = [];
  const post = (snap: Snapshot) => new Promise<Overrides>((done) => asked.push({ snap, reply: () => done({ frame: snap.frame }) }));
  const applied = vi.fn();
  const renderer: Renderer = { resize: () => {}, setOverrides: applied, dispose: () => {}, render: () => {} };
  let observerId = "tr-0-000";
  const ui = () => <PrefsProvider><Explore scene={scene} labels={scene.labels} observerId={observerId}
    makeRenderer={() => renderer} post={post} loadObservers={async () => ({ presets: [], profiles: [] })} /></PrefsProvider>;
  const view = render(ui());
  let ms = 0;
  const step = async () => {
    await act(async () => { const run = frames; frames = []; run.forEach((f) => f(ms)); });
    ms += 200;
  };
  const pill = () => view.queryByText("Correcting…");

  await step();
  expect(asked.length).toBe(1);
  expect(asked[0].snap.budget_ms).toBe(2000);
  expect(pill()).toBeNull(); // the first request shows the waiting message instead
  expect(view.getByLabelText("correction progress")).toBeTruthy();
  await act(async () => asked[0].reply());
  expect(applied).toHaveBeenCalledTimes(1);
  expect(pill()).toBeNull();

  // a changed lamp: a second request, held open for several seconds of frames
  const lamp = [...scene.meshes.values()].at(-1)!;
  (lamp.userData.sv as { state: string }).state = "fault";
  delete lamp.userData.svOrig;
  lamp.material.color = new THREE.Color(0.2, 0.9, 0.3);
  for (let i = 0; i < 25; i++) await step();
  expect(asked.length).toBe(2); // never a second one in flight
  expect(pill()).not.toBeNull();
  expect(applied).toHaveBeenCalledTimes(1); // the first result was neither cleared nor replaced
  await act(async () => asked[1].reply());
  expect(applied).toHaveBeenCalledTimes(2);
  expect(pill()).toBeNull();
  view.unmount();
});
