// Close-up on the real traffic scene (no WebGL): targets, unobstructed framing, magnification, readout and ΔE00.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { exportSnapshot, initPhysics, TrafficSim } from "../../../adapters/threejs";
import {
  aimCloseUp, closeUpTargets, faceAt, faceLabel, frameTarget, pairType, sameDirection, targetMeshes, visiblePoint,
  type LampInfo,
} from "./closeup";
import { readCloseUp } from "./closeupRead";
import { ciede2000, deltaE8 } from "./deltaE";
import { meshBox } from "./view/geometry";
import { layoutTiles, DEFAULT_VIEW } from "./view/layout";

async function traffic(steps: number) {
  await initPhysics();
  const sim = new TrafficSim({ seed: 1, scenario: "collision", env: "day" });
  for (let i = 0; i < steps; i++) sim.tick();
  sim.scene.updateMatrixWorld(true);
  return sim;
}
const VIEW = { x: 0, y: 0, w: 529, h: 832 };

describe("lamp close-up", () => {
  it("ΔE00 matches the core (screen-pixel and Sharma reference values)", () => {
    expect(deltaE8([114, 101, 29], [78, 68, 7])).toBeCloseTo(11.7437, 1);
    expect(deltaE8([255, 0, 63], [0, 255, 232])).toBeCloseTo(79.2177, 1);
    expect(deltaE8([139, 92, 85], [102, 90, 79])).toBeCloseTo(14.4969, 1);
    expect(ciede2000([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4);
  });

  it("offers every signal head, vehicle lamp cluster and hazard lamp, and only safety lamps", async () => {
    const sim = await traffic(384);
    const targets = closeUpTargets(sim.scene);
    const by = (id: string) => targets.find((t) => t.id === id)!;
    for (const a of ["E", "W", "S", "N"]) expect(by(`sig_${a}`).ids).toHaveLength(3);
    const rear = targets.find((t) => t.kind === "vehicle" && t.id.endsWith(":rear"))!;
    const car = rear.id.split(":")[0];
    expect(rear.ids.sort()).toEqual([`${car}_brake`, `${car}_ind_r`]);
    expect(by(`${car}:front`).ids).toEqual([`${car}_ind`]);
    expect(by("hazard_beacon").kind).toBe("warning");
    expect(targets.flatMap((t) => t.ids).some((i) => /hedge|bld|road|cone/.test(i))).toBe(false);
    sim.physics?.free();
  });

  it("frames every lamp of each signal head unobstructed and magnified, without touching the scene camera", async () => {
    const sim = await traffic(384);
    const before = sim.camera.matrixWorld.toArray();
    for (const t of closeUpTargets(sim.scene).filter((x) => x.kind === "signal")) {
      const meshes = targetMeshes(sim.scene, t), cam = new THREE.PerspectiveCamera();
      cam.aspect = VIEW.w / VIEW.h;
      aimCloseUp(cam, meshes, frameTarget(sim.scene, meshes, cam.aspect), VIEW.w, VIEW.h);
      for (const m of meshes) {
        expect(visiblePoint(sim.scene, m, cam), `${t.id} ${m.userData.sv.id}`).not.toBeNull();
        const box = meshBox(m, cam, VIEW)!;
        expect(box.w * box.h).toBeGreaterThan(600);
        expect(box.y).toBeGreaterThan(VIEW.h * 0.12);          // below the pane labels
        expect(box.y + box.h).toBeLessThan(VIEW.h * 0.5);      // wholly above the readout card
      }
    }
    expect(sim.camera.matrixWorld.toArray()).toEqual(before);
    sim.physics?.free();
  });

  it("frames the same way whatever hidden cues a solve attached to the lamps", async () => {
    const sim = await traffic(402);
    const t = closeUpTargets(sim.scene).find((x) => x.id === "sig_N")!;
    const view = () => {
      const meshes = targetMeshes(sim.scene, t), cam = new THREE.PerspectiveCamera();
      cam.aspect = VIEW.w / VIEW.h;
      aimCloseUp(cam, meshes, frameTarget(sim.scene, meshes, cam.aspect), VIEW.w, VIEW.h);
      return cam.matrixWorld.toArray();
    };
    const clean = view();
    // what applyOverrides adds: a label sprite above the lamp and an enlarged outline, both hidden by default
    const lamp = targetMeshes(sim.scene, t)[0];
    const label = new THREE.Sprite();
    label.position.set(0, 0.52, 0);
    label.scale.set(1.6, 0.4, 1);
    const outline = new THREE.Mesh(lamp.geometry);
    outline.scale.setScalar(1.06);
    for (const c of [label, outline]) { c.userData.svCue = true; c.visible = false; lamp.add(c); }
    sim.scene.updateMatrixWorld(true);
    expect(view()).toEqual(clean);
    sim.physics?.free();
  });

  it("reads B and C at the same point of each lamp and reports what the correction changed", async () => {
    const sim = await traffic(384);
    const snap = exportSnapshot(sim.scene, sim.camera, { frame: 0, t: sim.time, observerId: "t0", budgetMs: 500 });
    const t = closeUpTargets(sim.scene).find((x) => x.id === "sig_S")!;
    const meshes = targetMeshes(sim.scene, t), cam = new THREE.PerspectiveCamera();
    const tiles = layoutTiles(DEFAULT_VIEW, 1600, 832);
    cam.aspect = tiles[1].view.w / tiles[1].view.h;
    aimCloseUp(cam, meshes, frameTarget(sim.scene, meshes, cam.aspect), tiles[1].view.w, 832);
    const one = snap.objects!.find((o) => o.id === t.ids[0])!;
    const ov = { frame: 0, palette_overrides: [{ id: one.id, albedo: [0.9, 0.9, 0.9] as [number, number, number] }] };
    const asked: number[] = [];
    const r = readCloseUp(sim.scene, t, meshes, cam, tiles, (x) => {
      asked.push(x);
      return x > tiles[2].view.x ? [90, 60, 0] : [114, 101, 29];
    }, snap.objects!, ov);
    expect(r.lamps.map((l) => l.B)).toEqual(Array(3).fill([114, 101, 29]));
    expect(r.lamps.map((l) => l.C)).toEqual(Array(3).fill([90, 60, 0]));
    expect(r.lamps.every((l) => Math.abs(l.at.C![0] - l.at.B![0] - (tiles[2].view.x - tiles[1].view.x)) <= 1)).toBe(true);
    expect(r.lamps.filter((l) => l.corrected).map((l) => l.id)).toEqual([one.id]);
    expect(r.pairs).toHaveLength(3);
    expect(Math.min(...asked)).toBeGreaterThanOrEqual(tiles[1].view.x); // never samples view A
    sim.physics?.free();
  });

  it("compares two lamps only on the same face direction, read on that face, and says which one was modelled", async () => {
    const sim = await traffic(150);
    const snap = exportSnapshot(sim.scene, sim.camera, { frame: 0, t: sim.time, observerId: "t0", budgetMs: 500 });
    const tiles = layoutTiles(DEFAULT_VIEW, 1600, 832);
    let checked = 0, mixed = 0;
    for (const t of closeUpTargets(sim.scene).filter((x) => x.kind === "signal")) {
      const meshes = targetMeshes(sim.scene, t), cam = new THREE.PerspectiveCamera();
      cam.aspect = tiles[1].view.w / tiles[1].view.h;
      aimCloseUp(cam, meshes, frameTarget(sim.scene, meshes, cam.aspect), tiles[1].view.w, 832);
      const r = readCloseUp(sim.scene, t, meshes, cam, tiles, () => [1, 2, 3], snap.objects!, null);
      mixed += new Set(r.lamps.map((l) => l.face)).size > 1 ? 1 : 0;
      for (const p of r.pairs) {
        expect(p.faces.length).toBeGreaterThan(0);
        for (const f of p.faces) {
          for (const [id, s] of [[p.a, f.a], [p.b, f.b]] as const) {
            // cast through the reported view-B pixel: it must land on this lamp, on the reported face
            const [x, y] = s.at.B!, v = tiles[1].view;
            const through = new THREE.Vector3(((x - v.x) / v.w) * 2 - 1, 1 - ((y - v.y) / v.h) * 2, 0.5).unproject(cam);
            const mesh = meshes.find((m) => m.userData.sv.id === id)!;
            expect(faceLabel(faceAt(sim.scene, mesh, through, cam)!), `${t.id} ${id}`).toBe(f.face);
            checked++;
          }
          const n = new THREE.Vector3(...(f.normal as [number, number, number]));
          const modelled = [p.a, p.b].map((id) => new THREE.Vector3(...(snap.objects!.find((o) => o.id === id)!.normal as [number, number, number])));
          expect(f.model === "both").toBe(modelled.every((m) => sameDirection(n, m)));
        }
        const flags = p.faces.map((f) => f.model === "both");
        expect(flags.indexOf(true)).toBeLessThanOrEqual(0); // the modelled face, when shown, comes first
      }
    }
    expect(checked).toBeGreaterThan(40);
    expect(mixed).toBeGreaterThan(0); // the premise: the per-lamp sample points DO fall on different faces somewhere
    sim.physics?.free();
  });

  it("reports a pair as unavailable instead of comparing different faces, and never matches a curved surface", () => {
    const lamp = (id: string, geo: THREE.BufferGeometry, x: number, turn: number) => {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
      m.position.set(x, 0, 0);
      m.rotation.set(turn, turn, 0);
      m.userData.sv = { id, cls: "light", tags: ["signal"] };
      return m;
    };
    const tiles = layoutTiles(DEFAULT_VIEW, 1600, 832), cam = new THREE.PerspectiveCamera(30, tiles[1].view.w / 832);
    cam.position.set(0, 0, 8);
    cam.updateMatrixWorld(true);
    for (const other of [lamp("b", new THREE.BoxGeometry(0.3, 0.3, 0.3), 0.4, 0.6), lamp("b", new THREE.SphereGeometry(0.2), 0.4, 0)]) {
      const scene = new THREE.Scene(), a = lamp("a", new THREE.BoxGeometry(0.3, 0.3, 0.3), -0.4, 0);
      scene.add(a, other);
      scene.updateMatrixWorld(true);
      const meshes = [a, other] as unknown as Parameters<typeof readCloseUp>[2];
      const r = readCloseUp(scene, { id: "t", label: "t", kind: "signal", ids: ["a", "b"] }, meshes, cam, tiles,
        () => [9, 9, 9], [], null);
      expect(r.lamps.every((l) => l.B !== null)).toBe(true); // both are on screen
      expect(r.pairs).toEqual([expect.objectContaining({ a: "a", b: "b", faces: [] })]);
    }
  });

  it("names which lamp pairs carry information", () => {
    const l = (lit: boolean, emission: number[]) => ({ lit, emission }) as LampInfo;
    expect(pairType(l(true, [1, 0, 0]), l(false, [0, 0, 0]))).toBe("on vs off");
    expect(pairType(l(true, [1, 0, 0]), l(true, [0, 1, 0]))).toBe("different lights");
    expect(pairType(l(true, [1, 0, 0]), l(true, [1, 0, 0]))).toBe("same light (not a target)");
    expect(pairType(l(false, [0, 0, 0]), l(false, [0, 0, 0]))).toBe("both off (not a target)");
  });
});
