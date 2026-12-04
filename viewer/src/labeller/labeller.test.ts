// The model is mocked throughout; no weights are loaded.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { ROLES } from "../explore/context";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import { CLASSES, classScores, decide, PROMPTS } from "./classes";
import type { Classifier } from "./classifier";
import { BATCH, labelScene } from "./CropLabeller";
import { createCropRenderer, CROP_SIZE, flipRows, frameBox, isolate, worldBox, type CropSource } from "./CropRenderer";
import { CAVEAT, parseTruth, score, toCSV } from "./evaluate";
import { classFromName } from "./names";

const SPEC_CLASSES = ["traffic signal", "lamp", "sign", "door", "button", "wire", "pipe", "gauge", "screen",
  "vehicle", "person", "food", "furniture", "wall", "floor", "plant", "unknown"];

const box = (name: string, size: [number, number, number], at: [number, number, number] = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial()) as SVMesh;
  m.name = name;
  m.position.set(...at);
  return m;
};

function sceneOf(meshes: SVMesh[], add?: (model: THREE.Group) => void): UploadedScene {
  const root = new THREE.Scene(), model = new THREE.Group();
  root.add(model);
  for (const m of meshes) if (!m.parent) model.add(m);
  add?.(model);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(10, 5, 10);
  return { root, camera, meshes: new Map(meshes.map((m) => [m.name, m])) } as unknown as UploadedScene;
}

function mocks(answer: (name: string) => [string, number]) {
  const rendered: string[] = [], batches: number[] = [];
  let queue: string[] = [];
  const crops: CropSource = {
    render(m) { rendered.push(m.name); queue.push(m.name); return { width: 1, height: 1, data: new Uint8ClampedArray(4) }; },
    dispose() {},
  };
  const classifier: Classifier = {
    async classify(list) {
      batches.push(list.length);
      return queue.splice(0, list.length).map((n) => [{ class: answer(n)[0], score: answer(n)[1] }]);
    },
    dispose() {},
  };
  return { crops, classifier, rendered, batches };
}

describe("prompts.json", () => {
  it("has exactly the generic classes, 3-5 distinct phrases each, and a known role for each", () => {
    expect([...CLASSES].sort()).toEqual([...SPEC_CLASSES].sort());
    for (const c of CLASSES) {
      expect(PROMPTS.classes[c].length).toBeGreaterThanOrEqual(3);
      expect(PROMPTS.classes[c].length).toBeLessThanOrEqual(5);
      expect(ROLES).toContain(PROMPTS.roles[c]);
    }
    expect(Object.keys(PROMPTS.roles).sort()).toEqual([...CLASSES].sort());
    const all = Object.values(PROMPTS.classes).flat();
    expect(new Set(all).size).toBe(all.length);
    expect(PROMPTS.model).toBe("Xenova/clip-vit-base-patch32");
    expect(PROMPTS.min_confidence).toBeGreaterThan(1 / CLASSES.length);
    expect(PROMPTS.min_confidence).toBeLessThan(1);
  });

  it("pools phrase scores into class probabilities regardless of phrase count", () => {
    const flat = Object.values(PROMPTS.classes).flat();
    const even = classScores(flat.map((label) => ({ label, score: 1 / flat.length })));
    for (const s of even) expect(s.score).toBeCloseTo(1 / CLASSES.length);
    const doors = classScores(flat.map((label) => ({ label, score: PROMPTS.classes.door.includes(label) ? 0.2 : 0.001 })));
    expect(doors[0].class).toBe("door");
    expect(doors.reduce((a, s) => a + s.score, 0)).toBeCloseTo(1);
    expect(() => classScores([])).toThrow(/no score/);
  });
});

describe("confidence rule", () => {
  it("answers unknown below the threshold or with no result", () => {
    const t = PROMPTS.min_confidence;
    expect(decide([{ class: "door", score: t }])).toBe("door");
    expect(decide([{ class: "door", score: t - 1e-6 }])).toBe("unknown");
    expect(decide([])).toBe("unknown");
  });
});

