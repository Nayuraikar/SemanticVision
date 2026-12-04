// Uploaded scene: editable labels -> per-mesh userData.sv -> the existing snapshot exporter.
import type * as THREE from "three";
import { exportSnapshot, type SVMesh } from "../../../adapters/threejs/snapshot";
import type { Animation } from "./animation";
import type { Suggestions } from "../labeller/v1/analysis";
import type { Role } from "../explore/context";
import type { Snapshot } from "../../../adapters/threejs/protocol.gen";

export type LabelSource = "name" | "cue" | "clip" | "cluster-copy" | "file" | "manual" | "llm" | "authored";
export interface Label {
  class: string; state: string; task_tags: string[];
  /** set by scene analysis; without it the role is derived from the class */
  role?: Role;
  /** the open-vocabulary noun the name was mapped to; `class` is the word core reads for it */
  noun?: string;
  /** the docs/CUE_RULES.md rule number, with source "cue" */
  rule?: number;
  /** unset: the loader's name tier */
  source?: LabelSource;
  /** CLIP's score for its best class */
  confidence?: number | null;
}
export type Labels = Record<string, Label>;

export interface UploadedScene {
  root: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  meshes: Map<string, SVMesh>;
  labels: Labels;
  /** reason -> number of objects left out */
  skipped: Record<string, number>;
  /** the file's fp_camera_spawn node, else its first camera; null if it has neither */
  spawn: THREE.Object3D | null;
  /** the file had no usable light, so hemisphere + sun were added */
  defaultLighting: boolean;
  animation: Animation;
  /** problems that do not stop loading (no animation, odd scale, unreadable texture) */
  warnings?: string[];
  /** the factor the model was scaled by to reach metres; 1 = as authored */
  scale?: number;
  /** labeller v1: CLIP's suggestions, never applied on their own */
  suggestions?: Suggestions;
  /** SHA-256 of the file; "" if the browser cannot hash */
  hash?: string;
  /** a scene simulated by the viewer instead of played from glTF clips */
  driver?: SceneDriver;
  /** set for a scene opened from the library */
  library?: { id: string; standIn: boolean };
}

export interface SceneDriver {
  /** advances the simulation; true when meshes were added or removed (the mesh and label tables are updated) */
  update(dt: number): boolean;
  dynamic(id: string): boolean;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  dispose(): void;
}

/** the classes, states and tags that core's importance features recognise; other text is allowed */
export const CLASS_OPTIONS = ["car", "light", "sign", "pedestrian", "indicator", "wall", "object"];
export const STATE_OPTIONS = ["default", "off", "ok", "green", "amber", "warn", "red", "fault", "damaged", "collided"];
export const TAG_OPTIONS = ["hazard", "signal", "info"];

const KEYWORDS: [cls: string, words: string[], tags: string[]][] = [
  ["indicator", ["indicator", "led", "annunciator", "beacon", "beacons"], ["signal"]],
  ["light", ["light", "lights", "lamp", "lamps", "bulb", "bulbs", "trafficlight", "headlight", "taillight", "brakelight"], []],
  ["pedestrian", ["pedestrian", "person", "human", "worker"], ["hazard"]],
  ["sign", ["sign", "signs", "signage"], ["info"]],
  ["car", ["car", "cars", "vehicle", "truck", "bus", "van"], []],
  ["wall", ["wall", "walls", "fence", "barrier"], []],
];
/** these name a lamp that signals, even without a word such as "traffic" ("tail_lamp" contains "lamp") */
const BULB_WORDS = ["bulb", "bulbs", "lamp", "lamps"];
const SIGNAL_WORDS = ["traffic", "trafficlight", "signal", "brake", "brakelight", "stop", "warning", "alarm"];

export function labelFromName(name: string): Label {
  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const has = (list: string[]) => words.some((w) => list.includes(w));
  const hit = has(["status"]) && has(["lamp", "lamps"]) ? KEYWORDS[0] : KEYWORDS.find(([, list]) => has(list));
  const cls = hit?.[0] ?? "object";
  const tags = new Set(hit?.[2] ?? []);
  const lamp = cls === "light" || cls === "indicator";
  if (lamp && (has(SIGNAL_WORDS) || has(BULB_WORDS))) tags.add("signal");
  if (has(["hazard", "danger"])) tags.add("hazard");
  // a colour word is a state only on a lamp ("red_car" is paint)
  const state = STATE_OPTIONS.find((s) => s !== "default" && (lamp || !["off", "ok", "green", "amber", "red"].includes(s)) && words.includes(s));
  return { class: cls, state: state ?? "default", task_tags: [...tags] };
}

export function applyLabels(scene: UploadedScene, labels: Labels): void {
  for (const [id, m] of scene.meshes) {
    const l = labels[id] ?? scene.labels[id];
    m.userData.sv = {
      id,
      cls: l.class.trim() || "object",
      state: l.state.trim() || "default",
      tags: [...l.task_tags],
      ...(l.role ? { role: l.role } : {}),
    };
  }
}

export function snapshotUploaded(
  scene: UploadedScene, labels: Labels, frame: number, observerId: string, budgetMs: number,
): Snapshot {
  applyLabels(scene, labels);
  return exportSnapshot(scene.root, scene.camera, { frame, t: frame / 60, observerId, budgetMs });
}
