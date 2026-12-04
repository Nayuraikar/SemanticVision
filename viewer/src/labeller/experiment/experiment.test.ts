import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { clusterIds, clusterKey, cueRole, strippedName, type Features } from "./features";
import { composite, contextCamera } from "./views";

const f = (o: Partial<Features>): Features =>
  ({ E: 0, Eanim: false, Tanim: false, size: [0.5, 0.5, 0.5], h: 1, n: 1, v: 1, ...o });
const mesh = (name: string, side = 1, scale = 1) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(side, side, side));
  m.name = name;
  m.scale.setScalar(scale);
  return m;
};

describe("cluster cue experiment", () => {
  it("keys on geometry, scale and the stripped name", () => {
    expect(strippedName("redLamp_07 green")).toBe("lamp");
    const keys = [mesh("Mesh_001"), mesh("Mesh_002"), mesh("Mesh_003", 2), mesh("Mesh_004", 1, 2), mesh("door")].map(clusterKey);
    expect(clusterIds(keys)).toEqual([0, 0, 1, 2, 3]);
  });
  it("applies the first matching cue rule", () => {
    expect(cueRole(f({ size: [5, 0.05, 5], h: 0 }))).toEqual({ rule: 1, role: "surface_path" });
    expect(cueRole(f({ size: [0.9, 2.1, 0.08], h: 0 }))?.rule).toBe(2);
    expect(cueRole(f({ Eanim: true }))?.rule).toBe(4);
    expect(cueRole(f({ E: 1, size: [1.2, 0.4, 0.05], h: 2.5 }))?.rule).toBe(5);
    expect(cueRole(f({ size: [0.05, 0.05, 0.05], h: 1.2, n: 3 }))?.rule).toBe(9);
    expect(cueRole(f({ size: [0.5, 0.5, 0.5], h: 1 }))).toBeNull();
  });
  it("frames 2.5x wider than the tight crop and clips to that sphere", () => {
    const box = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
    const cam = contextCamera(box, new THREE.Vector3(0, 0, 10));
    const dist = cam.position.length(), radius = 2.5 * Math.sqrt(3);
    expect(cam.far - cam.near).toBeCloseTo(2 * radius);
    expect(dist).toBeCloseTo((1.1 * radius) / Math.sin((17.5 * Math.PI) / 180));
  });
  it("keeps the target, rings it and dims the rest", () => {
    const w = 9, all = new Uint8ClampedArray(w * w * 4).fill(200), target = new Uint8ClampedArray(w * w * 4);
    target.set([10, 20, 30, 255], 4 * (4 * w + 4));
    const out = composite(all, target, w, w);
    const px = (x: number, y: number) => [...out.subarray(4 * (y * w + x), 4 * (y * w + x) + 3)];
    expect(px(4, 4)).toEqual([10, 20, 30]);
    expect(px(6, 4)).toEqual([255, 0, 255]);
    expect(px(0, 0)).toEqual([70, 70, 70]);
  });
});
