// @vitest-environment jsdom
// Headless Explore dump (needs a live server): SV_GLB=<file.glb> SV_DUMP=<out.json> [SV_OBS=<id>] npx vitest run src/explore/headlessDump.test.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { expect, it } from "vitest";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import { spawnPlayer } from "../../../adapters/threejs/play/movement";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { fitFov } from "../sim/view/layout";
import { loadGLB } from "../uploadScene/GLBLoader";
import { createAnimator } from "../uploadScene/animation";
import { applyLabels } from "../uploadScene/uploadedScene";
import { DEFAULT_PRIORS, deriveContext, pickBoost, scoreRoles, steer } from "./context";
import { summarise } from "./diagnostics";
import { addedTags, buildDump } from "./dump";
import { generateGround } from "./ground";
import { updateLampStates } from "./lamps";

const { SV_GLB, SV_DUMP, SV_OBS = "tr-0-007" } = process.env;
const API = "http://127.0.0.1:8000";

it.skipIf(!SV_GLB || !SV_DUMP)("writes an Explore dump", async () => {
  const lists = await (await fetch(`${API}/observers`)).json();
  const observer = [...lists.train, ...lists.heldout].find((o: { id: string }) => o.id === SV_OBS);
  const scene = await loadGLB(new File([readFileSync(SV_GLB!)], path.basename(SV_GLB!)));
  applyLabels(scene, scene.labels);
  const animator = createAnimator(scene.animation, scene.meshes.values());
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
  scene.root.updateMatrixWorld(true);

  // two updates, as in Explore standing still: the second one knows the confusable pairs of the first reply
  const gaze: [number, number] = [0.5, 0.5];
  const prev = new Map<string, [number, number]>();
  let context = null as ReturnType<typeof deriveContext> | null;
  let boost = null as ReturnType<typeof pickBoost> | null;
  let scores = new Map() as ReturnType<typeof scoreRoles>;
  let confusable = new Set<string>();
  let prevT: number | undefined;
  let last!: { snapshot: Snapshot; reply: Overrides; added_tags: Record<string, string[]> };
  for (const [frame, t] of [[0, 0], [66, 1.1]]) {
    updateLampStates(scene.meshes.values());
    const snap = exportSnapshot(scene.root, camera, { frame, t, observerId: SV_OBS, budgetMs: 500, prev, prevT });
    const dt = prevT === undefined ? 0 : t - prevT;
    prevT = t;
    context = deriveContext(snap, { speed: 0, gaze }, context);
    scores = scoreRoles(snap.objects ?? [], context, DEFAULT_PRIORS, scores, dt,
      { gaze, refDepth: ground.speed * 2, confusable });
    boost = pickBoost(scores, boost, t);
    const sent: Snapshot = { ...steer(snap, boost), session_id: "headless-dump" + process.pid };
    const asked = performance.now();
    const res = await fetch(`${API}/correct`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sent) });
    expect(res.status).toBe(200);
    const reply = await res.json() as Overrides;
    const ms = performance.now() - asked;
    const info = summarise(sent, reply, ms, 10);
    confusable = new Set((reply.confusion_pairs ?? []).filter((p) => p.de00_before < 10).flatMap((p) => p.ids));
    last = { snapshot: sent, reply, added_tags: addedTags(snap, sent) };
    console.log(`LIVE call frame=${frame} objects=${sent.objects?.length} ms=${ms.toFixed(0)} ${JSON.stringify({ ...info, changed: info.changed.length })}`);
    console.log(`CHANGED ${JSON.stringify(info.changed.map((id) => [id, sent.objects!.find((o) => o.id === id)!.class]))}`);
    console.log(`ADDED ${JSON.stringify(last.added_tags)}`);
  }
  animator.dispose();
  const dump = await buildDump(API, { ...last, observer });
  mkdirSync(path.dirname(path.resolve("..", SV_DUMP!)), { recursive: true });
  writeFileSync(path.resolve("..", SV_DUMP!), dump.json);
}, 290_000);
