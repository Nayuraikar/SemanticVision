// Road scenery: street furniture, façade detail, trees, horizon, road wear (static decor), and proper car / pedestrian models
// attached to the labelled sim meshes as unlabelled children. Nothing labelled changes name, id, colour, emissive or position;
// a car body mesh gets a lofted geometry of the same extents (the original is kept and restored when the look is off).
import * as THREE from "three";
import { Parts, type V3, addPlane, bush, canvasTex, carBodyGeometry, carDetail, attachDetail, grassTufts, rndFrom, tree } from "./kit";

export interface RoadCtx { meshes: Map<string, THREE.Mesh>; root: THREE.Object3D; rnd(): number }

const SIGNAL_NAMES = ["E", "W", "S", "N"];

function roadMats(p: Parts) {
  p.mat("leafA", "#3f8a3a", 1); p.mat("leafB", "#2f7a35", 1); p.mat("leafC", "#4f9a3f", 1); p.mat("leafD", "#276b30", 1); p.mat("leafE", "#6aa844", 1);
  p.mat("bark", "#5b4331", 1); p.mat("grass", "#58a23c", 1); p.mat("flowerR", "#d8433a", 0.9); p.mat("flowerY", "#f0cf3a", 0.9); p.mat("flowerW", "#f2f0e8", 0.9); p.mat("flowerP", "#c75fb0", 0.9);
  p.mat("frame", "#e8e4da", 0.6); p.mat("glassB", "#35516a", 0.12, 0.55); p.mat("glassL", "#f3d68a", 0.5, 0, { emissive: new THREE.Color("#f2b650"), emissiveIntensity: 0.35 });
  p.mat("curtain", "#d8c9a8", 0.95); p.mat("sill", "#b9b4a8", 0.9); p.mat("roofTop", "#4b4f55", 0.85); p.mat("parapet", "#a8a398", 0.9); p.mat("ac", "#cfd3d6", 0.6, 0.3); p.mat("acDark", "#43484d", 0.7, 0.4);
  p.mat("door", "#4e2f20", 0.7); p.mat("doorMetal", "#59616a", 0.5, 0.6); p.mat("awning1", "#b3392f", 0.9); p.mat("awning2", "#2f5d86", 0.9); p.mat("awning3", "#3e7a4a", 0.9); p.mat("brass", "#c9a24a", 0.35, 0.9);
  p.mat("rail", "#2b2f33", 0.5, 0.6); p.mat("pipe", "#8a8f93", 0.5, 0.6); p.mat("tank", "#8f6b4a", 0.9); p.mat("band", "#c9c2b0", 0.9);
  p.mat("pole", "#3d4348", 0.45, 0.7); p.mat("lampHead", "#2e3438", 0.5, 0.6); p.glow("lampGlass", "#f8f2dc", "#fff2c4", 0.5);
  p.mat("wood", "#8d5d37", 0.8); p.mat("woodDark", "#5c3a22", 0.85); p.mat("metal", "#2e3236", 0.5, 0.7); p.mat("binG", "#2f5e43", 0.7, 0.3); p.mat("binBlue", "#2c4f7c", 0.7, 0.3); p.mat("concrete", "#a09d96", 0.95);
  p.mat("hydrant", "#c3322b", 0.55, 0.3); p.mat("manhole", "#3b3b3d", 0.5, 0.7); p.mat("kerb", "#bdbab2", 0.9); p.mat("white", "#ece9e2", 0.8); p.mat("stripGap", "#2a2a2d", 0.9);
  p.mat("signBlue", "#1f5da3", 0.5); p.mat("signRed", "#c0281f", 0.5); p.mat("signWhite", "#f1efe8", 0.5); p.mat("signYellow", "#e8c020", 0.5);
  p.mat("housing", "#17191b", 0.5, 0.3); p.mat("hood", "#0d0e0f", 0.6); p.mat("backplate", "#17191b", 0.55); p.mat("backEdge", "#e8e8e0", 0.5);
  p.mat("hill1", "#7d9b78", 1); p.mat("hill2", "#6b8a6c", 1); p.mat("farBld", "#a9b3bd", 1); p.mat("farBld2", "#98a4b0", 1); p.mat("farGlass", "#8fa2b6", 0.6, 0.3); p.mat("farTree", "#6d8d6a", 1);
  p.mat("soil", "#6b4a30", 1); p.mat("gravel", "#8a8579", 1); p.mat("cone", "#e8480c", 0.6); p.mat("coneBase", "#1c1c1e", 0.8); p.mat("coneStripe", "#f1efe8", 0.5); p.mat("hazRed", "#c9251d", 0.6); p.mat("hazWhite", "#eeeae0", 0.6);
  p.mat("pot", "#9a5a3c", 0.9);
  p.mat("wallA", "#b5654a", 0.9); p.mat("wallB", "#d8c9a6", 0.9); p.mat("wallC", "#9aa3a8", 0.9); p.mat("wallD", "#c99a5b", 0.9); p.mat("wallE", "#7d8f9c", 0.85);
}

