// @vitest-environment jsdom
// Harness for scripts/hold_eval.py, with the guided screen's own functions. Skipped without the variables.
// SV_BODIES_IN=<json {glbs: {scene: path}, observers: {kind: observer}, activities: [id]}> SV_BODIES_OUT=<json>
// SV_FLOOR_IN=<json {key: {sent, reply}}> SV_FLOOR_OUT=<json {key: reply after the viewer's darkness floor}>
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { buildCvdUniforms } from "../cvd";
import { roleOf } from "../explore/context";
import { darkFloor } from "../explore/darkFloor";
import { loadGLB } from "../uploadScene/GLBLoader";
import { LIBRARY } from "./library";
import { activityTags, cvdRisk, observeMotion, rankObjects } from "./priority";
import { allObjects, correctRequest, viewpoint } from "./sceneSetup";

const { SV_BODIES_IN, SV_BODIES_OUT, SV_FLOOR_IN, SV_FLOOR_OUT } = process.env;
const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));

it.skipIf(!SV_BODIES_IN || !SV_BODIES_OUT)("writes the guided request bodies", async () => {
  const job = read(SV_BODIES_IN!);
  const out: Record<string, unknown> = {};
  for (const [name, file] of Object.entries(job.glbs as Record<string, string>)) {
    const scene = await loadGLB(new File([readFileSync(file)], `${name}.glb`));
    const view = viewpoint(scene);
    const motion = observeMotion(scene.root, scene.animation, scene.meshes, view.camera.position);
    for (const [kind, observer] of Object.entries(job.observers as Record<string, never>)) {
      const objects = allObjects(scene, scene.labels, view.camera, "observer");
      const risk = cvdRisk(objects, buildCvdUniforms(observer));
      const contexts = objects.map((o) => {
        const p = o.position!, eye = view.camera.position;
        return { id: o.id, role: scene.labels[o.id].role ?? roleOf(scene.labels[o.id].class),
          distance: Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z), motion: motion.get(o.id)!, cvd: risk.get(o.id) ?? 0 };
      });
      for (const id of job.activities as string[]) {
        const activity = LIBRARY.find((a) => a.id === id)!;
        const tagged = activityTags(rankObjects(contexts, activity, view.walk), activity);
        for (const mode of ["top", "medium", "whole"] as const) {
          out[`${name}|${kind}|${id}|${mode}`] = correctRequest(scene, scene.labels, view.camera, "observer", tagged,
            "hold-eval", mode).sent;
        }
      }
    }
  }
  writeFileSync(SV_BODIES_OUT!, JSON.stringify(out));
}, 150_000);

it.skipIf(!SV_FLOOR_IN || !SV_FLOOR_OUT)("applies the darkness floor to saved replies", () => {
  const jobs = read(SV_FLOOR_IN!) as Record<string, { sent: never; reply: never }>;
  writeFileSync(SV_FLOOR_OUT!, JSON.stringify(Object.fromEntries(
    Object.entries(jobs).map(([k, { sent, reply }]) => [k, darkFloor(sent, reply).overrides]))));
});
