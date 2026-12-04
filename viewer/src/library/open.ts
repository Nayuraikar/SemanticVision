// A library scene is viewer/public/scenes/<id>.glb when that file exists, else its stand-in. A GLB goes through the
// same loader and analysis as an upload.
import * as THREE from "three";
import { cachedAnalyse } from "../activities/analysisCache";
import { setExploreScene } from "../explore/store";
import { mergeAnalysis, type Progress } from "../uploadScene/analysis";
import { loadGLB, type LoadStage } from "../uploadScene/GLBLoader";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import { descFromNames, type ObjectDesc, wordsOf } from "./match";
import { buildTrafficScene } from "./traffic";
import type { SceneManifest, View } from "./types";

/** the library scene of this tab, reopened after a reload */
export const LIBRARY_KEY = "sv.library";
export type SceneStatus = Record<string, { real: boolean }>;

export async function sceneStatus(): Promise<SceneStatus> {
  const reply = await fetch("/library-glb/status");
  if (!reply.ok) throw new Error(`scene status: HTTP ${reply.status}`);
  return reply.json();
}

async function glbBytes(id: string): Promise<{ bytes: ArrayBuffer; standIn: boolean }> {
  const reply = await fetch(`/library-glb/${id}.glb`);
  if (!reply.ok) throw new Error(`the scene file was not served (HTTP ${reply.status}); check SV_GLB_DIR`);
  return { bytes: await reply.arrayBuffer(), standIn: reply.headers.get("X-SV-Source") !== "real" };
}

interface GltfNames { nodes?: { name?: string; mesh?: number; children?: number[] }[];
  meshes?: { name?: string; primitives?: { material?: number }[] }[]; materials?: { name?: string }[] }

/** every mesh node's names, read from the GLB's JSON chunk without loading the model */
export function describeGlb(bytes: ArrayBuffer): ObjectDesc[] {
  const length = new DataView(bytes).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length))) as GltfNames;
  const nodes = json.nodes ?? [], parent = new Map<number, string>();
  nodes.forEach((n) => n.children?.forEach((c) => parent.set(c, n.name ?? "")));
  return nodes.flatMap((n, i) => {
    if (n.mesh === undefined) return [];
    const mesh = json.meshes?.[n.mesh];
    const material = mesh?.primitives?.map((p) => json.materials?.[p.material ?? -1]?.name ?? "").join(" ") ?? "";
    return [descFromNames(n.name ?? "", mesh?.name ?? "", parent.get(i) ?? "", material)];
  });
}

/** what a card can say about a scene before it is opened (names only) */
export async function probeScene(manifest: SceneManifest, real: boolean): Promise<ObjectDesc[]> {
  if (!real && manifest.standIn.kind === "traffic") {
    const scene = await buildTrafficScene();
    const out = Object.entries(scene.labels).map(([id, l]) => ({ words: wordsOf(id, l.noun ?? l.class), role: l.role! }));
    scene.driver!.dispose();
    return out;
  }
  return describeGlb((await glbBytes(manifest.id)).bytes);
}

export function applySpawn(scene: UploadedScene, view: View | undefined): void {
  if (!view) return;
  // a camera, so that lookAt points its -z at the target as glTF nodes do
  const at = new THREE.PerspectiveCamera(60);
  at.name = "fp_camera_spawn";
  at.position.fromArray(view.position);
  at.lookAt(...view.lookAt);
  at.updateMatrixWorld(true);
  scene.spawn = at;
}

export type OpenStage = LoadStage | { name: "downloading" | "analysing"; progress?: Progress };

export async function openCurated(manifest: SceneManifest, onStage: (s: OpenStage) => void): Promise<void> {
  onStage({ name: "downloading" });
  const status = await sceneStatus();
  let scene: UploadedScene;
  if (!status[manifest.id]?.real && manifest.standIn.kind === "traffic") {
    onStage({ name: "preparing" });
    scene = await buildTrafficScene();
    scene.library = { id: manifest.id, standIn: true };
    // the traffic scene names its own objects: nothing is analysed
    setExploreScene({ scene, labels: scene.labels });
  } else {
    const { bytes, standIn } = await glbBytes(manifest.id);
    scene = await loadGLB(new File([bytes], `${manifest.id}.glb`), onStage);
    if (standIn && manifest.standIn.kind === "glb") applySpawn(scene, manifest.standIn.spawn);
    scene.library = { id: manifest.id, standIn };
    onStage({ name: "analysing" });
    const got = await cachedAnalyse(scene, scene.labels, (progress) => onStage({ name: "analysing", progress }));
    scene.suggestions = got.suggestions ?? {};
    setExploreScene({ scene, labels: mergeAnalysis(scene.labels, scene.labels, got.updates) });
  }
  try { sessionStorage.setItem(LIBRARY_KEY, manifest.id); } catch { /* a reload then returns to the library */ }
}
