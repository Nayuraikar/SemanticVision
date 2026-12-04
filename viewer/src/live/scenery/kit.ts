// Scenery kit: merged-geometry builder and small procedural models used by the look pass (live/look.ts).
// Rendering only. Everything built here is unlabelled decor (userData.svDecor); nothing here is an object of the snapshot.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];
export const rndFrom = (seed: number) => { let x = seed >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };

const KEEP = ["position", "normal", "uv"];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3();

/** merged geometry per material key: one draw call per material however many pieces were put */
export class Parts {
  private by = new Map<string, THREE.BufferGeometry[]>();
  mats = new Map<string, THREE.Material>();
  mat(key: string, color: string, rough = 0.85, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    if (!this.mats.has(key)) this.mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
    return key;
  }
  /** material that glows a little (windows, lamp housings of decor only) */
  glow(key: string, color: string, emissive: string, k = 0.6, rough = 0.4) { return this.mat(key, color, rough, 0, { emissive: new THREE.Color(emissive), emissiveIntensity: k }); }
  glass(key: string, color = "#1b2a36", opacity = 1) { return this.mat(key, color, 0.08, 0.6, opacity < 1 ? { transparent: true, opacity } : {}); }
  has(key: string) { return this.mats.has(key); }

  /** any geometry at a position, Euler rotation (YXZ) and scale */
  put(key: string, g: THREE.BufferGeometry, p: V3, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    if (!this.mats.has(key)) throw new Error(`Parts: no material ${key}`);
    _q.setFromEuler(_e.set(rot[0], rot[1], rot[2], "YXZ")); _m.compose(_p.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
    const n = g.index ? g.toNonIndexed() : g.clone(); n.applyMatrix4(_m);
    for (const k of Object.keys(n.attributes)) if (!KEEP.includes(k)) n.deleteAttribute(k);
    if (!n.attributes.uv) n.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    const e = this.by.get(key) ?? []; e.push(n); this.by.set(key, e);
  }
  box(key: string, s: V3, p: V3, ry = 0, round = 0, rot: V3 = [0, ry, 0]) {
    this.put(key, round ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(round, Math.min(...s) / 2.1)) : new THREE.BoxGeometry(...s), p, rot);
  }
  /** r0 = bottom radius, r1 = top radius; rx/rz tilt it (cyl lies along x with rz = PI/2, along z with rx = PI/2) */
  cyl(key: string, r0: number, r1: number, h: number, p: V3, seg = 14, rx = 0, rz = 0, ry = 0) { this.put(key, new THREE.CylinderGeometry(r1, r0, h, seg), p, [rx, ry, rz]); }
  /** cylinder between two points */
  tube(key: string, a: V3, b: V3, r0: number, r1 = r0, seg = 10) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(); if (len < 1e-6) return;
    _q.setFromUnitVectors(_up, _d.clone().normalize()); _a.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const g = new THREE.CylinderGeometry(r1, r0, len, seg);
    _m.compose(_a, _q, _s.set(1, 1, 1)); const n = g.toNonIndexed(); n.applyMatrix4(_m); this.push(key, n);
  }
  sphere(key: string, r: number, p: V3, scale: V3 = [1, 1, 1], seg = 14, rot: V3 = [0, 0, 0]) { this.put(key, new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), p, rot, scale); }
  /** a lumpy foliage blob */
  blob(key: string, r: number, p: V3, squash = 0.85, seed = 1, sub = 2) {
    const g = new THREE.IcosahedronGeometry(r, sub), pos = g.attributes.position, rnd = rndFrom(seed * 7919 + 3);
    const lump = new Map<string, number>();
    for (let i = 0; i < pos.count; i++) {
      const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
      if (!lump.has(k)) lump.set(k, 0.86 + rnd() * 0.28);
      const f = lump.get(k)!; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f * squash, pos.getZ(i) * f);
    }
    g.computeVertexNormals(); this.put(key, g, p);
  }
  torus(key: string, R: number, r: number, p: V3, rot: V3 = [0, 0, 0], seg = 16) { this.put(key, new THREE.TorusGeometry(R, r, 6, seg), p, rot); }
  cone(key: string, r: number, h: number, p: V3, seg = 12) { this.put(key, new THREE.ConeGeometry(r, h, seg), p); }
  plane(key: string, w: number, h: number, p: V3, rot: V3 = [0, 0, 0]) { this.put(key, new THREE.PlaneGeometry(w, h), p, rot); }
  disc(key: string, r: number, p: V3, rot: V3 = [0, 0, 0], seg = 20) { this.put(key, new THREE.CircleGeometry(r, seg), p, rot); }
  push(key: string, g: THREE.BufferGeometry) {
    for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const e = this.by.get(key) ?? []; e.push(g); this.by.set(key, e);
  }
  /** the merged geometry per material key (a car template keeps these and instances them) */
  geometries(): Map<string, THREE.BufferGeometry> {
    const out = new Map<string, THREE.BufferGeometry>();
    for (const [k, geos] of this.by) out.set(k, mergeGeometries(geos, false));
    return out;
  }
  build(group: THREE.Object3D, shadows = true, names = "look") {
    for (const [k, g] of this.geometries()) {
      const m = new THREE.Mesh(g, this.mats.get(k)!); m.name = `${names}_${k}`; m.userData.svDecor = true; m.castShadow = m.receiveShadow = shadows; group.add(m);
    }
  }
}

