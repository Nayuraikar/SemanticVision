// Railway scenery: ballast, rail fixings, overhead line, platform coping, tiles, benches, bins, advert light-boxes, name frieze, ceiling beams and lights,
// train bogies / door frames / roof gear / cab details, column detail. Unlabelled static decor placed from the named scene meshes; nothing labelled changes.
import * as THREE from "three";
import { Parts, type V3, addPlane, canvasTex, named, noiseTex, rndFrom } from "./kit";
import type { RoadCtx } from "./road";

function mats(p: Parts) {
  p.mat("steel", "#8c949b", 0.4, 0.8); p.mat("steelDark", "#3d444a", 0.5, 0.6); p.mat("concrete", "#a8a49c", 0.95); p.mat("coping", "#c4bfb3", 0.85); p.mat("rubber", "#1c1d1f", 0.9);
  p.mat("wheel", "#2c3135", 0.5, 0.8); p.mat("wheelRim", "#7d858b", 0.4, 0.8); p.mat("trainTrim", "#d5d9dc", 0.4, 0.5); p.mat("trainDark", "#22282e", 0.5, 0.4); p.mat("glassT", "#1b2832", 0.08, 0.6);
  p.mat("insul", "#c9b98a", 0.5); p.mat("wire", "#25282b", 0.5, 0.6); p.mat("copperWire", "#7a5a3a", 0.4, 0.8); p.mat("benchSlat", "#9a6a3e", 0.75); p.mat("bin", "#3b4a52", 0.6, 0.4); p.mat("binLid", "#2a343a", 0.5, 0.5);
  p.mat("lightStrip", "#f7f4e8", 0.5, 0, { emissive: new THREE.Color("#fff3d2"), emissiveIntensity: 0.9 }); p.mat("beam", "#b7b3aa", 0.9); p.mat("duct", "#9aa3a8", 0.5, 0.6); p.mat("cctv", "#d8dbdc", 0.4, 0.3); p.mat("cctvDark", "#15181a", 0.3, 0.5);
  p.mat("plinth", "#8f8b83", 0.9); p.mat("tileLine", "#c9c6bd", 0.5); p.mat("vending", "#2c5d8f", 0.4, 0.3); p.glow("vendGlow", "#e8f4ff", "#bfe0ff", 0.8); p.mat("frameAd", "#2a2f33", 0.5, 0.6); p.mat("signal", "#2b3136", 0.5, 0.6); p.mat("signalLens", "#121416", 0.2, 0.3);
  p.mat("black", "#17191b", 0.6); p.mat("trough", "#8d8a83", 0.95); p.mat("fish", "#6a7076", 0.5, 0.8);
}

