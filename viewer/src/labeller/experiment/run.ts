// Browser entry for scripts/cluster_cue_eval.py: one scene -> one row per mesh.
import * as THREE from "three";
import { loadGLB } from "../../uploadScene/GLBLoader";
import { BATCH, MIN_EXTENT_FRACTION } from "../CropLabeller";
import { createCropRenderer, worldBox, type CropSource } from "../CropRenderer";
import { createClipClassifier } from "../classifier";
import { decide, PROMPTS, UNKNOWN, type Scored } from "../classes";
import { parseTruth } from "../evaluate";
import { clusterIds, clusterKey, cueRole, sceneFeatures } from "./features";
import { createViews } from "./views";

export async function runScene(glb: ArrayBuffer, labels: string, sheetEvery = 0) {
  const scene = await loadGLB(new File([glb], "s.glb"));
  const truth = parseTruth(labels);
  const ids = [...scene.meshes.keys()], meshes = [...scene.meshes.values()];
  const clusters = clusterIds(meshes.map(clusterKey));
  const features = sceneFeatures(scene, clusters);
  const reps = clusters.flatMap((c, i) => (clusters.indexOf(c) === i ? [i] : []));
  const viewer = scene.camera.getWorldPosition(new THREE.Vector3());
  const all = new THREE.Box3();
  const extents = meshes.map((m) => {
    const box = worldBox(m);
    all.union(box);
    return Math.max(...box.getSize(new THREE.Vector3()).toArray());
  });
  const minExtent = MIN_EXTENT_FRACTION * all.getSize(new THREE.Vector3()).length();

  const tight = createCropRenderer(), views = createViews(meshes), clip = createClipClassifier();
  const sources: [string, CropSource][] = [["a", tight], ["b", views.context], ["c", views.outlined]];
  await clip.classify([tight.render(meshes[0], viewer)]); // model load is outside every variant's time
  const answers: Record<string, Map<number, Scored[]>> = {};
  const times: Record<string, { render_s: number; classify_s: number }> = {};
  const sheets: Record<string, string[]> = {};
  for (const [name, source] of sources) {
    answers[name] = new Map();
    times[name] = { render_s: 0, classify_s: 0 };
    sheets[name] = [];
    for (let i = 0; i < reps.length; i += BATCH) {
      const batch = reps.slice(i, i + BATCH);
      let t = performance.now();
      const images = batch.map((r) => source.render(meshes[r], viewer));
      times[name].render_s += (performance.now() - t) / 1000;
      if (sheetEvery) {
        images.forEach((im, k) => {
          if ((i + k) % sheetEvery) return;
          const canvas = Object.assign(document.createElement("canvas"), { width: im.width, height: im.height });
          canvas.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(im.data), im.width, im.height), 0, 0);
          sheets[name].push(canvas.toDataURL("image/png"));
        });
      }
      t = performance.now();
      const results = await clip.classify(images);
      times[name].classify_s += (performance.now() - t) / 1000;
      if (results.length !== batch.length) throw new Error("classifier returned the wrong number of results");
      batch.forEach((r, k) => answers[name].set(clusters[r], results[k].slice(0, 3)));
    }
  }
  tight.dispose();
  clip.dispose();

  const rows = ids.map((id, i) => {
    const cue = cueRole(features[i]);
    const row: Record<string, unknown> = {
      id, cluster: clusters[i], representative: Number(reps[clusters[i]] === i),
      croppable: Number(extents[i] >= minExtent),
      truth_class: truth[id]?.class ?? "", truth_role: truth[id]?.role ?? "",
      E: features[i].E, Eanim: Number(features[i].Eanim), Tanim: Number(features[i].Tanim),
      size_x: features[i].size[0], size_y: features[i].size[1], size_z: features[i].size[2],
      h: features[i].h, cluster_size: features[i].n, cluster_colours: features[i].v,
      cue_rule: cue?.rule ?? "", cue_role: cue?.role ?? "",
    };
    for (const [name] of sources) {
      const top = answers[name].get(clusters[i])!;
      const cls = decide(top);
      Object.assign(row, {
        [`${name}_class`]: cls, [`${name}_role`]: cls === UNKNOWN ? "" : PROMPTS.roles[cls],
        [`${name}_top1`]: top[0].class, [`${name}_score`]: top[0].score,
      });
    }
    return row;
  });
  return { rows, times, sheets, unmatched: Object.keys(truth).filter((id) => !scene.meshes.has(id)).length };
}
