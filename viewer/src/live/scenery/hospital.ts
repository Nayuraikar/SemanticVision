// Hospital scenery: ceiling grid, tiles and light panels, wall protection (skirting, rail, dado), windows with blinds, door frames, bed detail
// (legs, castors, head/foot boards), IV stands, monitor arms, curtains, chairs, trolleys, nurse-station kit, plants. Unlabelled static decor
// placed from the named scene meshes (read only); nothing labelled changes.
import * as THREE from "three";
import { Parts, type V3, addPlane, canvasTex, named, rndFrom, type Named } from "./kit";
import type { RoadCtx } from "./road";

function mats(p: Parts) {
  p.mat("sill", "#d9dbd6", 0.6); p.mat("skirt", "#59646a", 0.7); p.mat("railWood", "#c9a468", 0.6); p.mat("railEnd", "#8f989e", 0.4, 0.7); p.mat("dado", "#a9bdb0", 0.85); p.mat("frameW", "#e9ebe8", 0.55);
  p.mat("frameDark", "#4a545b", 0.55, 0.3); p.mat("glassS", "#b6d6ea", 0.12, 0.2, { emissive: new THREE.Color("#a9d2ee"), emissiveIntensity: 0.55 }); p.mat("blind", "#e5e2d8", 0.8);
  p.mat("trim", "#d3d6d3", 0.7); p.glow("panel", "#fff8e8", "#fff2cc", 0.9); p.mat("grille", "#c8cdd0", 0.5, 0.4); p.mat("steel", "#9aa4aa", 0.35, 0.8); p.mat("steelDark", "#4b5359", 0.5, 0.6);
  p.mat("castor", "#1d1f21", 0.8); p.mat("plastic", "#d9dedf", 0.5); p.mat("plasticDark", "#394046", 0.55); p.mat("bedPanel", "#7f8d96", 0.55); p.mat("curtA", "#5fa1b3", 0.95); p.mat("curtB", "#7aa890", 0.95); p.mat("mesh", "#e9eeef", 0.9);
  p.mat("tube", "#cfe3ea", 0.3, 0, { transparent: true, opacity: 0.8 }); p.mat("seatBlue", "#355d86", 0.85); p.mat("seatRed", "#a8433a", 0.85); p.mat("chairLeg", "#3a4045", 0.5, 0.6);
  p.mat("potTerra", "#b3633f", 0.9); p.mat("soil", "#4e3828", 1); p.mat("leaf", "#3f8a43", 0.9); p.mat("leaf2", "#2f7040", 0.9); p.mat("leaf3", "#5ea04b", 0.9);
  p.mat("deskTop", "#d6d2c6", 0.5); p.mat("deskFront", "#7ba59a", 0.7); p.mat("shelf", "#aab2b6", 0.6); p.mat("paper", "#f4f1e8", 0.9); p.mat("noticeCork", "#b78f5e", 0.9); p.mat("pinR", "#c62f2f", 0.5); p.mat("pinB", "#2d5db0", 0.5); p.mat("pinG", "#2f9a4e", 0.5);
  p.mat("sinkW", "#eef0f0", 0.25, 0.1); p.mat("tap", "#c9d0d4", 0.2, 1); p.mat("mirror", "#a6b8c4", 0.05, 0.9); p.mat("black", "#17191b", 0.6); p.mat("white", "#eceae4", 0.7); p.mat("green", "#2d9a55", 0.5); p.mat("red", "#c0302a", 0.5);
  p.mat("keyboard", "#2a2d31", 0.6); p.mat("screenFrame", "#1d2226", 0.45, 0.4); p.mat("hose", "#2a2f33", 0.8); p.mat("sprinkler", "#c9ced1", 0.3, 0.8); p.mat("signBlue", "#2a6db0", 0.55);
}

type Face = { sign: number; alongX: boolean };
const faceAt = (n: Named, f: Face, u: number, y: number, o: number): V3 => f.alongX ? [n.c.x + u, y, f.sign > 0 ? n.box.max.z + o : n.box.min.z - o] : [f.sign > 0 ? n.box.max.x + o : n.box.min.x - o, y, n.c.z + u];

