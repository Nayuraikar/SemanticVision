// docs/CUE_RULES.md: mesh clustering and name-free cue features (experiment and, since Addendum 1, product flow).
import * as THREE from "three";
import { originalColors, type SVMesh } from "../../../../adapters/threejs/snapshot";
import type { Role } from "../../explore/context";
import type { UploadedScene } from "../../uploadScene/uploadedScene";
import { worldBox } from "../CropRenderer";
import { COLOURS } from "../truthMap";

export const strippedName = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase()
  .split(/[^a-z]+/).filter((w) => w && !COLOURS.includes(w)).join(" ");

/** Addendum 1: a name that says nothing ("", "Mesh_001"). It is never used as an input. */
export const isJunkName = (name: string) => /^(mesh|node|object)?[\W_\d]*$/i.test(name);

function hashNumbers(values: ArrayLike<number>): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < values.length; i++) h = Math.imul(h ^ Math.round(values[i] * 1e4), 0x01000193) >>> 0;
  return h.toString(16);
}

export function clusterKey(m: THREE.Mesh): string {
  m.updateWorldMatrix(true, false);
  const pos = m.geometry.getAttribute("position");
  const flat: number[] = [];
  for (let i = 0; i < pos.count; i++) flat.push(pos.getX(i), pos.getY(i), pos.getZ(i));
  const scale = new THREE.Vector3().setFromMatrixScale(m.matrixWorld).toArray().map((s) => s.toFixed(2));
  return [hashNumbers(flat), pos.count, m.geometry.index?.count ?? 0, ...scale, isJunkName(m.name) ? "" : strippedName(m.name)].join("|");
}

/** cluster number per mesh, numbered in load order; the first member of a cluster is its representative */
export function clusterIds(keys: string[]): number[] {
  const seen = new Map<string, number>();
  return keys.map((k) => seen.get(k) ?? (seen.set(k, seen.size), seen.size - 1));
}

export interface Features {
  E: number; Eanim: boolean; Tanim: boolean;
  /** world box sides x, y, z */
  size: [number, number, number];
  h: number; n: number; v: number;
}

const varies = (values: ArrayLike<number>, size: number) => {
  for (let i = size; i < values.length; i++) if (Math.abs(values[i] - values[i % size]) > 1e-5) return true;
  return false;
};

export function sceneFeatures(scene: UploadedScene, clusters: number[]): Features[] {
  scene.root.updateMatrixWorld(true);
  const meshes: SVMesh[] = [...scene.meshes.values()];
  const boxes = meshes.map(worldBox);
  const bottoms = boxes.map((b) => b.min.y).sort((a, b) => a - b);
  const floor = bottoms[Math.floor(0.05 * (bottoms.length - 1))];
  const { animation } = scene;
  const moved = new Set<THREE.Object3D>();
  for (const clip of animation.clips) {
    for (const t of clip.tracks) {
      const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(t.name);
      if (!["position", "quaternion", "scale"].includes(propertyName) || !varies(t.values, t.getValueSize())) continue;
      const node = THREE.PropertyBinding.findNode(animation.model, nodeName) as THREE.Object3D | null;
      if (node) moved.add(node);
    }
  }
  const keys = (p: (typeof animation.pointers)[number]) => p.interpolation === "CUBICSPLINE"
    ? p.values.filter((_, i) => Math.floor(i / p.size) % 3 === 1) : p.values;
  const glowing = new Set(animation.pointers.filter((p) => p.prop !== "base" && varies(keys(p), p.size)).map((p) => p.material));
  const size = new Map<number, number>(), colours = new Map<number, Set<string>>();
  meshes.forEach((m, i) => {
    const c = clusters[i], o = originalColors(m);
    size.set(c, (size.get(c) ?? 0) + 1);
    (colours.get(c) ?? colours.set(c, new Set()).get(c)!).add([...o.albedo, ...o.emissive].map((x) => x.toFixed(1)).join(","));
  });
  return meshes.map((m, i) => {
    let Tanim = false;
    for (let p: THREE.Object3D | null = m; p; p = p.parent) Tanim ||= moved.has(p);
    return {
      E: Math.max(...originalColors(m).emissive),
      Eanim: glowing.has(m.material.userData.svGltfMaterial as number),
      Tanim,
      size: boxes[i].getSize(new THREE.Vector3()).toArray(),
      h: boxes[i].min.y - floor,
      n: size.get(clusters[i])!,
      v: colours.get(clusters[i])!.size,
    };
  });
}

/** Addendum 1: 3+ identical meshes in varied authored colours. */
export const isCodedSet = (f: Pick<Features, "n" | "v">) => f.n >= 3 && f.v >= 2;

export function codedIds(scene: UploadedScene): Set<string> {
  const features = sceneFeatures(scene, clusterIds([...scene.meshes.values()].map(clusterKey)));
  return new Set([...scene.meshes.keys()].filter((_, i) => isCodedSet(features[i])));
}

/** the table in docs/CUE_RULES.md, in its order; null = unlabelled */
export function cueRole(f: Features): { rule: number; role: Role } | null {
  const [x, ys, z] = f.size;
  const [a, b, c] = [...f.size].sort((p, q) => p - q);
  const hmin = Math.min(x, z), hmax = Math.max(x, z);
  const upright = ys > hmin && hmin === a;
  const flatness = a / Math.max(b, 1e-9), slender = b / Math.max(c, 1e-9);
  const lit = f.E > 0.05;
  const rules: [boolean, Role][] = [
    [ys === a && ys <= 0.2 && hmin >= 1.0 && f.h <= 0.2, "surface_path"],
    [upright && ys >= 1.7 && ys <= 3.0 && hmax >= 0.6 && hmax <= 2.0 && a <= 0.15 && f.h <= 0.2 && !lit, "interactive"],
    [f.Tanim && f.h <= 0.4 && c >= 0.4, "agent"],
    [f.Eanim, "status_indicator"],
    [lit && upright && flatness <= 0.15 && c >= 0.6 && f.h >= 2.0, "wayfinding"],
    [lit, "status_indicator"],
    [c >= 2.0 && a <= 0.4 && ys >= 1.5, "structure_decor"],
    [slender <= 0.15 && c >= 0.5, "structure_decor"],
    [c <= 0.12 && f.h >= 0.7 && f.h <= 1.7 && (f.v >= 2 || f.n >= 3), "interactive"],
    [upright && flatness <= 0.15 && f.h >= 1.8 && c >= 0.3 && c <= 2.5, "wayfinding"],
    [f.n >= 6 && c <= 0.25 && f.h >= 0.3 && f.h <= 1.8 && f.v >= 2, "neutral"],
    [f.n >= 3 && c >= 0.5 && f.h <= 0.2, "structure_decor"],
    [c >= 1.5, "structure_decor"],
  ];
  const i = rules.findIndex(([hit]) => hit);
  return i < 0 ? null : { rule: i + 1, role: rules[i][1] };
}
