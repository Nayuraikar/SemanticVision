// @vitest-environment jsdom
// Correction scope: the default shows safety lamps and critical pairs; "Whole scene" shows the whole reply.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { DEFAULT_PREFS, PrefsProvider, loadPrefs, usePrefs } from "../ui/prefs";
import { loadGLB } from "../uploadScene/GLBLoader";
import { glb } from "../uploadScene/testGlb";
import { Explore, type Renderer } from "./Explore";
import { applyScope, scopedIds } from "./scope";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const obj = (id: string, cls: string, task_tags: string[] = []) => ({ id, class: cls, task_tags }) as unknown as SceneObject;
const pair = (a: string, b: string, before: number, after: number) => ({ ids: [a, b] as [string, string], de00_before: before, de00_after: after, feasible: false });
const over = (...ids: string[]) => ids.map((id) => ({ id, albedo: [0.6, 0.6, 0.6] as [number, number, number], emissive: [0, 0, 0] as [number, number, number] }));

it("keeps safety lamps and both ends of critical pairs only", () => {
  const objects = [obj("lamp", "light", ["signal"]), obj("cone", "object", ["hazard"]), obj("bin", "object"),
    obj("a", "wall"), obj("b", "wall"), obj("far", "object", ["hazard"]), obj("worse", "object", ["hazard"])];
  const ov: Overrides = {
    frame: 0, palette_overrides: over(...objects.map((o) => o.id)),
    confusion_pairs: [pair("cone", "bin", 4, 12), pair("a", "b", 3, 20), pair("far", "a", 25, 30), pair("worse", "b", 5, 4)],
  };
  expect([...scopedIds(ov, objects)].sort()).toEqual(["bin", "cone", "lamp"]);
  const got = applyScope(ov, objects, "critical");
  expect(got.palette_overrides!.map((p) => p.id).sort()).toEqual(["bin", "cone", "lamp"]);
  expect(got.confusion_pairs!.find((p) => p.ids[0] === "a")!.de00_after).toBe(3);
  expect(applyScope(ov, objects, "whole")).toBe(ov);
});

it("the default is the narrow scope", () => {
  expect(DEFAULT_PREFS.scope).toBe("critical");
  expect(loadPrefs().scope).toBe("critical");
});

it("Explore applies the scope to the renderer and re-applies on a change; steering tags do not widen it", async () => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  let frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  const scene = await loadGLB(new File([await glb(["traffic_light_red", "crate"]).arrayBuffer()], "t.glb"));
  scene.spawn = new THREE.Object3D();
  scene.spawn.position.set(1, 0.5, 5);
  const shown: string[][] = [];
  const renderer: Renderer = {
    resize: () => {}, dispose: () => {}, render: () => {},
    setOverrides: (_s, o) => { shown.push((o.palette_overrides ?? []).map((p) => p.id).sort()); },
  };
  const sent: Snapshot[] = [];
  const post = async (s: Snapshot): Promise<Overrides> => { sent.push(s); return { frame: s.frame, palette_overrides: over("traffic_light_red", "crate") }; };
  function Switch() {
    const prefs = usePrefs();
    return <button onClick={() => prefs.set({ scope: "whole" })}>whole</button>;
  }
  render(
    <PrefsProvider>
      <Switch />
      <Explore scene={scene} labels={scene.labels} observerId="tr-0-000" makeRenderer={() => renderer} post={post} />
    </PrefsProvider>,
  );
  await act(async () => { const run = frames; frames = []; run.forEach((f) => f(200)); });
  expect(sent[0].objects!.find((o) => o.id === "crate")!.task_tags!.length).toBeGreaterThan(0); // steered
  expect(shown.at(-1)).toEqual(["traffic_light_red"]);
  fireEvent.click(screen.getByRole("button", { name: "whole" }));
  expect(shown.at(-1)).toEqual(["crate", "traffic_light_red"]);
});
