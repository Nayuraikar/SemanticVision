// Real-model readiness: texture means (no shader edit) and warnings that never stop loading.
import * as THREE from "three";
import type { SVMesh, Vec3 } from "../../../adapters/threejs/snapshot";
import type { Animation } from "./animation";

const SIDE = 256;
const SAMPLES = 3000, BIN = 28;
/** glTF units are metres: a scene whose largest side is outside this range probably uses another unit */
export const METRE_RANGE = [1, 200] as const;

type Pixels = { data: ArrayLike<number>; width: number; height: number };
export type ReadPixels = (image: unknown) => Pixels | null;

/** raw pixel data as it is; any other image is drawn small on a 2D canvas */
export const readPixels: ReadPixels = (image) => {
  const raw = image as Partial<Pixels> | null;
  if (!raw) return null;
  if (raw.data && raw.width && raw.height) return raw as Pixels;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(image as CanvasImageSource, 0, 0, SIDE, SIDE);
  return g.getImageData(0, 0, SIDE, SIDE);
};

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** alpha-weighted mean linear RGB; null if the texture cannot be read (compressed, float, fully transparent) */
export function meanColour(map: THREE.Texture, read: ReadPixels = readPixels): Vec3 | null {
  if ((map as THREE.CompressedTexture).isCompressedTexture || map.type !== THREE.UnsignedByteType) return null;
  try {
    const px = read(map.image);
    if (!px) return null;
    const count = px.width * px.height, channels = px.data.length / count;
    if (channels !== 3 && channels !== 4) return null;
    const srgb = map.colorSpace === THREE.SRGBColorSpace;
    const sum = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < count; i++) {
      const w = channels === 4 ? px.data[i * channels + 3] / 255 : 1;
      weight += w;
      for (let k = 0; k < 3; k++) {
        const v = px.data[i * channels + k] / 255;
        sum[k] += w * (srgb ? linear(v) : v);
      }
    }
    return weight > 0 ? (sum.map((v) => v / weight) as Vec3) : null;
  } catch { return null; }
}

/** The colour covering most of the mesh's SURFACE: the texture is read at the centre of up to SAMPLES triangles (the
 *  mesh's own UVs, weighted by triangle area) and the heaviest colour bin wins. An atlas holds parts the mesh barely
 *  shows, so its plain average can be a colour that is nowhere to be seen. Null without UVs or readable pixels. */
export function surfaceColour(m: SVMesh, map: THREE.Texture, px: Pixels): Vec3 | null {
  const g = m.geometry, position = g.getAttribute("position"), uv = g.getAttribute(map.channel ? `uv${map.channel}` : "uv");
  const channels = px.data.length / (px.width * px.height);
  if (!position || !uv || (channels !== 3 && channels !== 4)) return null;
  const srgb = map.colorSpace === THREE.SRGBColorSpace;
  if (map.matrixAutoUpdate) map.updateMatrix();
  const count = (g.index ? g.index.count : position.count) / 3;
  const step = Math.max(1, Math.floor(count / SAMPLES));
  const corner = (k: number) => (g.index ? g.index.getX(k) : k);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = new THREE.Vector2();
  const bins = new Map<number, { weight: number; sum: number[] }>();
  const wrap = (v: number) => v - Math.floor(v);
  for (let t = 0; t < count; t += step) {
    const i = [corner(3 * t), corner(3 * t + 1), corner(3 * t + 2)];
    a.fromBufferAttribute(position, i[0]); b.fromBufferAttribute(position, i[1]); c.fromBufferAttribute(position, i[2]);
    const area = b.sub(a).cross(c.sub(a)).length();
    at.set(i.reduce((s, k) => s + uv.getX(k), 0) / 3, i.reduce((s, k) => s + uv.getY(k), 0) / 3).applyMatrix3(map.matrix);
    const x = Math.min(px.width - 1, Math.floor(wrap(at.x) * px.width)), y = Math.min(px.height - 1, Math.floor(wrap(at.y) * px.height));
    const o = (y * px.width + x) * channels;
    const weight = area * (channels === 4 ? px.data[o + 3] / 255 : 1);
    if (!(weight > 0)) continue;
    const rgb = [px.data[o], px.data[o + 1], px.data[o + 2]];
    const key = rgb.reduce((s, v) => s * 16 + Math.floor(v / BIN), 0);
    const bin = bins.get(key) ?? { weight: 0, sum: [0, 0, 0] };
    bin.weight += weight;
    rgb.forEach((v, k) => { bin.sum[k] += weight * (srgb ? linear(v / 255) : v / 255); });
    bins.set(key, bin);
  }
  let best: { weight: number; sum: number[] } | null = null;
  for (const bin of bins.values()) if (!best || bin.weight > best.weight) best = bin;
  return best ? (best.sum.map((v) => v / best!.weight) as Vec3) : null;
}

/** hand-set, for a viewer without an environment map: a metal shows only a dim reflection of its colour, and a sheen
 *  adds about this share of its own colour */
