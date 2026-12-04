// @vitest-environment jsdom
// Textured materials (analysis colour = factor x texture mean; recolour = tint) and warnings instead of crashes.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import { exportSnapshot, originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import { observeMotion } from "../activities/priority";
import { correctRequest, viewpoint } from "../activities/sceneSetup";
import { loadGLB } from "./GLBLoader";
import { applyTextureMeans, meanColour, sceneWarnings } from "./modelChecks";
import { glb } from "./testGlb";
import type { Animation } from "./animation";

const texture = (pixels: number[], srgb = false) => {
  const t = new THREE.DataTexture(new Uint8Array(pixels), pixels.length / 4, 1);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const mesh = (factor: [number, number, number], map?: THREE.Texture) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: map ?? null })) as unknown as SVMesh;
  m.material.color.setRGB(...factor);
  m.userData.sv = { id: "x", cls: "object", tags: [] };
  return m;
};
const close = (a: readonly number[], b: readonly number[]) => a.forEach((v, k) => expect(v).toBeCloseTo(b[k], 5));
const still: Animation = { model: new THREE.Group(), clips: [], pointers: [], defaults: new Map(), unsupported: 0 };

describe("textured materials", () => {
  it("mean is linear and alpha weighted", () => {
    close(meanColour(texture([255, 0, 0, 255, 0, 255, 0, 255]))!, [0.5, 0.5, 0]);
    close(meanColour(texture([128, 128, 128, 255, 255, 255, 255, 0], true))!, [0.21586, 0.21586, 0.21586]);
    expect(meanColour(new THREE.CompressedTexture([], 1, 1))).toBeNull();
    expect(meanColour(texture([0, 0, 0, 255]), () => { throw new Error("tainted"); })).toBeNull();
  });

  it("analysis colour is factor x mean; a recolour tints the unchanged texture and restores exactly", () => {
    const map = texture([128, 128, 0, 255, 128, 128, 0, 255]), m = mesh([0.8, 0.6, 1], map), t = 128 / 255;
    expect(applyTextureMeans([m])).toBe(0);
    close(originalColors(m).albedo, [0.8 * t, 0.6 * t, 0]);
    const root = new THREE.Scene();
    root.add(m);
    const cam = new THREE.PerspectiveCamera();
    cam.position.z = 5;
    close(exportSnapshot(root, cam, { frame: 0, t: 0, observerId: "o", budgetMs: 1 }).objects![0].albedo_rgb as number[], [0.8 * t, 0.6 * t, 0]);
    applyOverrides(root, { frame: 0, palette_overrides: [{ id: "x", albedo: [0.2, 0.45, 0] }] });
    close(m.material.color.toArray(), [0.2 / t, 0.45 / t, 0]);
    expect(m.material.map).toBe(map);
    close(originalColors(m).albedo, [0.8 * t, 0.6 * t, 0]);
    applyOverrides(root, {});
    close(m.material.color.toArray().slice(0, 2), [0.8, 0.6]);
  });

  it("an unreadable texture falls back to the factor, and injected extras are dropped", () => {
    const m = mesh([0.5, 0.5, 0.5], new THREE.CompressedTexture([], 1, 1));
    m.material.userData.svTexMean = [9, 9, 9];
    expect(applyTextureMeans([m])).toBe(1);
    close(originalColors(m).albedo, [0.5, 0.5, 0.5]);
  });
});

describe("warnings, never a crash", () => {
  it("missing or unreadable animation and unreadable textures are reported", () => {
    const text = sceneWarnings([mesh([1, 1, 1])], still, "", 2).join(" | ");
    expect(text).toContain("No animation");
    expect(text).toContain("could not be read: only the base colour factor");
    expect(text).not.toContain("metres");
    expect(sceneWarnings([mesh([1, 1, 1])], still, "bad accessor", 0)[0]).toContain("bad accessor");
  });

  it.each([1000, 0.001])("a model scaled by %f warns, loads, and still builds a request", async (k) => {
    const nodes = { nodes: [0, 1].map((i) => ({ name: `n${i}`, mesh: 0, translation: [i * 1.5 * k, 0, 0], scale: [k, k, k] })) };
    const scene = await loadGLB(new File([await glb(["a", "b"], nodes).arrayBuffer()], "s.glb"));
    // the loader now rescales such a model to metres and says by how much
    expect(scene.warnings!.join(" ")).toContain("to metres (its authored size was far outside 1 to 200 units)");
    expect(scene.warnings!.join(" ")).toContain("No animation");
    const view = viewpoint(scene);
    expect(observeMotion(scene.root, scene.animation, scene.meshes, view.camera.position).size).toBe(2);
    const request = correctRequest(scene, scene.labels, view.camera, "o", [], "s", "medium");
    for (const o of request.sent.objects ?? []) expect([...o.position!, o.depth, o.screen_area].every(Number.isFinite)).toBe(true);
  });
});
