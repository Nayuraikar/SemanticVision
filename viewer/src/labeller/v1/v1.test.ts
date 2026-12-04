// @vitest-environment jsdom
// docs/LABELLER_V1.md. CLIP is mocked.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { SVMesh } from "../../../../adapters/threejs/snapshot";
import { legendKey, legendText, roleText } from "../../activities/legend";
import { isUnknown, type AnalysisDeps } from "../../uploadScene/analysis";
import type { UploadedScene } from "../../uploadScene/uploadedScene";
import type { Features } from "../experiment/features";
import { cueRole } from "../experiment/features";
import { acceptSuggestions, analyseSceneV1, clusterMembers, openSuggestions } from "./analysis";
import { KEPT_RULES, cueRoleV1 } from "./cues";

const f = (size: Features["size"], more: Partial<Features> = {}): Features =>
  ({ E: 0, Eanim: false, Tanim: false, size, h: 1, n: 1, v: 1, ...more });

/** one case per v0 rule */
const CASES: [number, Features][] = [
  [1, f([5, 0.05, 5], { h: 0 })], [2, f([0.9, 2.1, 0.08], { h: 0 })], [3, f([0.5, 0.6, 0.5], { h: 0.2, Tanim: true })],
  [4, f([0.2, 0.2, 0.2], { Eanim: true })], [5, f([1.2, 0.4, 0.05], { h: 2.5, E: 0.8 })], [6, f([0.2, 0.2, 0.2], { E: 0.8 })],
  [7, f([3, 2, 0.3])], [8, f([1, 0.05, 0.05])], [9, f([0.05, 0.05, 0.05], { n: 3 })], [10, f([1.2, 0.4, 0.05], { h: 2.5 })],
  [11, f([0.2, 0.2, 0.2], { h: 0.5, n: 6, v: 2 })], [12, f([0.6, 0.6, 0.6], { h: 0, n: 3 })], [13, f([1.6, 1.6, 1.6])],
];

describe("v1 cue rules", () => {
  it.each(CASES)("v0 rule %i", (rule, features) => {
    expect(cueRole(features)!.rule).toBe(rule);
    const got = cueRoleV1(features);
    if ((KEPT_RULES as readonly number[]).includes(rule)) expect(got).toEqual(cueRole(features));
    else if (got) expect(KEPT_RULES as readonly number[]).toContain(got.rule);
  });
  it("a retired rule no longer hides a later kept one", () => {
    expect(cueRole(f([2.5, 0.1, 2.5], { h: 0 }))!.rule).toBe(1);
    expect(cueRoleV1(f([2.5, 0.1, 2.5], { h: 0 }))).toEqual({ rule: 13, role: "structure_decor" });
    expect(cueRoleV1(f([0.2, 0.2, 0.2], { E: 0.8 }))).toBeNull();
  });
});

function scene(names: string[]): UploadedScene {
  const model = new THREE.Group(), meshes = new Map<string, SVMesh>();
  names.forEach((name, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial()) as unknown as SVMesh;
    m.name = name; m.position.set(i, 1, 0); model.add(m); meshes.set(name, m);
  });
  const root = new THREE.Scene();
  root.add(model);
  return { root, meshes, camera: new THREE.PerspectiveCamera(), animation: { model, clips: [], pointers: [] } } as unknown as UploadedScene;
}
const blank = (s: UploadedScene) =>
  Object.fromEntries([...s.meshes.keys()].map((id) => [id, { class: "object", state: "default", task_tags: [] as string[] }]));
const clip = (answer: string): AnalysisDeps => ({
  crops: () => ({ render: () => ({ width: 1, height: 1, data: new Uint8ClampedArray(4) }), dispose: () => {} }),
  classifier: () => ({ classify: async (x) => x.map(() => [{ class: answer, score: 0.8 }]), dispose: () => {} }),
});

describe("CLIP only suggests", () => {
  it("names still label; CLIP's answer is a suggestion for the whole cluster, applied only when accepted", async () => {
    const s = scene(["door", "Mesh_1", "Mesh_2", "Mesh_3"]), labels = blank(s);
    const got = await analyseSceneV1(s, labels, clip("lamp"));
    expect(got.failure).toBeNull();
    expect(Object.keys(got.updates)).toEqual(["door"]);
    expect(got.updates.door).toMatchObject({ class: "door", source: "name" });
    const now = { ...labels, ...got.updates };
    expect(openSuggestions(now, got.suggestions!)).toEqual(["Mesh_1", "Mesh_2", "Mesh_3"]);
    expect(isUnknown(now.Mesh_1)).toBe(true);
    expect([legendText(legendKey(now.Mesh_1)), roleText(now.Mesh_1)]).toEqual(["unknown (low priority)", "unknown"]);

    const one = acceptSuggestions(now, got.suggestions!, ["Mesh_2"]);
    expect(one.Mesh_2).toMatchObject({ class: "light", role: "status_indicator", source: "cluster-copy", task_tags: ["signal"] });
    expect(one.Mesh_1).toBe(now.Mesh_1);
    expect(clusterMembers(one, got.suggestions!, "Mesh_1")).toEqual(["Mesh_1", "Mesh_3"]);
    const all = acceptSuggestions(one, got.suggestions!, clusterMembers(one, got.suggestions!, "Mesh_1"));
    expect([all.Mesh_1.source, all.Mesh_3.source, openSuggestions(all, got.suggestions!)]).toEqual(["clip", "cluster-copy", []]);
    expect(roleText(all.Mesh_1)).toContain("AI-suggested");
  });

  it("never overwrites a label, makes no suggestion from 'unknown', and survives a failed model", async () => {
    const s = scene(["Mesh_1"]), labels = blank(s);
    expect((await analyseSceneV1(s, labels, clip("unknown"))).suggestions).toEqual({});
    const manual = { Mesh_1: { class: "wall", state: "default", task_tags: [], source: "manual" as const } };
    const sug = (await analyseSceneV1(s, labels, clip("lamp"))).suggestions!;
    expect(acceptSuggestions(manual, sug, ["Mesh_1"])).toEqual(manual);
    expect((await analyseSceneV1(s, labels, { ...clip("lamp"), classifier: () => { throw new Error("404"); } })).failure).toBe("404");
  });

  it("legend text for a cue-only object", () => {
    const cue = { class: "object", state: "default", task_tags: [], source: "cue" as const, role: "structure_decor" as const, rule: 13 };
    expect(legendText(legendKey(cue))).toBe("structure decor (role guessed from behaviour)");
    expect(roleText(cue)).toBe("structure decor (role guessed from behaviour)");
  });
});
