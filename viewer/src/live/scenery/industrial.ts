// Industrial plant scenery: hall shell with trusses, cladding and lights, pipe racks, flanges, tanks with domes, catwalk, cable trays, cabinets,
// floor markings. Static unlabelled decor placed from the named scene meshes (read only); no labelled object changes.
import * as THREE from "three";
import { Parts, type V3, addPlane, canvasTex, flange, gratingTex, ladder, named, railing, rndFrom, truss } from "./kit";
import type { RoadCtx } from "./road";

function mats(p: Parts) {
  p.mat("steel", "#656c73", 0.5, 0.6); p.mat("steelDark", "#3b4147", 0.55, 0.6); p.mat("panelBack", "#7d878e", 0.5, 0.5); p.mat("truss", "#8e99a3", 0.5, 0.55); p.mat("rail", "#e0b21c", 0.5, 0.3); p.mat("kick", "#2a2e32", 0.6, 0.4);
  p.mat("clad", "#c9cec9", 0.6, 0.35); p.mat("cladB", "#9aa6ae", 0.6, 0.35); p.mat("plinth", "#8b8984", 0.95); p.mat("yellow", "#dfb21b", 0.6); p.mat("black", "#1b1d20", 0.7); p.mat("white", "#ece9e1", 0.7);
  p.mat("green", "#2b8a4d", 0.6); p.mat("red", "#b3261e", 0.6); p.mat("flange", "#737a81", 0.45, 0.7); p.mat("bolt", "#24282c", 0.5, 0.8); p.mat("support", "#363c42", 0.6, 0.5);
  p.mat("shade", "#4c5258", 0.5, 0.5); p.glow("lampGlow", "#fff8e6", "#fff1c8", 0.8); p.mat("glassH", "#86a4b8", 0.15, 0.4, { emissive: new THREE.Color("#9fc4dd"), emissiveIntensity: 0.35 });
  p.mat("tank", "#cfd4d6", 0.42, 0.55); p.mat("weld", "#a0a6a9", 0.5, 0.6); p.mat("cabinet", "#8d979d", 0.55, 0.4); p.mat("cabinetDoor", "#a3adb3", 0.5, 0.4); p.mat("handle", "#2b2e31", 0.4, 0.8);
  p.mat("duct", "#aab2b7", 0.5, 0.6); p.mat("cable", "#202225", 0.7); p.mat("tray", "#8c9297", 0.5, 0.7); p.mat("pallet", "#a47d4d", 0.9); p.mat("strap", "#2a2d31", 0.7); p.mat("crateMark", "#efece4", 0.7);
  p.mat("extinguisher", "#c7261b", 0.45, 0.2); p.mat("door", "#6c767e", 0.5, 0.4); p.mat("keyboard", "#2a2d31", 0.6); p.mat("seat", "#26292c", 0.8); p.mat("mug", "#eeeeea", 0.5);
  p.glass("screenGlass", "#0e1b26", 1); p.mat("brass", "#b8963f", 0.4, 0.8); p.mat("hazW", "#f0ece0", 0.6); p.mat("bracket", "#444a50", 0.5, 0.6);
}