/** window grid + door, string course, balconies, parapet and rooftop kit on all four faces of a wall box */
function building(p: Parts, c: V3, s: V3, rnd: () => number, front: ("+x" | "-x" | "+z" | "-z")[], gf = true) {
  const [cx, cy, cz] = c, [w, h, d] = s, y0 = cy - h / 2, floors = Math.max(1, Math.floor((h - 3.4) / 3.2));
  const faces: ["+x" | "-x" | "+z" | "-z", number][] = [["+z", w], ["-z", w], ["+x", d], ["-x", d]];
  for (const [face, W] of faces) {
    const sgn = face[0] === "+" ? 1 : -1, alongX = face[1] === "z";   // +z/-z faces run along x
    const ry = alongX ? 0 : Math.PI / 2, depth = (alongX ? d : w) / 2;
    const at = (u: number, y: number, o = 0): V3 => alongX ? [cx + u, y, cz + sgn * (depth + o)] : [cx + sgn * (depth + o), y, cz + u];
    const nCol = Math.max(1, Math.floor((W - 1.6) / 2.5)), pitch = (W - 1.6) / nCol;
    const isFront = front.includes(face);
    p.box("band", [alongX ? W + 0.3 : 0.3, 0.3, alongX ? 0.3 : W + 0.3], at(0, y0 + h - 0.45, 0.12), 0);   // cornice
    p.box("band", [alongX ? W + 0.12 : 0.12, 0.22, alongX ? 0.12 : W + 0.12], at(0, y0 + 0.9, 0.05), 0);    // plinth band
    for (let fl = 0; fl < floors; fl++) {
      const y = y0 + (gf ? 3.5 : 1.8) + fl * 3.2;
      p.box("band", [alongX ? W + 0.1 : 0.08, 0.1, alongX ? 0.08 : W + 0.1], at(0, y - 1.12, 0.04), 0);   // string course
      for (let k = 0; k < nCol; k++) {
        const u = -W / 2 + 0.8 + pitch * (k + 0.5), lit = rnd() < 0.28, curt = rnd() < 0.5;
        p.box("frame", [1.34, 1.64, 0.1], at(u, y, 0.03), ry);
        p.box(lit ? "glassL" : "glassB", [1.12, 1.42, 0.06], at(u, y, 0.1), ry);
        p.box("frame", [0.05, 1.42, 0.05], at(u, y, 0.14), ry); p.box("frame", [1.12, 0.05, 0.05], at(u, y + 0.12, 0.14), ry);
        if (curt) p.box("curtain", [0.5, 1.2, 0.03], at(u + (rnd() < 0.5 ? -0.28 : 0.28), y - 0.05, 0.12), ry);
        p.box("sill", [1.5, 0.08, 0.26], at(u, y - 0.86, 0.14), ry); p.box("sill", [1.46, 0.1, 0.12], at(u, y + 0.88, 0.08), ry);
        if (isFront && fl > 0 && k % 3 === 1) {   // balcony
          p.box("band", [1.9, 0.12, 0.85], at(u, y - 1.02, 0.45), ry);
          for (let b = 0; b < 9; b++) p.box("rail", [0.025, 0.85, 0.025], at(u - 0.9 + b * 0.225, y - 0.55, 0.85), ry);
          p.box("rail", [1.9, 0.05, 0.05], at(u, y - 0.12, 0.85), ry); p.box("rail", [0.05, 0.05, 0.8], at(u - 0.93, y - 0.12, 0.45), ry); p.box("rail", [0.05, 0.05, 0.8], at(u + 0.93, y - 0.12, 0.45), ry);
          p.box("pot", [0.6, 0.22, 0.2], at(u + 0.3, y - 0.8, 0.78), ry); p.blob("leafB", 0.26, at(u + 0.3, y - 0.52, 0.78), 0.8, k + fl);
        }
        if (isFront && k % 4 === 2 && fl % 2 === 0) { p.box("ac", [0.8, 0.5, 0.4], at(u + 0.9, y - 0.3, 0.3), ry, 0.03); p.disc("acDark", 0.19, at(u + 0.9, y - 0.3, 0.51), [0, alongX ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? Math.PI / 2 : -Math.PI / 2), 0]); }
      }
    }
    if (gf && isFront) {   // ground floor: shopfront glass, door with handle, awning
      const awn = ["awning1", "awning2", "awning3"][Math.floor(rnd() * 3)];
      const n = Math.max(1, Math.floor((W - 2) / 4));
      for (let k = 0; k < n; k++) {
        const u = -W / 2 + 1.5 + ((W - 3) / n) * (k + 0.5), shop = k % 2 === 0;
        if (shop) {
          p.box("frame", [2.9, 2.2, 0.1], at(u, y0 + 1.5, 0.04), ry); p.box("glassB", [2.7, 2.0, 0.06], at(u, y0 + 1.5, 0.11), ry); p.box("frame", [0.06, 2.0, 0.05], at(u, y0 + 1.5, 0.15), ry);
          p.box(awn, [3.2, 0.1, 1.0], at(u, y0 + 2.75, 0.55), ry, 0.02); p.box(awn, [3.2, 0.3, 0.06], at(u, y0 + 2.62, 1.05), ry);
          for (let st = 0; st < 5; st++) p.box("white", [0.3, 0.101, 1.0], at(u - 1.28 + st * 0.64, y0 + 2.75, 0.55), ry);
        } else {
          p.box("frame", [1.5, 2.45, 0.12], at(u, y0 + 1.3, 0.05), ry); p.box("door", [1.2, 2.25, 0.08], at(u, y0 + 1.2, 0.12), ry, 0.02);
          p.box("glassB", [0.7, 1.1, 0.04], at(u, y0 + 1.5, 0.17), ry); p.box("brass", [0.05, 0.3, 0.05], at(u + 0.44, y0 + 1.1, 0.2), ry); p.box("sill", [1.8, 0.14, 0.7], at(u, y0 + 0.07, 0.35), ry);
        }
      }
    }
  }
  // roof: parapet, plant
  const top = y0 + h;
  for (const [dx, dz, sx, sz] of [[0, d / 2, w + 0.2, 0.25], [0, -d / 2, w + 0.2, 0.25], [w / 2, 0, 0.25, d + 0.2], [-w / 2, 0, 0.25, d + 0.2]] as number[][])
    p.box("parapet", [sx, 0.7, sz], [cx + dx, top + 0.35, cz + dz], 0, 0.03);
  p.box("roofTop", [w - 0.4, 0.05, d - 0.4], [cx, top + 0.03, cz]);
  for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) { const x = cx + (rnd() - 0.5) * (w - 3), z = cz + (rnd() - 0.5) * (d - 3); p.box("ac", [1.4, 0.9, 1.0], [x, top + 0.5, z], 0, 0.04); p.disc("acDark", 0.36, [x, top + 0.96, z], [-Math.PI / 2, 0, 0]); p.cyl("acDark", 0.38, 0.38, 0.06, [x, top + 0.93, z], 14); }
  const tx = cx + w * 0.22, tz = cz - d * 0.2;
  p.cyl("tank", 0.9, 0.9, 1.7, [tx, top + 1.9, tz], 16); p.cone("roofTop", 0.95, 0.5, [tx, top + 3.0, tz], 16);
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) p.box("rail", [0.07, 1.1, 0.07], [tx + dx, top + 0.55, tz + dz]);
  p.box("parapet", [2.2, 1.7, 2.0], [cx - w * 0.28, top + 0.85, cz + d * 0.2], 0, 0.05); p.box("door", [0.7, 1.3, 0.05], [cx - w * 0.28, top + 0.7, cz + d * 0.2 + 1.03]);   // stair head
  p.tube("rail", [cx + w * 0.35, top, cz + d * 0.3], [cx + w * 0.35, top + 3.2, cz + d * 0.3], 0.03); p.box("rail", [0.7, 0.03, 0.03], [cx + w * 0.35, top + 3.0, cz + d * 0.3]);
  // drainpipes at the corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cyl("pipe", 0.05, 0.05, h, [cx + sx * (w / 2 + 0.1), cy, cz + sz * (d / 2 + 0.1)], 8);
}

