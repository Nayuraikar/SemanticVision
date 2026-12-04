// Name tier first, CLIP crop otherwise. Works on meshes only: instance ids are lookup keys, never label input.
import * as THREE from "three";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import type { Role } from "../explore/context";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import { lampStateFrom } from "../explore/lamps";
import { decide, PROMPTS, UNKNOWN, type Scored } from "./classes";
import type { Classifier } from "./classifier";
import { worldBox, type Crop, type CropSource } from "./CropRenderer";
import { classFromName } from "./names";

/** a mesh whose largest side is below this fraction of the scene diagonal gets no crop */
export const MIN_EXTENT_FRACTION = 0.003;
export const BATCH = 8;
const STATEFUL = ["traffic signal", "lamp", "gauge", "screen", "button"];

export interface LabelProposal {
  id: string;
  class: string;
  role: Role;
  /** from the emissive colour only; "default" for classes without a lamp-like state */
  state: string;
  source: "name" | "clip";
  /** how it was decided: own name, own crop, a small mesh's parent or neighbours, or nothing */
  via: "name" | "crop" | "parent" | "neighbours" | "none";
  /** CLIP's score for its best class; null when this mesh was not classified */
  confidence: number | null;
  top: Scored[];
}

/** own name; a part split from one mesh (material groups, instances) also takes that mesh's name */
export function ownName(mesh: THREE.Object3D): string | null {
  return classFromName(mesh.name) ?? (mesh.parent?.userData.svWrapper ? classFromName(mesh.parent.name) : null);
}

/** emissive colour rules; there is no model fallback for state */
export function stateOf(mesh: SVMesh, cls: string): string {
  return STATEFUL.includes(cls) ? lampStateFrom(originalColors(mesh).emissive) : "default";
}

const proposal = (
  id: string, mesh: SVMesh, cls: string, source: "name" | "clip", via: LabelProposal["via"],
  top: Scored[] = [],
): LabelProposal => ({
  id, class: cls, role: PROMPTS.roles[cls], state: stateOf(mesh, cls), source, via,
  confidence: top[0]?.score ?? null, top,
});

export interface LabelOptions {
  crops: CropSource;
  classifier: Classifier;
  onProgress?(done: number, total: number): void;
  /** meshes already known by other means: neither cropped nor returned */
  known?: ReadonlySet<string>;
  /** also crop the small meshes that their parent and neighbours leave unknown (product flow; off in the evaluation) */
  cropSmall?: boolean;
}

export async function labelScene(scene: UploadedScene, o: LabelOptions): Promise<LabelProposal[]> {
  scene.root.updateMatrixWorld(true);
  const all = new THREE.Box3();
  const extent = new Map<string, number>();
  for (const [id, m] of scene.meshes) {
    const box = worldBox(m);
    all.union(box);
    extent.set(id, Math.max(...box.getSize(new THREE.Vector3()).toArray()));
  }
  const minExtent = MIN_EXTENT_FRACTION * all.getSize(new THREE.Vector3()).length();
  const viewer = scene.camera.getWorldPosition(new THREE.Vector3());

  const done = new Map<string, LabelProposal>();
  const toCrop: [string, SVMesh][] = [], small: [string, SVMesh][] = [];
  for (const [id, m] of scene.meshes) {
    if (o.known?.has(id)) continue;
    const named = ownName(m);
    if (named) done.set(id, proposal(id, m, named, "name", "name"));
    else (extent.get(id)! < minExtent ? small : toCrop).push([id, m]);
  }
  const crop = async (list: [string, SVMesh][], before: number, total: number) => {
    for (let i = 0; i < list.length; i += BATCH) {
      const batch = list.slice(i, i + BATCH);
      // crops are made one batch at a time to bound memory
      const images: Crop[] = batch.map(([, m]) => o.crops.render(m, viewer));
      const results = await o.classifier.classify(images);
      if (results.length !== batch.length) throw new Error("classifier returned the wrong number of results");
      batch.forEach(([id, m], k) => {
        const top = results[k].slice(0, 3);
        done.set(id, proposal(id, m, decide(top), "clip", "crop", top));
      });
      o.onProgress?.(before + i + batch.length, total);
    }
  };
  await crop(toCrop, 0, toCrop.length + (o.cropSmall ? small.length : 0));

  // small meshes: parent's name, else a strict majority of labelled siblings, else unknown (one pass, no chaining)
  const labelled = new Map(done);
  const idOf = new Map<THREE.Object3D, string>([...scene.meshes].map(([id, m]) => [m, id]));
  for (const [id, m] of small) {
    const parent = m.parent;
    const fromParent = parent ? classFromName(parent.name) : null;
    if (fromParent) { done.set(id, proposal(id, m, fromParent, "name", "parent")); continue; }
    // the root group's children are unrelated objects, not neighbours
    const siblings = parent && parent.parent && parent.parent !== scene.root
      ? parent.children.flatMap((c) => labelled.get(idOf.get(c) ?? "") ?? []) : [];
    const known = siblings.filter((s) => s.class !== UNKNOWN);
    const winner = known.find((s) => 2 * known.filter((x) => x.class === s.class).length > known.length);
    done.set(id, winner
      ? proposal(id, m, winner.class, winner.source, "neighbours")
      : proposal(id, m, UNKNOWN, "clip", "none"));
  }
  if (o.cropSmall) {
    const left = small.filter(([id]) => done.get(id)!.via === "none");
    await crop(left, toCrop.length, toCrop.length + left.length);
  }
  return [...scene.meshes.keys()].flatMap((id) => done.get(id) ?? []);
}
