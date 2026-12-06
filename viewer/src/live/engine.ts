// The frame loop of the live screen: steps THE simulation once, draws every panel from it, ranks, corrects (v2: in the
// browser, docs/CORRECTION_V2.md; v1: docs/CORRECTION.md; old: the server plus the viewer's lamp step), and reports
// the key pairs of what is on screen, read back from the rendered Corrected picture.
import * as THREE from "three";
import { postCorrect } from "../../../adapters/threejs";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import type { Overrides, SceneObject, Snapshot } from "../../../adapters/threejs/protocol.gen";
import type { Observer } from "./colour";
import { cvdShares } from "../activities/priority";
import { allObjects, correctRequest, BUDGET_MS, type CorrectRequest } from "../activities/sceneSetup";
import type { CorrectMode } from "../activities/tiers";
import { API } from "../calibLib";
import type { CvdUniforms } from "../cvd";
import { darkFloor } from "../explore/darkFloor";
import { withTimeout } from "../explore/request";
import type { ManifestActivity } from "../library/types";
import type { ThreePanels } from "../panels";
import type { Rect, Tile } from "../sim/view/layout";
import { applyLabels, type Labels } from "../uploadScene/uploadedScene";
import { createCorrectionCache } from "./correction";
import { CHIP_H, CUEBAR_H, GUIDE_H, cuesFor, placeCues, tagHeight, type Cue } from "./cues";
import { textWidth } from "./textWidth";
import type { EvaluationV2 } from "./evaluateV2";
import { deltaLab, linearToLab, machado, type Rgb } from "./colour";
import { coverageOf, materialClasses, objectsV2, shownPaletteColours, toOverridesV2, type Coverage, type MaterialClass } from "./paletteApplyV2";
import { applySolved, buildEntries, entryIndexOf, meaningOf, planRollback, rollbackEntryOf, selectPairs, RENDER_SLACK, PROTECT_CAP, type HardObjectPair, type RollbackState, type Correction as CorrectionV2, type ObjectV2, type Previous as PreviousV2,
  type Convergence as ConvergenceV2, previousOfV2 } from "./paletteCorrectorV2";
