// @vitest-environment jsdom
// Scripted 30 s walk, headless: CPU time per frame callback (renderer mocked, so no GPU cost) and /correct request count.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { PrefsProvider } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const FPS = 60, SECONDS = 30;
/** [from s, held key or null] */
const SCRIPT: [number, string | null][] = [[0, "w"], [8, "q"], [13, null], [20, "s"], [26, "e"], [29, null]];
const names = [
  ...Array.from({ length: 96 }, (_, i) => `crate_${i}`),
  ...Array.from({ length: 8 }, (_, i) => `traffic_light_red_${i}`),
];

it("keeps the request budget over a scripted 30 s walk", async () => {
  let frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.spyOn(console, "info").mockImplementation(() => {});
  const scene = await loadGLB(glb(names));
  scene.spawn = new THREE.Object3D();
  scene.spawn.position.set(20, 0.5, 8);
  const sent: { s: number; snap: Snapshot }[] = [];
  let now = 0;
  const post = async (snap: Snapshot): Promise<Overrides> => { sent.push({ s: now / 1000, snap }); return { frame: snap.frame }; };
  const renderer: Renderer = { resize: () => {}, setOverrides: () => {}, dispose: () => {}, render: () => {} };
  const view = render(
    <PrefsProvider><Explore scene={scene} labels={scene.labels} observerId="tr-0-000" makeRenderer={() => renderer} post={post}
      loadObservers={async () => ({ presets: [], profiles: [] })} /></PrefsProvider>,
  );
  const times: number[] = [];
  let key: string | null = null;
  for (let i = 0; i < FPS * SECONDS; i++) {
    now = (i * 1000) / FPS;
    const want = SCRIPT.filter(([from]) => from <= now / 1000).at(-1)![1];
    if (want !== key) {
      if (key) fireEvent.keyUp(window, { key });
      if (want) fireEvent.keyDown(window, { key: want });
      key = want;
    }
    await act(async () => {
      const run = frames; frames = [];
      const started = performance.now();
      run.forEach((f) => f(now));
      times.push(performance.now() - started);
    });
  }
  view.unmount();
  times.sort((a, b) => a - b);
  const at = (q: number) => times[Math.floor(q * (times.length - 1))];
  const gaps = sent.slice(1).map((r, i) => r.s - sent[i].s);
  const standing = sent.filter((r) => r.s >= 15 && r.s < 20).length;
  const sizes = sent.map((r) => r.snap.objects!.length);
  process.stdout.write(`PERF frames=${times.length} mean_ms=${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2)} `
    + `p95_ms=${at(0.95).toFixed(2)} p99_ms=${at(0.99).toFixed(2)} max_ms=${at(1).toFixed(2)} requests=${sent.length} `
    + `min_gap_s=${Math.min(...gaps).toFixed(2)} standing_15_20s=${standing} objects_per_request=${Math.min(...sizes)}-${Math.max(...sizes)}\n`);
  expect(sent.length).toBeGreaterThan(3);
  expect(sent.length).toBeLessThanOrEqual(SECONDS + 3);
  expect(standing).toBeLessThanOrEqual(2);
  // every lamp is in every request, in view or not
  for (const r of sent) expect(r.snap.objects!.filter((o) => o.class === "light").length).toBe(8);
  expect(at(0.95)).toBeLessThan(50); // loose: machine-dependent
}, 240_000);