// ---------------------------------------------------------------- generated textures (added background surfaces only)
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function noiseTex(seed: number, base: V3, spread: number, size = 256, blot = 2): THREE.CanvasTexture {
  const rnd = rndFrom(seed);
  return canvasTex(size, size, (g) => {
    g.fillStyle = `rgb(${base.join(",")})`; g.fillRect(0, 0, size, size);
    for (let i = 0; i < size * size / 2; i++) { const v = (rnd() - 0.5) * spread; g.fillStyle = `rgb(${base.map((b) => Math.max(0, Math.min(255, b + v))).join(",")})`; g.fillRect(rnd() * size, rnd() * size, blot, blot); }
    for (let i = 0; i < 40; i++) { const v = (rnd() - 0.5) * spread * 1.4; g.fillStyle = `rgba(${base.map((b) => Math.max(0, Math.min(255, b + v))).join(",")},0.18)`; g.beginPath(); g.arc(rnd() * size, rnd() * size, 8 + rnd() * 26, 0, 7); g.fill(); }
  });
}
export function addPlane(group: THREE.Object3D, name: string, size: [number, number], at: V3, tex: THREE.Texture | null, repeat: [number, number], opts: { color?: string; rough?: number; transparent?: boolean; down?: boolean; offset?: number; ry?: number } = {}) {
  if (tex) tex.repeat.set(...repeat);
  const mat = new THREE.MeshStandardMaterial({ map: tex ?? undefined, color: opts.color ?? "#ffffff", roughness: opts.rough ?? 0.95, transparent: !!opts.transparent, depthWrite: !opts.transparent,
    polygonOffset: true, polygonOffsetFactor: -(opts.offset ?? 1), polygonOffsetUnits: -(opts.offset ?? 1) });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), mat); m.rotation.set(opts.down ? Math.PI / 2 : -Math.PI / 2, 0, opts.ry ?? 0, "YXZ"); m.position.set(...at); m.name = name;
  m.userData.svDecor = true; m.receiveShadow = true; group.add(m); return m;
}

// ---------------------------------------------------------------- shared models
/** a deciduous tree: tapered trunk, branches, 5 overlapping foliage blobs in varied greens */
export function tree(p: Parts, x: number, z: number, y0: number, scale: number, seed: number, greens = ["leafA", "leafB", "leafC", "leafD"]) {
  const rnd = rndFrom(seed * 131 + 7), h = (3.2 + rnd() * 1.4) * scale;
  p.cyl("bark", 0.3 * scale, 0.14 * scale, h, [x, y0 + h / 2, z], 10);
  p.cyl("bark", 0.4 * scale, 0.3 * scale, 0.3 * scale, [x, y0 + 0.15 * scale, z], 10);   // root flare
  const top = y0 + h;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rnd(), l = (0.9 + rnd() * 0.6) * scale, ex = x + Math.cos(a) * l, ez = z + Math.sin(a) * l, ey = top - 0.1 * scale + rnd() * 0.9 * scale;
    p.tube("bark", [x, top - 0.7 * scale, z], [ex, ey, ez], 0.07 * scale, 0.035 * scale, 6);
  }
  const R = (1.25 + rnd() * 0.4) * scale;
  const blobs: [number, number, number, number][] = [[0, 0.9, 0, 1.0], [0.9, 0.5, 0.3, 0.78], [-0.8, 0.6, -0.4, 0.82], [0.2, 1.7, -0.2, 0.72], [-0.2, 0.4, 0.9, 0.7], [0.5, 1.2, -0.8, 0.6]];
  blobs.forEach(([dx, dy, dz, k], i) => p.blob(greens[(i + seed) % greens.length], R * k, [x + dx * R * 0.75, top + dy * R * 0.65, z + dz * R * 0.75], 0.86, seed * 10 + i));
}
export function bush(p: Parts, x: number, z: number, y0: number, r: number, seed: number, greens = ["leafA", "leafB", "leafC", "leafD"]) {
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + seed; p.blob(greens[(i + seed) % greens.length], r * (0.65 + 0.2 * (i % 2)), [x + Math.cos(a) * r * 0.45, y0 + r * 0.5, z + Math.sin(a) * r * 0.45], 0.8, seed * 5 + i, 1); }
}
export function grassTufts(p: Parts, rnd: () => number, n: number, area: (r: () => number) => [number, number] | null, y: number, key = "grass") {
  for (let i = 0; i < n; i++) {
    const at = area(rnd); if (!at) continue; const [x, z] = at;
    for (let b = 0; b < 4; b++) { const a = rnd() * 6.28, h = 0.12 + rnd() * 0.16; p.put(key, new THREE.ConeGeometry(0.018, h, 3), [x + Math.cos(a) * 0.05, y + h / 2, z + Math.sin(a) * 0.05], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]); }
  }
}

