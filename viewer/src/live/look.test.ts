// @vitest-environment jsdom
// the look pass adds meshes only outside the scene's own meshes and changes nothing labelled
import * as THREE from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LOOK_NAME, hasLook, setLook } from "./look";

beforeEach(() => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

function scene() {
  const root = new THREE.Scene(), meshes = new Map<string, THREE.Mesh>();
  const add = (id: string, color: number, emissive: number, p: [number, number, number], s: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 1 })); m.name = id; m.position.set(...p);
    m.userData.sv = { id, cls: "light", state: "red", tags: ["signal"] }; root.add(m); meshes.set(id, m); return m;
  };
  add("floor", 0x888888, 0, [0, -0.1, 0], [30, 0.2, 20]); add("lamp_red", 0xcc1111, 0xff0000, [2, 1, 2], [0.2, 0.2, 0.2]); add("cabinet", 0x335577, 0, [-4, 1.5, 3], [1, 3, 1]);
  return { root, meshes };
}
const snap = (meshes: Map<string, THREE.Mesh>) => JSON.stringify([...meshes].map(([id, m]) => [id, m.name, (m.material as THREE.MeshStandardMaterial).color.getHex(), (m.material as THREE.MeshStandardMaterial).emissive.getHex(), m.position.toArray(), m.userData.sv, m.parent?.type]));

it.each(["road", "industrial", "railway", "hospital"])("%s: labelled ids, names, colours, emissive, transforms are identical with the look on and off", (id) => {
  const { root, meshes } = scene(), before = snap(meshes), n = meshes.size;
  expect(hasLook(id)).toBe(true);
  const g = setLook(root, id, meshes, true)!;
  expect(g.name).toBe(LOOK_NAME); expect(meshes.size).toBe(n); expect(snap(meshes)).toBe(before);
  let added = 0; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { added++; expect(o.userData.svDecor).toBe(true); expect(o.userData.sv).toBeUndefined(); expect([...meshes.values()]).not.toContain(o); } });
  expect(added).toBeGreaterThan(0);
  setLook(root, id, meshes, false);
  expect(root.getObjectByName(LOOK_NAME)).toBeUndefined(); expect(snap(meshes)).toBe(before);
});
it("an unknown scene id adds nothing", () => { const { root, meshes } = scene(); expect(setLook(root, "airport", meshes, true)).toBeNull(); expect(hasLook(undefined)).toBe(false); });
