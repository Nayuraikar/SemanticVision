// Question bank: every question is derived from objects of a loaded scene registry (id, label, lamp state, role),
// seen from a fixed camera in which the target and all options are visible and unoccluded. Nothing is invented:
// a scene that cannot supply enough suitable objects reports a shortage.
import * as THREE from "three";
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";
import { lampStateFrom } from "../explore/lamps";
import { deltaE, machado, type Rgb } from "../live/colour";
import { nounOf, projectBox, worldBoxOf } from "../live/state";
import { fitFov } from "../sim/view/layout";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { fnv, hex } from "./rng";
import { CONDITIONS, type Bank, type Category, type Difficulty, type Question, type Shortage, type StudyScene, type StudyView } from "./types";

export interface RegObject {
  id: string; noun: string; cls: string; role: string; lamp: string; tags: string[];
  colour: Rgb; mesh: SVMesh; box: THREE.Box3;
}
const W = 1000, H = 562, MIN_TARGET_PX2 = 500, MIN_OPTION_PX2 = 300, MARGIN = 6;
const LIT = new Set(["red", "amber", "green", "default"]);
const SIM = [machado({ kind: "protan", severity: 1 }), machado({ kind: "deutan", severity: 1 })];
export const MIN_OPTIONS = 3;

export function registryOf(scene: UploadedScene, labels: Labels): RegObject[] {
  scene.root.updateMatrixWorld(true);
  const out: RegObject[] = [];
  for (const [id, mesh] of [...scene.meshes].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const l = labels[id];
    if (!l || !mesh.visible || l.class === "sky") continue;
    const c = originalColors(mesh), lamp = l.role === "status_indicator" ? lampStateFrom(c.emissive) : "none";
    out.push({ id, noun: nounOf(l), cls: l.class, role: l.role ?? "neutral", lamp, tags: l.task_tags ?? [],
      colour: (LIT.has(lamp) ? c.emissive : c.albedo) as Rgb, mesh, box: worldBoxOf(mesh).clone() });
  }
  return out;
}

const simDe = (a: Rgb, b: Rgb) => Math.min(...SIM.map((s) => deltaE(s(a), s(b))));
const difficultyOf = (minSimDe: number): Difficulty => (minSimDe < 10 ? "hard" : minSimDe < 25 ? "medium" : "easy");

export function cameraFor(v: StudyView, camera: THREE.PerspectiveCamera): void {
  const c = Math.cos(v.elevation);
  camera.position.set(Math.sin(v.azimuth) * c, Math.sin(v.elevation), Math.cos(v.azimuth) * c).multiplyScalar(v.radius).add(new THREE.Vector3(...v.target));
  camera.lookAt(...v.target);
  camera.updateMatrixWorld(true);
}

interface Seen { o: RegObject; area: number }
/** objects fully inside the frame, large enough, and not hidden behind another mesh */
function visibleFrom(view: StudyView, objs: readonly RegObject[], meshes: THREE.Object3D[], camera: THREE.PerspectiveCamera, need: Set<string>): Map<string, Seen> {
  cameraFor(view, camera);
  const ray = new THREE.Raycaster(), centre = new THREE.Vector3(), out = new Map<string, Seen>();
  for (const o of objs) {
    const r = projectBox(o.box, camera, W, H);
    if (!r) continue;
    const area = r.w * r.h;
    if (area < (need.has(o.id) ? MIN_TARGET_PX2 : MIN_OPTION_PX2)) continue;
    if (r.x < MARGIN || r.y < MARGIN || r.x + r.w > W - MARGIN || r.y + r.h > H - MARGIN) continue;
    o.box.getCenter(centre);
    ray.set(camera.position, centre.clone().sub(camera.position).normalize());
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit && hit.object !== o.mesh) continue;
    out.set(o.id, { o, area });
  }
  return out;
}

const isLampish = (o: RegObject) => o.role === "status_indicator";
const isIndicator = (o: RegObject) => /indicator|brake/.test(o.noun) || o.cls === "indicator";
const isPerson = (o: RegObject) => o.role === "agent" && (o.tags.includes("vulnerable") || /pedestrian|person|worker|shopper|passenger/.test(o.noun));
const isLit = (o: RegObject) => LIT.has(o.lamp);