/** splits every triangle into four, `n` times (positions only): lets a smooth warp bend flat faces without facet shading */
export function subdivide(geo: THREE.BufferGeometry, n: number): THREE.BufferGeometry {
  let a = Array.from((geo.index ? geo.toNonIndexed() : geo).attributes.position.array as ArrayLike<number>);
  for (let it = 0; it < n; it++) {
    const out: number[] = [];
    for (let i = 0; i < a.length; i += 9) {
      const A = a.slice(i, i + 3), B = a.slice(i + 3, i + 6), C = a.slice(i + 6, i + 9), mid = (P: number[], Q: number[]) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2];
      const AB = mid(A, B), BC = mid(B, C), CA = mid(C, A);
      out.push(...A, ...AB, ...CA, ...AB, ...B, ...BC, ...CA, ...BC, ...C, ...AB, ...BC, ...CA);
    }
    a = out;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g;
}

/** a lofted car body (side profile extruded, tapered in plan and with tumblehome). Same bounding extents as the 4.2 x 1.4 x 1.9 box it replaces */
export function carBodyGeometry(len = 2.1, halfW = 0.88): { body: THREE.BufferGeometry; warp: (x: number, y: number, z: number) => V3 } {
  const prof: [number, number][] = [[-len, -0.42], [-len + 0.3, -0.45], [len - 0.3, -0.45], [len, -0.42], [len, 0.25], [len - 0.12, 0.29], [1.35, 0.33], [0.95, 0.35], [0.38, 0.7], [-0.75, 0.7], [-1.45, 0.36], [-len + 0.14, 0.36], [-len, 0.32]];
  const sh = new THREE.Shape(); sh.moveTo(...prof[0]); for (let i = 1; i < prof.length; i++) sh.lineTo(...prof[i]); sh.closePath();
  const bev = 0.08, g = new THREE.ExtrudeGeometry(sh, { depth: 2 * halfW - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 4, steps: 1 });
  g.translate(0, 0, -(halfW - bev)); g.deleteAttribute("uv"); g.deleteAttribute("normal");
  const sub = subdivide(g, 3); g.dispose();
  const sstep = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const warp = (x: number, y: number, z: number): V3 => {
    const end = 1 - 0.2 * sstep(len - 0.9, len, Math.abs(x)) - (x > 0 ? 0.04 : 0.1) * sstep(len - 0.35, len, Math.abs(x));
    const tumble = 1 - 0.14 * sstep(0.28, 0.7, y);
    return [x, y, z * end * tumble];
  };
  const pos = sub.attributes.position;
  // the bevel grew the profile by `bev` on every side: bring it back to len x [-0.45, 0.7]
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * len / (len + bev), y = (pos.getY(i) + 0.45 + bev) / (1.15 + 2 * bev) * 1.15 - 0.45; const w = warp(x, y, pos.getZ(i)); pos.setXYZ(i, w[0], w[1], w[2]); }
  const body = toCreasedNormals(sub, 0.5); body.computeBoundingBox();
  return { body, warp };
}

