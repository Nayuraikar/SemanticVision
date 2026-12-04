// @vitest-environment jsdom
// One GLB, headless, as Explore loads it (no manifest, no labels file). Driven by scripts/generality_check.py:
// SV_GEN_GLB=<file.glb> SV_GEN_OUT=<abs.json> SV_GEN_API=<url> SV_GEN_OBS=<id>. The record is rewritten after every
// stage, so a hang or kill still names the stage it died in. No WebGL: rendering is not exercised.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { it } from "vitest";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import { look, spawnPlayer } from "../../../adapters/threejs/play/movement";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { fitFov } from "../sim/view/layout";
import { loadGLB } from "../uploadScene/GLBLoader";
import { createAnimator } from "../uploadScene/animation";
import { applyLabels } from "../uploadScene/uploadedScene";
import { DEFAULT_PRIORS, deriveContext, pickBoost, scoreRoles, steer } from "./context";
import { summarise } from "./diagnostics";
import { generateGround } from "./ground";
import { updateLampStates } from "./lamps";
import { anyMeshInView, nearestMeshCentre } from "./visible";

const { SV_GEN_GLB: GLB, SV_GEN_OUT: OUT, SV_GEN_API: API, SV_GEN_OBS: OBS = "he-0-000" } = process.env;
const BUDGET = Number(process.env.SV_GEN_BUDGET ?? 2000); // Explore's BUDGET_MS
const CALL_MS = 50_000;