function lampPost(p: Parts, x: number, z: number, faceX: number, faceZ: number, y = 0.15) {
  const a = Math.atan2(faceX, faceZ);
  p.cyl("pole", 0.11, 0.11, 0.35, [x, y + 0.18, z], 12); p.cyl("pole", 0.09, 0.055, 5.8, [x, y + 3.0, z], 12);
  const ex = x + Math.sin(a) * 1.5, ez = z + Math.cos(a) * 1.5;
  p.tube("pole", [x, y + 5.7, z], [x + Math.sin(a) * 0.6, y + 6.15, z + Math.cos(a) * 0.6], 0.05, 0.04, 8); p.tube("pole", [x + Math.sin(a) * 0.6, y + 6.15, z + Math.cos(a) * 0.6], [ex, y + 6.2, ez], 0.04, 0.035, 8);
  p.box("lampHead", [0.34, 0.1, 0.8], [ex, y + 6.16, ez], a, 0.04); p.box("lampGlass", [0.26, 0.03, 0.62], [ex, y + 6.09, ez], a);
}

function bench(p: Parts, x: number, z: number, ry: number, y = 0.15) {
  const R = (u: number, v: number): V3 => [x + u * Math.cos(ry) + v * Math.sin(ry), 0, z - u * Math.sin(ry) + v * Math.cos(ry)];
  for (const u of [-0.75, 0.75]) { const [px, , pz] = R(u, 0); p.box("metal", [0.06, 0.45, 0.5], [px, y + 0.22, pz], ry); p.box("metal", [0.06, 0.5, 0.06], [R(u, -0.24)[0], y + 0.7, R(u, -0.24)[2]], ry); }
  for (let i = 0; i < 4; i++) { const [px, , pz] = R(0, -0.18 + i * 0.12); p.box("wood", [1.7, 0.04, 0.09], [px, y + 0.46, pz], ry); }
  for (let i = 0; i < 3; i++) { const [px, , pz] = R(0, -0.25); p.box("wood", [1.7, 0.1, 0.03], [px, y + 0.62 + i * 0.13, pz], ry); }
}
function bin(p: Parts, x: number, z: number, mat = "binG", y = 0.15) {
  p.cyl(mat, 0.26, 0.3, 0.9, [x, y + 0.45, z], 14); p.cyl("metal", 0.31, 0.31, 0.05, [x, y + 0.92, z], 14); p.cyl("metal", 0.12, 0.12, 0.06, [x, y + 0.97, z], 8); p.cyl("metal", 0.3, 0.3, 0.03, [x, y + 0.04, z], 14);
  p.box("metal", [0.2, 0.04, 0.04], [x, y + 0.7, z + 0.29]);
}
function hydrant(p: Parts, x: number, z: number, y = 0.15) {
  p.cyl("hydrant", 0.13, 0.13, 0.62, [x, y + 0.31, z], 12); p.sphere("hydrant", 0.14, [x, y + 0.65, z], [1, 0.7, 1], 12); p.cyl("hydrant", 0.07, 0.07, 0.32, [x, y + 0.4, z], 8, 0, Math.PI / 2); p.cyl("metal", 0.1, 0.1, 0.06, [x, y + 0.04, z], 10);
}
function bollard(p: Parts, x: number, z: number, y = 0.15) { p.cyl("metal", 0.07, 0.07, 0.85, [x, y + 0.42, z], 10); p.sphere("metal", 0.07, [x, y + 0.86, z], [1, 0.7, 1], 10); p.cyl("signYellow", 0.072, 0.072, 0.1, [x, y + 0.7, z], 10); }
function postBox(p: Parts, x: number, z: number, y = 0.15) { p.cyl("signRed", 0.28, 0.28, 1.0, [x, y + 0.5, z], 14); p.sphere("signRed", 0.28, [x, y + 1.0, z], [1, 0.6, 1], 14); p.box("metal", [0.3, 0.06, 0.04], [x, y + 0.78, z + 0.27]); }
function busShelter(p: Parts, x: number, z: number, ry: number, y = 0.15) {
  const R = (u: number, v: number): V3 => [x + u * Math.cos(ry) + v * Math.sin(ry), 0, z - u * Math.sin(ry) + v * Math.cos(ry)];
  for (const u of [-1.6, 1.6]) { const [px, , pz] = R(u, 0.6); p.box("metal", [0.08, 2.5, 0.08], [px, y + 1.25, pz], ry); const [bx, , bz] = R(u, -0.6); p.box("metal", [0.08, 2.4, 0.08], [bx, y + 1.2, bz], ry); }
  const [rx, , rz] = R(0, 0); p.box("metal", [3.5, 0.1, 1.5], [rx, y + 2.55, rz], ry, 0.03);
  const [gx, , gz] = R(0, -0.6); p.box("glassB", [3.1, 1.9, 0.04], [gx, y + 1.4, gz], ry);
  for (const u of [-1.6, 1.6]) { const [sx, , sz] = R(u, 0); p.box("glassB", [0.04, 1.9, 1.1], [sx, y + 1.4, sz], ry); }
  const [bx, , bz] = R(0, -0.4); p.box("wood", [2.4, 0.05, 0.4], [bx, y + 0.5, bz], ry); p.box("metal", [0.06, 0.5, 0.35], [R(-1, -0.4)[0], y + 0.25, R(-1, -0.4)[2]], ry); p.box("metal", [0.06, 0.5, 0.35], [R(1, -0.4)[0], y + 0.25, R(1, -0.4)[2]], ry);
  const [px, , pz] = R(2.3, 0.6); p.cyl("pole", 0.04, 0.04, 3.0, [px, y + 1.5, pz], 8); p.box("signBlue", [0.5, 0.5, 0.04], [px, y + 3.0, pz], ry); p.disc("white", 0.14, [px, y + 3.0, pz], [0, ry, 0]);
}
function trafficSign(p: Parts, x: number, z: number, ry: number, kind: "blue" | "red" | "yellow", y = 0.15) {
  p.cyl("pole", 0.035, 0.035, 2.6, [x, y + 1.3, z], 8);
  const m = kind === "blue" ? "signBlue" : kind === "red" ? "signRed" : "signYellow";
  p.cyl(m, 0.3, 0.3, 0.03, [x, y + 2.5, z], 20, Math.PI / 2, 0, ry); p.cyl("signWhite", 0.2, 0.2, 0.034, [x, y + 2.5, z], 20, Math.PI / 2, 0, ry);
  p.box(m, [0.3, 0.08, 0.036], [x, y + 2.5, z], ry);
}
function manhole(p: Parts, x: number, z: number, y = 0.016) {
  p.cyl("manhole", 0.45, 0.45, 0.015, [x, y + 0.01, z], 24); p.torus("metal", 0.45, 0.02, [x, y + 0.02, z], [Math.PI / 2, 0, 0], 24);
  for (let i = -3; i <= 3; i++) p.box("manhole", [0.7, 0.012, 0.03], [x, y + 0.02, z + i * 0.1], 0);
}
function drain(p: Parts, x: number, z: number, alongX: boolean, y = 0.016) {
  p.box("manhole", [alongX ? 0.9 : 0.45, 0.02, alongX ? 0.45 : 0.9], [x, y + 0.01, z]);
  for (let i = -3; i <= 3; i++) p.box("stripGap", [alongX ? 0.03 : 0.4, 0.024, alongX ? 0.4 : 0.03], [x + (alongX ? i * 0.12 : 0), y + 0.012, z + (alongX ? 0 : i * 0.12)]);
}
function planter(p: Parts, x: number, z: number, seed: number, y = 0.15) {
  p.box("concrete", [1.3, 0.55, 0.6], [x, y + 0.27, z], 0, 0.04); p.box("soil", [1.15, 0.04, 0.45], [x, y + 0.55, z]);
  for (let i = 0; i < 5; i++) { p.blob(["leafA", "leafC", "leafE"][i % 3], 0.22, [x - 0.5 + i * 0.25, y + 0.72, z + (i % 2) * 0.08], 0.8, seed + i, 1); p.sphere(["flowerR", "flowerY", "flowerW", "flowerP"][(i + seed) % 4], 0.07, [x - 0.5 + i * 0.25, y + 0.9, z + (i % 2) * 0.08], [1, 1, 1], 6); }
}
function wornRoadTexture(seed: number): THREE.CanvasTexture {
  const rnd = rndFrom(seed), W = 1024, H = 128;
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    for (const yy of [H * 0.27, H * 0.73]) { const gr = g.createLinearGradient(0, yy - 14, 0, yy + 14); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(10,10,12,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, yy - 14, W, 28); }   // tyre tracks
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${40 + rnd() * 30},${40 + rnd() * 30},${44 + rnd() * 30},0.2)`; g.fillRect(rnd() * W, rnd() * H, 30 + rnd() * 80, 10 + rnd() * 30); }   // patches
    g.strokeStyle = "rgba(15,15,16,0.55)"; g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.3) * 18; y += (rnd() - 0.5) * 8; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 5; i++) { const x = rnd() * W, y = rnd() * H, gr = g.createRadialGradient(x, y, 0, x, y, 12 + rnd() * 10); gr.addColorStop(0, "rgba(8,8,10,0.4)"); gr.addColorStop(1, "rgba(8,8,10,0)"); g.fillStyle = gr; g.fillRect(x - 25, y - 25, 50, 50); }   // oil
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},0.06)`; g.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
  });
}