/** the detail of one car (everything except the painted body, which keeps the labelled mesh and its colour): glass, wheels, lamps, grille, bumpers, mirrors */
export function carDetail(warp: (x: number, y: number, z: number) => V3, len = 2.1, hw = 0.88): Parts {
  const p = new Parts();
  p.glass("glass", "#16222c"); p.mat("tyre", "#161616", 0.95); p.mat("rim", "#b9bec4", 0.3, 0.9); p.mat("hub", "#6e747a", 0.4, 0.8); p.mat("trim", "#151719", 0.6, 0.1); p.mat("chrome", "#d6dadd", 0.2, 1);
  p.mat("lens", "#f4efe0", 0.15, 0.1, { emissive: new THREE.Color("#fff6d8"), emissiveIntensity: 0.35 }); p.mat("plate", "#e8e8e0", 0.6); p.mat("arch", "#0b0b0c", 1); p.mat("seat", "#2c2a28", 0.9);
  const side2 = (pts: [number, number][], side: number) => {
    const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) sh.lineTo(...pts[i]); sh.closePath();
    const g = new THREE.ShapeGeometry(sh), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const w = warp(pos.getX(i), pos.getY(i), hw * side); pos.setXYZ(i, w[0], w[1], w[2] + side * 0.012); }
    if (side < 0) { const idx = g.index!; for (let i = 0; i < idx.count; i += 3) { const t = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, t); } }
    g.computeVertexNormals(); return g;
  };
  const zAt = (x: number, y: number, side: number) => warp(x, y, hw * side)[2];
  for (const side of [1, -1]) {
    p.put("glass", side2([[-1.3, 0.4], [0.26, 0.4], [0.26, 0.655], [-0.82, 0.655]], side), [0, 0, 0]);   // rear side window
    p.put("glass", side2([[0.34, 0.4], [0.86, 0.4], [0.46, 0.655], [0.34, 0.655]], side), [0, 0, 0]);    // front side window
    for (const x of [1.3, -1.3]) {
      const zc = (hw - 0.04) * side;
      const arch = new THREE.CircleGeometry(0.42, 24, 0, Math.PI);
      p.put("arch", arch, [x, -0.36, zAt(x, -0.2, side) + side * 0.014], [0, side > 0 ? 0 : Math.PI, 0]);
      p.cyl("tyre", 0.34, 0.34, 0.26, [x, -0.36, zc], 22, Math.PI / 2); p.cyl("rim", 0.22, 0.22, 0.27, [x, -0.36, zc + side * 0.006], 18, Math.PI / 2);
      p.cyl("hub", 0.07, 0.07, 0.3, [x, -0.36, zc + side * 0.01], 10, Math.PI / 2);
      for (let s = 0; s < 5; s++) { const a = (s / 5) * Math.PI * 2; p.box("trim", [0.045, 0.17, 0.02], [x + Math.sin(a) * 0.1, -0.36 + Math.cos(a) * 0.1, zc + side * 0.137], 0, 0, [0, 0, -a]); }
    }
    p.box("trim", [3.0, 0.07, 0.03], [0, -0.4, zAt(0, -0.4, side) + side * 0.012]);                          // sill
    for (const x of [0.3, -1.05]) p.box("trim", [0.012, 0.52, 0.02], [x, 0.0, zAt(x, 0.0, side) + side * 0.008]);   // door cuts
    for (const x of [0.2, -0.85]) p.box("chrome", [0.14, 0.028, 0.03], [x, 0.26, zAt(x, 0.26, side) + side * 0.02]);    // handles
    p.tube("trim", [0.8, 0.34, (hw - 0.1) * side], [0.8, 0.38, (hw + 0.08) * side], 0.018); p.box("trim", [0.12, 0.1, 0.17], [0.8, 0.41, (hw + 0.13) * side], 0, 0.03);   // mirror
  }
  const lift = (x: number, y: number, z: number, nx: number, ny: number): V3 => { const w = warp(x, y, z); return [w[0] + nx * 0.012, w[1] + ny * 0.012, w[2]]; };
  const quad = (a: V3, b: V3, c: V3, d: V3, flip = false) => { const g = new THREE.BufferGeometry(); const v = flip ? [...a, ...c, ...b, ...a, ...d, ...c] : [...a, ...b, ...c, ...a, ...c, ...d]; g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); return g; };
  p.put("glass", quad(lift(0.9, 0.38, -hw + 0.02, 0.52, 0.85), lift(0.9, 0.38, hw - 0.02, 0.52, 0.85), lift(0.43, 0.67, hw - 0.1, 0.52, 0.85), lift(0.43, 0.67, -hw + 0.1, 0.52, 0.85), true), [0, 0, 0]);
  p.put("glass", quad(lift(-0.81, 0.67, hw - 0.1, -0.44, 0.9), lift(-1.4, 0.38, hw - 0.04, -0.44, 0.9), lift(-1.4, 0.38, -hw + 0.04, -0.44, 0.9), lift(-0.81, 0.67, -hw + 0.1, -0.44, 0.9), true), [0, 0, 0]);
  // front: bumper, grille, headlamps; rear: plate, bumper, exhaust
  p.box("trim", [0.1, 0.17, 1.62], [len + 0.01, -0.33, 0], 0, 0.03); p.box("trim", [0.05, 0.13, 0.8], [len + 0.005, -0.11, 0], 0, 0.02);
  for (let i = 0; i < 4; i++) p.box("chrome", [0.015, 0.012, 0.74], [len + 0.03, -0.16 + i * 0.027, 0]);
  for (const s of [-1, 1]) { p.box("chrome", [0.05, 0.13, 0.4], [len - 0.03, -0.015, 0.6 * s], 0, 0.02); p.box("lens", [0.05, 0.1, 0.36], [len - 0.02, -0.015, 0.6 * s], 0, 0.03); p.box("trim", [0.04, 0.09, 0.2], [len - 0.03, -0.2, 0.66 * s]); }
  p.box("plate", [0.02, 0.12, 0.5], [-len - 0.012, -0.12, 0]); p.box("trim", [0.1, 0.17, 1.62], [-len - 0.01, -0.33, 0], 0, 0.03);
  for (const s of [-1, 1]) p.cyl("chrome", 0.035, 0.035, 0.12, [-len - 0.05, -0.4, 0.5 * s], 8, 0, Math.PI / 2);
  // roof rails, antenna, seats just visible through the glass
  for (const s of [-1, 1]) p.box("trim", [1.0, 0.025, 0.04], [-0.1, 0.72, 0.55 * s]);
  p.tube("trim", [-0.9, 0.7, 0.3], [-1.0, 0.95, 0.3], 0.008);
  for (const s of [-1, 1]) p.box("seat", [0.3, 0.3, 0.55], [-0.3, 0.3, 0.36 * s], 0, 0.04);
  p.box("seat", [0.3, 0.28, 1.4], [-1.0, 0.3, 0], 0, 0.04);
  return p;
}