interface Rule {
  category: Category;
  eligible(o: RegObject): boolean;
  prompt(t: RegObject, d: RegObject[]): string;
  /** distractors, best (most confusable) first; every one must make the prompt false */
  distractors(t: RegObject, seen: RegObject[]): RegObject[];
  options?: number;
  critical(t: RegObject): boolean;
}
const similar = (t: RegObject) => (a: RegObject, b: RegObject) => simDe(t.colour, a.colour) - simDe(t.colour, b.colour) || (a.id < b.id ? -1 : 1);
const unlike = (t: RegObject, seen: RegObject[]) => seen.filter((o) => o.id !== t.id && o.noun !== t.noun && o.role !== t.role && o.role !== "neutral").sort(similar(t));

/** order matters: a target object is used once, so the most informative template for an object comes first */
const RULES: Rule[] = [
  ...(["red", "green"] as const).map((c): Rule => ({ category: "signal_colour", eligible: (o) => isLampish(o) && o.lamp === c, critical: () => true,
    prompt: () => `Which of the marked lights is showing ${c.toUpperCase()}?`,
    distractors: (t, s) => s.filter((o) => o.id !== t.id && isLampish(o) && o.lamp !== c).sort((a, b) => Number(isLit(b)) - Number(isLit(a)) || similar(t)(a, b)) })),
  { category: "danger_object", eligible: (o) => o.role === "hazard", critical: () => true,
    prompt: () => "Which of the marked objects warns of danger?", distractors: unlike },
  { category: "attention_object", eligible: isPerson, critical: () => true,
    prompt: (t) => `Which of the marked objects is a ${t.noun}?`, distractors: unlike },
  { category: "instruction_control", eligible: (o) => o.role === "wayfinding" || o.role === "interactive", critical: () => false,
    prompt: (t) => (t.role === "wayfinding" ? "Which of the marked objects gives directions or an instruction?" : "Which of the marked objects is a control you can operate?"),
    distractors: unlike },
  { category: "active_signal", eligible: (o) => isLampish(o) && !isIndicator(o) && isLit(o), critical: () => true,
    prompt: () => "Which of the marked lights is switched on?",
    distractors: (t, s) => s.filter((o) => o.id !== t.id && isLampish(o) && !isIndicator(o) && o.lamp === "off") },
  { category: "active_indicator", eligible: (o) => isLampish(o) && isIndicator(o) && isLit(o), critical: () => true,
    prompt: () => "Which of the marked vehicle lights is switched on?",
    distractors: (t, s) => s.filter((o) => o.id !== t.id && isLampish(o) && isIndicator(o) && o.lamp === "off") },
  { category: "distinguish_pair", eligible: (o) => o.role !== "neutral" && o.role !== "structure_decor" && o.role !== "surface_path", options: 2,
    critical: (t) => t.role === "hazard" || t.role === "status_indicator",
    prompt: (t, d) => `Which of the two marked objects is the ${t.noun} (the other is a ${d[0].noun})?`,
    distractors: (t, s) => unlike(t, s).filter((o) => simDe(t.colour, o.colour) < 25) },
];

const CAMERA_RADII = [7, 11, 17], AZIMUTHS = 8, ELEVATIONS = [0.18, 0.4];

function bestView(rule: Rule, t: RegObject, objs: readonly RegObject[], meshes: THREE.Object3D[], camera: THREE.PerspectiveCamera, unit: number, id: string) {
  let best: { view: StudyView; options: RegObject[]; score: number } | null = null;
  const centre = t.box.getCenter(new THREE.Vector3()).toArray() as [number, number, number];
  const want = rule.options ?? 4;
  for (const r of CAMERA_RADII) for (let k = 0; k < AZIMUTHS; k++) for (const elevation of ELEVATIONS) {
    const view: StudyView = { id, target: centre, radius: r * unit, azimuth: (k * 2 * Math.PI) / AZIMUTHS, elevation };
    const vis = visibleFrom(view, objs, meshes, camera, new Set([t.id]));
    if (!vis.has(t.id)) continue;
    const ds = rule.distractors(t, [...vis.values()].map((s) => s.o)).slice(0, want - 1);
    if (ds.length + 1 < Math.min(want, MIN_OPTIONS) || (rule.options && ds.length + 1 < rule.options)) continue;
    const score = (ds.length + 1) * 1e6 + Math.min(...[t, ...ds].map((o) => vis.get(o.id)!.area));
    if (!best || score > best.score) best = { view, options: [t, ...ds], score };
  }
  return best;
}