function pavingTexture(): THREE.CanvasTexture {
  const rnd = rndFrom(21);
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${0.025 + rnd() * 0.05})`; g.fillRect(i * 64, j * 64, 64, 64); }
    g.strokeStyle = "rgba(20,20,22,0.28)"; g.lineWidth = 2.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  });
}

export function buildRoadStatic(p: Parts, g: THREE.Group, c: RoadCtx) {
  roadMats(p);
  const rnd = rndFrom(97);
  // ---------- the three labelled buildings: full façades
  building(p, [-20, 9.15, -26], [16, 18, 14], rnd, ["+x", "+z"]);
  building(p, [20, 12.15, -20], [14, 24, 16], rnd, ["-x", "+z"]);
  building(p, [-20, 6.15, 20], [14, 12, 14], rnd, ["+x", "-z"]);
  // ---------- extra background blocks, kept clear of the sim
  const blocks: [number, number, number, number, number][] = [[-48, -14, 12, 15, 10], [-48, 22, 13, 11, 11], [-26, 46, 15, 13, 12], [10, 44, 14, 16, 10], [36, 36, 16, 14, 13], [44, -34, 14, 15, 14], [-44, -48, 15, 16, 9], [16, -50, 16, 18, 8]];
  for (const [x, z, w, h, d] of blocks) { building(p, [x, h / 2 + 0.15, z], [w, h, d], rnd, ["+x", "-x", "+z", "-z"].filter(() => rnd() < 0.5) as ("+x" | "-x" | "+z" | "-z")[]); p.box(["wallA", "wallB", "wallC", "wallD", "wallE"][Math.floor(rnd() * 5)], [w, h, d], [x, h / 2 + 0.15, z], 0, 0.1); }
  // ---------- kerb caps along every sidewalk edge, street trees with grates, lamp posts, benches, bins, bollards
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    p.box("kerb", [56, 0.05, 0.3], [sx * 32, 0.175, sz * 4.15]); p.box("kerb", [0.3, 0.05, 56], [sx * 4.15, 0.175, sz * 32]);
    for (const t of [14, 26, 38, 50]) {
      lampPost(p, sx * 5.1, sz * t, sx * 3.0, sz * t); lampPost(p, sx * t, sz * 5.1, sx * t, sz * 3.0);
    }
    for (const t of [20, 32, 44]) {
      for (const [x, z] of [[sx * 6.4, sz * t], [sx * t, sz * 6.4]] as [number, number][]) {
        tree(p, x, z, 0.15, 0.95, Math.abs(x * 3 + z * 5) | 0);
        p.box("metal", [0.9, 0.02, 0.9], [x, 0.16, z]); p.box("stripGap", [0.7, 0.03, 0.7], [x, 0.165, z]);
      }
    }
    bench(p, sx * 7.4, sz * 16, Math.PI / 2 * (sx > 0 ? 1 : -1)); bench(p, sx * 16, sz * 7.4, sz > 0 ? 0 : Math.PI);
    bin(p, sx * 7.4, sz * 18.4, sx * sz > 0 ? "binG" : "binBlue"); bin(p, sx * 18.4, sz * 7.4, sx * sz > 0 ? "binBlue" : "binG");
    for (let i = 0; i < 4; i++) bollard(p, sx * 4.8, sz * (9 + i * 1.3)), bollard(p, sx * (9 + i * 1.3), sz * 4.8);
    hydrant(p, sx * 5.2, sz * 22); postBox(p, sx * 22, sz * 5.4); planter(p, sx * 30, sz * 6.2, 3); planter(p, sx * 6.2, sz * 31, 5);
    trafficSign(p, sx * 5.0, sz * 11, 0, (sx + sz) % 2 === 0 ? "blue" : "red"); trafficSign(p, sx * 10.5, sz * 5.0, Math.PI / 2, (sx + sz) % 2 === 0 ? "red" : "yellow");
  }
  busShelter(p, 6.9, -24, -Math.PI / 2); busShelter(p, -6.9, 30, Math.PI / 2);
  // ---------- road: manholes, drains, white edge lines, stop lines, zebra gaps
  for (const [x, z] of [[-1.8, -12], [2.2, 15], [-14, 1.8], [18, -2.0], [-1.9, 30], [26, 2.1]] as [number, number][]) manhole(p, x, z);
  for (const t of [-14, 14, -28, 28, -42, 42]) for (const s of [-3.7, 3.7]) { drain(p, t, s, true); drain(p, s, t, false); }
  for (const s of [-1, 1]) for (const side of [-3.72, 3.72]) {
    p.box("white", [52, 0.012, 0.13], [s * 34, 0.026, side]); p.box("white", [0.13, 0.012, 52], [side, 0.026, s * 34]);
  }
  const AP: [string, V3, V3][] = [["E", [1, 0, 0], [0, 0, 1]], ["W", [-1, 0, 0], [0, 0, -1]], ["S", [0, 0, 1], [-1, 0, 0]], ["N", [0, 0, -1], [1, 0, 0]]];
  for (const [, dir, right] of AP) {
    const x = dir[0] * -8.2 + right[0] * 2, z = dir[2] * -8.2 + right[2] * 2;
    p.box("white", dir[0] ? [0.4, 0.012, 3.7] : [3.7, 0.012, 0.4], [x, 0.027, z]);
    for (let i = 0; i < 4; i++) {   // give-way chevrons of dashes beyond the stop line
      p.box("white", dir[0] ? [1.0, 0.012, 0.13] : [0.13, 0.012, 1.0], [dir[0] * (-12 - i * 4) + right[0] * 2, 0.026, dir[2] * (-12 - i * 4) + right[2] * 2], 0);
    }
  }
  for (const [, across, cc] of [["n", "ns", -6], ["s", "ns", 6], ["w", "ew", -6], ["e", "ew", 6]] as [string, string, number][]) {
    for (let i = 0; i < 9; i++) {   // dark gaps between the white zebra bars
      const o = -3.6 + i * 0.9 + 0.45;
      if (across === "ns") p.box("stripGap", [0.22, 0.004, 1.9], [o, 0.0362, cc]); else p.box("stripGap", [1.9, 0.004, 0.22], [cc, 0.0362, o]);
    }
  }
  // ---------- signal heads: replace the plain pole / housing with detailed ones (the lamps themselves are untouched)
  const lampBy = new Map<string, V3>();
  for (const [id, m] of c.meshes) { const mm = /^sig_([EWSN])_(red|amber|green)$/.exec(id); if (mm) { const v = m.position; if (mm[2] === "amber") lampBy.set(mm[1], [v.x, v.y, v.z]); } }
  for (const n of SIGNAL_NAMES) {
    const a = lampBy.get(n), ap = AP.find((q) => q[0] === n)!; if (!a) continue;
    const [bx, , bz] = [a[0] + ap[1][0] * 0.3, 0, a[2] + ap[1][2] * 0.3], dx = ap[1][0], dz = ap[1][2], ry = Math.atan2(-dx, -dz);
    p.cyl("pole", 0.14, 0.14, 0.5, [bx, 0.15 + 0.25, bz], 12); p.cyl("pole", 0.1, 0.07, 4.6, [bx, 2.5, bz], 12); p.box("pole", [0.3, 0.06, 0.3], [bx, 0.17, bz]);
    p.box("housing", [0.46, 1.46, 0.34], [bx - dx * 0.0, 4.9, bz - dz * 0.0], ry, 0.03);
    p.box("backplate", [0.7, 1.75, 0.04], [bx + dx * -0.18, 4.9, bz + dz * -0.18], ry); p.box("backEdge", [0.74, 1.79, 0.035], [bx + dx * -0.17, 4.9, bz + dz * -0.17], ry);
    for (let i = 0; i < 3; i++) {
      const y = 5.35 - 0.45 * i;
      p.box("hood", [0.4, 0.05, 0.48], [bx + dx * -0.46, y + 0.2, bz + dz * -0.46], ry); p.box("hood", [0.04, 0.4, 0.46], [bx + dx * -0.46 + dz * 0.2, y, bz + dz * -0.46 - dx * 0.2], ry); p.box("hood", [0.04, 0.4, 0.46], [bx + dx * -0.46 - dz * 0.2, y, bz + dz * -0.46 + dx * 0.2], ry);
    }
    p.box("housing", [0.28, 0.5, 0.2], [bx + dz * 0.2, 1.4, bz - dx * 0.2], ry, 0.02);   // controller cabinet
    p.box("signYellow", [0.12, 0.16, 0.05], [bx - dx * 0.12 + dz * 0.0, 1.5, bz - dz * 0.12], ry);   // push button plate
  }
  // ---------- road works (SE corner): trench, spoil, signs, drums
  p.box("soil", [3.2, 0.12, 1.0], [9.2, 0.2, 5.4], 0, 0.04); p.box("soil", [3.0, 0.4, 0.9], [8.6, 0.25, 9.5], 0.4, 0.2); p.blob("soil", 0.9, [10.8, 0.42, 9.4], 0.55, 4); p.blob("gravel", 0.7, [6.3, 0.35, 10.2], 0.5, 6);
  p.tube("metal", [11.2, 0.2, 7.0], [11.9, 0.9, 7.4], 0.03); p.box("wood", [0.04, 0.4, 0.04], [11.9, 0.85, 7.4]); p.box("metal", [0.2, 0.25, 0.02], [11.2, 0.2, 7.0]);   // shovel
  p.box("signYellow", [0.9, 0.9, 0.04], [5.0, 1.55, 10.9], Math.PI / 4); p.box("signWhite", [0.7, 0.7, 0.045], [5.0, 1.55, 10.9], Math.PI / 4); p.cyl("pole", 0.03, 0.03, 1.4, [5.0, 0.85, 10.9], 8);
  for (const [x, z] of [[7.5, 7.5]]) for (const s of [-1, 1]) { p.box("metal", [0.06, 0.8, 0.06], [x + s * 0.9 * Math.SQRT1_2, 0.55, z + s * 0.9 * Math.SQRT1_2], 0); for (let i = 0; i < 3; i++) p.box(i % 2 ? "hazWhite" : "hazRed", [2.2, 0.08, 0.045], [x, 0.84 - i * 0.0, z], Math.PI / 4); }
  // ---------- labelled trees, hedges, cones: extra foliage / bases (the labelled shapes stay)
  for (const [x, z, sd] of [[12, 12, 1], [-12, -11, 2]] as [number, number, number][]) {
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + sd; p.tube("bark", [x, 2.8, z], [x + Math.cos(a) * 1.5, 4.0 + (i % 2) * 0.5, z + Math.sin(a) * 1.5], 0.09, 0.04, 6); }
    const mats = ["leafA", "leafB", "leafC", "leafD", "leafE"];
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + sd; p.blob(mats[i % 5], 1.0 + (i % 3) * 0.2, [x + Math.cos(a) * 1.5, 4.4 + (i % 4) * 0.35, z + Math.sin(a) * 1.5], 0.82, sd * 20 + i); }
    p.blob("leafE", 1.0, [x, 6.1, z], 0.8, sd * 31); p.cyl("bark", 0.45, 0.3, 0.3, [x, 0.3, z], 10);
    bush(p, x + 2.2, z + 1.1, 0.0, 0.7, sd); bush(p, x - 1.9, z - 1.8, 0.0, 0.6, sd + 4);
  }
  for (const [x, y, z, sx, , sz] of [[13, 0.7, 5.6, 5, 1.1, 0.9], [5.2, 0.7, 8.75, 0.9, 1.1, 6.5], [-11.5, 0.75, -6, 8, 1.2, 0.9], [-6, 0.75, -11.5, 0.9, 1.2, 8], [11.5, 0.75, -6, 8, 1.2, 0.9], [-11.5, 0.75, 6, 8, 1.2, 0.9]] as number[][]) {
    const nx = Math.round(sx / 0.9) + 1, nz = Math.round(sz / 0.9) + 1;
    for (let i = 0; i < nx * nz; i++) { const u = nx > nz ? -sx / 2 + (i % nx) * (sx / (nx - 1)) : 0, v = nz >= nx ? -sz / 2 + (i % nz) * (sz / (nz - 1)) : 0; p.blob(["leafA", "leafB", "leafD", "leafC"][i % 4], 0.52, [x + u, y + 0.66, z + v], 0.7, i * 3 + 1, 1); }
  }
  for (let i = 0; i < 6; i++) { const [x, z] = [[4.6, 4.6], [6, 4.5], [7.5, 4.5], [9, 4.5], [10.5, 4.5], [12, 4.5]][i]; p.box("coneBase", [0.5, 0.04, 0.5], [x, 0.17, z], 0, 0.01); p.cyl("coneStripe", 0.145, 0.115, 0.1, [x, 0.55, z], 14); p.cyl("coneStripe", 0.12, 0.092, 0.08, [x, 0.7, z], 14); }
  // ---------- lawns: grass tufts, flower beds
  const tr = rndFrom(55);
  grassTufts(p, tr, 900, (r) => [14 + r() * 8 + (r() < 0.5 ? 4 : 0) - 4 + 4, 10 + r() * 16] as [number, number], 0.19);
  grassTufts(p, tr, 800, (r) => [-32 + r() * 16, -22 + r() * 16] as [number, number], 0.19);
  grassTufts(p, tr, 1100, (r) => { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220; return Math.abs(x) < 62 && Math.abs(z) < 62 ? null : [x, z]; }, 0.0);
  for (let i = 0; i < 40; i++) { const x = 11 + tr() * 14, z = 10 + tr() * 16; p.cyl("grass", 0.008, 0.008, 0.2, [x, 0.3, z], 4); p.sphere(["flowerR", "flowerY", "flowerW", "flowerP"][i % 4], 0.045, [x, 0.42, z], [1, 1, 1], 6); }
  // ---------- horizon: hills, tree line and far blocks (pale, as if hazy) so the world does not end at the ground edge
  const far = rndFrom(5);
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * Math.PI * 2 + far() * 0.1, r = 104 + far() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r;
    p.sphere(i % 2 ? "hill1" : "hill2", 16 + far() * 14, [x, -2 + far() * 2, z], [1.9, 0.5 + far() * 0.2, 1.0], 14, [0, -a, 0]);
  }
  for (let i = 0; i < 90; i++) { const a = far() * Math.PI * 2, r = 96 + far() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 5 + far() * 6; p.cyl("bark", 0.4, 0.3, h * 0.5, [x, h * 0.25, z], 6); p.blob("farTree", h * 0.38, [x, h * 0.62, z], 1.1, i, 1); }
  for (let i = 0; i < 24; i++) { const a = far() * Math.PI * 2, r = 88 + far() * 16, w = 8 + far() * 12, h = 12 + far() * 40; const x = Math.cos(a) * r, z = Math.sin(a) * r; p.box(i % 3 ? "farBld" : "farBld2", [w, h, w * 0.9], [x, h / 2, z], -a, 0.1); if (i % 3 === 0) for (let k = 0; k < Math.floor(h / 4); k++) p.box("farGlass", [w * 0.8, 0.9, w * 0.9 + 0.1], [x, 3 + k * 4, z], -a); }
  // ---------- road wear (sparse decals over the road, low alpha) and subtle patches on the unlabelled ground apron
  const pave = pavingTexture(); let q = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addPlane(g, `look_paving_${q++}`, [56, 56], [sx * 32, 0.1515, sz * 32], pave.clone(), [28, 28], { transparent: true, offset: 1 });
  addPlane(g, "look_wear_ew", [120, 8], [0, 0.0185, 0], wornRoadTexture(3), [1, 1], { transparent: true, offset: 1 });
  addPlane(g, "look_wear_ns", [120, 8], [0, 0.0187, 0], wornRoadTexture(4), [1, 1], { transparent: true, offset: 1, ry: Math.PI / 2 });
}

// ---------------------------------------------------------------- agents (cars, pedestrians, workers)
interface CarKit { body: THREE.BufferGeometry; detail: Map<string, THREE.BufferGeometry>; mats: Map<string, THREE.Material> }
let carKit: CarKit | null = null;
function theCarKit(): CarKit {
  if (carKit) return carKit;
  const { body, warp } = carBodyGeometry(); const d = carDetail(warp);
  carKit = { body, detail: d.geometries(), mats: d.mats }; return carKit;
}
const lathe = (pts: [number, number][], seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
let pedBody: THREE.BufferGeometry | null = null;
const coat = () => pedBody ?? (pedBody = (() => { const g = lathe([[0.001, -0.6], [0.26, -0.6], [0.285, -0.55], [0.25, -0.2], [0.2, 0.08], [0.215, 0.26], [0.265, 0.44], [0.27, 0.53], [0.22, 0.59], [0.1, 0.6], [0.001, 0.6]], 18); g.computeVertexNormals(); return g; })());
const pedMats = new Map<string, THREE.Material>();
const pm = (key: string, color: string, rough = 0.85, metal = 0) => { if (!pedMats.has(key)) pedMats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })); return pedMats.get(key)!; };
const HAIR = ["#1d1511", "#3a2a1c", "#6a4a2a", "#a07a42", "#8f8f8f", "#101010"];
const TROUSER = ["#25303f", "#33302b", "#1b1d22", "#3f3a2f"];

function addMesh(parent: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material, p: V3, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
  const m = new THREE.Mesh(g, mat); m.position.set(...p); m.rotation.set(...rot); m.scale.set(...s); m.userData.svDecor = true; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const cyl = (r0: number, r1: number, h: number, seg = 10) => new THREE.CylinderGeometry(r1, r0, h, seg);
const sph = (r: number, seg = 12) => new THREE.SphereGeometry(r, seg, 8);

function dressPed(body: THREE.Mesh, seed: number, orient: number) {
  const grp = new THREE.Group(); grp.name = "svLookPed"; grp.userData.svDecor = true; grp.userData.svAgentLook = true; grp.rotation.y = orient; body.add(grp);
  const sleeve = body.material as THREE.Material, trouser = pm(`tr${seed % 4}`, TROUSER[seed % 4]), shoe = pm("shoe", "#171717", 0.7), skin = pm("skinHand", "#b07a58", 0.7);
  const arm = (s: number, swing: number) => {
    addMesh(grp, cyl(0.07, 0.06, 0.55), sleeve, [s * 0.31, 0.2, swing * 0.12], [swing * 0.25, 0, s * 0.06]);
    addMesh(grp, sph(0.065), skin, [s * 0.33, -0.1, swing * 0.2]);
  };
  arm(1, 1); arm(-1, -1);
  for (const s of [-1, 1]) {
    addMesh(grp, cyl(0.085, 0.075, 0.22), trouser, [s * 0.11, -0.7, 0]);
    addMesh(grp, new THREE.BoxGeometry(0.12, 0.07, 0.26), shoe, [s * 0.11, -0.8, 0.05]);
  }
  addMesh(grp, cyl(0.06, 0.06, 0.08), skin, [0, 0.64, 0]);   // neck
  // bag on some
  if (seed % 3 === 0) { addMesh(grp, new THREE.BoxGeometry(0.34, 0.42, 0.14), pm(`bag${seed % 2}`, seed % 2 ? "#2d4a6a" : "#4b3a2c", 0.8), [0, 0.2, -0.28]); }
  // head details live on the head mesh (a child of the body for pedestrians)
  const head = body.children.find((c) => (c as THREE.Mesh).isMesh && !c.userData.svAgentLook && (c as THREE.Mesh).geometry.type === "SphereGeometry") as THREE.Mesh | undefined;
  if (head) {
    const hg = new THREE.Group(); hg.userData.svDecor = true; hg.userData.svAgentLook = true; hg.rotation.y = orient; head.add(hg);
    const hair = pm(`hair${seed % 6}`, HAIR[seed % 6], 0.9);
    addMesh(hg, new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, [0, 0.015, -0.01], [0, 0, 0], [1, 1, 1.02]);
    if (seed % 2) addMesh(hg, sph(0.1), hair, [0, -0.05, -0.12], [0, 0, 0], [1.2, 1.3, 0.8]);   // hair behind
    for (const s of [-1, 1]) { addMesh(hg, sph(0.022, 6), pm("eye", "#1a1a1a", 0.4), [s * 0.065, 0.02, 0.15]); addMesh(hg, sph(0.03, 6), skin, [s * 0.17, 0, 0]); }
    addMesh(hg, sph(0.03, 6), skin, [0, -0.02, 0.17]);
  }
}
function dressWorker(m: THREE.Mesh, role: "torso" | "legs" | "head", seed: number) {
  const grp = new THREE.Group(); grp.userData.svDecor = true; grp.userData.svAgentLook = true; m.add(grp);
  if (role === "torso") {
    const silver = pm("silver", "#cfd2d4", 0.3, 0.6), skin = pm("skinHand", "#b07a58", 0.7);
    for (const y of [-0.1, 0.15]) addMesh(grp, cyl(0.305, 0.3, 0.05, 14), silver, [0, y, 0]);
    addMesh(grp, cyl(0.045, 0.045, 0.2), silver, [0.1, 0.08, 0], [0, 0, 0]);
    for (const s of [-1, 1]) { addMesh(grp, cyl(0.075, 0.065, 0.55), m.material as THREE.Material, [s * 0.36, 0.0, 0], [0, 0, s * 0.1]); addMesh(grp, sph(0.07), skin, [s * 0.39, -0.32, 0]); addMesh(grp, cyl(0.078, 0.078, 0.04), silver, [s * 0.37, -0.1, 0], [0, 0, s * 0.1]); }
  } else if (role === "legs") {
    const boot = pm("boot", "#2a2118", 0.8), belt = pm("belt", "#151515");
    for (const s of [-1, 1]) addMesh(grp, new THREE.BoxGeometry(0.17, 0.12, 0.3), boot, [s * 0.11, -0.46, 0.05]);
    addMesh(grp, cyl(0.225, 0.225, 0.05, 12), belt, [0, 0.4, 0]);
    addMesh(grp, new THREE.BoxGeometry(0.02, 0.8, 0.02), pm("seam", "#0d1020"), [0, 0, 0.22]);
  } else {
    const hat = pm(`hat${seed % 2}`, seed % 2 ? "#e8e8e0" : "#f0c418", 0.4);
    addMesh(grp, new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hat, [0, 0.03, 0]);
    addMesh(grp, cyl(0.24, 0.2, 0.025, 14), hat, [0, 0.04, 0.03]);
    addMesh(grp, new THREE.BoxGeometry(0.04, 0.03, 0.34), hat, [0, 0.21, 0]);
  }
}

function hash(id: string) { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }

export function dressAgent(m: THREE.Mesh) {
  const sv = m.userData.sv as { cls?: string; id?: string } | undefined; if (!sv || m.userData.svLookDressed) return;
  const seed = hash(sv.id ?? "x");
  if (sv.cls === "car") {
    const k = theCarKit(); m.userData.svOrigGeo = m.geometry; m.geometry = k.body;
    const mats = new Map(k.mats); attachDetail(m, k.detail, mats, "svLookCar");
  } else if (sv.cls === "pedestrian") {
    m.userData.svOrigGeo = m.geometry; m.geometry = coat();
    const n = /^ped(\d)$/.exec(sv.id ?? ""); dressPed(m, seed, n ? (Number(n[1]) < 2 ? Math.PI / 2 : 0) : (seed % 4) * (Math.PI / 2));
  } else if (sv.cls === "worker") dressWorker(m, "torso", seed);
  else if (sv.cls === "clothing" && /^worker\d_legs$/.test(sv.id ?? "")) dressWorker(m, "legs", seed);
  else if (sv.cls === "skin" && /^worker\d_head$/.test(sv.id ?? "")) dressWorker(m, "head", seed);
  else return;
  m.userData.svLookDressed = true;
}
export function undressAgent(m: THREE.Mesh) {
  if (!m.userData.svLookDressed) return;
  for (const c of [...m.children]) if (c.userData.svAgentLook) m.remove(c);
  const head = m.children.find((c) => (c as THREE.Mesh).isMesh && c.children.some((q) => q.userData.svAgentLook)) as THREE.Mesh | undefined;
  if (head) for (const c of [...head.children]) if (c.userData.svAgentLook) head.remove(c);
  if (m.userData.svOrigGeo) { m.geometry = m.userData.svOrigGeo; delete m.userData.svOrigGeo; }
  delete m.userData.svLookDressed;
}
const AGENTS = new Set(["car", "pedestrian", "worker", "clothing", "skin"]);
/** dresses (on) or restores (off) every agent now in the scene; new ones are dressed by `dressNew` while the look is on */
export function setAgentLook(root: THREE.Object3D, on: boolean) {
  root.userData.svLookOn = on;
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const cls = (m.userData.sv as { cls?: string } | undefined)?.cls; if (!cls || !AGENTS.has(cls)) return; if (on) dressAgent(m); else undressAgent(m); });
}
export function dressNew(root: THREE.Object3D, m: THREE.Mesh) { if (root.userData.svLookOn === true) dressAgent(m); }

/** hides the sim's plain sky plane, signal poles and housings while the look is on (they are unlabelled); returns them for restoring */
export function hideReplaced(root: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || m.userData.sv && (m.userData.sv as { cls?: string }).cls !== "sky") return;
    const t = m.geometry.type, pr = (m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> }).parameters ?? {};
    const sky = (m.userData.sv as { cls?: string } | undefined)?.cls === "sky";
    const pole = t === "CylinderGeometry" && pr.radiusTop === 0.08 && pr.height === 4.4, housing = t === "BoxGeometry" && pr.width === 0.5 && pr.height === 1.4 && pr.depth === 0.5;
    if ((sky || pole || housing) && m.visible) { m.visible = false; out.push(m); }
  });
  return out;
}