/** what the file itself declares, independent of whether the loader copes */
function fileFacts(buf: Buffer) {
  const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString("utf8"));
  const textured = new Set<number>((json.materials ?? []).flatMap((m: object, i: number) => (/Texture"/.test(JSON.stringify(m)) ? [i] : [])));
  const prims = (json.meshes ?? []).flatMap((m: { primitives: { material?: number }[] }) => m.primitives);
  return {
    file_textured_materials: textured.size,
    file_textured_primitives: prims.filter((p: { material?: number }) => textured.has(p.material ?? -1)).length,
    file_clips: (json.animations ?? []).length,
    extensions: json.extensionsUsed ?? [],
  };
}

it.skipIf(!GLB || !OUT)("generality record", async () => {
  const rec: Record<string, unknown> = { file: GLB, observer: OBS, load: "not run", stage: "read" };
  const save = () => writeFileSync(OUT!, JSON.stringify(rec));
  const stage = (s: string) => { rec.stage = s; save(); };
  const warnings: string[] = [];
  console.warn = console.error = (...a: unknown[]) => { warnings.push(a.map(String).join(" ").slice(0, 200)); };
  try {
    const buf = readFileSync(GLB!);
    Object.assign(rec, fileFacts(buf));
    stage("load");
    const scene = await loadGLB(new File([buf], path.basename(GLB!)));
    rec.load = "ok";
    rec.meshes_loaded = scene.meshes.size;
    rec.skipped = scene.skipped;
    rec.textured_meshes = [...scene.meshes.values()].filter((m) => m.material.map || m.material.emissiveMap).length;
    rec.default_lighting = scene.defaultLighting;
    const classes: Record<string, number> = {};
    for (const l of Object.values(scene.labels)) classes[l.class] = (classes[l.class] ?? 0) + 1;
    rec.classes = classes;
    rec.unknown_rate = (classes.object ?? 0) / scene.meshes.size;

    stage("animation");
    applyLabels(scene, scene.labels);
    const animator = createAnimator(scene.animation, scene.meshes.values());
    const { clips, pointers, unsupported } = scene.animation;
    rec.mixer_clips = clips.length;
    rec.pointer_tracks = pointers.length;
    rec.unsupported_channels = unsupported;
    rec.animation_report = animator.report;
    animator.update(1.1); // one step, so a broken track shows up here

    stage("ground");
    scene.root.updateMatrixWorld(true);
    const ground = generateGround(scene.meshes.values(), scene.spawn);
    const player = spawnPlayer(ground);
    const spawn = scene.spawn as THREE.PerspectiveCamera | null;
    const fov = spawn?.isPerspectiveCamera ? spawn.fov : 50;
    const camera = new THREE.PerspectiveCamera(fov, 1200 / 700, 0.05, 1000);
    camera.position.set(player.x, ground.eye, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
    camera.fov = fitFov(fov * player.zoom, camera.aspect);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    rec.spawn = scene.spawn ? scene.spawn.name || "file camera" : "floor centre";
    rec.mesh_in_view = anyMeshInView(scene.meshes.values(), camera);
    if (!rec.mesh_in_view) { // Explore's checkFirstView: back to spawn, turned to the nearest mesh
      const eye = camera.position.clone();
      const target = nearestMeshCentre(scene.meshes.values(), eye);
      if (target) {
        const d = target.clone().sub(eye);
        player.yaw = Math.atan2(-d.x, -d.z);
        player.pitch = 0;
        look(player, 0, Math.atan2(d.y, Math.hypot(d.x, d.z)));
        camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
        camera.updateMatrixWorld(true);
      }
      rec.mesh_in_view_after_reaim = anyMeshInView(scene.meshes.values(), camera);
    }

    // two updates standing still, as in Explore
    const gaze: [number, number] = [0.5, 0.5];
    const prev = new Map<string, [number, number]>();
    let context = null as ReturnType<typeof deriveContext> | null;
    let boost = null as ReturnType<typeof pickBoost> | null;
    let scores = new Map() as ReturnType<typeof scoreRoles>;
    let confusable = new Set<string>();
    let prevT: number | undefined;
    for (const [n, frame, t] of [[1, 0, 0], [2, 66, 1.1]]) {
      stage(`snapshot${n}`);
      updateLampStates(scene.meshes.values());
      const t0 = performance.now();
      const snap = exportSnapshot(scene.root, camera, { frame, t, observerId: OBS, budgetMs: BUDGET, prev, prevT,
        keepHidden: (tag) => tag.cls === "light" || tag.cls === "indicator" });
      rec[`snapshot${n}_ms`] = performance.now() - t0;
      const objects = (snap.objects ?? []).filter((o) => o.screen_area > 0);
      rec[`objects_sent${n}`] = snap.objects?.length ?? 0;
      rec[`objects_in_view${n}`] = objects.length;
      stage(`steer${n}`);
      const dt = prevT === undefined ? 0 : t - prevT;
      prevT = t;
      context = deriveContext({ ...snap, objects }, { speed: 0, gaze }, context);
      scores = scoreRoles(objects, context, DEFAULT_PRIORS, scores, dt, { gaze, refDepth: ground.speed * 2, confusable });
      boost = pickBoost(scores, boost, t);
      const sent: Snapshot = { ...steer(snap, boost), session_id: `generality-${process.pid}` };
      stage(`correct${n}`);
      if (n === 1 && process.env.SV_GEN_DUMP) writeFileSync(process.env.SV_GEN_DUMP, JSON.stringify(sent));
      const asked = performance.now();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const res = await Promise.race([fetch(`${API}/correct`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(sent) }), new Promise<never>((_, no) => {
        timer = setTimeout(() => no(new Error(`/correct over ${CALL_MS} ms`)), CALL_MS);
      })]).finally(() => clearTimeout(timer));
      rec[`correct${n}_ms`] = performance.now() - asked;
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 400)}`);
      const reply = await res.json() as Overrides;
      const info = summarise(sent, reply, 0, 10);
      Object.assign(rec, {
        [`tier${n}`]: info.tier, [`changed${n}`]: info.changed.length, [`pairs_reported${n}`]: info.pairs,
        [`pairs_before${n}`]: info.before, [`pairs_after${n}`]: info.after, [`lamp_reverted${n}`]: info.lampExcluded,
        [`flags${n}`]: reply.diagnostics?.fallback_flags ?? [],
      });
      confusable = new Set((reply.confusion_pairs ?? []).filter((p) => p.de00_before < 10).flatMap((p) => p.ids));
    }
    animator.dispose();
    rec.stage = "done";
  } catch (e) {
    if (rec.load === "not run") rec.load = "error";
    rec.crash = `${rec.stage}: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`;
  }
  rec.warnings = warnings.slice(0, 10);
  save();
}, 56_000);
