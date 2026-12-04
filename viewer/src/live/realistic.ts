// "Realistic lighting": rendering only. One scene, one renderer: every panel (A to D) draws the same lit scene, so the
// lighting cannot differ between panels. Material base colours, labels, priorities and the corrector are not touched.
// Adds: soft shadows from the scene's directional light(s), a procedural sky (background + image-based ambient light),
// and a subtle procedural micro-surface (bump, not colour) on large flat surfaces. Off restores what was there.
import * as THREE from "three";

interface Saved {
  background: THREE.Scene["background"]; environment: THREE.Texture | null; envIntensity: number;
  cast: Map<THREE.Object3D, [boolean, boolean]>; lights: Map<THREE.DirectionalLight, boolean>;
  bump: Map<THREE.MeshStandardMaterial, [THREE.Texture | null, number]>;
  shadowType: THREE.ShadowMapType; shadowOn: boolean;
}
const KEY = "svRealistic";
export const ENV_INTENSITY = 0.35;

/** equirectangular gradient sky with a soft sun glow, generated in code */
export function skyTexture(sun: THREE.Vector3 = new THREE.Vector3(0.4, 0.8, 0.45)): THREE.CanvasTexture {
  const w = 512, h = 256, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#4a78c2"); grad.addColorStop(0.45, "#a9c7e8"); grad.addColorStop(0.5, "#d9e2ea"); grad.addColorStop(0.55, "#8d8a82"); grad.addColorStop(1, "#5c5850");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const s = sun.clone().normalize(), u = 0.5 + Math.atan2(s.x, -s.z) / (2 * Math.PI), v = 0.5 - Math.asin(s.y) / Math.PI;
  const glow = g.createRadialGradient(u * w, v * h, 0, u * w, v * h, h * 0.35);
  glow.addColorStop(0, "rgba(255,244,214,0.9)"); glow.addColorStop(1, "rgba(255,244,214,0)");
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** tileable value-noise height map, 128 px */
export function noiseTexture(seed = 7): THREE.DataTexture {
  const n = 128, d = new Uint8Array(n * n * 4); let x = seed;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const grid = Array.from({ length: 16 * 16 }, rnd);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let a = 0, amp = 0.6, tot = 0;
    for (const f of [4, 8, 16]) {
      const fx = (i / n) * f, fy = (j / n) * f, i0 = Math.floor(fx), j0 = Math.floor(fy), tx = fx - i0, ty = fy - j0;
      const at = (a_: number, b_: number) => grid[((b_ % 16) * 16 + (a_ % 16)) % 256];
      const top = at(i0, j0) * (1 - tx) + at(i0 + 1, j0) * tx, bot = at(i0, j0 + 1) * (1 - tx) + at(i0 + 1, j0 + 1) * tx;
      a += amp * (top * (1 - ty) + bot * ty); tot += amp; amp *= 0.5;
    }
    const v = Math.round(255 * (a / tot)), k = 4 * (j * n + i); d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.needsUpdate = true;
  return t;
}

const meshesOf = (scene: THREE.Scene) => { const out: THREE.Mesh[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };

/** flat, large mesh: a ground or wall plane (area of its box dominates its thickness) */
const flatLarge = (m: THREE.Mesh) => {
  const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), dims = [s.x, s.y, s.z].sort((p, q) => p - q);
  return dims[2] * dims[1] > 12 && dims[0] < 0.25 * dims[1];
};

export function isRealistic(scene: THREE.Scene) { return !!scene.userData[KEY]; }

export function setRealistic(scene: THREE.Scene, renderer: THREE.WebGLRenderer, on: boolean, perf = false) {
  const saved = scene.userData[KEY] as Saved | undefined;
  if (!on) {
    if (!saved) return;
    scene.background = saved.background; scene.environment = saved.environment; scene.environmentIntensity = saved.envIntensity;
    for (const [o, [c, r]] of saved.cast) { o.castShadow = c; o.receiveShadow = r; }
    for (const [l, c] of saved.lights) l.castShadow = c;
    for (const [m, [t, s]] of saved.bump) { m.bumpMap = t; m.bumpScale = s; m.needsUpdate = true; }
    renderer.shadowMap.enabled = saved.shadowOn; renderer.shadowMap.type = saved.shadowType;
    delete scene.userData[KEY];
    return;
  }
  if (saved) return;
  const keep: Saved = { background: scene.background, environment: scene.environment, envIntensity: scene.environmentIntensity, cast: new Map(), lights: new Map(), bump: new Map(),
    shadowType: renderer.shadowMap.type, shadowOn: renderer.shadowMap.enabled };
  scene.userData[KEY] = keep;
  const meshes = meshesOf(scene);
  const box = new THREE.Box3(); for (const m of meshes) box.expandByObject(m);
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), r = Math.max(size.x, size.z, 1) * 0.6;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.traverse((o) => {
    const l = o as THREE.DirectionalLight;
    if (!l.isDirectionalLight) return;
    keep.lights.set(l, l.castShadow);
    l.castShadow = true; l.shadow.mapSize.set(perf ? 1024 : 2048, perf ? 1024 : 2048);
    const cam = l.shadow.camera; cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.near = 0.5; cam.far = r * 6; cam.updateProjectionMatrix();
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 3;
    l.target.position.copy(centre); l.target.updateMatrixWorld();
  });
  const bump = noiseTexture();
  for (const m of meshes) {
    keep.cast.set(m, [m.castShadow, m.receiveShadow]); m.castShadow = true; m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat && mat.isMeshStandardMaterial && !mat.bumpMap && !mat.normalMap && m.geometry.attributes.uv && flatLarge(m)) {
      keep.bump.set(mat, [mat.bumpMap, mat.bumpScale]); mat.bumpMap = bump; mat.bumpScale = 0.4; mat.needsUpdate = true;
    }
  }
  const sky = skyTexture();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(sky).texture; scene.environmentIntensity = ENV_INTENSITY; pm.dispose();
  scene.background = sky;
}
