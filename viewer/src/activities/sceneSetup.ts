// The guided screen's fixed viewpoint (the spawn, turned towards the model) and what one correction request holds.
import * as THREE from "three";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import { look, spawnPlayer } from "../../../adapters/threejs/play/movement";
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { generateGround } from "../explore/ground";
import { CONFUSABLE_DE } from "../explore/scope";
import { colourChanges, CHANGE_DE } from "../explore/diagnostics";
import { isSafetyLamp } from "../sim/scope";
import { applyLabels, type Labels, type UploadedScene } from "../uploadScene/uploadedScene";
import type { Tagged } from "./priority";
import { tierObject, type CorrectMode, type Tier } from "./tiers";

export const BUDGET_MS = 2000;

export interface Viewpoint { camera: THREE.PerspectiveCamera; walk: number; baseFov: number; turn(dx: number, dy: number): void }

export function viewpoint(scene: UploadedScene): Viewpoint {
  scene.root.updateMatrixWorld(true);
  const ground = generateGround(scene.meshes.values(), scene.spawn);
  const player = spawnPlayer(ground);
  const eye = new THREE.Vector3(player.x, ground.eye, player.z);
  const middle = new THREE.Vector3(), p = new THREE.Vector3();
  for (const m of scene.meshes.values()) middle.add(new THREE.Box3().setFromObject(m).getCenter(p));
  middle.divideScalar(Math.max(1, scene.meshes.size)).sub(eye);
  player.yaw = Math.atan2(-middle.x, -middle.z);
  player.pitch = 0;
  look(player, 0, Math.atan2(middle.y, Math.hypot(middle.x, middle.z))); // within the player's pitch limits
  const file = scene.spawn as THREE.PerspectiveCamera | null;
  const baseFov = file?.isPerspectiveCamera ? file.fov : 50;
  const reach = new THREE.Box3().setFromObject(scene.root).getSize(new THREE.Vector3()).length();
  const camera = new THREE.PerspectiveCamera(baseFov, 16 / 9, 0.05, Math.max(1000, 20 * reach));
  const aim = () => {
    camera.position.copy(eye);
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
    camera.updateMatrixWorld(true);
  };
  aim();
  return { camera, walk: ground.speed, baseFov, turn: (dx, dy) => { look(player, dx, dy); aim(); } };
}

/** every object, in view or not: what the priorities are computed from */
export function allObjects(scene: UploadedScene, labels: Labels, camera: THREE.PerspectiveCamera, observerId: string): SceneObject[] {
  applyLabels(scene, labels);
  return exportSnapshot(scene.root, camera, { frame: 0, t: 0, observerId, budgetMs: BUDGET_MS, keepHidden: () => true }).objects ?? [];
}

export interface CorrectRequest {
  /** as the labels have it, before the activity's tags and holds */
  unsteered: Snapshot;
  sent: Snapshot;
  /** tags this activity added; a tagged object that already had its tag is not listed */
  added: string[];
  tiers: Record<string, Tier>;
}

/** Objects in view, every lamp, and the activity's objects. The activity and mode change task_tags and hold only. */
export function correctRequest(
  scene: UploadedScene, labels: Labels, camera: THREE.PerspectiveCamera, observerId: string, tagged: readonly Pick<Tagged, "id" | "tag">[],
  session: string, mode: CorrectMode,
): CorrectRequest {
  applyLabels(scene, labels);
  const tags = Object.fromEntries(tagged.map((t) => [t.id, t.tag]));
  const unsteered = {
    ...exportSnapshot(scene.root, camera, { frame: 0, t: 0, observerId, budgetMs: BUDGET_MS,
      keepHidden: (tag) => tag.cls === "light" || tag.cls === "indicator" || tag.id in tags }),
    session_id: session,
  };
  const tiers: Record<string, Tier> = {};
  const sent = { ...unsteered, objects: (unsteered.objects ?? []).map((o) => {
    const t = tierObject(o, tags[o.id], mode);
    tiers[o.id] = t.tier;
    return t.object;
  }) };
  const added = (unsteered.objects ?? []).filter((o) => tags[o.id] && !o.task_tags?.includes(tags[o.id])).map((o) => o.id);
  return { unsteered, sent, added, tiers };
}

export interface Report {
  changed: { id: string; de: number }[];
  /** confusable reported pairs, before and after, as the correction's own observer sees them */
  before: number; after: number;
  pairs: { ids: [string, string]; before: number; after: number }[];
  safetyLamps: number;
}

export function report(sent: Snapshot, applied: Overrides): Report {
  const changed = [...colourChanges(sent, applied)].filter(([, de]) => de > CHANGE_DE)
    .map(([id, de]) => ({ id, de })).sort((a, b) => b.de - a.de || a.id.localeCompare(b.id));
  const pairs = (applied.confusion_pairs ?? []).filter((p) => p.de00_before < CONFUSABLE_DE || p.de00_after < CONFUSABLE_DE)
    .map((p) => ({ ids: p.ids as [string, string], before: p.de00_before, after: p.de00_after }))
    .sort((a, b) => (b.after - b.before) - (a.after - a.before));
  return {
    changed, pairs,
    before: pairs.filter((p) => p.before < CONFUSABLE_DE).length,
    after: pairs.filter((p) => p.after < CONFUSABLE_DE).length,
    safetyLamps: (sent.objects ?? []).filter(isSafetyLamp).length,
  };
}