function poster(seed: number): THREE.CanvasTexture {
  const r = rndFrom(seed * 97 + 11), hue = Math.floor(r() * 360);
  return canvasTex(128, 192, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 192); gr.addColorStop(0, `hsl(${hue},60%,38%)`); gr.addColorStop(1, `hsl(${(hue + 50) % 360},70%,60%)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 192);
    g.fillStyle = `hsla(${(hue + 180) % 360},70%,70%,0.8)`; g.beginPath(); g.arc(30 + r() * 70, 60 + r() * 40, 24 + r() * 22, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(10, 120, 108, 6); g.fillRect(10, 134, 78, 4); g.fillRect(10, 144, 90, 4); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 168, 128, 24);
    g.fillStyle = "#fff"; g.font = "bold 18px sans-serif"; g.fillText(["CITY", "TRAVEL", "CAFÉ", "CONCERT", "BOOKS", "SALE"][seed % 6], 10, 186);
  }, false);
}
function frieze(): THREE.CanvasTexture {
  return canvasTex(512, 64, (g) => {
    g.fillStyle = "#1d4f86"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#f4f1e6"; g.font = "bold 34px sans-serif"; g.textBaseline = "middle"; g.fillText("CENTRAL  •  CENTRAL  •  CENTRAL", 12, 34);
    g.fillStyle = "#e5b323"; g.fillRect(0, 0, 512, 5); g.fillRect(0, 59, 512, 5);
  }, false);
}

function bogie(p: Parts, x: number, y: number, z: number) {
  p.box("trainDark", [2.3, 0.18, 2.0], [x, y + 0.1, z], 0, 0.04);
  for (const dz of [-0.9, 0.9]) {
    p.cyl("wheel", 0.43, 0.43, 0.14, [x - 0.72, y - 0.0, z + dz], 22, 0, Math.PI / 2); p.cyl("wheel", 0.43, 0.43, 0.14, [x + 0.72, y - 0.0, z + dz], 22, 0, Math.PI / 2);
    p.cyl("wheelRim", 0.2, 0.2, 0.16, [x - 0.72, y, z + dz], 12, 0, Math.PI / 2); p.cyl("wheelRim", 0.2, 0.2, 0.16, [x + 0.72, y, z + dz], 12, 0, Math.PI / 2);
    p.tube("steel", [x - 0.72, y, z + dz], [x + 0.72, y, z + dz], 0.05, 0.05, 8);
  }
  p.box("steelDark", [0.5, 0.3, 0.5], [x, y + 0.35, z]); p.tube("steelDark", [x - 0.5, y + 0.2, z - 0.9], [x - 0.5, y + 0.2, z + 0.9], 0.04, 0.04, 6); p.tube("steelDark", [x + 0.5, y + 0.2, z - 0.9], [x + 0.5, y + 0.2, z + 0.9], 0.04, 0.04, 6);
}

export function buildRailwayStatic(p: Parts, g: THREE.Group, c: RoadCtx) {
  mats(p);
  const rnd = rndFrom(51), WX = 11.3, Z0 = -34, Z1 = 34, len = Z1 - Z0 - 0.6;
  // ---------- track: ballast bed with shoulders, rail clips and fishplates, cable troughs
  for (const tx of [-6.8, 6.8]) {
    addPlane(g, `look_ballast_${tx}`, [3.9, len], [tx, -1.093, 0], noiseTex(5, [118, 114, 108], 70, 256, 3), [3, len / 1.3], { rough: 1 });
    for (const s of [-1, 1]) { p.box("trough", [0.3, 0.24, len], [tx + s * 2.2, -1.0, 0], 0, 0.02); p.box("concrete", [0.34, 0.03, len], [tx + s * 2.2, -0.875, 0]); for (let z = Z0 + 3; z < Z1; z += 3) p.box("concrete", [0.36, 0.04, 0.5], [tx + s * 2.2, -0.865, z]); }
    for (let z = Z0 + 1.3; z < Z1 - 1; z += 1.3) for (const dx of [-0.72, 0.72]) { p.box("fish", [0.16, 0.035, 0.1], [tx + dx - 0.07, -0.885, z]); p.box("fish", [0.16, 0.035, 0.1], [tx + dx + 0.07, -0.885, z]); }
    for (let z = Z0 + 6; z < Z1 - 4; z += 12) for (const dx of [-0.72, 0.72]) p.box("fish", [0.26, 0.05, 0.6], [tx + dx, -0.9, z]);
    for (let i = 0; i < 90; i++) p.sphere("trough", 0.07 + rnd() * 0.05, [tx + (rnd() - 0.5) * 3.6, -1.08, Z0 + 1 + rnd() * (len - 2)], [1, 0.6, 1], 5);
  }
  // ---------- overhead line: catenary brackets from the underside of the mezzanine, contact and messenger wires, droppers
  for (const tx of [-6.8, 6.8]) {
    p.tube("copperWire", [tx, 4.15, Z0 + 0.5], [tx, 4.15, Z1 - 0.5], 0.012, 0.012, 5); p.tube("wire", [tx + 0.0, 4.55, Z0 + 0.5], [tx, 4.55, Z1 - 0.5], 0.01, 0.01, 5);
    for (let z = Z0 + 3; z < Z1; z += 6) { p.box("insul", [0.08, 0.28, 0.08], [tx, 4.62, z]); p.box("steelDark", [0.5, 0.06, 0.1], [tx, 4.78, z]); p.tube("wire", [tx, 4.55, z], [tx, 4.15, z], 0.004, 0.004, 3); p.tube("wire", [tx, 4.55, z], [tx, 4.15, z + 3], 0.004, 0.004, 3); }
  }
  // ---------- platform: coping lip, edge gap, tile joints; benches, bins, vending, cameras, speakers
  const plat = named(c.meshes, /^platform_island_slab$/)[0];
  if (plat) {
    for (const s of [-1, 1]) { p.box("coping", [0.42, 0.1, plat.s.z], [s * 4.88, 0.05, plat.c.z], 0, 0.02); p.box("rubber", [0.04, 0.02, plat.s.z], [s * 4.68, 0.105, plat.c.z]); }
    addPlane(g, "look_platform_tiles", [plat.s.x - 0.2, plat.s.z - 0.2], [0, 0.003, plat.c.z], canvasTex(128, 128, (gg) => {
      gg.clearRect(0, 0, 128, 128); gg.strokeStyle = "rgba(40,40,40,0.22)"; gg.lineWidth = 2.5; gg.strokeRect(0, 0, 128, 128); const r = rndFrom(9);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { gg.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.02 + r() * 0.05})`; gg.fillRect(i * 32, j * 32, 32, 32); }
    }), [(plat.s.x - 0.2) / 1.2, (plat.s.z - 0.2) / 1.2], { transparent: true, offset: 1 });
  }
  for (let z = -31; z <= 31; z += 9) for (const x of [-1.9, 1.9]) {   // slatted steel benches facing the tracks
    if (Math.abs(z) > 12 && Math.abs(z) < 24) continue;
    for (const dz of [-0.7, 0.7]) { p.box("steelDark", [0.5, 0.05, 0.05], [x, 0.44, z + dz]); p.tube("steelDark", [x - 0.2, 0.0, z + dz], [x - 0.2, 0.44, z + dz], 0.025, 0.025, 6); p.tube("steelDark", [x + 0.2, 0.0, z + dz], [x + 0.2, 0.44, z + dz], 0.025, 0.025, 6); }
    for (let i = 0; i < 4; i++) p.box("benchSlat", [0.09, 0.03, 1.7], [x - 0.15 + i * 0.1, 0.47, z]);
    for (let i = 0; i < 3; i++) p.box("benchSlat", [0.03, 0.09, 1.7], [x + (x > 0 ? 0.28 : -0.28), 0.68 + i * 0.12, z]);
    p.cyl("bin", 0.2, 0.22, 0.85, [x, 0.43, z + 1.4], 14); p.cyl("binLid", 0.23, 0.23, 0.06, [x, 0.88, z + 1.4], 14); p.box("steelDark", [0.16, 0.012, 0.08], [x, 0.9, z + 1.4]);
  }
  for (const z of [-28, 28]) { p.box("vending", [1.0, 1.9, 0.7], [3.2, 0.95, z], 0, 0.03); p.box("vendGlow", [0.7, 1.2, 0.02], [2.7, 1.1, z + 0.36]); for (let i = 0; i < 4; i++) p.box("steel", [0.7, 0.02, 0.03], [2.7, 0.7 + i * 0.28, z + 0.38]); p.box("black", [0.2, 0.5, 0.03], [3.48, 1.1, z + 0.36]); }
  for (const z of [-22, -8, 8, 22]) for (const x of [-3.8, 3.8]) { p.box("cctv", [0.16, 0.12, 0.3], [x, 3.4, z + 0.5]); p.sphere("cctvDark", 0.09, [x, 3.34, z + 0.7], [1, 0.6, 1], 8); p.tube("steelDark", [x, 3.4, z + 0.4], [x, 3.7, z + 0.2], 0.02, 0.02, 5); }
  // ---------- columns: plinth, capital, cladding panels, extinguisher boxes
  for (const col of named(c.meshes, /^column_(west|east)_\d+$/)) {
    p.box("plinth", [col.s.x + 0.14, 0.25, col.s.z + 0.14], [col.c.x, 0.13, col.c.z], 0, 0.02); p.box("plinth", [col.s.x + 0.1, 0.18, col.s.z + 0.1], [col.c.x, col.box.max.y - 0.09, col.c.z], 0, 0.02);
    for (const s of [-1, 1]) p.box("tileLine", [0.012, col.s.y - 0.6, 0.012], [col.c.x + s * col.s.x / 2, col.c.y, col.c.z + col.s.z / 2 + 0.004]);
    p.box("frameAd", [0.34, 0.5, 0.06], [col.c.x, 1.9, col.c.z + col.s.z / 2 + 0.03]); p.box("steel", [0.3, 0.46, 0.02], [col.c.x, 1.9, col.c.z + col.s.z / 2 + 0.07]);
  }
  // ---------- hall walls: tile bands, name frieze, backlit adverts
  const posters = Array.from({ length: 6 }, (_, i) => { const t = poster(i); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.45, roughness: 0.4 }); });
  posters.forEach((m, i) => p.mats.set(`poster${i}`, m)); p.mats.set("friezeM", new THREE.MeshStandardMaterial({ map: frieze(), emissiveMap: frieze(), emissive: new THREE.Color("#fff"), emissiveIntensity: 0.25, roughness: 0.5 }));
  for (const s of [-1, 1]) {
    const x = s * (WX - 0.02), ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    p.box("tileLine", [0.03, 0.06, Z1 - Z0], [x - s * 0.01, 1.2, 0]); p.box("steel", [0.03, 0.12, Z1 - Z0], [x - s * 0.01, 3.7, 0]);
    for (let z = Z0 + 4; z < Z1 - 3; z += 4.4) { p.put(`friezeM`, new THREE.PlaneGeometry(4.2, 0.45), [x - s * 0.02, 3.35, z], [0, ry, 0]); }
    for (let k = 0, z = Z0 + 5; z < Z1 - 4; z += 6.2, k++) {
      p.box("frameAd", [0.06, 2.1, 1.3], [x - s * 0.04, 1.85, z], 0, 0.01); p.put(`poster${(k + (s > 0 ? 3 : 0)) % 6}`, new THREE.PlaneGeometry(1.14, 1.94), [x - s * 0.078, 1.85, z], [0, ry, 0]);
    }
    for (let z = Z0 + 3; z < Z1; z += 3) p.box("tileLine", [0.02, 5.2, 0.02], [x - s * 0.012, 2.6, z]);
  }
  // ---------- ceiling: beams, light strips, ducts, speakers
  for (let z = Z0 + 3; z < Z1; z += 6) { p.box("beam", [WX * 2 - 0.4, 0.5, 0.35], [0, 9.55, z]); }
  for (const x of [-7.4, -2.4, 2.4, 7.4]) for (let z = Z0 + 1.5; z < Z1; z += 3) p.box("lightStrip", [0.2, 0.05, 1.6], [x, 9.77, z]);
  p.box("duct", [1.2, 0.7, Z1 - Z0 - 1], [0, 9.4, 0], 0, 0.04); for (let z = Z0 + 3; z < Z1; z += 6) p.box("steel", [1.3, 0.76, 0.06], [0, 9.4, z]);
  // ---------- trains: bogies, door frames, window mullions, cab details, roof gear
  for (const b of named(c.meshes, /_car\d+_body$/)) {
    const w = b.s.x, L = b.s.z, y = b.box.min.y;
    for (const dz of [-L * 0.3, L * 0.3]) bogie(p, b.c.x, y - 0.05, b.c.z + dz);
    for (const sx of [-1, 1]) {
      p.box("trainDark", [0.04, 0.28, L - 0.2], [b.c.x + sx * (w / 2 + 0.005), y + 0.15, b.c.z], 0, 0.01);   // skirt
      for (let i = 1; i < 8; i++) p.box("trainTrim", [0.02, 0.62, 0.05], [b.c.x + sx * (w / 2 + 0.03), b.c.y + 0.6, b.c.z - L / 2 + (L / 8) * i]);
      for (const dz of [-0.9, 0.9]) p.box("trainTrim", [0.03, 2.0, 0.07], [b.c.x + sx * (w / 2 + 0.05), b.c.y - 0.1, b.c.z + dz * 0.0 + (dz > 0 ? 0.0 : 0.0)]);
    }
    for (const dz of [-1, 1]) p.box("trainDark", [w - 0.3, 2.2, 0.06], [b.c.x, b.c.y - 0.05, b.c.z + dz * (L / 2 + 0.02)], 0, 0.03);   // gangway
    p.box("duct", [1.2, 0.3, 1.3], [b.c.x, b.box.max.y + 0.4, b.c.z - L * 0.2], 0, 0.04); p.box("duct", [1.2, 0.3, 1.3], [b.c.x, b.box.max.y + 0.4, b.c.z + L * 0.2], 0, 0.04);
  }
  for (const w of named(c.meshes, /_cab_windshield$/)) {
    const dir = Math.sign(w.c.z) || 1;
    p.box("trainTrim", [w.s.x + 0.14, w.s.y + 0.14, 0.06], [w.c.x, w.c.y, w.c.z + dir * 0.0]); p.box("trainDark", [w.s.x, w.s.y, 0.04], [w.c.x, w.c.y, w.c.z + dir * 0.03]);
    for (const sx of [-1, 1]) { p.tube("steelDark", [w.c.x + sx * 0.5, w.box.max.y - 0.2, w.c.z + dir * 0.06], [w.c.x + sx * 0.1, w.box.max.y - 0.5, w.c.z + dir * 0.06], 0.01, 0.01, 4); p.box("steel", [0.3, 0.5, 0.15], [w.c.x + sx * 1.1, w.c.y - 0.9, w.c.z + dir * 0.0], 0, 0.03); p.tube("steelDark", [w.c.x + sx * 0.4, 0.45, w.c.z + dir * 0.1], [w.c.x + sx * 0.4, 0.45, w.c.z + dir * 0.45], 0.05, 0.05, 8); p.cyl("steel", 0.1, 0.1, 0.04, [w.c.x + sx * 0.4, 0.45, w.c.z + dir * 0.47], 10, Math.PI / 2); }
    p.box("trainDark", [w.s.x, 0.5, 0.12], [w.c.x, w.c.y - 0.85, w.c.z + dir * 0.02], 0, 0.04);
    const px = w.c.x, pz = w.c.z - dir * 3.0, top = w.box.max.y + 0.65;   // pantograph
    p.box("steelDark", [1.4, 0.06, 0.1], [px, top + 0.35, pz]); p.tube("steelDark", [px - 0.5, top - 0.2, pz], [px - 0.2, top + 0.35, pz], 0.025, 0.025, 6); p.tube("steelDark", [px + 0.5, top - 0.2, pz], [px + 0.2, top + 0.35, pz], 0.025, 0.025, 6); p.box("steel", [1.1, 0.04, 0.5], [px, top - 0.15, pz]);
  }
  for (const d of named(c.meshes, /_door_leaf_[ab]$/)) {   // door glass, rubber edge, handrail
    const sx = Math.sign(d.c.x - 0) || 1;
    p.box("glassT", [0.02, 1.05, d.s.z - 0.14], [d.c.x + sx * 0.05, d.c.y + 0.35, d.c.z]); p.box("rubber", [0.03, d.s.y, 0.03], [d.c.x + sx * 0.05, d.c.y, d.c.z + (d.id.endsWith("_a") ? 0.3 : -0.3)]);
    p.box("trainTrim", [0.03, 1.9, 0.04], [d.c.x + sx * 0.06, d.c.y, d.c.z]);
  }
  // ---------- trackside signals at the platform ends
  for (const [x, z] of [[-9.3, 30], [9.3, -30]] as number[][]) { p.tube("signal", [x, -1, z], [x, 2.6, z], 0.06, 0.06, 8); p.box("signal", [0.5, 1.3, 0.3], [x, 3.0, z], 0, 0.03); for (let i = 0; i < 3; i++) p.sphere("signalLens", 0.11, [x, 3.35 - i * 0.35, z - 0.16 * Math.sign(z)], [1, 1, 0.5], 10); p.box("signal", [0.6, 0.06, 0.4], [x, 3.7, z]); }
  void rnd; void (null as unknown as V3);
}
