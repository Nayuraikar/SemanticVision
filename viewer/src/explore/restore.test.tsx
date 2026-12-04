// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import { originalColors } from "../../../adapters/threejs/snapshot";
import { ExploreApp } from "../App";
import { AppStateProvider } from "../appState";
import { PrefsProvider } from "../ui/prefs";
import { createAnimator } from "../uploadScene/animation";
import { loadGLB, readBytes, SKY } from "../uploadScene/GLBLoader";
import { saveLabels, saveUpload } from "../uploadScene/persist";
import { restoreUpload } from "../uploadScene/restore";
import { glb } from "../uploadScene/testGlb";
import { labelFromName } from "../uploadScene/uploadedScene";
import { fakeIndexedDB } from "./fakeIndexedDB";
import { EYE_HEIGHT, generateGround } from "./ground";
import { lampStateFrom, updateLampStates } from "./lamps";
import { setExploreScene } from "./store";

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); });
afterEach(() => { cleanup(); setExploreScene(null); vi.unstubAllGlobals(); location.hash = ""; });

const lightsOf = (root: THREE.Object3D) => {
  const out: string[] = [];
  root.traverse((o) => { if ((o as THREE.Light).isLight) out.push(o.type); });
  return out.sort();
};

describe("restore from IndexedDB", () => {
  it("returns null when nothing is saved", async () => {
    expect(await restoreUpload()).toBeNull();
  });
  it("restores the file and the latest edited labels, in write order", async () => {
    const file = glb(["tail_lamp", "thing"]);
    const scene = await loadGLB(file);
    const first = saveUpload(file.name, readBytes(file), scene.labels);
    const edited = { ...scene.labels, thing: { class: "sign", state: "default", task_tags: ["info"] } };
    await Promise.all([first, saveLabels(edited)]);
    const back = (await restoreUpload())!;
    expect([...back.scene.meshes.keys()]).toEqual(["tail_lamp", "thing"]);
    expect(back.labels).toEqual(edited);
  });
  it("#/explore with an empty store restores and shows the scene view", async () => {
    const file = glb(["thing"]);
    await saveUpload(file.name, readBytes(file), (await loadGLB(file)).labels);
    vi.stubGlobal("localStorage", { getItem: () => "tr-0-000", setItem: () => {}, removeItem: () => {} });
    location.hash = "#/explore";
    render(<PrefsProvider><AppStateProvider><ExploreApp /></AppStateProvider></PrefsProvider>);
    expect(screen.getByRole("status").textContent).toMatch(/Restoring/);
    await waitFor(() => expect(screen.getByRole("img", { name: /explore mode/ })).toBeTruthy());
    expect(location.hash).toBe("#/explore");
    // jsdom has no WebGL: the failure must be said, not shown as an empty canvas
    expect((await screen.findByRole("alert")).textContent).toMatch(/renderer/);
  });
});

describe("lighting and spawn", () => {
  it("adds hemisphere + sun and a sky colour only when the file has no light", async () => {
    const dark = await loadGLB(glb(["thing"]));
    expect(dark.defaultLighting).toBe(true);
    expect(lightsOf(dark.root)).toEqual(["DirectionalLight", "HemisphereLight"]);
    expect((dark.root.background as THREE.Color).getHex()).toBe(SKY);
    const lit = await loadGLB(glb(["thing"], {
      extensionsUsed: ["KHR_lights_punctual"],
      extensions: { KHR_lights_punctual: { lights: [{ type: "point", intensity: 5 }] } },
      scenes: [{ nodes: [0, 1] }],
      nodes: [{ name: "thing", mesh: 0 }, { name: "bulb_light", extensions: { KHR_lights_punctual: { light: 0 } } }],
    }));
    expect(lit.defaultLighting).toBe(false);
    expect(lightsOf(lit.root)).toEqual(["PointLight"]);
  });
  it("spawns at fp_camera_spawn, else at the floor centre at 1.7 m", async () => {
    const s = await loadGLB(glb(["thing"], {
      scenes: [{ nodes: [0, 1] }], nodes: [{ name: "thing", mesh: 0 }, { name: "fp_camera_spawn", translation: [2, 1.5, 3] }],
    }));
    const g = generateGround(s.meshes.values(), s.spawn);
    expect([g.start.x, g.eye, g.start.z]).toEqual([2, 1.5, 3]);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), new THREE.MeshStandardMaterial());
    floor.position.set(4, 0.9, -2);
    const none = generateGround([floor]);
    expect([none.start.x, none.start.z]).toEqual([4, -2]);
    expect(none.eye).toBeCloseTo(1 + EYE_HEIGHT);
  });
});

