// @vitest-environment jsdom
// docs/CUE_RULES.md + Addendum 1 in the product flow: names -> cues -> CLIP per cluster -> unknown. CLIP is mocked.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { llmInput } from "../activities/llm";
import { CODED_BONUS, factorText, priorityOf, type ObjectContext } from "../activities/priority";
import { LIBRARY } from "../activities/library";
import { clusterIds, clusterKey, codedIds, cueRole, isJunkName, sceneFeatures } from "../labeller/experiment/features";
import { analyseScene, unknownRate, type AnalysisDeps, type Progress } from "./analysis";
import { loadGLB } from "./GLBLoader";
import { glb } from "./testGlb";
import type { UploadedScene } from "./uploadedScene";

interface Spec { size: [number, number, number]; h?: number; emissive?: number; colour?: number; animated?: "move" | "glow" }

/** box meshes with junk names, plus a floor reference (a cube of side 0.5 with its bottom at height 0, first) */
function synthetic(specs: Spec[]): UploadedScene {
  const model = new THREE.Group(), meshes = new Map<string, SVMesh>();
  const clips: THREE.AnimationClip[] = [], pointers: unknown[] = [];
  [{ size: [0.45, 0.45, 0.45] } as Spec, ...specs].forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...s.size), new THREE.MeshStandardMaterial()) as unknown as SVMesh;
    m.name = `Mesh_${i}`;
    m.position.set(i * 10, (s.h ?? 0) + s.size[1] / 2, 0);
    m.material.color.setScalar(s.colour ?? 0.5);
    m.material.emissive.setScalar(s.emissive ?? 0);
    m.material.userData.svGltfMaterial = i;
    if (s.animated === "move") {
      clips.push(new THREE.AnimationClip("c", 1, [new THREE.VectorKeyframeTrack(`${m.name}.position`, [0, 1], [0, 0, 0, 1, 0, 0])]));
    }
    if (s.animated === "glow") pointers.push({ material: i, prop: "emissive", interpolation: "LINEAR", size: 3, values: [0, 0, 0, 1, 1, 1] });
    model.add(m);
    meshes.set(m.name, m);
  });
  const root = new THREE.Scene();
  root.add(model);
  return { root, meshes, camera: new THREE.PerspectiveCamera(), animation: { model, clips, pointers } } as unknown as UploadedScene;
}

const cuesOf = (scene: UploadedScene) => {
  const clusters = clusterIds([...scene.meshes.values()].map(clusterKey));
  return sceneFeatures(scene, clusters).map(cueRole).slice(1);
};

const same = (n: number, s: Spec) => Array.from({ length: n }, () => s);
const RULES: [number, string, Spec[]][] = [
  [1, "surface_path", [{ size: [5, 0.05, 5] }]],
  [2, "interactive", [{ size: [0.9, 2.1, 0.08] }]],
  [3, "agent", [{ size: [0.5, 0.6, 0.5], h: 0.2, animated: "move" }]],
  [4, "status_indicator", [{ size: [0.2, 0.2, 0.2], h: 1, animated: "glow" }]],
  [5, "wayfinding", [{ size: [1.2, 0.4, 0.05], h: 2.5, emissive: 0.8 }]],
  [6, "status_indicator", [{ size: [0.2, 0.2, 0.2], h: 1, emissive: 0.8 }]],
  [7, "structure_decor", [{ size: [3, 2, 0.3], h: 1 }]],
  [8, "structure_decor", [{ size: [1, 0.05, 0.05], h: 1 }]],
  [9, "interactive", same(3, { size: [0.05, 0.05, 0.05], h: 1 })],
  [10, "wayfinding", [{ size: [1.2, 0.4, 0.05], h: 2.5 }]],
  [11, "neutral", [0.2, 0.8, 0.2, 0.8, 0.2, 0.8].map((colour) => ({ size: [0.2, 0.2, 0.2] as Spec["size"], h: 0.5, colour }))],
  [12, "structure_decor", same(3, { size: [0.6, 0.6, 0.6] })],
  [13, "structure_decor", [{ size: [1.6, 1.6, 1.6], h: 1 }]],
];

describe("cue rules on synthetic meshes", () => {
  it.each(RULES)("rule %i -> %s", (rule, role, specs) => {
    for (const got of cuesOf(synthetic(specs))) expect(got).toEqual({ rule, role });
  });
});

/** answers by call order; records how many crops each batch held and which meshes were rendered */
const deps = (answers: string[], rendered: string[] = []): AnalysisDeps => {
  let next = 0;
  return {
    crops: () => ({ render: (m) => { rendered.push(m.name); return { width: 1, height: 1, data: new Uint8ClampedArray(4) }; }, dispose: () => {} }),
    classifier: () => ({
      classify: async (images) => images.map(() => [{ class: answers[next++], score: 0.8 }]),
      dispose: () => {},
    }),
  };
};
const unlabelled = (scene: UploadedScene) =>
  Object.fromEntries([...scene.meshes.keys()].map((id) => [id, { class: "object", state: "default", task_tags: [] as string[] }]));

