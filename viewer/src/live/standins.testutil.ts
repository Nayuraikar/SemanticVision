// Test helper: a stand-in scene opened headless, labelled by the name tier and cue rules only (no vision model).
// Only the stand-in GLBs themselves are read (SV_GLB_DIR, as the dev server does): no label or truth file.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { analyseSceneV1 } from "../labeller/v1/analysis";
import { manifestById } from "../library";
import { applySpawn } from "../library/open";
import { buildTrafficScene } from "../library/traffic";
import { mergeAnalysis } from "../uploadScene/analysis";
import { loadGLB } from "../uploadScene/GLBLoader";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { nameScene } from "./naming";
import { Simulation } from "./simulation";

export const GLB_DIR = process.env.SV_GLB_DIR ?? path.join(homedir(), "Downloads/SemanticVision_glbs/named");
export const standInFile = (id: string) => {
  const s = manifestById(id)!.standIn;
  return s.kind === "glb" ? path.join(GLB_DIR, s.file) : null;
};
export const hasStandIn = (id: string) => { const f = standInFile(id); return !f || existsSync(f); };

const NO_MODEL = {
  embedder: () => { throw new Error("no model in this test"); },
};

export async function openStandIn(id: string): Promise<{ scene: UploadedScene; labels: Labels }> {
  const manifest = manifestById(id)!, file = standInFile(id);
  if (!file) {
    const scene = await buildTrafficScene();
    scene.library = { id, standIn: true };
    return { scene, labels: scene.labels };
  }
  const scene = await loadGLB(new File([readFileSync(file)], `${id}.glb`));
  if (manifest.standIn.kind === "glb") applySpawn(scene, manifest.standIn.spawn);
  scene.library = { id, standIn: true };
  const named = await nameScene(scene, scene.labels, NO_MODEL);
  const rules = await analyseSceneV1(scene, named.labels, {
    classifier: () => { throw new Error("no model in this test"); }, crops: () => ({ render: () => ({ width: 1, height: 1, data: new Uint8ClampedArray(4) }), dispose: () => {} }),
  });
  return { scene, labels: mergeAnalysis(named.labels, named.labels, rules.updates) };
}

/** a simulation walking at its spawn, 16:9 */
export async function simulateStandIn(id: string): Promise<Simulation> {
  const { scene, labels } = await openStandIn(id);
  const sim = new Simulation(scene, labels, manifestById(id));
  sim.setMode("walk");
  sim.camera.aspect = 16 / 9;
  sim.step(0);
  return sim;
}

export function advanceTo(sim: Simulation, seconds: number): void {
  while (sim.time < seconds - 1e-9) sim.step(Math.min(0.1, seconds - sim.time));
}