export function buildIndustrialStatic(p: Parts, g: THREE.Group, c: RoadCtx) {
  mats(p);
  const rnd = rndFrom(23), X0 = -16.6, X1 = 16.6, ZB = -10.7, ZF = 11.0, WH = 8.4;
  const lampSpots: V3[] = [];
  // ---------- hall shell: plinth, corrugated cladding with ribs, clerestory band, back wall roller door, personnel doors
  const wall = (x0: number, z0: number, x1: number, z1: number, door: boolean) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const ry = alongX ? 0 : Math.PI / 2, n = Math.floor(L / 0.6), inward = alongX ? (z0 < 0 ? 1 : -1) : (x0 < 0 ? 1 : -1);
    p.box("plinth", alongX ? [L, 1.2, 0.5] : [0.5, 1.2, L], [cx, 0.6, cz]);
    p.box("clad", alongX ? [L, 4.4, 0.14] : [0.14, 4.4, L], [cx, 3.4, cz]);
    p.box("cladB", alongX ? [L, 0.12, 0.2] : [0.2, 0.12, L], [cx, 5.65, cz]); p.box("cladB", alongX ? [L, 0.12, 0.2] : [0.2, 0.12, L], [cx, 1.25, cz]);
    for (let i = 0; i < n; i++) {
      const u = -L / 2 + 0.3 + i * 0.6; const q: V3 = alongX ? [cx + u, 3.4, cz + inward * 0.1] : [cx + inward * 0.1, 3.4, cz + u];
      p.box("cladB", alongX ? [0.22, 4.4, 0.1] : [0.1, 4.4, 0.22], q);
    }
    p.box("clad", alongX ? [L, 2.4, 0.14] : [0.14, 2.4, L], [cx, 7.2, cz]);   // upper band
    for (let i = 0; i < Math.floor(L / 3.2); i++) {
      const u = -L / 2 + 1.6 + i * 3.2, q: V3 = alongX ? [cx + u, 6.9, cz + inward * 0.03] : [cx + inward * 0.03, 6.9, cz + u];
      p.box("steelDark", alongX ? [2.6, 1.2, 0.18] : [0.18, 1.2, 2.6], q); p.box("glassH", alongX ? [2.4, 1.0, 0.2] : [0.2, 1.0, 2.4], q);
      for (const f of [-0.6, 0, 0.6]) p.box("steelDark", alongX ? [0.04, 1.0, 0.22] : [0.22, 1.0, 0.04], [q[0] + (alongX ? f : 0), q[1], q[2] + (alongX ? 0 : f)]);
    }
    p.box("steelDark", alongX ? [L, 0.25, 0.3] : [0.3, 0.25, L], [cx, 8.4, cz]);   // eaves beam
    void door;
  };
  wall(X0, ZB, X1, ZB, true); wall(X0, ZF, X1, ZF, false); wall(X0, ZB, X0, ZF, false); wall(X1, ZB, X1, ZF, false);
  // roller shutter on the back wall, with guide rails, hood and bollards
  p.box("steelDark", [5.6, 4.6, 0.3], [-4, 2.3, ZB + 0.25]);
  for (let i = 0; i < 24; i++) p.box(i % 2 ? "cladB" : "door", [5.2, 0.17, 0.12], [-4, 0.2 + i * 0.18, ZB + 0.45]);
  p.box("steelDark", [5.8, 0.4, 0.5], [-4, 4.6, ZB + 0.45]); p.box("yellow", [0.4, 4.4, 0.12], [-6.7, 2.2, ZB + 0.5]); p.box("yellow", [0.4, 4.4, 0.12], [-1.3, 2.2, ZB + 0.5]);
  p.box("handle", [0.06, 0.5, 0.06], [-4, 0.9, ZB + 0.55]);
  for (const [x, z, rot] of [[X1 - 0.25, 7.5, Math.PI / 2], [X0 + 0.25, -6.5, Math.PI / 2]] as [number, number, number][]) {   // personnel doors with push bars
    p.box("steelDark", [0.3, 2.35, 1.35], [x, 1.2, z]); p.box("door", [0.2, 2.2, 1.15], [x - Math.sign(x) * 0.05, 1.1, z]); p.box("handle", [0.06, 0.06, 0.8], [x - Math.sign(x) * 0.2, 1.05, z]); p.box("green", [0.05, 0.28, 0.5], [x - Math.sign(x) * 0.17, 2.55, z]); void rot;
  }
  // ---------- roof: trusses, purlins, bracing, skylights; high-bay lights hang from the lower chord
  const yBot = 7.2, yRidge = 8.9;
  for (let x = X0 + 0.4; x <= X1; x += 4.15) { truss(p, x, ZB, ZF, yBot, yRidge, "truss"); p.box("truss", [0.3, 0.12, 0.3], [x, yBot - 0.1, ZB + 0.25]); p.box("truss", [0.3, 0.12, 0.3], [x, yBot - 0.1, ZF - 0.25]); }
  for (let i = 0; i < 9; i++) { const f = i / 8, zm = (ZB + ZF) / 2, y = yBot + 0.5 + (yRidge - yBot - 0.5) * f; for (const z of [ZB + (zm - ZB) * f, ZF - (ZF - zm) * f]) p.box("truss", [X1 - X0, 0.1, 0.1], [0, y + 0.05, z]); }
  p.box("truss", [X1 - X0, 0.12, 0.12], [0, yRidge + 0.06, (ZB + ZF) / 2]);
  for (let x = X0 + 2.5; x < X1; x += 8.3) for (const [z0, z1] of [[ZB, (ZB + ZF) / 2], [(ZB + ZF) / 2, ZF]]) p.tube("truss", [x, yBot + 0.5, z0 + 0.5], [x + 4.15, yBot + 0.5, z1 - 0.5], 0.02, 0.02, 6);   // wind bracing
  for (let x = X0 + 3; x < X1; x += 8.3) for (const z of [ZB + 4.2, ZF - 4.2, -3.6, 3.6]) {   // high-bay lights: shade cone, lamp, hanger, mini cables
    const y = 6.4; lampSpots.push([x, y, z]);
    p.tube("steel", [x, yBot + 0.3, z], [x, y + 0.45, z], 0.012, 0.012, 5); p.cyl("shade", 0.42, 0.12, 0.32, [x, y + 0.2, z], 14); p.disc("lampGlow", 0.4, [x, y + 0.03, z], [Math.PI / 2, 0, 0], 16); p.cyl("steel", 0.12, 0.12, 0.1, [x, y + 0.4, z], 8);
  }
  // overhead crane: runway beams on both sides, bridge girder, trolley, hoist with hook
  const cy = 5.7;
  for (const s of [-1, 1]) { p.box("yellow", [X1 - X0 - 1, 0.45, 0.4], [0, cy, s * 10.15]); p.box("steelDark", [X1 - X0 - 1, 0.12, 0.2], [0, cy + 0.28, s * 10.15]); }
  p.box("yellow", [0.7, 0.6, 20.4], [3.5, cy + 0.38, 0]); p.box("steelDark", [1.6, 0.7, 1.2], [3.5, cy - 0.05, 0.4]); p.tube("steelDark", [3.5, cy - 0.4, 0.4], [3.5, 3.4, 0.4], 0.02, 0.02, 6); p.box("steelDark", [0.3, 0.3, 0.3], [3.5, 3.3, 0.4]); p.torus("steelDark", 0.18, 0.04, [3.5, 3.08, 0.4], [0, Math.PI / 2, 0], 12);
  // ---------- floor: expansion joints, safety lines, hazard hatching at the walkway, drain channels, arrows
  for (let x = X0 + 2; x < X1; x += 4) p.box("black", [0.025, 0.01, 20.2], [x, 0.005, 0.1]);
  for (let z = ZB + 1.5; z < ZF; z += 4) p.box("black", [32.6, 0.01, 0.025], [0, 0.005, z]);
  p.box("yellow", [28, 0.012, 0.14], [0, 0.009, 4.88]); p.box("yellow", [28, 0.012, 0.14], [0, 0.009, 9.12]);
  for (let i = 0; i < 70; i++) p.box(i % 2 ? "yellow" : "black", [0.18, 0.012, 0.3], [-13.8 + i * 0.4, 0.04, 5.0]);
  for (const x of [-12, -4, 4, 12]) { p.box("green", [0.2, 0.012, 2.4], [x, 0.008, 1.0]); p.put("green", new THREE.ConeGeometry(0.45, 0.8, 3), [x, 0.012, -0.4], [0, Math.PI, 0], [1, 0.012, 1]); }
  for (const [x, z, w, d] of [[-10, 8, 3.6, 2.2], [10, 8, 3.6, 2.2]] as number[][]) for (let i = 0; i < 12; i++) p.box(i % 2 ? "yellow" : "black", [0.15, 0.012, d], [x - w / 2 + i * (w / 11), 0.04, z + 0.0], 0.0, 0, [0, 0.6, 0]);
  for (const x of [-14, 14]) { p.box("steelDark", [0.4, 0.02, 14], [x, 0.01, -2]); for (let i = 0; i < 28; i++) p.box("steel", [0.34, 0.025, 0.04], [x, 0.012, -9 + i * 0.5]); }
  addPlane(g, "look_floor_stains", [32, 20], [0, 0.0085, 0.0], canvasTex(512, 320, (gg) => {
    gg.clearRect(0, 0, 512, 320); const r = rndFrom(77);
    for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 320, rr = 6 + r() * 26, gr = gg.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(10,10,12,${0.1 + r() * 0.16})`); gr.addColorStop(1, "rgba(10,10,12,0)"); gg.fillStyle = gr; gg.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 1800; i++) { gg.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.05)`; gg.fillRect(r() * 512, r() * 320, 2, 2); }
  }, false), [1, 1], { transparent: true, offset: 1 });
  // ---------- pipes: flanges and bolts at every branch end, rack frames, supports
  for (const b of named(c.meshes, /^branch_(red|green|orange|olive|brown|forest|blue|purple)_\d+$/)) {
    flange(p, [b.c.x, b.box.min.y + 0.12, b.c.z], "y", 0.09); flange(p, [b.c.x, b.box.max.y - 0.12, b.c.z], "y", 0.09);
    p.cyl("support", 0.26, 0.26, 0.04, [b.c.x, b.box.min.y + 0.02, b.c.z], 4);
  }
  for (const m of named(c.meshes, /^manifold_/)) {
    for (let x = m.box.min.x + 1; x < m.box.max.x; x += 4.2) flange(p, [x, m.c.y, m.c.z], "x", 0.12);
    flange(p, [m.box.min.x + 0.12, m.c.y, m.c.z], "x", 0.12); flange(p, [m.box.max.x - 0.12, m.c.y, m.c.z], "x", 0.12);
    for (let x = m.box.min.x + 2.4; x < m.box.max.x; x += 6) { p.box("support", [0.3, 0.1, 0.34], [x, m.c.y - 0.15, m.c.z], 0, 0.02); p.tube("support", [x, m.c.y - 0.2, m.c.z], [x, 0, m.c.z], 0.025, 0.025, 6); }
  }
  for (const x of [-9.5, -3.5, 2.5, 8.5]) {   // pipe racks between the branches
    for (const z of [-8.0, 5.2]) { p.box("steelDark", [0.16, 1.85, 0.16], [x, 0.93, z]); p.box("steelDark", [0.34, 0.04, 0.34], [x, 0.02, z]); }
    p.box("steelDark", [0.14, 0.14, 13.3], [x, 1.8, -1.4]); p.box("steelDark", [0.1, 0.1, 13.3], [x, 0.9, -1.4]);
    p.tube("steelDark", [x, 0.9, -8], [x, 1.8, -5], 0.02, 0.02, 5); p.tube("steelDark", [x, 0.9, 5.2], [x, 1.8, 2.2], 0.02, 0.02, 5);
  }
  // ---------- valves: flanged ends, bonnet, stem
  for (const v of named(c.meshes, /^valve_\d+_body_/)) {
    for (const s of [-1, 1]) flange(p, [v.c.x + s * (v.s.x / 2 - 0.02), v.c.y, v.c.z], "x", 0.1);
    p.cyl("steel", 0.1, 0.07, 0.2, [v.c.x, v.box.max.y + 0.08, v.c.z], 10); p.cyl("steelDark", 0.02, 0.02, 0.22, [v.c.x, v.box.max.y + 0.22, v.c.z], 6);
  }
  // ---------- pressure gauges: stand pipe, bezel, glass, tick marks
  for (const hsg of named(c.meshes, /^pressure_gauge_\d+_housing$/)) {
    const n = /_(\d+)_/.exec(hsg.id)![1], needle = c.meshes.get(`pressure_gauge_${n}_needle`), face = needle ? new THREE.Box3().setFromObject(needle).getCenter(new THREE.Vector3()).sub(hsg.c) : new THREE.Vector3(0, 0, -1);
    const ax = Math.abs(face.x) > Math.abs(face.y) && Math.abs(face.x) > Math.abs(face.z) ? "x" : Math.abs(face.y) > Math.abs(face.z) ? "y" : "z", sg = Math.sign(face[ax] || -1);
    const r = Math.max(hsg.s.x, hsg.s.y, hsg.s.z) / 2, rot: V3 = ax === "x" ? [0, 0, Math.PI / 2] : ax === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    const o = (d: number): V3 => ax === "x" ? [hsg.c.x + sg * d, hsg.c.y, hsg.c.z] : ax === "y" ? [hsg.c.x, hsg.c.y + sg * d, hsg.c.z] : [hsg.c.x, hsg.c.y, hsg.c.z + sg * d];
    const thick = ax === "x" ? hsg.s.x : ax === "y" ? hsg.s.y : hsg.s.z;
    p.torus("steel", r * 0.98, 0.035, o(thick / 2 + 0.01), [ax === "z" ? 0 : ax === "y" ? Math.PI / 2 : 0, ax === "x" ? Math.PI / 2 : 0, 0], 28);
    p.cyl("glassH", r * 0.96, r * 0.96, 0.012, o(thick / 2 + 0.07), 24, rot[0], rot[2]);
    for (let i = 0; i < 15; i++) { const a = (-0.8 + (i / 14) * 1.6) * Math.PI * 1.1 - Math.PI / 2 + Math.PI; const u = Math.cos(a) * r * 0.82, v = Math.sin(a) * r * 0.82; const q: V3 = ax === "z" ? [hsg.c.x + u, hsg.c.y + v, hsg.c.z + sg * (thick / 2 + 0.005)] : ax === "x" ? [hsg.c.x + sg * (thick / 2 + 0.005), hsg.c.y + v, hsg.c.z + u] : [hsg.c.x + u, hsg.c.y + sg * (thick / 2 + 0.005), hsg.c.z + v]; p.box("black", ax === "z" ? [0.015, 0.06, 0.006] : ax === "x" ? [0.006, 0.06, 0.015] : [0.015, 0.006, 0.06], q, 0, 0, [0, 0, 0]); }
    p.tube("steelDark", [hsg.c.x, 0, hsg.c.z], [hsg.c.x, hsg.box.min.y, hsg.c.z], 0.04, 0.04, 8); p.box("steelDark", [0.4, 0.03, 0.4], [hsg.c.x, 0.015, hsg.c.z]); p.cyl("flange", 0.06, 0.06, 0.18, [hsg.c.x, hsg.box.min.y - 0.1, hsg.c.z], 8);
  }
  // ---------- annunciator panels: backing plate, label strips, frame
  const panels = new Map<string, THREE.Box3>();
  for (const l of named(c.meshes, /^annunciator_panel_\d+_lamp_/)) { const n = /panel_(\d+)_/.exec(l.id)![1]; panels.set(n, (panels.get(n) ?? new THREE.Box3()).union(l.box)); }
  for (const [n, b] of panels) {
    const w = b.max.x - b.min.x + 0.6, h = b.max.y - b.min.y + 0.36, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, z = b.min.z - 0.05;
    p.box("panelBack", [w, h, 0.08], [cx, cy, z - 0.04], 0, 0.02); p.box("steel", [w + 0.06, 0.05, 0.14], [cx, cy + h / 2, z - 0.04]); p.box("steel", [w + 0.06, 0.05, 0.14], [cx, cy - h / 2, z - 0.04]);
    for (const l of named(c.meshes, new RegExp(`^annunciator_panel_${n}_lamp_`))) { p.box("white", [0.26, 0.04, 0.012], [l.c.x, l.box.min.y - 0.13, z + 0.005]); p.torus("steel", 0.1, 0.012, [l.c.x, l.c.y, l.box.min.z + 0.02], [0, 0, 0], 16); }
    for (const x of [cx - w / 2 + 0.1, cx + w / 2 - 0.1]) p.tube("steelDark", [x, cy, z - 0.1], [x, 0, z - 0.3], 0.02, 0.02, 6);
  }
  // ---------- control stations: legs, keyboard, monitor arm, chair, mug
  for (const k of named(c.meshes, /^control_station_\d+_console$/)) {
    p.box("steelDark", [k.s.x + 0.06, 0.06, k.s.z + 0.06], [k.c.x, k.box.max.y + 0.03, k.c.z], 0, 0.02); p.box("keyboard", [0.55, 0.03, 0.18], [k.c.x - 0.4, k.box.max.y + 0.1, k.c.z + 0.2], 0, 0.01); p.box("keyboard", [0.12, 0.04, 0.18], [k.c.x + 0.1, k.box.max.y + 0.1, k.c.z + 0.2], 0, 0.02);
    for (let i = 0; i < 8; i++) p.box(i % 3 ? "steel" : "cabinetDoor", [0.05, 0.03, 0.04], [k.c.x + 0.6 + (i % 4) * 0.1, k.box.max.y + 0.09, k.c.z + 0.2 + Math.floor(i / 4) * 0.08]);
    const chairZ = k.box.max.z + 0.5; p.cyl("seat", 0.28, 0.28, 0.08, [k.c.x, 0.5, chairZ], 12); p.box("seat", [0.5, 0.5, 0.08], [k.c.x, 0.8, chairZ + 0.22], 0, 0.04); p.tube("steelDark", [k.c.x, 0.1, chairZ], [k.c.x, 0.5, chairZ], 0.025, 0.025, 6);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.tube("steelDark", [k.c.x, 0.1, chairZ], [k.c.x + Math.cos(a) * 0.3, 0.04, chairZ + Math.sin(a) * 0.3], 0.015, 0.015, 4); }
    p.cyl("mug", 0.04, 0.04, 0.09, [k.c.x + 0.95, k.box.max.y + 0.1, k.c.z + 0.1], 10);
  }
  for (const s of named(c.meshes, /^control_station_\d+_screen$/)) { p.box("steelDark", [s.s.x + 0.1, s.s.y + 0.1, 0.06], [s.c.x, s.c.y, s.c.z + 0.04], 0, 0.02); p.tube("steelDark", [s.c.x, s.box.min.y, s.c.z + 0.1], [s.c.x, s.box.min.y - 0.4, s.c.z + 0.25], 0.03, 0.03, 8); }
  // ---------- crates: pallets, straps, corner guards, stencil marks
  for (const k of named(c.meshes, /^chemical_crate_\d+_/)) {
    p.box("pallet", [k.s.x, 0.12, k.s.z], [k.c.x, k.box.min.y - 0.06, k.c.z]);
    for (const o of [-0.3, 0, 0.3]) p.box("pallet", [0.12, 0.1, k.s.z + 0.02], [k.c.x + o * k.s.x, k.box.min.y - 0.17, k.c.z]);
    for (const dz of [-0.28, 0.28]) { p.box("strap", [k.s.x + 0.02, 0.03, k.s.z + 0.02], [k.c.x, k.c.y + dz * k.s.y, k.c.z]); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box("steel", [0.05, k.s.y + 0.01, 0.05], [k.c.x + sx * (k.s.x / 2), k.c.y, k.c.z + sz * (k.s.z / 2)]);
    p.box("crateMark", [0.22, 0.22, 0.01], [k.c.x, k.c.y + 0.05, k.box.max.z + 0.006], 0, 0, [0, 0, Math.PI / 4]); p.box("black", [0.08, 0.08, 0.012], [k.c.x, k.c.y + 0.05, k.box.max.z + 0.008], 0, 0, [0, 0, Math.PI / 4]);
  }
  // ---------- conveyor: legs, side guards, motor and drive
  for (const f of named(c.meshes, /^chemical_conveyor_frame$/)) {
    for (let x = f.box.min.x + 0.6; x < f.box.max.x; x += 2.4) for (const z of [f.box.min.z + 0.1, f.box.max.z - 0.1]) { p.box("steelDark", [0.1, f.box.min.y, 0.1], [x, f.box.min.y / 2, z]); p.box("steelDark", [0.3, 0.02, 0.3], [x, 0.01, z]); }
    for (const z of [f.box.min.z + 0.02, f.box.max.z - 0.02]) p.box("yellow", [f.s.x, 0.25, 0.04], [f.c.x, f.box.max.y + 0.25, z]);
    p.box("steel", [0.8, 0.5, 0.6], [f.box.max.x + 0.5, 0.45, f.c.z], 0, 0.04); p.cyl("steelDark", 0.18, 0.18, 0.3, [f.box.max.x + 0.5, 0.45, f.c.z + 0.4], 14, Math.PI / 2);
  }
  // ---------- storage tanks with domed tops, ladders, platforms, level gauges
  for (const [tx, tz, r, h] of [[13.4, -8.6, 1.3, 4.9], [-14.4, -8.8, 1.2, 4.4]] as number[][]) {
    p.cyl("tank", r, r, h, [tx, h / 2 + 0.3, tz], 28); p.sphere("tank", r, [tx, h + 0.3, tz], [1, 0.42, 1], 24);
    for (let y = 1.2; y < h; y += 1.1) p.cyl("weld", r + 0.012, r + 0.012, 0.04, [tx, y + 0.3, tz], 28);
    p.cyl("steelDark", r * 0.9, r * 0.9, 0.3, [tx, 0.15, tz], 16); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.box("steelDark", [0.2, 0.3, 0.1], [tx + Math.cos(a) * r * 0.95, 0.15, tz + Math.sin(a) * r * 0.95], -a); }
    p.cyl("steel", 0.3, 0.3, 0.2, [tx, h + 0.3 + r * 0.42, tz], 14); p.sphere("steel", 0.1, [tx + 0.35, h + 0.3 + r * 0.38, tz - 0.2], [1, 0.5, 1], 8);
    flange(p, [tx + r + 0.15, 1.0, tz], "x", 0.1); p.tube("steel", [tx + r - 0.05, 1.0, tz], [tx + r + 0.4, 1.0, tz], 0.1, 0.1, 10); flange(p, [tx + r + 0.4, 1.0, tz], "x", 0.1);
    p.tube("glassH", [tx - r - 0.08, 0.9, tz + 0.3], [tx - r - 0.08, h - 0.2, tz + 0.3], 0.035, 0.035, 8); for (const y of [0.9, h - 0.2]) p.box("steelDark", [0.06, 0.1, 0.12], [tx - r - 0.05, y, tz + 0.3]);
    ladder(p, tx, tz + r + 0.06, 0.3, h - 0.3, 0, true); ladder(p, tx, tz + r + 0.06, 0.3, 0.05, 0, false);
    p.cyl("steelDark", r + 0.35, r + 0.35, 0.05, [tx, h + 0.2, tz], 24); railing(p, [tx - r - 0.35, h + 0.25, tz - 0.0], [tx + r + 0.35, h + 0.25, tz - 0.0], 0.9, 1.0, "rail", "kick");
    p.box("yellow", [0.6, 0.4, 0.01], [tx + 0.0, 2.0, tz + r + 0.012]); p.box("white", [0.3, 0.3, 0.012], [tx + 0.0, 2.0, tz + r + 0.014], 0, 0, [0, 0, Math.PI / 4]); p.box("red", [0.12, 0.12, 0.014], [tx + 0.0, 2.0, tz + r + 0.016], 0, 0, [0, 0, Math.PI / 4]);
  }
  // ---------- catwalk along the back wall: grating deck, handrails, stair, hangers
  const cwY = 3.5, cwZ = ZB + 0.8;
  addPlane(g, "look_grating", [30, 1.1], [0, cwY + 0.045, cwZ], gratingTex(), [30 / 0.24, 1.1 / 0.24], { rough: 0.6, offset: 0.5 });
  p.box("steelDark", [30, 0.1, 0.1], [0, cwY, cwZ - 0.55]); p.box("steelDark", [30, 0.1, 0.1], [0, cwY, cwZ + 0.55]);
  railing(p, [-15, cwY + 0.05, cwZ + 0.57], [15, cwY + 0.05, cwZ + 0.57], 1.05, 1.5, "rail", "kick");
  for (let x = -14; x <= 14; x += 4) { p.tube("steelDark", [x, cwY - 0.05, cwZ + 0.5], [x, 0, cwZ + 0.5], 0.04, 0.04, 8); p.box("steelDark", [0.3, 0.04, 0.3], [x, 0.02, cwZ + 0.5]); }
  for (let i = 0; i < 12; i++) p.box("steelDark", [0.8, 0.05, 0.26], [14.7 - i * 0.0, 0.3 + i * 0.27, ZB + 3.6 - i * 0.26]);   // stair treads at the east end
  p.tube("steelDark", [14.7 - 0.4, 0.2, ZB + 3.8], [14.7 - 0.4, cwY, ZB + 0.5], 0.03, 0.03, 6); p.tube("steelDark", [14.7 + 0.4, 0.2, ZB + 3.8], [14.7 + 0.4, cwY, ZB + 0.5], 0.03, 0.03, 6);
  // ---------- cable trays and conduit, cabinets with doors and handles along the east and west walls
  for (const z of [-9.4, -1.0, 6.4]) { p.box("tray", [X1 - X0 - 2, 0.06, 0.55], [0, 5.35, z]); for (const s of [-1, 1]) p.box("tray", [X1 - X0 - 2, 0.16, 0.04], [0, 5.42, z + s * 0.27]); for (const dz of [-0.14, 0, 0.14]) p.tube("cable", [X0 + 1, 5.42, z + dz], [X1 - 1, 5.42, z + dz], 0.028, 0.028, 6); for (let x = X0 + 2; x < X1; x += 3.2) p.tube("steel", [x, 5.35, z], [x, 7.2, z], 0.012, 0.012, 4); }
  for (const x of [X0 + 0.55, X1 - 0.55]) for (let i = 0; i < 6; i++) {
    const z = -5 + i * 1.0 + (i > 2 ? 1 : 0), s = Math.sign(x) * -1;
    p.box("cabinet", [0.55, 2.1, 0.9], [x, 1.05, z], 0, 0.02); p.box("cabinetDoor", [0.03, 1.95, 0.82], [x + s * 0.285, 1.05, z], 0, 0.01); p.box("handle", [0.05, 0.22, 0.04], [x + s * 0.32, 1.05, z + 0.3]); p.box("black", [0.012, 1.95, 0.012], [x + s * 0.3, 1.05, z]);
    for (let l = 0; l < 6; l++) p.box("black", [0.02, 0.02, 0.4], [x + s * 0.3, 1.8 + l * 0.04, z - 0.05]);
    p.box("yellow", [0.01, 0.2, 0.2], [x + s * 0.3, 1.45, z - 0.15], 0, 0, [0, 0, 0]);
  }
  for (const z of [-5, 1.8]) p.tube("steel", [X0 + 0.6, 2.1, z], [X0 + 0.6, 5.35, z], 0.04, 0.04, 8);
  // ---------- ventilation duct, extinguishers, eye-wash, safety signs
  p.box("duct", [X1 - X0 - 3, 0.7, 0.9], [0, 6.35, 9.4], 0, 0.04); for (let x = X0 + 3; x < X1 - 1; x += 3) p.box("steel", [0.1, 0.8, 1.0], [x, 6.35, 9.4]); for (const x of [-9, 0, 9]) { p.cyl("duct", 0.3, 0.3, 1.4, [x, 5.65, 9.4], 14); }
  for (const [x, z, face] of [[-5, ZF - 0.2, Math.PI], [6, ZF - 0.2, Math.PI], [X0 + 0.25, 2, Math.PI / 2]] as number[][]) { p.cyl("extinguisher", 0.09, 0.09, 0.5, [x, 0.55, z], 10); p.cyl("black", 0.03, 0.03, 0.1, [x, 0.85, z], 6); p.box("red", [0.4, 0.4, 0.02], [x, 1.5, z + (z > 5 ? -0.02 : 0)], face); }
  for (const [x, z] of [[-8, ZF - 0.3], [4, ZF - 0.3], [10, ZF - 0.3]]) { p.box("green", [0.8, 0.4, 0.02], [x, 2.3, z]); p.box("white", [0.5, 0.04, 0.024], [x, 2.3, z - 0.001]); p.box("yellow", [0.4, 0.4, 0.02], [x + 1.4, 2.0, z], 0, 0, [0, 0, Math.PI / 4]); p.box("black", [0.07, 0.25, 0.024], [x + 1.4, 2.0, z], 0, 0, [0, 0, 0]); }
  p.cyl("yellow", 0.25, 0.25, 0.1, [-15.5, 0.8, 9.6], 14); p.tube("green", [-15.5, 0.0, 9.6], [-15.5, 0.8, 9.6], 0.05, 0.05, 8); p.cyl("green", 0.28, 0.28, 0.1, [-15.5, 2.2, 9.6], 14); p.tube("green", [-15.5, 0.8, 9.6], [-15.5, 2.2, 9.6], 0.05, 0.05, 8);
  // ---------- apron outside the hall (never inside) so the gap between hall and horizon is not void
  addPlane(g, "look_apron", [160, 120], [0, -0.22, 0], canvasTex(256, 256, (gg) => { const r = rndFrom(5); gg.fillStyle = "#8f8d88"; gg.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 120 + r() * 50; gg.fillStyle = `rgb(${v},${v - 2},${v - 6})`; gg.fillRect(r() * 256, r() * 256, 2, 2); } }), [18, 14], { rough: 1 });
  void lampSpots; void rnd;
}