import { maskMedians, type RenderedColours } from "./rendered";
import { secondSimulator } from "./secondSim";
import { directRunner, type Runner } from "./jobs";
import type { Frame, PaneRect } from "./Overlay";
import { previousOf, type Convergence, type Previous } from "./paletteCorrector";
import { paletteObjects, shownColours, toOverrides } from "./paletteApply";
import type { CorrectionPath } from "./pathChoice";
import { coloursEnhanced, isTier1, type CorrectionVariant, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { coloursB1, type B1Levels, type CorrectionB1 } from "./paletteCorrectorB1";
import { b1Violations, integrityAudit, renderIntegrity, type IntegrityVerdict } from "./b1Protection";
import { auditTier1, lockTier1, type Tier1Report } from "./tier1";
import { colourName, difference, inView, litColours, seenDifference, separateLamps } from "./pairs";
import { priorityInputs } from "./inputs";
import { rankLive, tagsFor, type Ranked, type Tagged } from "./priority";
import type { Simulation } from "./simulation";
import { classBoxes, priorityBoxes, certainty, projectBox, worldBoxOf, type Step } from "./state";
import type { SolverGate } from "../pagp/gate";

const CORRECT_TIMEOUT_MS = 90_000, RANK_S = 0.25, RISK_S = 1.5, ASK_S = 1.5, PAIR_S = 0.8, GAP = 6;
/** a readback this soon after a solve may still be blending */
const SETTLE_S = 0.45;
const tierOf = (p: number) => (p >= 0.6 ? 2 : p >= 0.3 ? 1 : 0);
/** at most this many never-solved tags are no meaningful change of priority */
const TAG_SLACK = 2;
export type ExperienceView = "three" | "split";
export const PANE_NAMES = ["Original", "As I see it", "Corrected (as I see it)", "Corrected, no simulation"] as const;

export interface Settings {
  step: Step; activity: ManifestActivity; observerId: string; uniforms: CvdUniforms | null;
  correct: CorrectMode; path: CorrectionPath; variant?: CorrectionVariant; /** experimental, Enhanced only */ lockTier1?: boolean; observer: Observer | null;
  strength: number; held: boolean; view: ExperienceView; split: number;
  /** step 4: only this class; the colour of an object's class */
  only: string | null; colourOf(id: string): string;
}
export interface Reply {
  n: number; ms: number; mode: CorrectMode; activity: string; path: CorrectionPath; objects: number; held: number;
  /** old path */
  rejected: number; separated: number;
  /** new path: convergence, palette size and shift, objects left out of the 60-colour palette */
  status: Convergence | ConvergenceV2 | null; colours: number; dropped: number; shiftMean: number; shiftMax: number;
}
export interface Report {
  ranked: Ranked[]; tags: Tagged[]; busy: boolean; error: string;
  reply: Reply | null;
  /** of what is on screen now; null before the first reply */
  pairs: EvaluationV2 | null;
  changed: number;
  /** recoloured objects with a texture: they can only be tinted as a whole */
  textured: number;
  cuesOmitted: number;
  /** material classes of the recoloured objects, and of every object of the scene */
  coverage: { corrected: Coverage; scene: Coverage } | null;
  /** rendered-level rollbacks since the screen opened (docs/CORRECTION_V2.md D2) */
  rollbacks: Rollback[];
  /** v2.1: rollbacks retried once with the pair as a hard constraint, and those that held afterwards */
  retry: { retried: number; recovered: number };
  /** observer severity 0 (normal vision): identity output, no solve, no pairs, no cues */
  noCorrection: boolean;
  /** experimental Tier-1 lock on (Enhanced only) and the audit of what is on screen: material level and rendered level */
  tier1Lock: boolean; tier1: Tier1Report | null;
}
export interface Rollback { time: number; pair: [string, string]; reverted: string; objects: number }

export interface EngineHooks {
  solverGate?: SolverGate;
  wantsPagpFrame?: () => boolean;
  onSnapshot?: (snapshot: Snapshot) => void;
}

export function layoutPanes(s: Pick<Settings, "step" | "view" | "split">, w: number, h: number): { tiles: Tile[]; panes: PaneRect[] } {
  const all = { x: 0, y: 0, w, h };
  if (s.step !== "experience") return { tiles: [{ pane: "B", view: all, clip: all, sim: 0 }], panes: [{ ...all, name: "Original" }] };
  if (s.view === "split") {
    const cut = s.split * w;
    return { tiles: [{ pane: "B", view: all, clip: { x: 0, y: 0, w: cut, h }, sim: 1 },
      { pane: "C", view: all, clip: { x: cut, y: 0, w: w - cut, h }, sim: 1 }], panes: [{ ...all, name: "split" }] };
  }
  const tw = (w - 3 * GAP) / 4, th = Math.min(h, 1.5 * tw), y = (h - th) / 2;
  const rects: Rect[] = [0, 1, 2, 3].map((i) => ({ x: i * (tw + GAP), y, w: tw, h: th }));
  return {
    tiles: rects.map((r, i) => ({ pane: (["A", "B", "C", "D"] as const)[i], view: r, clip: r, sim: i === 0 || i === 3 ? 0 : 1 })),
    panes: rects.map((r, i) => ({ ...r, name: PANE_NAMES[i] })),
  };
}

export function createEngine(
  sim: Simulation, renderer: Pick<ThreePanels, "render" | "setOverrides"> & Partial<Pick<ThreePanels, "readLevels">>, settings: () => Settings,
  report: (r: Report) => void,
  runner: Runner = directRunner(),
  hooks: EngineHooks = {},
) {
  const cache = createCorrectionCache();
  const root = sim.scene.root, box = new THREE.Box3(), centre = new THREE.Vector3();
  let ranked: Ranked[] = [], tags: Tagged[] = [], rankedFor = "", risk = new Map<string, number>();
  let nextRank = 0, nextRisk = 0, riskStale = true, riskFor = "", nextAsk = 0, nextPairs = 0, meshCount = -1;
  let askedTags = new Set<string>();
  let base = "", asked = "", session = "", sequence = 0, gone = false, busy = false, error = "";
  let inFlight: { abort(): void } | null = null;
  let reply: Reply | null = null;
  let pairs: EvaluationV2 | null = null, cues: Cue[] = [], changed = 0, textured = 0, cuesOmitted = 0, checking = false, cueDrops = { offscreen: 0, clipped: 0, nospot: 0 };
  let previous: Previous[] = [], solvedSignature = "", solvedFor = "", again = false, lampKey = "";
  let shown: Overrides["palette_overrides"] = [];
  let said = "", noCorrection = false, tier1: Tier1Report | null = null;
  // v2 state
  let previous2: PreviousV2[] = [], solved2: CorrectionB1 | null = null, solvedAt = 0, force = false;
  /** the last rendered id buffer (B1 builds its pairs from it, eval/objects.pairs_near) */
  let lastLevels: B1Levels | null = null;
  /** the objects and shown palette colours of the last pair check (diagnostics / evaluation) */
  let lastCheck: { objects: ObjectV2[]; shown: Map<string, Rgb> } | null = null;
  const reverted = new Set<string>(), rollbacks: Rollback[] = [];
  const hardPairs = new Map<string, HardObjectPair>(), pending: { key: string; a: string; b: string; solved: boolean }[] = [];
  const retry = { retried: 0, recovered: 0 };
  const { solverGate, wantsPagpFrame, onSnapshot } = hooks;
  /** the last rollback, until its pairs are seen repaired (planRollback) */
  let verify: RollbackState | null = null;
  /** protection events since the correction was last cleared: candidates refused, objects put back to their authored colour, B1 guard violations by reason */
  const guard = { rejections: 0, restored: new Set<string>(), violations: { tier1: 0, integrity: 0, invalid: 0 } };
  const resetGuard = () => { guard.rejections = 0; guard.restored.clear(); guard.violations = { tier1: 0, integrity: 0, invalid: 0 }; };
  const B1_HOLD_S = 1.5, B1_PROBE_S = 1.2, B1_ACTIONS = 2;
  let lastIntegrity: IntegrityVerdict[] = [];
  let measured: RenderedColours | null = null, safeAtSolve: Set<string> | null = null, placedIds = new Set<string>();
  let classes = new Map<string, MaterialClass>(), classedFor = -1, coverage: Report["coverage"] = null;
  const materials = () => {
    if (classedFor !== sim.scene.meshes.size) { classedFor = sim.scene.meshes.size; classes = materialClasses(sim.scene.meshes); }
    return classes;
  };
  /** Tier-1 colours exact: the experimental Enhanced option, and always with B1 (offline B1 holds Tier 1 exactly) */
  const lockOn = (s: Settings = settings()) => s.path === "v2" && ((!!s.lockTier1 && s.variant === "enhanced") || s.variant === "b1");
  /** the colours a solve shows with some entries taken back: B1 per object, v2/Enhanced through their entry offsets */
  const coloursOf = (objects: readonly ObjectV2[], c: CorrectionB1, observer: Observer, taken: ReadonlySet<string>) => (c.b1 ? coloursB1(objects, c, taken) : coloursEnhanced(objects, c, observer, taken));
  /** lock on: every Tier-1 object is held, so the solver treats it as a fixed colour and plans around it */
  const objectsOf = (sent: Snapshot, priority: (id: string) => number, labels: Labels) => { const all = objectsOfRaw(sent, priority, labels); return lockOn() ? all.map((o) => (isTier1(o as ObjectEnh) ? { ...o, held: true } : o)) : all; };
  const tierObjects = (objects: readonly ObjectV2[]) => objects.map((o) => ({ id: o.id, tier1: isTier1(o as ObjectEnh), rgb: o.rgb }));
  /** the final guarantee, after the solve: no override at all on a Tier-1 object */
  /** the rollback hold: objects taken back by a rollback stay at their restored colours while it is verified, whatever a solve says */
  const holdOf = () => (verify?.held && verify.phase !== "probing" ? verify.held : null);
  const guarded = (objects: readonly ObjectV2[], colours: Map<string, Rgb>) => {
    let out = lockOn() ? lockTier1(colours, tierObjects(objects)) : colours;
    if (settings().variant === "b1") {
      // B1 only: an invalid colour (not finite / outside the gamut) or one for an object that is not in the snapshot never reaches a material
      const known = new Set(objects.map((o) => o.id));
      out = new Map([...out].filter(([id, c]) => { const ok = known.has(id) && c.every((v) => Number.isFinite(v) && v >= -1e-6 && v <= 1 + 1e-6); if (!ok) guard.violations.invalid++; return ok; }));
    }
    const h = holdOf();
    if (!h?.size) return out;
    const kept = new Map(out);
    for (const id of h.keys()) kept.delete(id);
    return kept;
  };
  const objectsOfRaw = (sent: Snapshot, priority: (id: string) => number, labels: Labels) => objectsV2(sent, {
    priority, labels, role: (id) => labels[id]?.role ?? (sim.scene.meshes.has(id) ? sim.desc(id).role : "neutral"), health: (id) => sim.perception.objects.get(id)?.health ?? null,
    unsupported: (id) => materials().get(id) === "vertex-coloured" });
  const viewNow = () => ({ aspect: sim.camera.aspect, visible: measured ? new Set(measured.keys()) : undefined,
    rendered: measured ? new Map([...measured].map(([id, r]) => [id, r.before] as [string, Rgb])) : undefined });

  const publish = () => {
    const r: Report = { ranked, tags, busy, error, reply, pairs, changed, textured, cuesOmitted, coverage, rollbacks: [...rollbacks], retry: { ...retry }, noCorrection, tier1Lock: lockOn(), tier1 };
    const key = JSON.stringify([rankedFor, ranked.slice(0, 14).map((p) => [p.id, p.priority.toFixed(2)]), tags.length, busy, error, reply?.n,
      pairs && [pairs.counts, pairs.worsened, pairs.key.map((p) => [p.a, p.b, p.after.toFixed(1)]), pairs.rows.length], changed, textured, cuesOmitted, rollbacks.length, retry.retried, retry.recovered, noCorrection, lockOn(), tier1 && [tier1.materialChanged.length, tier1.renderedChanged.map((c) => c.cause), tier1.exact]]);
    if (key !== said) { said = key; report(r); }
  };

  /** labels with each signal lamp's state as it is right now */
  const labelsNow = (): Labels => Object.fromEntries(Object.entries(sim.labels).map(([id, l]) => {
    const seen = l.role === "status_indicator" ? sim.perception.objects.get(id)?.lamp : undefined;
    return [id, seen && seen !== "default" ? { ...l, state: seen } : l];
  }));

  const rank = (s: Settings) => {
    ranked = rankLive(priorityInputs(sim, risk), s.activity);
    tags = tagsFor(ranked);
    rankedFor = s.activity.id;
  };

  const seenNow = () => {
    const out: string[] = [];
    for (const [id, m] of sim.scene.meshes) {
      if (m.visible && projectBox(worldBoxOf(m, box), sim.camera, 1000, 1000)) out.push(id);
    }
    return out;
  };

  const priorityOfId = () => {
    const by = new Map(ranked.map((p) => [p.id, p.priority]));
    return (id: string) => by.get(id) ?? 0;
  };
  /** every status lamp's state: a change asks for a correction at once */
  const lampStates = () => [...sim.perception.objects].filter(([, o]) => o.health).map(([id, o]) => `${id}${o.lamp}`).join();

  /** the palette signature of docs/CORRECTION.md "Temporal coherence" */
  const signature = (request: CorrectRequest, priority: (id: string) => number, observer: Observer) => {
    const step = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 20);
    return JSON.stringify([observer, [...new Set(paletteObjects(request.sent as Snapshot, priority)
      .map((o) => `${o.rgb.map(step).join(".")}:${Math.round(o.priority * 10)}:${o.held ? 1 : 0}:${o.lamp ? 1 : 0}`))].sort(), lampStates()]);
  };

  interface Done { overrides: Overrides; reply: Omit<Reply, "n" | "ms" | "mode" | "activity" | "path" | "objects" | "held">; retry: boolean }
  const oldPath = (request: CorrectRequest): { promise: Promise<Done>; abort(): void } => {
    const call = withTimeout((signal) => postCorrect(API, request.sent, signal), CORRECT_TIMEOUT_MS);
    return { abort: () => call.abort(), promise: call.promise.then((answer) => {
      const floor = darkFloor(request.sent, answer);
      const lamps = separateLamps(request.sent as Snapshot, floor.overrides, settings().uniforms!);
      return { overrides: lamps.overrides, retry: !!answer.diagnostics?.slew_clamped, reply: { rejected: floor.rejected.length,
        separated: lamps.separated.size, status: null, colours: 0, dropped: 0, shiftMean: 0, shiftMax: 0 } };
    }) };
  };
  const newPath = (request: CorrectRequest, priority: (id: string) => number, observer: Observer): { promise: Promise<Done>; abort(): void } => {
    let cancelled = false;
    const objects = paletteObjects(request.sent as Snapshot, priority);
    return { abort: () => { cancelled = true; }, promise: runner.run({ kind: "correct", objects, observer, previous }).then((got) => {
      if (cancelled) throw new Error("request cancelled");
      previous = previousOf(got.solved);
      const { solved } = got;
      return { overrides: toOverrides(request.sent as Snapshot, got.colours), retry: solved.status === "update cap", reply: {
        rejected: 0, separated: 0, status: solved.status, colours: solved.colours.length, dropped: got.dropped,
        shiftMean: solved.shift.mean, shiftMax: solved.shift.max } };
    }) };
  };

  /** what makes v2 solve again (D3 a-c): the key-pair set, lamp states, priority tiers, observer */
  const signature2 = (objects: ObjectV2[], observer: Observer) => {
    const { entries } = buildEntries(objects);
    const of = (k: number) => `${meaningOf(entries[k])}:${entries[k].rgb.map((v) => Math.round(v * 20)).join(".")}:${tierOf(entries[k].weight)}`;
    return JSON.stringify([observer, selectPairs(entries, observer, viewNow()).key.map((p) => [of(p.i), of(p.j)].sort().join("~")).sort(), lampStates()]);
  };
  /** `continuing`: an update-capped solve going on, not a new one: rolled back colours stay rolled back (D2) */
  const v2Path = (request: CorrectRequest, objects: ObjectV2[], observer: Observer, continuing: boolean): { promise: Promise<Done>; abort(): void } => {
    let cancelled = false;
    const b1 = settings().variant === "b1", lv = b1 && lastLevels ? { ...lastLevels, ids: Uint32Array.from(lastLevels.ids) } : null;
    const job = { kind: "correct2" as const, objects, observer, view: viewNow(), previous: previous2, variant: settings().variant,
      reverted: new Set(continuing ? reverted : []), hard: [...hardPairs.values()], levels: lv };
    return { abort: () => { cancelled = true; }, promise: runner.run(job).then((got) => {
      if (cancelled) throw new Error("request cancelled");
      const before = JSON.stringify(previous2);
      previous2 = previousOfV2(got.solved);
      solved2 = got;
      if (!continuing) reverted.clear();
      safeAtSolve = null; force = false;
      for (const p of pending) p.solved = true;
      return { overrides: toOverridesV2(request.sent as Snapshot, objects, guarded(objects, got.colours)),
        retry: got.solved.status === "update cap" && JSON.stringify(previous2) !== before, reply: {
        rejected: got.b1?.rejected.length ?? 0, separated: got.b1?.resolved ?? 0, status: got.solved.status, colours: got.solved.entries.length, dropped: got.dropped,
        shiftMean: got.solved.shift.mean, shiftMax: got.solved.shift.max } };
    }) };
  };
  /** objects that appeared since the solve take their entry's colour, without solving again */
  const extend = (sent: Snapshot, objects: ObjectV2[], observer: Observer, ids: ReadonlySet<string>) => {
    const colours = solved2 ? coloursOf(objects, solved2, observer, reverted) : new Map<string, Rgb>();
    const part = { ...sent, objects: (sent.objects ?? []).filter((o) => ids.has(o.id)) };
    cache.absorb(part, toOverridesV2(part, objects, guarded(objects, colours)), false);
    for (const id of ids) { const m = sim.scene.meshes.get(id); if (m && !cache.solved(id, m)) cache.leave(id, m); }
  };

  /** severity 0: drop everything a correction left behind, so the panels draw the authored colours */
  const clearCorrection = () => {
    inFlight?.abort(); inFlight = null; busy = false;
    cache.clear(); shown = [];
    asked = ""; base = ""; solvedFor = ""; solvedSignature = ""; askedTags = new Set();
    previous = []; previous2 = []; solved2 = null; reverted.clear(); hardPairs.clear(); pending.length = 0; verify = null; lastIntegrity = []; resetGuard();
    reply = null; pairs = null; cues = []; changed = 0; textured = 0; coverage = null; cuesOmitted = 0; error = ""; measured = null; tier1 = null;
  };

  const ask = (s: Settings, captureForPagp = false) => {
    if (inFlight || solverGate?.holding || !s.uniforms || !s.observer || rankedFor !== s.activity.id) return;
    const nextBase = `${s.activity.id}|${s.correct}|${s.observerId}|${s.path}|${s.variant}|${lockOn(s)}`;
    const wanted = tags.map((t) => `${t.id}:${t.tag}`);
    const newTags = wanted.filter((t) => !askedTags.has(t)).length;
    const unsolved = seenNow().filter((id) => !cache.solved(id, sim.scene.meshes.get(id)!));
    // old path: only another activity or setting, a meaningfully different tag set, or an object in a state not solved before
    if (!captureForPagp && s.path === "old" && nextBase === asked && newTags <= TAG_SLACK && !unsolved.length) return;
    if (nextBase !== base) { session = `live-${Math.random().toString(36).slice(2)}`; verify = null; }
    const request: CorrectRequest = correctRequest(sim.scene, labelsNow(), sim.camera, s.observerId, tags, session, s.correct);
    onSnapshot?.(request.sent as Snapshot);
    const priority = priorityOfId();
    const fresh = s.path === "v2" ? objectsOf(request.sent as Snapshot, priority, labelsNow()) : [];
    const mark = s.path === "new" ? signature(request, priority, s.observer) : s.path === "v2" ? signature2(fresh, s.observer) : "";
    // new path: only when the palette, the priorities or a lamp state changed, or the last solve was capped
    if (s.path === "new" && nextBase === asked && mark === solvedSignature && !again && !unsolved.length) return;
    if (s.path === "v2" && nextBase === asked && mark === solvedSignature && !again && !force) {
      if (unsolved.length) extend(request.sent as Snapshot, fresh, s.observer, new Set(unsolved));
      return;
    }
    const owner = `${s.observerId}|${s.path}|${s.variant}|${lockOn(s)}|${s.observer.kind}|${s.observer.severity}`;
    if (solvedFor !== owner) { previous = []; previous2 = []; solved2 = null; reverted.clear(); hardPairs.clear(); pending.length = 0; verify = null; resetGuard(); retry.retried = 0; retry.recovered = 0; solvedFor = owner; }
    // every tag already solved for under this activity: a lamp cycling in and out of the top is not asked about again
    askedTags = new Set([...(nextBase === asked ? askedTags : []), ...wanted]);
    asked = nextBase;
    // in view by their bounds but left out of the snapshot (behind the near plane): nothing to solve, so not asked again
    const sentIds = new Set((request.sent.objects ?? []).map((o) => o.id)), skipped = seenNow().filter((id) => !sentIds.has(id));
    busy = true;
    const began = performance.now();
    const call = s.path === "old" ? oldPath(request) : s.path === "v2" ? v2Path(request, fresh, s.observer, again && !force && nextBase === asked && mark === solvedSignature) : newPath(request, priority, s.observer);
    inFlight = call;
    solverGate?.solveStarted();
    call.promise.then((done) => {
      if (noCorrection) return;
      const now = settings();
      if (gone || now.activity.id !== s.activity.id || now.observerId !== s.observerId || now.path !== s.path || now.variant !== s.variant || lockOn(now) !== lockOn(s)) { asked = ""; return; }
      // a new palette solve replaces the last one whole: its guarantees hold only for its own colours together
      cache.absorb(request.sent, done.overrides, s.path !== "old" || nextBase !== base);
      solvedAt = sim.time;
      for (const id of skipped) { const m = sim.scene.meshes.get(id); if (m) cache.leave(id, m); }
      base = nextBase;
      solvedSignature = mark;
      again = done.retry;
      const held = (request.sent.objects ?? []).filter((o) => o.hold).length;
      reply = { n: ++sequence, ms: performance.now() - began, mode: s.correct, activity: s.activity.id, path: s.path,
        objects: request.sent.objects?.length ?? 0, held, ...done.reply };
      if (verify?.phase !== "rejected") error = ""; // a rejected candidate stays reported until the scene or observer changes
      nextPairs = 0;
      if (done.retry && s.path === "old") asked = "";
    }).catch((e) => {
      const why = e instanceof Error ? e.message : String(e);
      if (gone || noCorrection || why === "request cancelled") return;
      asked = "";
      error = `Correction failed: ${why}. The last result is kept.`;
    }).finally(() => { inFlight = null; busy = false; solverGate?.solveEnded(); });
  };

  /** the corrected picture's own colours per object, read back right after it was drawn */
  const readRendered = (ids: string[]): RenderedColours | null => {
    const meshes = ids.map((id) => sim.scene.meshes.get(id)!);
    const levels = renderer.readLevels?.(root, sim.camera, meshes);
    if (levels) lastLevels = { ids: levels.ids, width: levels.width, height: levels.height, names: ids };
    return levels ? maskMedians(levels.ids, levels.width, levels.height, ids, levels.before, levels.after) : null;
  };

  /** objects shown at their authored colour from the next frame, with no fade; those out of the current snapshot are settled in the cache too,
   *  so that they do not come back corrected when they are next drawn */
  const restoreNow = (ids: Iterable<string>, inSent: ReadonlySet<string>) => {
    for (const id of ids) {
      guard.restored.add(id);
      const m = sim.scene.meshes.get(id);
      if (m && !inSent.has(id)) cache.settle(id, m);
      cache.restore([id]);
    }
  };
  /** REJECT the candidate: EVERY object of every recoloured entry of the current solve goes back to its authored colour, at once, and stays there
   *  (held: no later solve can re-apply it) until the scene, the observer or the variant changes. Entries taken back earlier are included. */
  const refuse = (sent: Snapshot, objects: ObjectV2[], observer: Observer, why: string, from: Partial<RollbackState> | null = verify) => {
    if (!solved2) return;
    const { entries, solved } = solved2, held = new Map(from?.held ?? verify?.held ?? []), taken = new Set(from?.taken ?? []);
    entries.forEach((e, k) => {
      if (!(solved.entries[k].shift > 0)) return;
      reverted.add(e.key); taken.add(e.key);
      for (const m of e.members) held.set(m.id, [...m.rgb] as [number, number, number]);
    });
    verify = { pairs: from?.pairs ?? [], attempt: (from?.attempt ?? 0) + 1, held, phase: "rejected", ids: from?.ids, taken: [...taken], since: sim.time };
    guard.rejections++;
    error = `Correction rejected: ${why}; ${held.size} objects keep their authored colours.`;
    console.warn(`[correction v2] ${error}`);
    cache.absorb(sent, toOverridesV2(sent, objects, guarded(objects, coloursOf(objects, solved2, observer, reverted))), false);
    restoreNow(held.keys(), new Set((sent.objects ?? []).map((o) => o.id)));
    solvedAt = sim.time;
  };

  /** D2: one step per readback. D3 (d): a protection pair that came close to its floor asks for a new solve */
  const protect = (got: EvaluationV2, objects: ObjectV2[], sent: Snapshot, observer: Observer, capped = false) => {
    // while an update-capped solve is going on only the pairs of a rollback under verification are judged (an unverified rollback must not wait for the cap)
    const worst = capped ? got.renderedWorst.filter(([x, y]) => verify?.pairs.some((q) => (q[0] === x && q[1] === y) || (q[0] === y && q[1] === x))) : got.renderedWorst;
    // v2.1 (3): a retried pair that is no longer worsened, with its colour applied again, is recovered
    for (let k = pending.length - 1; k >= 0; k--) {
      const p = pending[k];
      if (!p.solved) continue;
      const worse = got.renderedWorst.some(([x, y]) => (x === p.a && y === p.b) || (x === p.b && y === p.a));
      pending.splice(k, 1);
      if (worse || !solved2) continue;
      const moved = [p.a, p.b].some((id) => { const o = objects.find((x) => x.id === id); const e = o ? entryIndexOf(solved2!.entries, o) : -1; return e >= 0 && solved2!.solved.entries[e].shift > 0; });
      if (moved) retry.recovered++;
    }
    // a candidate refused by the escalation stays refused (its objects stay held) until the scene or observer changes: bounded by construction
    if (verify?.phase === "rejected") return;
    const inVerify = (p: readonly [string, string]) => !!verify?.pairs.some((q) => (q[0] === p[0] && q[1] === p[1]) || (q[0] === p[1] && q[1] === p[0]));
    const reabsorb = () => cache.absorb(sent, toOverridesV2(sent, objects, guarded(objects, coloursOf(objects, solved2!, observer, reverted))), false);
    if (worst.length && solved2) {
      // v2.1 (3): first time a pair falls below its floor: take the colour back now, and solve once more with the pair as a hard constraint
      for (const bad of worst) {
        const pairKey = [...bad].sort().join("|");
        // B1 takes no hard pairs (one shot, deterministic): a forced re-solve would return the same palette, so none is asked for
        if (hardPairs.has(pairKey) || solved2.b1) continue;
        const [x, y] = bad, r = measured?.get(x), q = measured?.get(y), ox = objects.find((o) => o.id === x), oy = objects.find((o) => o.id === y);
        const ix = ox ? entryIndexOf(solved2.entries, ox) : -1, iy = oy ? entryIndexOf(solved2.entries, oy) : -1;
        if (r && q && ix >= 0 && iy >= 0 && ix !== iy) {
          const sim1 = machado(observer), de = (a: Rgb, b: Rgb) => deltaLab(linearToLab(sim1(a)), linearToLab(sim1(b)));
          const floor = Math.min(de(r.before, q.before), PROTECT_CAP) - RENDER_SLACK, shortfall = Math.max(0, floor - de(r.after, q.after));
          const on = solved2.solved.entries;
          hardPairs.set(pairKey, { a: x, b: y, need: de(on[ix].corrected, on[iy].corrected) + shortfall });
          pending.push({ key: pairKey, a: x, b: y, solved: false });
          retry.retried++;
          force = true;
        }
      }
      const { entries, solved } = solved2;
      // a member is damaged when its own rendered colour moved; its entry is the one that made that colour
      const sim1 = machado(observer);
      const damaged = (id: string) => { const m = measured?.get(id); return !!m && deltaLab(linearToLab(sim1(m.before)), linearToLab(sim1(m.after))) > 1e-3; };
      const plan = planRollback(worst, objects, entries, solved.entries, reverted, damaged, verify);
      const prev = verify;
      if (plan.unrepaired.length) {
        console.warn(`[correction v2] rollback could not repair ${plan.unrepaired.length} pair(s): nothing left to take back; candidate rejected`);
        error = `Correction rejected: ${plan.unrepaired.length} protected pair(s) are still worse than the original and cannot be repaired.`;
        if (prev) { refuse(sent, objects, observer, `${plan.unrepaired.length} protected pair(s) are still worse than the original and cannot be repaired`, prev); return; }
      }
      if (plan.take.length) {
        for (const k of plan.take) reverted.add(entries[k].key);
        // the hold: every object whose colour came from a taken entry stays at its restored (original) colour until verified
        const held = new Map(prev?.held ?? []), grew = held.size;
        const keep = (id: string) => { const o = objects.find((x) => x.id === id); if (o) held.set(id, [...o.rgb] as [number, number, number]); };
        for (const k of plan.take) for (const m of entries[k].members) keep(m.id);
        for (const id of worst.flat()) { const o = objects.find((x) => x.id === id); if (o && plan.take.includes(rollbackEntryOf(id, objects, entries, solved.entries, new Set()))) keep(id); }
        // a rollback that holds nothing new cannot help: refuse the candidate instead of looping. A refusal takes back the WHOLE candidate: every
        // object of every recoloured entry, not only those the last step reached (Phase 3D: no partially applied candidate stays on screen)
        const stuck = held.size === grew && !!prev?.held;
        const state = plan.state!;
        const log = (ks: number[], stage: string) => ks.forEach((k) => {
          rollbacks.push({ time: sim.time, pair: worst[0], reverted: entries[k].key, objects: entries[k].members.length });
          console.info(`[correction v2] rollback (${stage}): ${worst.length} pair(s) fell below the rendered floor; reverted ${entries[k].key} (${entries[k].members.length} objects)`);
        });
        if (plan.stage === "reject" || stuck) {
          const rest = entries.flatMap((e, k) => (!reverted.has(e.key) && solved.entries[k].shift > 0 ? [k] : []));
          log([...plan.take, ...rest.filter((k) => !plan.take.includes(k))], stuck ? "stuck" : plan.stage);
          refuse(sent, objects, observer, `${worst.length} pair(s) stayed worse than the original after ${state.attempt + 1} rollback(s)`, { ...state, held, taken: [...(prev?.taken ?? [])] });
          return;
        }
        verify = { pairs: plan.stage === "damaged" && prev ? [...prev.pairs, ...state.pairs] : state.pairs, attempt: state.attempt, held, phase: "holding" };
        reabsorb();
        restoreNow(held.keys(), new Set((sent.objects ?? []).map((o) => o.id)));
        log(plan.take, plan.stage);
        solvedAt = sim.time;
        return;
      }
    }
    // verification: this check found none of the rollback's pairs worsened. With no solve pending, probe: release the hold once
    // and require the next check, with the solver's own colours back, to stay clean; only then is the hold gone
    if (verify && !capped && !force && !worst.some(inVerify)) {
      if (verify.phase === "probing") { console.info(`[correction v2] rollback verified; hold on ${verify.held?.size ?? 0} object(s) released`); verify = null; }
      else if (solved2) { verify = { ...verify, phase: "probing" }; reabsorb(); solvedAt = sim.time; return; }
      else verify = null;
    }
    if (capped) return;
    if (!safeAtSolve) safeAtSolve = new Set(got.safe);
    else if (got.tight.some((k) => safeAtSolve!.has(k))) { force = true; safeAtSolve = null; }
  };

  /** Phase 3D: the protection policy of the B1 variant. NOT the never-worse rule: a pair that is less separated than before is B1's own objective
   *  at work and is never a reason to take colours back. Acts only on (1) a Tier-1 object whose own material changed, (2) an overridden object whose
   *  rendered colour is not what its material change predicts (renderIntegrity), (3) invalid colours (guarded). The response is bounded: take back the
   *  entries of the failing objects (by object identity) and hold them; after B1_HOLD_S probe once with the colours back; a failing probe, a step
   *  that holds nothing new, or B1_ACTIONS steps refuse the whole candidate (`refuse`). */
  const protectB1 = (objects: ObjectV2[], sent: Snapshot, observer: Observer, mine: Map<string, Rgb>, audit: Tier1Report | null) => {
    if (!solved2?.b1 || busy) return;
    const { entries, solved } = solved2, t = sim.time;
    const eligible = (id: string) => { const c = materials().get(id); return c === "plain" || c === "shared"; };
    lastIntegrity = integrityAudit(objects, mine, measured, eligible);          // Phase 3F: read-only record (verdict + reason per overridden object)
    const found = b1Violations(audit, renderIntegrity(objects, mine, measured, eligible));
    const inSent = new Set((sent.objects ?? []).map((o) => o.id));
    const reabsorb = () => cache.absorb(sent, toOverridesV2(sent, objects, guarded(objects, coloursOf(objects, solved2!, observer, reverted))), false);
    const hold = (ids: Iterable<string>, prev: ReadonlyMap<string, readonly [number, number, number]>) => {
      const held = new Map(prev);
      for (const id of ids) { const o = objects.find((x) => x.id === id); if (o) held.set(id, [...o.rgb] as [number, number, number]); }
      return held;
    };
    const cause = (m: Map<string, "tier1" | "integrity">) => [...m].map(([id, r]) => `${id} (${r})`).join(", ");
    if (verify?.phase === "rejected") {
      // refused: the candidate's objects are held; anything else that fails is held at its authored colour too (no further escalation)
      if (found.size) { const held = hold(found.keys(), verify.held ?? new Map()); verify = { ...verify, held }; restoreNow(found.keys(), inSent); reabsorb(); for (const r of found.values()) guard.violations[r]++; }
      return;
    }
    if (verify && !found.size) {
      const since = verify.since ?? 0;
      if (verify.phase === "holding" && t - since >= B1_HOLD_S) {
        // probe: the taken entries come back, the hold is lifted; the next checks must show them clean
        for (const key of verify.taken ?? []) reverted.delete(key);
        verify = { ...verify, phase: "probing", since: t };
        reabsorb();
      } else if (verify.phase === "probing" && t - since >= B1_PROBE_S) {
        console.info(`[correction v2] B1 guard verified; hold on ${verify.held?.size ?? 0} object(s) released`);
        verify = null; error = "";
      }
      return;
    }
    if (!found.size) return;
    for (const r of found.values()) guard.violations[r]++;
    if (verify?.phase === "probing" && (verify.ids ?? []).some((id) => found.has(id))) {
      refuse(sent, objects, observer, `B1 guard: ${cause(found)} failed again after the colours were put back`, verify); return;
    }
    const take = new Set<number>();
    for (const id of found.keys()) { const k = rollbackEntryOf(id, objects, entries, solved.entries, reverted); if (k >= 0) take.add(k); }
    const prev = verify, held = hold(found.keys(), prev?.held ?? new Map()), grew = prev?.held?.size ?? 0;
    for (const k of take) { reverted.add(entries[k].key); for (const m of entries[k].members) held.set(m.id, [...m.rgb] as [number, number, number]); }
    const attempt = prev ? prev.attempt + 1 : 0, taken = [...new Set([...(prev?.taken ?? []), ...[...take].map((k) => entries[k].key)])], ids = [...new Set([...(prev?.ids ?? []), ...found.keys()])];
    if ((prev && held.size === grew) || attempt >= B1_ACTIONS) { refuse(sent, objects, observer, `B1 guard: ${cause(found)}`, { ...(prev ?? { pairs: [] }), held, taken, ids, attempt }); return; }
    verify = { pairs: [], attempt, held, phase: "holding", ids, taken, since: t };
    error = `B1 guard: ${cause(found)}: colours taken back.`;
    reabsorb();
    restoreNow(held.keys(), inSent);
    for (const k of take) {
      rollbacks.push({ time: t, pair: [entries[k].members[0].id, entries[k].members[0].id], reverted: entries[k].key, objects: entries[k].members.length });
      console.info(`[correction v2] B1 guard: ${cause(found)}; reverted ${entries[k].key} (${entries[k].members.length} objects)`);
    }
  };

  /** the key pairs of what is on screen now, original against displayed. Call right after render() */
  const check = (s: Settings) => {
    if (!s.observer || !reply) { pairs = null; cues = []; changed = 0; textured = 0; coverage = null; return; }
    if (checking) return;
    applyLabels(sim.scene, labelsNow());
    const sent = exportSnapshot(root, sim.camera, { frame: 0, t: sim.time, observerId: s.observerId, budgetMs: BUDGET_MS });
    sent.objects = (sent.objects ?? []).filter((o) => sim.scene.meshes.get(o.id)?.visible);
    const applied = { schema_version: "1.0", frame: 0, palette_overrides: shown, cues: [] } as unknown as Overrides;
    const visibleSent = { ...sent, objects: inView(sent) };
    const objects = objectsOf(visibleSent, priorityOfId(), labelsNow());
    const mine = shownPaletteColours(visibleSent, objects, applied);
    lastCheck = { objects, shown: mine };
    const lit = s.path === "v2" ? null : paletteObjects(visibleSent, priorityOfId());
    const native = lit ? { original: new Map(lit.map((o) => [o.id, o.rgb])), shown: shownColours(sent, applied) } : undefined;
    changed = shown?.length ?? 0;
    textured = (shown ?? []).filter((p) => sim.scene.meshes.get(p.id)?.material.map).length;
    coverage = { corrected: coverageOf(materials(), (shown ?? []).map((p) => p.id)), scene: coverageOf(materials(), sim.scene.meshes.keys()) };
    measured = readRendered(objects.map((o) => o.id));
    tier1 = s.path === "v2" ? auditTier1(tierObjects(objects), mine, measured) : null;
    // B1 has its own protection policy (protectB1); every other variant keeps the never-worse rule of protect()
    const policyB1 = s.path === "v2" && s.variant === "b1";
    if (policyB1) protectB1(objects, visibleSent, s.observer, mine, tier1);
    const settled = sim.time - solvedAt >= SETTLE_S && !busy, at = solvedAt;
    checking = true;
    runner.run({ kind: "evaluate2", objects, shown: mine, observer: s.observer, view: { aspect: sim.camera.aspect },
      rendered: measured, placed: new Set(placedIds), native }).then((got) => {
      if (gone) return;
      pairs = got;
      cues = cuesFor(got, objects);
      // the never-worse rule: Standard and Enhanced only (never B1, and never on a stale B1 solve after switching back)
      if (s.path === "v2" && !policyB1 && !solved2?.b1 && settled && (!again || verify) && at === solvedAt) protect(got, objects, visibleSent, s.observer!, again);
    }).catch((e) => {
      const why = e instanceof Error ? e.message : String(e);
      if (!gone && why !== "request cancelled") error = `The pair check failed: ${why}.`;
    }).finally(() => { checking = false; });
  };

  /** two named objects in the last rendered readback: their simulated difference, and whether both cue tags show */
  const compareRendered = (a: string, b: string) => {
    const s = settings(), x = measured?.get(a), y = measured?.get(b);
    if (!s.observer || !x || !y) return null;
    const de = (f: (c: readonly number[]) => Rgb, p: Rgb, q: Rgb) => deltaLab(linearToLab(f(p)), linearToLab(f(q)));
    const sim1 = machado(s.observer), sim2 = secondSimulator(s.observer);
    return { before: de(sim1, x.before, y.before), after: de(sim1, x.after, y.after), second: sim2 ? de(sim2, x.after, y.after) : null,
      cued: placedIds.has(a) && placedIds.has(b), cues: cues.filter((c) => c.id === a || c.id === b).map((c) => c.text), pixels: [x.pixels, y.pixels] };
  };

  /** two named objects as they are now: how far apart authored and shown are, for typical vision and the observer */
  const compare = (a: string, b: string) => {
    const s = settings();
    if (!s.uniforms) return null;
    applyLabels(sim.scene, labelsNow());
    const sent = exportSnapshot(root, sim.camera, { frame: 0, t: sim.time, observerId: s.observerId, budgetMs: BUDGET_MS, keepHidden: () => true });
    const pair = [a, b].map((id) => (sent.objects ?? []).find((o) => o.id === id));
    if (!pair[0] || !pair[1]) return null;
    const lit = litColours(sent, { palette_overrides: shown } as unknown as Overrides, pair as [SceneObject, SceneObject]);
    return {
      typical: difference(lit.before[0], lit.before[1]),
      before: seenDifference(s.uniforms, lit.before[0], lit.before[1]),
      after: seenDifference(s.uniforms, lit.after[0], lit.after[1]),
      names: lit.before.map(colourName),
    };
  };

  return {
    cache,
    compare,
    compareRendered,
    get measuredIds() { return measured ? [...measured.keys()] : []; },
    /** rendered linear colours of the objects read back on screen: before = original, after = corrected (for scripts/final validation) */
    get measuredColours() { return measured ? [...measured].map(([id, r]) => ({ id, before: r.before, after: r.after, pixels: r.pixels })) : []; },
    get coverage() { return coverage; },
    get tier1() { return tier1; },
    /** the last B1 solve: diagnostics (null for Standard / Enhanced) */
    get b1() { return solved2?.b1 ?? null; },
    get lastCheck() { return lastCheck; },
    /** protection events since the correction was last cleared: candidates refused, distinct objects put back to their authored colour, B1 guard violations */
    /** Phase 3F, read-only diagnostics: the integrity verdicts of the last B1 check (safe / failure / uncertain + reason). Does not influence any decision */
    get integrityVerdicts() { return lastIntegrity.map((v) => ({ ...v })); },
    get protection() { return { rejections: guard.rejections, restored: guard.restored.size, violations: { ...guard.violations }, phase: verify?.phase ?? "none" }; },
    /** the rollback under verification: its hold, phase and attempt (null when none) */
    get rollbackHold() { return verify ? { phase: verify.phase ?? "holding", attempt: verify.attempt, held: new Map(verify.held ?? []), pairs: verify.pairs.map((p) => [...p]) } : null; },
    get rollbacks() { return rollbacks; },
    get retry() { return retry; },
    get ranked() { return ranked; },
    get tags() { return tags; },
    get pairs() { return pairs; },
    get cues() { return cues; },
    get reply() { return reply; },
    /** one frame: dt seconds of the shared clock, drawn on a w x h canvas */
    frame(dt: number, w: number, h: number): Frame {
      const s = settings();
      const none = !!s.observer && s.observer.severity <= 0;
      if (none !== noCorrection) { noCorrection = none; if (none) clearCorrection(); }
      const { tiles, panes } = layoutPanes(s, w, h);
      sim.camera.aspect = panes[0].w / panes[0].h;
      const stateChanged = sim.step(dt).length > 0;
      const t = sim.time;
      if (sim.scene.meshes.size !== meshCount) { meshCount = sim.scene.meshes.size; riskStale = true; }
      if (stateChanged) riskStale = true;
      const observer = `${s.observerId}|${!!s.uniforms}`;
      if (s.uniforms && (observer !== riskFor || (riskStale && t >= nextRisk))) {
        riskFor = observer; riskStale = false; nextRisk = t + RISK_S;
        risk = cvdShares(allObjects(sim.scene, labelsNow(), sim.camera, s.observerId), s.uniforms);
        nextRank = 0;
      }
      if (stateChanged || t >= nextRank || rankedFor !== s.activity.id) { nextRank = t + RANK_S; rank(s); }
      // a lamp changed state: correct for it at the next frame
      if (stateChanged && s.path !== "old") { const now = lampStates(); if (now !== lampKey) { lampKey = now; nextAsk = Math.min(nextAsk, t); } }
      const needsPagpFrame = s.step === "experience" && !noCorrection && (wantsPagpFrame?.() ?? false);
      if (s.step === "experience" && !noCorrection && (t >= nextAsk || needsPagpFrame)) {
        if (t >= nextAsk) nextAsk = t + ASK_S;
        ask(s, needsPagpFrame);
      }
      // the activity changed: ask at once, not at the next tick
      if (s.step === "experience" && !asked.startsWith(`${s.activity.id}|`)) nextAsk = Math.min(nextAsk, t);
      const next = cache.frame(sim.scene.meshes, s.strength, dt);
      if (next.dirty) renderer.setOverrides(root, next.overrides, applyOverrides, next.sent);
      shown = next.overrides.palette_overrides;
      const uncorrected = s.held;
      renderer.render(root, sim.camera, tiles, panes[0].w, { overlay: null, cinematic: false, uncorrected });
      if (s.step === "experience" && t >= nextPairs) { nextPairs = t + PAIR_S; check(s); }
      const pane = panes[0];
      const boxes = s.step === "original" ? []
        : s.step === "identified" ? classBoxes(sim.scene.meshes, sim.labels, s.colourOf, s.only, sim.camera, pane.w, pane.h)
          : priorityBoxes(sim.scene.meshes, sim.labels, ranked, sim.followed, sim.camera, pane.w, pane.h);
      // cue tags only over the corrected picture
      let placed: Frame["cues"] = [], omitted = 0;
      if (s.step === "experience" && !uncorrected) {
        const corrected = tiles.find((t) => t.pane === "C") ?? tiles[tiles.length - 1];
        const left = Math.max(corrected.view.x, corrected.clip.x);
        // the key box and the controls hint have their own band at the foot of the stage (Overlay), and the panel-name chip sits inside the panel: tags keep off all three
        const barTop = h - GUIDE_H - CUEBAR_H;
        const bounds = { x: left, y: corrected.view.y, w: corrected.view.x + corrected.view.w - left, h: Math.max(1, Math.min(corrected.view.h, barTop - corrected.view.y)) };
        const name = panes[tiles.indexOf(corrected)]?.name ?? "";
        const chipW = Math.ceil(textWidth(name, "600 12px system-ui, sans-serif", 12)) + 20;
        const chip = { x: corrected.view.x + (corrected.view.w - chipW) / 2, y: corrected.view.y + corrected.view.h - 8 - CHIP_H, w: chipW, h: CHIP_H };
        const drops = { offscreen: 0, clipped: 0, nospot: 0 };
        const seen = cues.flatMap((c) => {
          const m = sim.scene.meshes.get(c.id);
          const r = m && m.visible && projectBox(worldBoxOf(m, box), sim.camera, corrected.view.w, corrected.view.h);
          if (!r) { drops.offscreen++; return []; }
          const rect = { ...r, x: r.x + corrected.view.x, y: r.y + corrected.view.y };
          if (rect.x + rect.w / 2 < bounds.x) { drops.clipped++; return []; }
          return [{ ...c, rect }];
        });
        const got = placeCues(seen, bounds, tagHeight(corrected.view.h), panes.length > 1 ? [chip] : []);
        ({ placed, omitted } = got);
        drops.nospot = got.omitted;
        cueDrops = drops;
      }
      placedIds = new Set(placed.map((p) => p.id));
      cuesOmitted = omitted;
      publish();
      return { boxes, panes, cuePane: Math.max(0, tiles.findIndex((t) => t.pane === "C")), cues: placed, cuesOmitted: omitted, cueDrops, w, h, factors: new Map(ranked.map((p) => [p.id, p])) };
    },
    dispose() { gone = true; inFlight?.abort(); runner.dispose(); applyOverrides(root, {}); },
  };
}
export type Engine = ReturnType<typeof createEngine>;