describe("lamps", () => {
  it("labels bulb and lamp names as signalling light or indicator", () => {
    for (const [name, cls] of [["bulb_01", "light"], ["lamp", "light"], ["tail_lamp", "light"], ["beacon", "indicator"], ["status_lamp", "indicator"]]) {
      expect(labelFromName(name), name).toMatchObject({ class: cls, task_tags: ["signal"] });
    }
    expect(labelFromName("headlight").task_tags).toEqual([]);
  });
  it("derives state from emissive colour", () => {
    const cases: [number[], string][] = [[[1, 0, 0], "red"], [[4, 0.1, 0], "red"], [[1, 0.5, 0], "amber"], [[1, 0.22, 0], "amber"],
      [[0, 1, 0.2], "green"], [[0, 0, 0], "off"], [[0.04, 0, 0], "off"], [[1, 0.9, 0.8], "default"], [[0, 0, 1], "default"]];
    for (const [rgb, state] of cases) expect(lampStateFrom(rgb), `${rgb}`).toBe(state);
  });
  it("an animation pointer track changes a lamp's state, also after an override saved the colours", async () => {
    // times 0, 1, 2 s; emissive red, green, black (STEP). Floats follow the 9 position floats.
    const extra = [0, 1, 2, 1, 0, 0, 0, 1, 0, 0, 0, 0];
    const s = await loadGLB(glb(["status_lamp", "thing"], {
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "SCALAR", min: [0], max: [2] },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC3" },
      ],
      bufferViews: [{ buffer: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 12 }, { buffer: 0, byteOffset: 48, byteLength: 36 }],
      materials: [{}, {}],
      meshes: [0, 1].map((material) => ({ primitives: [{ attributes: { POSITION: 0 }, material }] })),
      nodes: [{ name: "status_lamp", mesh: 0 }, { name: "thing", mesh: 1 }],
      extensionsUsed: ["KHR_animation_pointer"],
      animations: [{
        samplers: [{ input: 1, output: 2, interpolation: "STEP" }],
        channels: [{ sampler: 0, target: { path: "pointer", extensions: { KHR_animation_pointer: { pointer: "/materials/0/emissiveFactor" } } } }],
      }],
    }, extra));
    expect(s.animation.pointers).toHaveLength(1);
    const lamp = s.meshes.get("status_lamp")!;
    const animator = createAnimator(s.animation, s.meshes.values());
    expect(animator.report).toMatch(/0 clips; KHR_animation_pointer fallback: 1 material tracks on 1 meshes/);
    const state = () => { updateLampStates(s.meshes.values()); return lamp.userData.sv.state; };
    expect(state()).toBe("red");
    applyOverrides(s.root, { palette_overrides: [] });
    animator.update(1.5);
    expect(state()).toBe("green");
    animator.update(0.4);
    expect(state()).toBe("green");
    animator.update(0.2); // 2.1 s: wraps to 0.1 s
    expect(state()).toBe("red");
    expect(originalColors(s.meshes.get("thing")!).emissive).toEqual([0, 0, 0]);
    animator.dispose();
    expect(originalColors(lamp).emissive).toEqual([0, 0, 0]);
  });
  it("plays node clips through AnimationMixer", async () => {
    const extra = [0, 1, 0, 0, 0, 0, 4, 0]; // times 0, 1; translation (0,0,0) -> (0,4,0)
    const s = await loadGLB(glb(["mover"], {
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 2, type: "SCALAR", min: [0], max: [1] },
        { bufferView: 2, componentType: 5126, count: 2, type: "VEC3" },
      ],
      bufferViews: [{ buffer: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 8 }, { buffer: 0, byteOffset: 44, byteLength: 24 }],
      nodes: [{ name: "mover", mesh: 0 }],
      animations: [{ samplers: [{ input: 1, output: 2 }], channels: [{ sampler: 0, target: { node: 0, path: "translation" } }] }],
    }, extra));
    const animator = createAnimator(s.animation, s.meshes.values());
    expect(animator.report).toMatch(/AnimationMixer: 1 clips/);
    animator.update(0.5);
    expect(s.meshes.get("mover")!.position.y).toBeCloseTo(2);
  });
});