export interface BankOptions { sceneId: StudyScene; seed?: number; unit?: number; perCategory?: number }

/** the questions one loaded scene can supply. Deterministic: same scene + seed -> same bank. */
export function generateSceneQuestions(scene: UploadedScene, labels: Labels, o: BankOptions): { questions: Question[]; shortages: Shortage[] } {
  const { sceneId, seed = 1, unit = 1, perCategory = 14 } = o;
  const objs = registryOf(scene, labels);
  // occluders: every drawn mesh of the scene (housings, buildings, walls), not only the labelled objects
  const meshes: THREE.Object3D[] = [];
  scene.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible && !o.userData.svCue && !o.userData.svEnvRole) meshes.push(o); });
  const camera = new THREE.PerspectiveCamera(fitFov(45, W / H), W / H, 0.05, 2000);
  const questions: Question[] = [], seenTargets = new Set<string>();
  for (const rule of RULES) {
    const targets = objs.filter(rule.eligible).sort((a, b) => fnv(`${seed}|${a.id}`) - fnv(`${seed}|${b.id}`) || (a.id < b.id ? -1 : 1));
    let made = 0;
    for (const t of targets) {
      if (made >= perCategory) break;
      // one question per target object in the whole bank: a repeated target would let the answer be remembered
      if (seenTargets.has(t.id)) continue;
      const qid = `${sceneId}-${rule.category}${rule.category === "signal_colour" ? `_${t.lamp}` : ""}-${t.id}`;
      const found = bestView(rule, t, objs, meshes, camera, unit, qid);
      if (!found) continue;
      const opts = found.options, ds = opts.slice(1);
      const minSimDe = Math.min(...ds.map((d) => simDe(t.colour, d.colour)));
      seenTargets.add(t.id); made++;
      questions.push({
        id: qid, sceneId, view: found.view, prompt: rule.prompt(t, ds), targetId: t.id,
        optionIds: [...opts.map((x) => x.id)].sort(), correctAnswer: t.id, category: rule.category, difficulty: difficultyOf(minSimDe),
        role: t.role, critical: rule.critical(t), conditions: [...CONDITIONS], expect: { noun: t.noun, role: t.role, lamp: t.lamp }, minSimDe,
      });
    }
  }
  const shortages: Shortage[] = [];
  if (questions.length < MIN_BANK_PER_SCENE) shortages.push({ sceneId, have: questions.length, reason: `only ${questions.length} suitable questions (target ${MIN_BANK_PER_SCENE}); the scene lacks enough visible, distinguishable role objects` });
  return { questions, shortages };
}
export const MIN_BANK_PER_SCENE = 10;

export function buildBank(parts: { questions: Question[]; shortages: Shortage[] }[], missing: StudyScene[], seed: number): Bank {
  const questions = parts.flatMap((p) => p.questions);
  const shortages = [...parts.flatMap((p) => p.shortages), ...missing.map((sceneId): Shortage => ({ sceneId, have: 0, reason: "scene not loaded: no registry to derive questions from" }))];
  const hash = hex(fnv(JSON.stringify(questions.map((q) => [q.id, q.optionIds, q.correctAnswer, q.view]))));
  return { version: 1, hash, seed, questions, shortages };
}

/** before a trial: the question must still match the live registry, else it is dropped (never silently re-answered) */
export function validateQuestion(q: Question, reg: ReadonlyMap<string, Pick<RegObject, "noun" | "role" | "lamp">>): string {
  if (!q.optionIds.includes(q.correctAnswer)) return "correct answer is not among the options";
  if (q.correctAnswer !== q.targetId) return "correct answer is not the target";
  for (const id of q.optionIds) if (!reg.has(id)) return `object ${id} is not in the scene registry`;
  const t = reg.get(q.targetId)!;
  if (t.role !== q.expect.role || t.noun !== q.expect.noun || t.lamp !== q.expect.lamp) return "target changed since the bank was built";
  return "";
}