function chair(p: Parts, x: number, z: number, ry: number, mat = "seatBlue") {
  const R = (u: number, v: number): [number, number] => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)];
  for (const [u, v] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const [px, pz] = R(u, v); p.tube("chairLeg", [px, 0, pz], [px, 0.45, pz], 0.014, 0.014, 6); }
  p.box(mat, [0.46, 0.06, 0.46], [x, 0.47, z], ry, 0.02);
  const [bx, bz] = R(0, -0.22); p.box(mat, [0.44, 0.38, 0.05], [bx, 0.74, bz], ry, 0.02);
  for (const u of [-0.2, 0.2]) { const [px, pz] = R(u, -0.22); p.tube("chairLeg", [px, 0.45, pz], [px, 0.9, pz], 0.014, 0.014, 6); }
}
function plant(p: Parts, x: number, z: number, seed: number, h = 1.1) {
  p.cyl("potTerra", 0.2, 0.26, 0.36, [x, 0.18, z], 14); p.cyl("soil", 0.2, 0.2, 0.03, [x, 0.36, z], 12);
  for (let i = 0; i < 8; i++) { const a = i * 0.8 + seed, l = 0.35 + (i % 3) * 0.12; p.tube("leaf2", [x, 0.37, z], [x + Math.cos(a) * l, 0.37 + h * (0.55 + (i % 4) * 0.12), z + Math.sin(a) * l], 0.012, 0.004, 4); p.blob(["leaf", "leaf2", "leaf3"][i % 3], 0.17, [x + Math.cos(a) * l, 0.37 + h * (0.55 + (i % 4) * 0.12), z + Math.sin(a) * l], 0.55, seed + i, 1); }
}
function curtain(p: Parts, x: number, z0: number, z1: number, mat: string, rnd: () => number) {
  p.tube("steel", [x, 2.95, z0 - 0.1], [x, 2.95, z1 + 0.1], 0.015, 0.015, 6);
  p.box("mesh", [0.02, 0.4, z1 - z0], [x, 2.7, (z0 + z1) / 2]);
  const n = Math.round((z1 - z0) / 0.11);
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * ((z1 - z0) / n), off = (i % 2 ? 1 : -1) * 0.045; p.box(mat, [0.03, 2.2, (z1 - z0) / n + 0.01], [x + off, 1.45, z], 0, 0.005); p.sphere("steel", 0.012, [x, 2.93, z], [1, 1, 1], 4); }
  void rnd;
}
function ivStand(p: Parts, x: number, z: number, h = 2.0, face = 0) {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + face; p.tube("steel", [x, 0.1, z], [x + Math.cos(a) * 0.3, 0.06, z + Math.sin(a) * 0.3], 0.012, 0.012, 5); p.sphere("castor", 0.035, [x + Math.cos(a) * 0.3, 0.035, z + Math.sin(a) * 0.3], [1, 1, 1], 6); }
  p.cyl("steel", 0.04, 0.04, 0.12, [x, 0.1, z], 8);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + face; p.tube("steel", [x, h - 0.05, z], [x + Math.cos(a) * 0.12, h + 0.04, z + Math.sin(a) * 0.12], 0.008, 0.008, 4); }
}