describe("crop framing", () => {
  const viewers = [new THREE.Vector3(30, 10, 30), new THREE.Vector3(-30, -10, -30)];
  it("keeps every corner in view for cubes, flat panels and long thin boxes", () => {
    for (const size of [[1, 1, 1], [4, 3, 0.02], [0.02, 3, 4], [20, 0.05, 0.05], [8, 0.01, 8]] as const) {
      const b = worldBox(box("m", [...size], [5, -2, 3]));
      for (const viewer of viewers) {
        const cam = frameBox(b, viewer);
        let reach = 0;
        for (let i = 0; i < 8; i++) {
          const p = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam);
          expect(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))).toBeLessThanOrEqual(1);
          reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
        }
        expect(reach).toBeGreaterThan(0.5); // fills the frame
        const c = b.getCenter(new THREE.Vector3()).project(cam);
        expect(Math.hypot(c.x, c.y)).toBeLessThan(1e-6);
        expect(cam.aspect).toBe(1);
        expect(cam.position.y).toBeGreaterThan(b.getCenter(new THREE.Vector3()).y);
      }
    }
  });

  it("faces a thin panel from the viewer's side", () => {
    const b = worldBox(box("panel", [0.02, 3, 4]));
    for (const x of [30, -30]) {
      const dir = frameBox(b, new THREE.Vector3(x, 0, 0)).position.clone().normalize();
      expect(dir.x * Math.sign(x)).toBeGreaterThan(0.8);
    }
  });

  it("renders the mesh alone at its world pose, without touching the source scene", () => {
    const a = box("a", [1, 1, 1], [2, 0, 0]), b = box("b", [1, 1, 1]);
    const s = sceneOf([a, b]);
    const alone = isolate(a, frameBox(worldBox(a), viewers[0]));
    const drawn = alone.children.filter((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh[];
    expect(drawn).toHaveLength(1);
    expect(drawn[0].geometry).toBe(a.geometry);
    expect(new THREE.Vector3().setFromMatrixPosition(drawn[0].matrix).x).toBe(2);
    expect(a.parent).toBe(s.root.children[0]);
    expect(b.visible).toBe(true);
  });

  it("draws into a 224x224 offscreen target and restores the previous one", () => {
    const targets: unknown[] = [], reads: number[][] = [];
    const gl = {
      getRenderTarget: () => null, setRenderTarget: (t: unknown) => targets.push(t), clear() {}, render() {},
      readRenderTargetPixels: (_t: unknown, ...a: unknown[]) => reads.push(a.slice(0, 4) as number[]),
    } as unknown as THREE.WebGLRenderer;
    const crop = createCropRenderer(gl).render(box("a", [1, 1, 1]), viewers[0]);
    expect([crop.width, crop.height, crop.data.length]).toEqual([224, 224, 224 * 224 * 4]);
    expect(reads).toEqual([[0, 0, CROP_SIZE, CROP_SIZE]]);
    expect((targets[0] as THREE.WebGLRenderTarget).width).toBe(CROP_SIZE);
    expect(targets[1]).toBeNull();
    expect([...flipRows(new Uint8Array([1, 1, 1, 1, 2, 2, 2, 2]), 1, 2)]).toEqual([2, 2, 2, 2, 1, 1, 1, 1]);
  });
});