describe("pipeline order and cluster copy", () => {
  it("cues come before CLIP; one representative per unknown cluster; sources and stages are reported", async () => {
    const scene = synthetic([{ size: [5, 0.05, 5] }, ...same(2, { size: [0.5, 0.5, 0.5], h: 1 })]);
    const rendered: string[] = [], stages: Progress["stage"][] = [];
    const got = await analyseScene(scene, unlabelled(scene), deps(["unknown", "door"], rendered), (p) => stages.push(p.stage));
    expect(got.failure).toBeNull();
    expect(rendered).toEqual(["Mesh_0", "Mesh_2"]);
    expect(got.updates.Mesh_1).toMatchObject({ class: "object", source: "cue", rule: 1, role: "surface_path", task_tags: ["info"] });
    expect(got.updates.Mesh_2).toMatchObject({ source: "clip", confidence: 0.8 });
    expect(got.updates.Mesh_3).toMatchObject({ source: "cluster-copy", confidence: 0.8 });
    expect([...new Set(stages)]).toEqual(["names", "cues", "model", "classifying"]);
    expect(unknownRate(got.updates)).toBeCloseTo(1 / 4); // the cue mesh has no class but is not unknown
  });

  // KNOWN LIMITATION, by design: nothing checks a copied label. A cluster is "same geometry, same scale", so a wrong
  // answer on the representative is wrong on every member, whatever they really are.
  it("a wrong representative copies the wrong label to every member", async () => {
    const scene = synthetic(same(2, { size: [0.5, 0.5, 0.5], h: 1 })); // two crates, say
    const got = await analyseScene(scene, unlabelled(scene), deps(["unknown", "food"]));
    expect([got.updates.Mesh_1.class, got.updates.Mesh_2.class]).toEqual(["food", "food"]);
    expect([got.updates.Mesh_1.source, got.updates.Mesh_2.source]).toEqual(["clip", "cluster-copy"]);
  });

  it("a failed model keeps the cue labels", async () => {
    const scene = synthetic([{ size: [5, 0.05, 5] }]);
    const got = await analyseScene(scene, unlabelled(scene), { ...deps([]), classifier: () => { throw new Error("404"); } });
    expect(got.failure).toBe("404");
    expect(Object.keys(got.updates)).toEqual(["Mesh_1"]);
  });
});

describe("junk names, clip names and material names are never inputs", () => {
  const poisoned = (nodes: string[], material: string) => glb(nodes, {
    materials: [{ name: material, pbrMetallicRoughness: { baseColorFactor: [0.5, 0.2, 0.1, 1] } }],
  });
  const run = async (nodes: string[], material: string) => {
    const scene = await loadGLB(new File([await poisoned(nodes, material).arrayBuffer()], "j.glb"));
    for (const m of scene.meshes.values()) {
      Object.defineProperty(m.material, "name", { get: () => { throw new Error("material name read"); }, configurable: true });
    }
    for (const clip of scene.animation.clips) {
      Object.defineProperty(clip, "name", { get: () => { throw new Error("clip name read"); } });
    }
    const got = await analyseScene(scene, scene.labels, deps(["door"]));
    expect(got.failure).toBeNull();
    return { out: Object.values(got.updates), keys: [...scene.meshes.values()].map(clusterKey), names: llmInput(scene.labels).names };
  };

  it("renaming junk nodes and materials changes nothing", async () => {
    const a = await run(["Mesh_001", "Mesh_002", "Mesh_003"], "red_traffic_light");
    const b = await run(["node_9", "object-77", "42"], "door");
    expect(b.out).toEqual(a.out);
    expect(b.keys).toEqual(a.keys);
    expect(new Set(a.keys).size).toBe(1);
    expect([a.names, b.names]).toEqual([[], []]);
    expect(a.out.map((l) => l.source)).toEqual(["cue", "cue", "cue"]);
  });

  it("junk is only a name that says nothing", () => {
    expect(["", "Mesh_001", "mesh_1_2", "node.3", "Object~2", "17"].every(isJunkName)).toBe(true);
    expect(["lamp_1", "door", "meshuggah", "node_light"].some(isJunkName)).toBe(false);
  });
});

describe("coded set", () => {
  it("needs 3+ identical meshes in 2+ colours", () => {
    const part = (colour: number, size = 0.2): Spec => ({ size: [size, size, size], h: 1, colour });
    const scene = synthetic([part(0.2), part(0.8), part(0.2), part(0.2, 0.3), part(0.8, 0.3), ...same(3, part(0.5, 0.4))]);
    expect([...codedIds(scene)]).toEqual(["Mesh_1", "Mesh_2", "Mesh_3"]);
  });

  it("is a bonus term in the priority and shown in the tooltip", () => {
    const o: ObjectContext = { id: "x", role: "interactive", distance: 3, motion: { closing: 0, changeAge: Infinity }, cvd: 0.5 };
    const operate = LIBRARY.find((a) => a.id === "operate_things")!;
    const plain = priorityOf(o, operate, 2), coded = priorityOf({ ...o, coded: true }, operate, 2);
    expect(coded.priority).toBeCloseTo(CODED_BONUS * plain.priority);
    expect(factorText(coded)).toContain("coded set bonus 1.50 (3+ identical meshes, varied colours)");
    expect(factorText(plain)).toContain("coded set bonus 1.00 (not in a coded set)");
  });
});