export function buildHospitalStatic(p: Parts, g: THREE.Group, c: RoadCtx) {
  mats(p);
  const rnd = rndFrom(31), X0 = -20, X1 = 20, Z0 = -12, Z1 = 8, YC = 3.09;
  // ---------- ceiling: T-bar grid, tile texture (lines and speckle only), light panels, grilles, sprinklers, detectors
  for (let x = X0 + 0.6; x < X1; x += 1.2) p.box("trim", [0.03, 0.03, Z1 - Z0 - 0.3], [x, YC - 0.015, (Z0 + Z1) / 2]);
  for (let z = Z0 + 0.6; z < Z1; z += 1.2) p.box("trim", [X1 - X0 - 0.3, 0.03, 0.03], [0, YC - 0.015, z]);
  addPlane(g, "look_ceiling_tiles", [X1 - X0 - 0.3, Z1 - Z0 - 0.3], [0, YC - 0.012, (Z0 + Z1) / 2], canvasTex(128, 128, (gg) => {
    gg.clearRect(0, 0, 128, 128); const r = rndFrom(8); for (let i = 0; i < 90; i++) { gg.fillStyle = `rgba(110,110,110,${0.05 + r() * 0.06})`; gg.fillRect(r() * 128, r() * 128, 1.5, 1.5); }
    gg.strokeStyle = "rgba(90,90,90,0.25)"; gg.lineWidth = 1.5; gg.strokeRect(0, 0, 128, 128);
  }), [(X1 - X0) / 1.2, (Z1 - Z0) / 1.2], { transparent: true, down: true, offset: 1 });
  for (let x = X0 + 2.4; x < X1 - 1; x += 3.6) for (const z of [-10.2, -7.2, -4.2, 0, 4.2, 6.6, -1.0]) {
    if (Math.abs(z + 1.0) < 0.1 && x % 2 > 1.9) continue;
    p.box("trim", [1.26, 0.04, 0.66], [x, YC - 0.02, z]); p.box("panel", [1.14, 0.03, 0.54], [x, YC - 0.045, z]);
  }
  for (const [x, z] of [[-14, 0], [-2, 0], [10, 0], [16, -6], [-10, -8], [4, 5]] as number[][]) { p.box("grille", [0.6, 0.03, 0.6], [x + 1.8, YC - 0.02, z + 0.7]); for (let i = -2; i <= 2; i++) p.box("steel", [0.55, 0.01, 0.015], [x + 1.8, YC - 0.04, z + 0.7 + i * 0.1]); }
  for (let x = X0 + 3; x < X1; x += 6) for (const z of [-0.6, 0.6]) { p.cyl("sprinkler", 0.02, 0.02, 0.06, [x, YC - 0.03, z], 8); p.cyl("sprinkler", 0.04, 0.04, 0.012, [x, YC - 0.07, z], 10); p.cyl("white", 0.05, 0.05, 0.03, [x + 1.4, YC - 0.015, z], 12); }
  // ---------- walls: skirting, protection rail with brackets, dado band; interior faces only on the outer walls
  const walls = named(c.meshes, /^(outer_wall_|corridor_north_wall_|ward_corridor_wall_|ward_station_partition|icu_bay_partition_)/);
  for (const w of walls) {
    const alongX = w.s.x > w.s.z, L = alongX ? w.s.x : w.s.z, outer = w.id.startsWith("outer_"), centre = new THREE.Vector3(0, 1, -2);
    const toward = alongX ? Math.sign(centre.z - w.c.z) : Math.sign(centre.x - w.c.x);
    for (const sign of outer ? [toward || 1] : [1, -1]) {
      const f: Face = { sign, alongX };
      const sz = (l: number, h: number, d: number): V3 => alongX ? [l, h, d] : [d, h, l];
      p.box("skirt", sz(L, 0.12, 0.03), faceAt(w, f, 0, 0.06, 0.015)); p.box("trim", sz(L, 0.012, 0.04), faceAt(w, f, 0, 0.126, 0.02));
      p.box("dado", sz(L, 0.78, 0.008), faceAt(w, f, 0, 0.53, 0.004));
      p.box("railWood", sz(L - 0.1, 0.11, 0.05), faceAt(w, f, 0, 0.98, 0.026), 0, 0.012);
      for (const e of [-1, 1]) p.box("railEnd", sz(0.04, 0.12, 0.07), faceAt(w, f, e * (L / 2 - 0.05), 0.98, 0.034));
      for (let u = -L / 2 + 0.8; u < L / 2 - 0.4; u += 1.6) p.box("railEnd", sz(0.04, 0.08, 0.04), faceAt(w, f, u, 0.98, 0.012));
      p.box("trim", sz(L, 0.04, 0.05), faceAt(w, f, 0, w.box.max.y - 0.04, 0.025));   // cornice
    }
  }
  // ---------- windows with blinds on the outer north / south walls, between the bay equipment
  const north = named(c.meshes, /^outer_wall_north$/)[0], south = named(c.meshes, /^outer_wall_south$/)[0];
  const gas = named(c.meshes, /^icu_bay_\d+_gas_panel$/).map((n) => n.c.x).sort((a, b) => a - b);
  const window_ = (w: Named, sign: number, x: number, y: number, ww: number, hh: number) => {
    const z = sign > 0 ? w.box.max.z + 0.01 : w.box.min.z - 0.01, s = sign;
    p.box("frameW", [ww + 0.16, hh + 0.16, 0.06], [x, y, z + s * 0.02]); p.box("glassS", [ww, hh, 0.04], [x, y, z + s * 0.05]);
    for (let i = 0; i < Math.floor(hh * 0.62 / 0.07); i++) p.box("blind", [ww - 0.04, 0.045, 0.02], [x, y + hh / 2 - 0.05 - i * 0.07, z + s * 0.075], 0, 0, [0.15, 0, 0]);
    p.box("frameW", [0.04, hh, 0.08], [x, y, z + s * 0.06]); p.box("sill", [ww + 0.3, 0.05, 0.22], [x, y - hh / 2 - 0.1, z + s * 0.12]);
  };
  if (north) for (const gx of gas) for (const dx of [-2.3, 2.3]) window_(north, -1, gx + dx, 1.55, 1.1, 1.4);
  if (south) for (const w of named(c.meshes, /^ward_bed_\d+_gas_panel$/)) window_(south, 1, w.c.x + 1.55, 1.55, 1.1, 1.4);
  // ---------- doors: frames, vision panel, handle, kick plate, closer, sign
  for (const d of named(c.meshes, /^icu_bay_\d+_door_leaf$/)) {
    const alongX = d.s.x > d.s.z, W = alongX ? d.s.x : d.s.z, H = d.s.y, t = alongX ? d.s.z : d.s.x;
    const P = (u: number, y: number, o: number): V3 => alongX ? [d.c.x + u, y, d.c.z + o] : [d.c.x + o, y, d.c.z + u], S = (a: number, h: number, b: number): V3 => alongX ? [a, h, b] : [b, h, a];
    for (const e of [-1, 1]) p.box("frameW", S(0.1, H + 0.1, t + 0.2), P(e * (W / 2 + 0.05), d.c.y + 0.05, 0));
    p.box("frameW", S(W + 0.2, 0.1, t + 0.2), P(0, d.box.max.y + 0.05, 0));
    for (const o of [-1, 1]) {
      p.box("glassS", S(0.28, 0.9, 0.012), P(0, d.c.y + 0.35, o * (t / 2 + 0.008))); p.box("frameDark", S(0.34, 0.96, 0.01), P(0, d.c.y + 0.35, o * (t / 2 + 0.004)));
      p.box("railEnd", S(0.5, 0.25, 0.012), P(0, d.box.min.y + 0.14, o * (t / 2 + 0.008))); p.cyl("steel", 0.02, 0.02, 0.14, P(W / 2 - 0.15, d.c.y - 0.05, o * (t / 2 + 0.06)), 8, Math.PI / 2 * (alongX ? 1 : 0), alongX ? 0 : Math.PI / 2);
      p.box("steel", S(0.04, 0.3, 0.04), P(W / 2 - 0.15, d.c.y - 0.05, o * (t / 2 + 0.07)));
    }
    p.box("steelDark", S(0.4, 0.06, 0.08), P(-W / 2 + 0.3, d.box.max.y - 0.04, t / 2 + 0.04)); p.box("signBlue", S(0.5, 0.16, 0.02), P(0, d.box.max.y + 0.25, t / 2 + 0.01)); p.box("white", S(0.34, 0.03, 0.022), P(0, d.box.max.y + 0.25, t / 2 + 0.012));
  }
  // ---------- beds (ICU and ward): legs and castors, head and foot boards, side-rail posts, handset, over-bed table
  for (const b of named(c.meshes, /^(icu_bay_\d+_bed_frame|ward_bed_\d+_frame)$/)) {
    const alongZ = b.s.z > b.s.x, L = alongZ ? b.s.z : b.s.x, W = alongZ ? b.s.x : b.s.z;
    const pil = named(c.meshes, new RegExp(`^${b.id.replace(/_bed_frame$|_frame$/, "")}_(bed_)?pillow_`))[0] ?? b;
    const headSign = Math.sign(alongZ ? pil.c.z - b.c.z : pil.c.x - b.c.x) || 1;
    const P = (u: number, y: number, v: number): V3 => alongZ ? [b.c.x + u, y, b.c.z + v] : [b.c.x + v, y, b.c.z + u], S = (a: number, h: number, l: number): V3 => alongZ ? [a, h, l] : [l, h, a];
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const q = P(u * (W / 2 - 0.05), 0.16, v * (L / 2 - 0.15)); p.cyl("steel", 0.025, 0.025, 0.28, q, 8); p.cyl("castor", 0.07, 0.07, 0.045, [q[0], 0.07, q[2]], 12, alongZ ? 0 : Math.PI / 2, alongZ ? Math.PI / 2 : 0); p.box("steelDark", S(0.1, 0.035, 0.1), [q[0], 0.14, q[2]]); }
    p.box("steelDark", S(W - 0.08, 0.05, 0.08), P(0, 0.3, headSign * (L / 2 - 0.3))); p.box("steelDark", S(W - 0.08, 0.05, 0.08), P(0, 0.3, -headSign * (L / 2 - 0.3)));
    p.box("bedPanel", S(W + 0.02, 0.62, 0.06), P(0, b.box.min.y + 0.45, headSign * (L / 2 + 0.02)), 0, 0.02); p.box("bedPanel", S(W + 0.02, 0.5, 0.06), P(0, b.box.min.y + 0.4, -headSign * (L / 2 + 0.02)), 0, 0.02);
    for (const u of [-1, 1]) for (let i = 0; i < 5; i++) p.box("steel", S(0.018, 0.2, 0.018), P(u * (W / 2 + 0.03), b.box.max.y + 0.3, -0.6 + i * 0.3 + headSign * 0.0));
    p.box("plasticDark", S(0.08, 0.14, 0.04), P(W / 2 + 0.06, b.box.max.y + 0.5, -headSign * 0.3)); p.tube("hose", P(W / 2 + 0.06, b.box.max.y + 0.45, -headSign * 0.3), P(W / 2 + 0.06, b.box.max.y + 0.2, -headSign * 0.1), 0.006, 0.006, 4);
    if (b.id.startsWith("icu")) { p.box("deskTop", S(0.7, 0.03, 0.4), P(-(W / 2 + 0.65), 1.0, -headSign * 0.6), 0, 0.01); p.tube("steel", P(-(W / 2 + 0.65), 0.04, -headSign * 0.6), P(-(W / 2 + 0.65), 1.0, -headSign * 0.6), 0.015, 0.015, 6); p.box("steel", S(0.4, 0.02, 0.28), P(-(W / 2 + 0.65), 0.03, -headSign * 0.6)); }
  }
  // ---------- IV stands: star base, castors, hooks, tubing
  for (const pole of named(c.meshes, /^(icu_bay_\d+_iv_pole|gurney_iv_pole)$/)) {
    ivStand(p, pole.c.x, pole.c.z, pole.box.max.y);
    const bag = c.meshes.get(pole.id.replace("pole", "bag")); if (bag) { const bb = new THREE.Box3().setFromObject(bag), bc = bb.getCenter(new THREE.Vector3()); p.tube("steel", [pole.c.x, pole.box.max.y, pole.c.z], [bc.x, bb.max.y + 0.02, bc.z], 0.006, 0.006, 4); p.cyl("tube", 0.012, 0.012, 0.12, [bc.x, bb.min.y - 0.04, bc.z], 6); for (let i = 0; i < 6; i++) p.tube("tube", [bc.x + i * 0.04, bb.min.y - 0.1 - i * 0.12, bc.z + i * 0.02], [bc.x + (i + 1) * 0.04, bb.min.y - 0.1 - (i + 1) * 0.12, bc.z + (i + 1) * 0.02], 0.005, 0.005, 4); }
  }
  // ---------- monitors, screens and ventilators: bezel, wall arm, buttons, trolley base
  for (const m of named(c.meshes, /^icu_bay_\d+_monitor_body$/)) {
    p.box("screenFrame", [m.s.x + 0.04, m.s.y + 0.04, 0.03], [m.c.x, m.c.y, m.c.z - 0.0], 0, 0.02);
    const wallZ = Math.max(m.box.max.z, m.c.z) + 0.1; void wallZ;
    p.tube("steelDark", [m.c.x, m.c.y, m.c.z + 0.1], [m.c.x, m.c.y + 0.0, m.c.z + 0.35], 0.03, 0.03, 8);
    for (let i = 0; i < 5; i++) p.box("steel", [0.05, 0.02, 0.02], [m.c.x - 0.12 + i * 0.06, m.box.min.y + 0.03, m.c.z - 0.03]);
  }
  for (const v of named(c.meshes, /^icu_bay_\d+_ventilator_body$/)) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { p.cyl("castor", 0.05, 0.05, 0.04, [v.c.x + sx * (v.s.x / 2 - 0.05), 0.05, v.c.z + sz * (v.s.z / 2 - 0.05)], 10, 0, Math.PI / 2); }
    p.cyl("plastic", 0.07, 0.07, 0.2, [v.c.x + v.s.x / 2 - 0.1, v.box.max.y + 0.1, v.c.z], 12); p.cyl("steel", 0.075, 0.075, 0.03, [v.c.x + v.s.x / 2 - 0.1, v.box.max.y + 0.21, v.c.z], 12);
    for (let i = 0; i < 4; i++) p.cyl("steel", 0.03, 0.03, 0.03, [v.c.x - 0.15 + i * 0.1, v.c.y - 0.1, v.box.min.z - 0.01], 10, Math.PI / 2);
    p.tube("steelDark", [v.c.x, v.box.max.y, v.c.z], [v.c.x, v.box.max.y + 0.25, v.c.z], 0.03, 0.03, 8);
  }
  // ---------- gas panels: faceplates and hoses; sanitiser dispensers; cabinets and lockers; carts
  for (const o of named(c.meshes, /^(icu_bay|ward_bed)_\d+_gas_outlet_/)) { p.cyl("steel", 0.045, 0.045, 0.04, [o.c.x, o.c.y, o.c.z - Math.sign(o.c.z - 0) * 0.0], 12, Math.PI / 2); p.tube("hose", [o.c.x, o.c.y - 0.04, o.c.z], [o.c.x, o.c.y - 0.3, o.c.z + (o.c.z > 0 ? -0.1 : 0.1)], 0.012, 0.012, 5); }
  for (const l of named(c.meshes, /^ward_bed_\d+_locker$/)) {
    p.box("trim", [l.s.x + 0.04, 0.03, l.s.z + 0.04], [l.c.x, l.box.max.y + 0.015, l.c.z]); p.box("black", [0.006, l.s.y * 0.8, 0.006], [l.c.x, l.c.y, l.box.max.z + 0.004]);
    for (const dx of [-1, 1]) p.box("steel", [0.015, 0.14, 0.02], [l.c.x + dx * 0.04, l.c.y + 0.08, l.box.max.z + 0.014]);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) p.cyl("castor", 0.025, 0.025, 0.03, [l.c.x + dx * (l.s.x / 2 - 0.04), 0.025, l.c.z + dz * (l.s.z / 2 - 0.04)], 8, 0, Math.PI / 2);
  }
  for (const cart of named(c.meshes, /^(med|crash)_cart_body$/)) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { p.cyl("castor", 0.05, 0.05, 0.04, [cart.c.x + sx * (cart.s.x / 2 - 0.06), 0.05, cart.c.z + sz * (cart.s.z / 2 - 0.06)], 10, 0, Math.PI / 2); }
    p.tube("steel", [cart.box.min.x - 0.02, cart.c.y + 0.3, cart.box.min.z - 0.03], [cart.box.max.x + 0.02, cart.c.y + 0.3, cart.box.min.z - 0.03], 0.016, 0.016, 8); p.tube("steel", [cart.box.min.x + 0.05, cart.c.y + 0.3, cart.box.min.z - 0.03], [cart.box.min.x + 0.05, cart.c.y + 0.5, cart.box.min.z - 0.03], 0.012, 0.012, 6);
    p.box("plasticDark", [0.2, 0.18, 0.18], [cart.c.x, cart.box.max.y + 0.3, cart.c.z]); p.box("steel", [0.5, 0.012, 0.3], [cart.c.x, cart.box.max.y + 0.62, cart.c.z - 0.02]);
  }
  for (const d of named(c.meshes, /^(sanitiser_dispenser_\d+|bin_[a-z]+_[a-z]+)$/)) {
    if (d.id.startsWith("san")) { p.box("plastic", [0.14, 0.3, 0.03], [d.c.x, d.c.y - 0.02, d.c.z - 0.04]); p.box("steel", [0.02, 0.02, 0.1], [d.c.x, d.box.min.y - 0.05, d.c.z - 0.05]); }
    else { p.box("steelDark", [0.1, 0.02, 0.18], [d.c.x - 0.28, 0.06, d.c.z]); p.cyl("castor", 0.045, 0.045, 0.04, [d.c.x - 0.15, 0.045, d.c.z - 0.18], 10, 0, Math.PI / 2); p.cyl("castor", 0.045, 0.045, 0.04, [d.c.x - 0.15, 0.045, d.c.z + 0.18], 10, 0, Math.PI / 2); }
  }
  // ---------- nurse station: back shelving, screens, keyboards, phones, stools, name board
  const ctop = named(c.meshes, /^station_counter_top$/)[0];
  if (ctop) {
    const z = ctop.c.z, y = ctop.box.max.y;
    p.box("deskFront", [ctop.s.x - 0.2, 0.9, 0.04], [ctop.c.x, 0.52, z + 0.6]); p.box("shelf", [ctop.s.x, 0.04, 0.4], [ctop.c.x, 2.0, z + 1.4]);
    for (let i = 0; i < 6; i++) p.box("shelf", [0.02, 1.4, 0.4], [ctop.c.x - ctop.s.x / 2 + i * (ctop.s.x / 5), 1.3, z + 1.4]);
    for (let r = 0; r < 4; r++) p.box("shelf", [ctop.s.x, 0.03, 0.4], [ctop.c.x, 0.7 + r * 0.45, z + 1.4]);
    for (let i = 0; i < 30; i++) p.box(["paper", "pinB", "pinG", "noticeCork", "sill"][i % 5], [0.25, 0.3 + (i % 3) * 0.04, 0.3], [ctop.c.x - ctop.s.x / 2 + 0.5 + i * (ctop.s.x - 1) / 29, 0.7 + (i % 4) * 0.45 + 0.17, z + 1.4]);
    for (let x = ctop.c.x - 5; x <= ctop.c.x + 5; x += 3.3) {
      p.box("screenFrame", [0.5, 0.32, 0.03], [x, y + 0.32, z + 0.05], 0.1); p.box("black", [0.45, 0.27, 0.01], [x, y + 0.32, z + 0.03], 0.1); p.tube("steelDark", [x, y, z + 0.08], [x, y + 0.15, z + 0.06], 0.025, 0.025, 6); p.box("steelDark", [0.2, 0.012, 0.14], [x, y + 0.006, z + 0.1]);
      p.box("keyboard", [0.42, 0.02, 0.14], [x, y + 0.012, z - 0.2]); p.box("plasticDark", [0.07, 0.04, 0.1], [x + 0.35, y + 0.02, z - 0.15]); p.box("paper", [0.21, 0.01, 0.3], [x - 0.5, y + 0.008, z - 0.15], 0.2);
      p.box("seatBlue", [0.4, 0.06, 0.4], [x + 0.2, 0.7, z - 0.9]); p.cyl("chairLeg", 0.025, 0.025, 0.65, [x + 0.2, 0.36, z - 0.9], 6);
    }
    p.box("signBlue", [3.0, 0.5, 0.06], [ctop.c.x, 2.6, z + 0.6]); p.box("white", [2.4, 0.08, 0.07], [ctop.c.x, 2.62, z + 0.6]); p.tube("steel", [ctop.c.x - 1.2, 3.09, z + 0.6], [ctop.c.x - 1.2, 2.85, z + 0.6], 0.01, 0.01, 4); p.tube("steel", [ctop.c.x + 1.2, 3.09, z + 0.6], [ctop.c.x + 1.2, 2.85, z + 0.6], 0.01, 0.01, 4);
  }
  // ---------- corridor furniture: chairs against the corridor walls, plants, notice boards, hand-wash stations
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) chair(p, -5 + k * 0.5 + i * 7.2, -1.6, Math.PI, i % 2 ? "seatRed" : "seatBlue");
  for (const [x, z, s] of [[-8.5, 1.55, 1], [14, -1.5, 2], [2.6, 1.55, 3], [-19.4, -1.5, 4]] as number[][]) plant(p, x, z, s);
  for (const x of [-9, 6, 17]) { p.box("noticeCork", [1.4, 0.9, 0.03], [x, 1.7, 1.88]); p.box("frameW", [1.5, 0.04, 0.04], [x, 2.17, 1.87]); p.box("frameW", [1.5, 0.04, 0.04], [x, 1.23, 1.87]); for (let i = 0; i < 6; i++) { p.box("paper", [0.28, 0.36, 0.01], [x - 0.5 + i * 0.2, 1.7 + (i % 2) * 0.1 - 0.05, 1.865], (i - 3) * 0.04); p.sphere(["pinR", "pinB", "pinG"][i % 3], 0.012, [x - 0.5 + i * 0.2, 1.87 + (i % 2) * 0.1, 1.855], [1, 1, 1], 4); } }
  for (const x of [-13.5, 12.4]) { p.box("sinkW", [0.6, 0.12, 0.45], [x, 0.9, 1.7], 0, 0.04); p.box("sinkW", [0.7, 0.04, 0.5], [x, 0.98, 1.7], 0, 0.02); p.tube("tap", [x, 1.0, 1.85], [x, 1.2, 1.85], 0.012, 0.012, 6); p.tube("tap", [x, 1.2, 1.85], [x, 1.2, 1.7], 0.012, 0.012, 6); p.box("mirror", [0.55, 0.7, 0.012], [x, 1.7, 1.9]); p.box("frameDark", [0.58, 0.73, 0.01], [x, 1.7, 1.895]); }
  void rnd; void curtain; void rndFrom;
  // ---------- privacy curtains between ward beds, rail tracks; bay curtains
  const wardBeds = named(c.meshes, /^ward_bed_\d+_frame$/).sort((a, b) => a.c.x - b.c.x);
  for (let i = 0; i < wardBeds.length - 1; i++) curtain(p, (wardBeds[i].c.x + wardBeds[i + 1].c.x) / 2, Z0 + 0.35, Z0 + 3.4, i % 2 ? "curtB" : "curtA", rnd);
  // ---------- floor: subtle tile joints (lines only) on the vinyl
  addPlane(g, "look_floor_joints", [X1 - X0 - 0.4, Z1 - Z0 - 0.4], [0, 0.0045, (Z0 + Z1) / 2], canvasTex(128, 128, (gg) => {
    gg.clearRect(0, 0, 128, 128); gg.strokeStyle = "rgba(40,50,55,0.18)"; gg.lineWidth = 2; gg.strokeRect(0, 0, 128, 128); const r = rndFrom(4); for (let i = 0; i < 220; i++) { gg.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.035)`; gg.fillRect(r() * 128, r() * 128, 4, 4); }
  }), [(X1 - X0) / 0.8, (Z1 - Z0) / 0.8], { transparent: true, offset: 1 });
}