/** instances a decor Parts as one child group of `parent` (shared geometry and materials; the paint material is the parent's own) */
export function attachDetail(parent: THREE.Object3D, geos: Map<string, THREE.BufferGeometry>, mats: Map<string, THREE.Material>, tag: string): THREE.Group {
  const g = new THREE.Group(); g.name = tag; g.userData.svDecor = true; g.userData.svAgentLook = true;
  for (const [k, geo] of geos) { const m = new THREE.Mesh(geo, mats.get(k)!); m.userData.svDecor = true; m.castShadow = m.receiveShadow = true; g.add(m); }
  parent.add(g); return g;
}

// ---------------------------------------------------------------- structural helpers
/** posts every `step` m between a and b (same height) with a top rail, mid rail and kick plate; mats: "rail" "kick" must exist */
export function railing(p: Parts, a: V3, b: V3, h = 1.05, step = 1.6, mat = "rail", kick = "rail") {
  const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / step));
  for (let i = 0; i <= n; i++) { const t = i / n; p.cyl(mat, 0.025, 0.025, h, [a[0] + dx * t, a[1] + h / 2, a[2] + dz * t], 8); }
  for (const f of [1, 0.55]) p.tube(mat, [a[0], a[1] + h * f, a[2]], [b[0], a[1] + h * f, b[2]], 0.02, 0.02, 8);
  p.tube(kick, [a[0], a[1] + 0.06, a[2]], [b[0], a[1] + 0.06, b[2]], 0.045, 0.045, 4);
}
/** a bolted flange around a pipe along `axis` with `n` bolts */
export function flange(p: Parts, c: V3, axis: "x" | "y" | "z", r: number, mat = "flange", bolt = "bolt", n = 8) {
  const t = Math.max(0.03, r * 0.35), R = r * 1.7;
  const rot: V3 = axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  p.cyl(mat, R, R, t, c, 18, rot[0], rot[2]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = Math.cos(a) * R * 0.78, v = Math.sin(a) * R * 0.78;
    const q: V3 = axis === "y" ? [c[0] + u, c[1], c[2] + v] : axis === "x" ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1] + v, c[2]];
    p.cyl(bolt, 0.022 + r * 0.04, 0.022 + r * 0.04, t * 1.7, q, 6, rot[0], rot[2]);
  }
}
/** vertical ladder with side rails, rungs and an optional safety cage (axis: facing direction in xz: 0 = +z, PI/2 = +x ...) */
export function ladder(p: Parts, x: number, z: number, y0: number, h: number, face: number, cage = true, mat = "steel") {
  const f = (u: number, v: number): [number, number] => [x + u * Math.cos(face) + v * Math.sin(face), z - u * Math.sin(face) + v * Math.cos(face)];
  for (const u of [-0.22, 0.22]) { const [px, pz] = f(u, 0); p.box(mat, [0.05, h, 0.05], [px, y0 + h / 2, pz], face); }
  for (let y = 0.3; y < h; y += 0.3) { const [px, pz] = f(0, 0); p.cyl(mat, 0.02, 0.02, 0.44, [px, y0 + y, pz], 6, 0, Math.PI / 2, face); }
  if (cage) for (let y = 2.2; y < h; y += 0.75) { const [px, pz] = f(0, 0.28); p.torus(mat, 0.34, 0.012, [px, y0 + y, pz], [Math.PI / 2, face, 0], 14); }
  if (cage) for (const u of [-0.3, 0.3, 0]) { const [px, pz] = f(u, u === 0 ? 0.62 : 0.36); p.box(mat, [0.03, h - 2.2, 0.03], [px, y0 + 2.2 + (h - 2.2) / 2, pz], face); }
}
/** steel truss between x-positions along z: bottom chord, rising top chords to a ridge, web diagonals */
export function truss(p: Parts, x: number, z0: number, z1: number, yBot: number, yRidge: number, mat = "steel") {
  const zm = (z0 + z1) / 2, r = 0.05;
  p.tube(mat, [x, yBot, z0], [x, yBot, z1], r * 1.2, r * 1.2, 8);
  p.tube(mat, [x, yBot + 0.5, z0], [x, yRidge, zm], r * 1.2, r * 1.2, 8); p.tube(mat, [x, yBot + 0.5, z1], [x, yRidge, zm], r * 1.2, r * 1.2, 8);
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = z0 + (zm - z0) * t, top = yBot + 0.5 + (yRidge - yBot - 0.5) * t, z2 = z1 - (z1 - zm) * t;
    p.tube(mat, [x, yBot, z], [x, top, z], r * 0.6, r * 0.6, 6); p.tube(mat, [x, yBot, z2], [x, top, z2], r * 0.6, r * 0.6, 6);
    if (i < n) { const tn = (i + 1) / n; p.tube(mat, [x, yBot, z], [x, yBot + 0.5 + (yRidge - yBot - 0.5) * tn, z0 + (zm - z0) * tn], r * 0.5, r * 0.5, 6); p.tube(mat, [x, yBot, z2], [x, yBot + 0.5 + (yRidge - yBot - 0.5) * tn, z1 - (z1 - zm) * tn], r * 0.5, r * 0.5, 6); }
  }
  p.box(mat, [0.3, 0.3, 0.1], [x, yBot, z0 + 0.05]); p.box(mat, [0.3, 0.3, 0.1], [x, yBot, z1 - 0.05]);
}
export interface Named { id: string; box: THREE.Box3; c: THREE.Vector3; s: THREE.Vector3 }
/** world boxes of the registered meshes whose id matches `re` */
export function named(meshes: Map<string, THREE.Mesh>, re: RegExp): Named[] {
  const out: Named[] = [];
  for (const [id, m] of meshes) if (re.test(id)) { const box = new THREE.Box3().setFromObject(m); out.push({ id, box, c: box.getCenter(new THREE.Vector3()), s: box.getSize(new THREE.Vector3()) }); }
  return out;
}
/** a tileable grating texture: bar edges over a dark floor, for catwalk plates */
export function gratingTex(): THREE.CanvasTexture {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = "#24282c"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#7b8189"; g.fillRect(0, 0, 64, 6); g.fillRect(0, 0, 6, 64);
    g.fillStyle = "#4b5157"; for (let i = 0; i < 4; i++) g.fillRect(14 + i * 12, 6, 3, 58);
    g.fillStyle = "#9aa0a7"; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64);
  });
}
