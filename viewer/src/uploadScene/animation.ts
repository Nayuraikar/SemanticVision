// glTF clips: node tracks play through THREE.AnimationMixer. GLTFLoader (three 0.170) skips channels without a
// target node, which is every KHR_animation_pointer channel, so material colour/emission tracks are read here.
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { textureMean, type SVMesh } from "../../../adapters/threejs/snapshot";

type Prop = "factor" | "strength" | "base";
const POINTERS: [RegExp, Prop, number][] = [
  [/^\/materials\/(\d+)\/emissiveFactor$/, "factor", 3],
  [/^\/materials\/(\d+)\/extensions\/KHR_materials_emissive_strength\/emissiveStrength$/, "strength", 1],
  [/^\/materials\/(\d+)\/pbrMetallicRoughness\/baseColorFactor$/, "base", 4],
];

export interface PointerTrack {
  material: number; prop: Prop; size: number; interpolation: string; duration: number;
  times: number[]; values: number[];
}
type MaterialValues = Record<Prop, number[]>;
export interface Animation {
  model: THREE.Object3D;
  clips: THREE.AnimationClip[];
  pointers: PointerTrack[];
  /** authored values of every material a pointer track targets */
  defaults: Map<number, MaterialValues>;
  unsupported: number;
}

interface ChannelDef { sampler: number; target: { node?: number; path: string; extensions?: { KHR_animation_pointer?: { pointer: string } } } }
interface AnimationDef { channels: ChannelDef[]; samplers: { input: number; output: number; interpolation?: string }[] }
interface MaterialDef {
  emissiveFactor?: number[]; pbrMetallicRoughness?: { baseColorFactor?: number[] };
  extensions?: { KHR_materials_emissive_strength?: { emissiveStrength?: number } };
}

export async function readAnimation(gltf: GLTF): Promise<Animation> {
  const json = gltf.parser.json as { animations?: AnimationDef[]; materials?: MaterialDef[]; accessors?: { max?: number[] }[] };
  const pointers: PointerTrack[] = [];
  const defaults = new Map<number, MaterialValues>();
  let unsupported = 0;
  for (const [i, a] of (json.animations ?? []).entries()) {
    // one shared length per animation keeps node and pointer tracks in step
    const duration = Math.max(0, ...a.samplers.map((s) => json.accessors?.[s.input]?.max?.[0] ?? 0));
    if (gltf.animations[i]?.tracks.length && duration > 0) gltf.animations[i].duration = duration;
    for (const c of a.channels) {
      if (c.target.node !== undefined) continue;
      const path = c.target.extensions?.KHR_animation_pointer?.pointer ?? "";
      const hit = POINTERS.find(([re]) => re.test(path));
      const material = hit ? Number(hit[0].exec(path)![1]) : -1;
      const def = json.materials?.[material];
      const s = a.samplers[c.sampler];
      if (!hit || !def || !s) { unsupported++; continue; }
      const [input, output] = await Promise.all([s.input, s.output].map((x) => gltf.parser.getDependency("accessor", x))) as THREE.BufferAttribute[];
      const read = (b: THREE.BufferAttribute) => Array.from({ length: b.count * b.itemSize }, (_, k) => {
        const n = Math.floor(k / b.itemSize), j = k % b.itemSize;
        return j === 0 ? b.getX(n) : j === 1 ? b.getY(n) : j === 2 ? b.getZ(n) : b.getW(n);
      });
      const times = read(input);
      if (!times.length) { unsupported++; continue; }
      pointers.push({ material, prop: hit[1], size: hit[2], interpolation: s.interpolation ?? "LINEAR",
        duration: Math.max(duration, times[times.length - 1]), times, values: read(output) });
      defaults.set(material, {
        factor: def.emissiveFactor ?? [0, 0, 0],
        strength: [def.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1],
        base: def.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1],
      });
    }
  }
  return { model: gltf.scene, clips: gltf.animations.filter((c) => c.tracks.length), pointers, defaults, unsupported };
}

export function sample(t: PointerTrack, time: number): number[] {
  const { times, values, size } = t, cubic = t.interpolation === "CUBICSPLINE";
  const stride = cubic ? 3 * size : size, mid = cubic ? size : 0;
  const key = (k: number, part = mid) => values.slice(k * stride + part, k * stride + part + size);
  let i = 0;
  while (i + 1 < times.length && times[i + 1] <= time) i++;
  if (i + 1 >= times.length || time <= times[i] || t.interpolation === "STEP") return key(i);
  const dt = times[i + 1] - times[i], u = (time - times[i]) / dt;
  const a = key(i), b = key(i + 1);
  if (!cubic) return a.map((v, k) => v + (b[k] - v) * u);
  const out = key(i, 2 * size), into = key(i + 1, 0), u2 = u * u, u3 = u2 * u;
  return a.map((v, k) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * dt * out[k]
    + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * dt * into[k]);
}

/** Writes authored colours: into svOrig once the adapter has saved it (it wins over the material from then on). */
function paint(m: SVMesh, albedo: number[] | null, emissive: number[] | null) {
  const saved = m.userData.svOrig as { albedo: number[]; emissive: number[] } | undefined;
  // `albedo` is a base-colour factor; the saved authored albedo includes the texture's mean
  const t = textureMean(m), seen = albedo && t ? albedo.map((v, k) => v * t[k]) : albedo;
  if (saved) m.userData.svOrig = { albedo: seen ?? saved.albedo, emissive: emissive ?? saved.emissive };
  if (albedo) m.material.color.setRGB(albedo[0], albedo[1], albedo[2]);
  if (emissive) { m.material.emissiveIntensity = 1; m.material.emissive.setRGB(emissive[0], emissive[1], emissive[2]); }
}

export function createAnimator(animation: Animation, meshes: Iterable<SVMesh>) {
  const { pointers, defaults, clips, unsupported } = animation;
  const mixer = new THREE.AnimationMixer(animation.model);
  for (const c of clips) mixer.clipAction(c).play();
  const targets = [...meshes].flatMap((mesh) => {
    const index = mesh.material.userData.svGltfMaterial as number | undefined;
    return index !== undefined && defaults.has(index) ? [{ mesh, index }] : [];
  });
  const apply = (time: number | null) => {
    const now = new Map<number, { v: MaterialValues; used: Set<Prop> }>();
    for (const t of pointers) {
      let m = now.get(t.material);
      if (!m) now.set(t.material, m = { v: { ...defaults.get(t.material)! }, used: new Set() });
      if (time !== null) m.v[t.prop] = sample(t, t.duration > 0 ? time % t.duration : 0);
      m.used.add(t.prop);
    }
    for (const { mesh, index } of targets) {
      const { v, used } = now.get(index)!;
      paint(mesh, used.has("base") ? v.base.slice(0, 3) : null,
        used.has("factor") || used.has("strength") ? v.factor.map((x) => x * v.strength[0]) : null);
    }
  };
  let time = 0;
  apply(0);
  return {
    report: `AnimationMixer: ${clips.length} clips; KHR_animation_pointer fallback: ${pointers.length} material tracks`
      + ` on ${targets.length} meshes, ${unsupported} unsupported channels`,
    update(dt: number) {
      time += dt;
      mixer.update(dt);
      if (pointers.length) apply(time);
    },
    dispose() { mixer.stopAllAction(); apply(null); },
  };
}
