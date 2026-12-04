// @vitest-environment jsdom
// A hanging /correct (mocked fetch): elapsed seconds shown, one request in flight, 30 s abort, red banner, last result kept.
import { act, cleanup, render } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import { PrefsProvider } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";
import { RequestTimeout, withTimeout } from "./request";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("withTimeout rejects a transport that ignores the signal, and aborts it", async () => {
  vi.useFakeTimers();
  let signal!: AbortSignal;
  const r = withTimeout((s) => { signal = s; return new Promise<never>(() => {}); });
  const failed = expect(r.promise).rejects.toBeInstanceOf(RequestTimeout);
  await vi.advanceTimersByTimeAsync(29_999);
  expect(signal.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await failed;
  expect(signal.aborted).toBe(true);
});

it("times out a hanging fetch, keeps the last good result and never has two requests in flight", async () => {
  let frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.spyOn(console, "info").mockImplementation(() => {});
  const calls: AbortSignal[] = [];
  let open = 0, most = 0, hang = false;
  vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => {
    const signal = init.signal!;
    calls.push(signal);
    if (!hang) return Promise.resolve({ ok: true, json: async () => ({ frame: 0 }) });
    most = Math.max(most, ++open);
    return new Promise((_, no) => signal.addEventListener("abort", () => { open--; no(new DOMException("aborted", "AbortError")); }));
  }));
  const scene = await loadGLB(glb(["crate_0", "crate_1", "traffic_light_red_0"]));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  const applied = vi.fn();
  const renderer: Renderer = { resize: () => {}, setOverrides: applied, dispose: () => {}, render: () => {} };
  const view = render(<PrefsProvider><Explore scene={scene} labels={scene.labels} observerId="tr-0-000"
    makeRenderer={() => renderer} loadObservers={async () => ({ presets: [], profiles: [] })} /></PrefsProvider>);
  let ms = 0;
  const step = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      await act(async () => { const run = frames; frames = []; run.forEach((f) => f(ms)); });
      ms += 200;
    }
  };
  const wait = (t: number) => act(async () => { await vi.advanceTimersByTimeAsync(t); });
  const pill = () => view.queryByText("Correcting…");

  await step();
  await wait(0);
  expect(calls.length).toBe(1);
  expect(applied).toHaveBeenCalledTimes(1);
  hang = true;
  const mesh = [...scene.meshes.values()].at(-1)!;
  delete mesh.userData.svOrig;
  mesh.material.color = new THREE.Color(0.2, 0.9, 0.3);
  await step(25);
  expect(calls.length).toBe(2);
  expect(pill()).not.toBeNull();
  await wait(12_000);
  expect(pill()!.textContent).toBe("Correcting… 12 s");
  await step(25);
  expect(calls.length).toBe(2);
  expect(view.queryByRole("alert")).toBeNull();
  await wait(18_000);
  expect(calls[1].aborted).toBe(true);
  expect(pill()).toBeNull();
  const banner = view.getByRole("alert");
  expect(banner.textContent).toBe("Correction timed out: no reply within 30 s. Last good colours kept.");
  expect(banner.className).toBe("sv-banner"); // red: ui/shell.css
  expect(applied).toHaveBeenCalledTimes(1); // the last good result was neither cleared nor replaced
  await step(10);
  expect(calls.length).toBe(3); // asked again, still one at a time
  expect(most).toBe(1);
  view.unmount();
  expect(calls[2].aborted).toBe(true); // leaving the scene cancels the request
});
