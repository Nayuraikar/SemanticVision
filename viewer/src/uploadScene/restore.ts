import { loadGLB, type OnStage } from "./GLBLoader";
import { readUpload } from "./persist";
import { applyManifest } from "./sidecar";
import type { Labels, UploadedScene } from "./uploadedScene";

/** The saved upload, parsed again; null if nothing is saved. Throws if it cannot be read or parsed. */
export async function restoreUpload(onStage?: OnStage): Promise<{ scene: UploadedScene; labels: Labels } | null> {
  const saved = await readUpload();
  if (!saved) return null;
  const scene = await loadGLB(new File([saved.bytes], saved.name), onStage);
  if (saved.manifest) applyManifest(saved.manifest, scene, saved.name);
  // only meshes the file still has; new ones keep their guessed label
  const labels = Object.fromEntries(Object.entries(scene.labels).map(([id, l]) => [id, saved.labels[id] ?? l]));
  return { scene, labels };
}