const METAL_DIMMING = 0.75, SHEEN_SHARE = 0.25;

/** What the mesh looks like, as one albedo: the surface colour of its texture, dimmed where it is mapped as metal, plus
 *  its sheen. Returned as the multiplier t with colour factor x t = that albedo; null = the plain factor will do. */
function shownMultiplier(m: SVMesh, texture: Vec3 | null, pixelsOf: (t: THREE.Texture) => Pixels | null): Vec3 | null {
  const mat = m.material as unknown as THREE.MeshPhysicalMaterial;
  const factor = mat.color.toArray();
  let albedo = factor.map((v, k) => v * (texture ? texture[k] : 1));
  const metalMap = mat.metalnessMap, sheen = mat.sheen > 0 && mat.sheenColor ? mat.sheen : 0;
  if (!texture && !metalMap && !sheen) return null;
  if (metalMap) {
    const px = pixelsOf(metalMap);
    // glTF keeps metalness in the blue channel
    const metal = px && surfaceColour(m, metalMap, px);
    if (metal) albedo = albedo.map((v) => v * (1 - METAL_DIMMING * Math.min(1, mat.metalness * metal[2])));
  }
  if (sheen) albedo = albedo.map((v, k) => v + SHEEN_SHARE * sheen * mat.sheenColor.toArray()[k]);
  return albedo.map((v, k) => (factor[k] > 1e-4 ? v / factor[k] : 0)) as Vec3;
}

/** sets userData.svTexMean (and svEmiMean for an emissive texture) on materials whose colour the plain factors do not
 *  give; -> the number of textured meshes that could not be read */
export function applyTextureMeans(meshes: Iterable<SVMesh>, read: ReadPixels = readPixels): number {
  const done = new Map<THREE.Texture, { average: Vec3 | null; pixels: Pixels | null }>();
  const load = (map: THREE.Texture) => {
    let entry = done.get(map);
    if (entry === undefined) {
      let pixels: Pixels | null = null;
      const keep: ReadPixels = (image) => (pixels = read(image));
      const average = meanColour(map, keep);
      done.set(map, entry = { average, pixels });
    }
    return entry;
  };
  const colourOf = (m: SVMesh, map: THREE.Texture): Vec3 | null => {
    const { average, pixels } = load(map);
    if (!average || !pixels) return average;
    try { return surfaceColour(m, map, pixels) ?? average; } catch { return average; } // odd attributes
  };
  let unreadable = 0;
  for (const m of meshes) {
    // a file must not inject these through material extras
    for (const k of ["svTexMean", "svEmiMean", "svSheen", "svEmiFactor"]) delete m.material.userData[k];
    const map = m.material.map;
    const texture = map ? colourOf(m, map) : null;
    if (map && !texture) unreadable++;
    else {
      try {
        const t = shownMultiplier(m, texture, (x) => load(x).pixels ?? (load(x), done.get(x)!.pixels));
        if (t) m.material.userData.svTexMean = t;
      } catch { if (texture) m.material.userData.svTexMean = [...texture]; }
    }
    const glow = m.material.emissiveMap ? colourOf(m, m.material.emissiveMap) : null;
    if (glow) {
      m.material.userData.svEmiMean = [...glow];
      m.material.userData.svEmiFactor = m.material.emissive.toArray().slice(0, 3).map((v) => v * m.material.emissiveIntensity);
    }
  }
  return unreadable;
}

export function sceneWarnings(meshes: Iterable<SVMesh>, animation: Animation, animationError: string, unreadable: number): string[] {
  const out: string[] = [];
  if (animationError) out.push(`The animation could not be read (${animationError}). The scene is shown without it.`);
  else if (!animation.clips.length && !animation.pointers.length) {
    out.push("No animation in this file: motion and state changes cannot raise any priority, and cue rules that need them never match.");
  }
  if (animation.unsupported) out.push(`${animation.unsupported} animation channels are not supported and were ignored.`);
  const box = new THREE.Box3(), one = new THREE.Box3();
  let textured = 0;
  for (const m of meshes) {
    if (m.material.userData.svTexMean) textured++;
    one.setFromObject(m);
    if (!one.isEmpty() && [...one.min.toArray(), ...one.max.toArray()].every(Number.isFinite)) box.union(one);
  }
  const side = box.isEmpty() ? 0 : Math.max(...box.getSize(new THREE.Vector3()).toArray());
  if (!(side >= METRE_RANGE[0] && side <= METRE_RANGE[1])) {
    out.push(`The largest side of the model is ${side.toPrecision(3)} units, which does not look like metres. `
      + "Cue rules, eye height, walking time and priorities assume metres and may be wrong.");
  }
  if (textured) out.push(`${textured} textured meshes: their colour is estimated (the one covering most of their surface, with metal and sheen allowed for), and a correction only tints the texture.`);
  if (unreadable) out.push(`${unreadable} textured meshes have a texture that could not be read: only the base colour factor is used.`);
  return out;
}