describe("name tier", () => {
  it("matches vocabulary words and ignores junk names", () => {
    expect(classFromName("TrafficLight_01")).toBe("traffic signal");
    expect(classFromName("floor_lamps")).toBe("lamp");
    expect(classFromName("stop-sign")).toBe("sign");
    for (const junk of ["mesh_001", "Object.003", "Cube", "node~2", "carpet", "x7f3a"]) expect(classFromName(junk)).toBeNull();
  });

  it("uses a matching name without classifying, CLIP otherwise, and records the source", async () => {
    const m = mocks(() => ["vehicle", 0.9]);
    const out = await labelScene(sceneOf([box("front_door", [1, 2, 0.1]), box("mesh_001", [1, 1, 1], [3, 0, 0])]), m);
    expect(m.rendered).toEqual(["mesh_001"]);
    expect(out.map((p) => [p.class, p.source, p.role])).toEqual([["door", "name", "interactive"], ["vehicle", "clip", "agent"]]);
  });

  it("turns a low score into unknown and keeps the top classes for review", async () => {
    const [p] = await labelScene(sceneOf([box("mesh_001", [1, 1, 1])]), mocks(() => ["vehicle", 0.1]));
    expect([p.class, p.role, p.source, p.confidence]).toEqual(["unknown", "neutral", "clip", 0.1]);
    expect(p.top).toEqual([{ class: "vehicle", score: 0.1 }]);
  });

  it("takes state from the emissive colour only", async () => {
    const lit = box("lamp_a", [1, 1, 1]);
    lit.material.emissive.setRGB(1, 0, 0);
    const wall = box("wall_a", [1, 1, 1]);
    wall.material.emissive.setRGB(1, 0, 0);
    const out = await labelScene(sceneOf([lit, wall, box("lamp_b", [1, 1, 1])]), mocks(() => ["unknown", 0]));
    expect(out.map((p) => p.state)).toEqual(["red", "default", "off"]);
  });

  it("classifies in batches", async () => {
    const m = mocks(() => ["food", 0.9]);
    const out = await labelScene(sceneOf(Array.from({ length: BATCH + 3 }, (_, i) => box(`n${i}`, [1, 1, 1], [i, 0, 0]))), m);
    expect(m.batches).toEqual([BATCH, 3]);
    expect(out).toHaveLength(BATCH + 3);
  });

  it("gives small meshes no crop: parent name, else sibling majority, else unknown", async () => {
    const tiny = (n: string) => box(n, [0.01, 0.01, 0.01]);
    const big = [box("a", [1, 1, 1]), box("b", [1, 1, 1], [100, 0, 0]), box("c", [1, 1, 1])];
    const [t1, t2, t3] = [tiny("t1"), tiny("t2"), tiny("t3")];
    const s = sceneOf([...big, t1, t2, t3], (model) => {
      const panel = new THREE.Group(), named = new THREE.Group();
      named.name = "control_panel_buttons";
      panel.add(big[0], big[2], t1);
      named.add(t2);
      model.add(panel, named, t3);
    });
    const m = mocks(() => ["screen", 0.9]);
    const by = Object.fromEntries((await labelScene(s, m)).map((p) => [p.id, p]));
    expect(m.rendered.sort()).toEqual(["a", "b", "c"]);
    expect([by.t1.class, by.t1.via, by.t1.source]).toEqual(["screen", "neighbours", "clip"]);
    expect([by.t2.class, by.t2.via, by.t2.source]).toEqual(["button", "parent", "name"]);
    expect([by.t3.class, by.t3.via, by.t3.confidence]).toEqual(["unknown", "none", null]);
  });
});

describe("evaluation and CSV", () => {
  it("rejects bad labels files", () => {
    expect(() => parseTruth("[]")).toThrow(/object keyed/);
    expect(() => parseTruth('{"a":"spaceship"}')).toThrow(/class must be/);
    expect(() => parseTruth('{"a":{"class":"door","role":"x"}}')).toThrow(/role must be/);
    expect(() => parseTruth("{}")).toThrow(/no labels/);
  });

  it("scores class, role and unknown rates and writes the CSV", async () => {
    const meshes = [box("=door,1", [1, 2, 0.1]), box("m1", [1, 1, 1]), box("m2", [1, 1, 1]), box("extra", [1, 1, 1])];
    const proposals = await labelScene(sceneOf(meshes), mocks((n) => (n === "m1" ? ["lamp", 0.9] : ["vehicle", 0.1])));
    const truth = parseTruth(JSON.stringify({ "=door,1": "door", m1: { class: "gauge" }, m2: "food", gone: "wall" }));
    const r = score(proposals, truth, 1.234);
    expect([r.n, r.unlabelledMeshes, r.missingIds]).toEqual([3, 1, ["gone"]]);
    expect(r.classAccuracy).toBeCloseTo(1 / 3);
    expect(r.roleAccuracy).toBeCloseTo(1); // lamp and gauge share a role; unknown and food are both neutral
    expect(r.unknownRate).toBeCloseTo(1 / 3);
    expect(r.perClass).toEqual([{ class: "door", n: 1, correct: 1 }, { class: "gauge", n: 1, correct: 0 }, { class: "food", n: 1, correct: 0 }]);
    const lines = toCSV(r, "s.glb").split("\n");
    expect(lines[0]).toBe(`# "${CAVEAT}"`);
    expect(lines).toContain("class_accuracy,0.3333");
    expect(lines).toContain("runtime_s,1.23");
    expect(lines).toContain("gauge,1,0,0.0000");
    expect(lines).toContain("id,truth_class,predicted_class,truth_role,predicted_role,state,source,via,confidence,top3");
    expect(lines).toContain(`"'=door,1",door,door,interactive,interactive,default,name,name,,`);
    expect(lines).toContain("m1,gauge,lamp,status_indicator,status_indicator,off,clip,crop,0.9000,lamp:0.9000");
    expect(() => score(proposals, parseTruth('{"zz":"door"}'), 0)).toThrow(/no id/);
  });
});
