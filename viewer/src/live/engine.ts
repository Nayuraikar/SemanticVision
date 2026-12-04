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
import { applySolved, buildEntries, entryIndexOf, meaningOf, selectPairs, RENDER_SLACK, PROTECT_CAP, type HardObjectPair, type Correction as CorrectionV2, type ObjectV2, type Previous as PreviousV2,
  type Convergence as ConvergenceV2, previousOfV2 } from "./paletteCorrectorV2";
import { maskMedians, type RenderedColours } from "./rendered";
import { secondSimulator } from "./secondSim";
import { directRunner, type Runner } from "./jobs";
import type { Frame, PaneRect } from "./Overlay";
import { previousOf, type Convergence, type Previous } from "./paletteCorrector";
import { paletteObjects, shownColours, toOverrides } from "./paletteApply";
import type { CorrectionPath } from "./pathChoice";
import { coloursEnhanced, type CorrectionEnh, type CorrectionVariant } from "./paletteCorrectorEnhanced";
import { colourName, difference, inView, litColours, seenDifference, separateLamps } from "./pairs";
import { priorityInputs } from "./inputs";
import { rankLive, tagsFor, type Ranked, type Tagged } from "./priority";
import type { Simulation } from "./simulation";
import { classBoxes, priorityBoxes, certainty, projectBox, worldBoxOf, type Step } from "./state";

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
  correct: CorrectMode; path: CorrectionPath; variant?: CorrectionVariant; observer: Observer | null;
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
}
export interface Rollback { time: number; pair: [string, string]; reverted: string; objects: number }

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
  let said = "", noCorrection = false;
  // v2 state
  let previous2: PreviousV2[] = [], solved2: CorrectionEnh | null = null, solvedAt = 0, force = false;
  const reverted = new Set<string>(), rollbacks: Rollback[] = [];
  const hardPairs = new Map<string, HardObjectPair>(), pending: { key: string; a: string; b: string; solved: boolean }[] = [];
  const retry = { retried: 0, recovered: 0 };
  let measured: RenderedColours | null = null, safeAtSolve: Set<string> | null = null, placedIds = new Set<string>();
  let classes = new Map<string, MaterialClass>(), classedFor = -1, coverage: Report["coverage"] = null;
  const materials = () => {
    if (classedFor !== sim.scene.meshes.size) { classedFor = sim.scene.meshes.size; classes = materialClasses(sim.scene.meshes); }
    return classes;
  };
  const objectsOf = (sent: Snapshot, priority: (id: string) => number, labels: Labels) => objectsV2(sent, {
    priority, labels, role: (id) => labels[id]?.role ?? (sim.scene.meshes.has(id) ? sim.desc(id).role : "neutral"), health: (id) => sim.perception.objects.get(id)?.health ?? null,
    unsupported: (id) => materials().get(id) === "vertex-coloured" });
  const viewNow = () => ({ aspect: sim.camera.aspect, visible: measured ? new Set(measured.keys()) : undefined,
    rendered: measured ? new Map([...measured].map(([id, r]) => [id, r.before] as [string, Rgb])) : undefined });

  const publish = () => {
    const r: Report = { ranked, tags, busy, error, reply, pairs, changed, textured, cuesOmitted, coverage, rollbacks: [...rollbacks], retry: { ...retry }, noCorrection };
    const key = JSON.stringify([rankedFor, ranked.slice(0, 14).map((p) => [p.id, p.priority.toFixed(2)]), tags.length, busy, error, reply?.n,
      pairs && [pairs.counts, pairs.worsened, pairs.key.map((p) => [p.a, p.b, p.after.toFixed(1)]), pairs.rows.length], changed, textured, cuesOmitted, rollbacks.length, retry.retried, retry.recovered, noCorrection]);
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
    const job = { kind: "correct2" as const, objects, observer, view: viewNow(), previous: previous2, variant: settings().variant,
      reverted: new Set(continuing ? reverted : []), hard: [...hardPairs.values()] };
    return { abort: () => { cancelled = true; }, promise: runner.run(job).then((got) => {
      if (cancelled) throw new Error("request cancelled");
      const before = JSON.stringify(previous2);
      previous2 = previousOfV2(got.solved);
      solved2 = got;
      if (!continuing) reverted.clear();
      safeAtSolve = null; force = false;
      for (const p of pending) p.solved = true;
      return { overrides: toOverridesV2(request.sent as Snapshot, objects, got.colours),
        retry: got.solved.status === "update cap" && JSON.stringify(previous2) !== before, reply: {
        rejected: 0, separated: 0, status: got.solved.status, colours: got.solved.entries.length, dropped: got.dropped,
        shiftMean: got.solved.shift.mean, shiftMax: got.solved.shift.max } };
    }) };
  };
  /** objects that appeared since the solve take their entry's colour, without solving again */
  const extend = (sent: Snapshot, objects: ObjectV2[], observer: Observer, ids: ReadonlySet<string>) => {
    const colours = solved2 ? coloursEnhanced(objects, solved2, observer, reverted) : new Map<string, Rgb>();
    const part = { ...sent, objects: (sent.objects ?? []).filter((o) => ids.has(o.id)) };
    cache.absorb(part, toOverridesV2(part, objects, colours), false);
    for (const id of ids) { const m = sim.scene.meshes.get(id); if (m && !cache.solved(id, m)) cache.leave(id, m); }
  };

  /** severity 0: drop everything a correction left behind, so the panels draw the authored colours */
  const clearCorrection = () => {
    inFlight?.abort(); inFlight = null; busy = false;
    cache.clear(); shown = [];
    asked = ""; base = ""; solvedFor = ""; solvedSignature = ""; askedTags = new Set();
    previous = []; previous2 = []; solved2 = null; reverted.clear(); hardPairs.clear(); pending.length = 0;
    reply = null; pairs = null; cues = []; changed = 0; textured = 0; coverage = null; cuesOmitted = 0; error = ""; measured = null;
  };

  const ask = (s: Settings) => {
    if (inFlight || !s.uniforms || !s.observer || rankedFor !== s.activity.id) return;
    const nextBase = `${s.activity.id}|${s.correct}|${s.observerId}|${s.path}|${s.variant}`;
    const wanted = tags.map((t) => `${t.id}:${t.tag}`);
    const newTags = wanted.filter((t) => !askedTags.has(t)).length;
    const unsolved = seenNow().filter((id) => !cache.solved(id, sim.scene.meshes.get(id)!));
    // old path: only another activity or setting, a meaningfully different tag set, or an object in a state not solved before
    if (s.path === "old" && nextBase === asked && newTags <= TAG_SLACK && !unsolved.length) return;
    if (nextBase !== base) session = `live-${Math.random().toString(36).slice(2)}`;
    const request: CorrectRequest = correctRequest(sim.scene, labelsNow(), sim.camera, s.observerId, tags, session, s.correct);
    const priority = priorityOfId();
    const fresh = s.path === "v2" ? objectsOf(request.sent as Snapshot, priority, labelsNow()) : [];
    const mark = s.path === "new" ? signature(request, priority, s.observer) : s.path === "v2" ? signature2(fresh, s.observer) : "";
    // new path: only when the palette, the priorities or a lamp state changed, or the last solve was capped
    if (s.path === "new" && nextBase === asked && mark === solvedSignature && !again && !unsolved.length) return;
    if (s.path === "v2" && nextBase === asked && mark === solvedSignature && !again && !force) {
      if (unsolved.length) extend(request.sent as Snapshot, fresh, s.observer, new Set(unsolved));
      return;
    }
    const owner = `${s.observerId}|${s.path}|${s.variant}|${s.observer.kind}|${s.observer.severity}`;
    if (solvedFor !== owner) { previous = []; previous2 = []; solved2 = null; reverted.clear(); hardPairs.clear(); pending.length = 0; retry.retried = 0; retry.recovered = 0; solvedFor = owner; }
    // every tag already solved for under this activity: a lamp cycling in and out of the top is not asked about again
    askedTags = new Set([...(nextBase === asked ? askedTags : []), ...wanted]);
    asked = nextBase;
    // in view by their bounds but left out of the snapshot (behind the near plane): nothing to solve, so not asked again
    const sentIds = new Set((request.sent.objects ?? []).map((o) => o.id)), skipped = seenNow().filter((id) => !sentIds.has(id));
    busy = true;
    const began = performance.now();
    const call = s.path === "old" ? oldPath(request) : s.path === "v2" ? v2Path(request, fresh, s.observer, again && !force && nextBase === asked && mark === solvedSignature) : newPath(request, priority, s.observer);
    inFlight = call;
    call.promise.then((done) => {
      if (noCorrection) return;
      const now = settings();
      if (gone || now.activity.id !== s.activity.id || now.observerId !== s.observerId || now.path !== s.path || now.variant !== s.variant) { asked = ""; return; }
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
      error = "";
      nextPairs = 0;
      if (done.retry && s.path === "old") asked = "";
    }).catch((e) => {
      const why = e instanceof Error ? e.message : String(e);
      if (gone || noCorrection || why === "request cancelled") return;
      asked = "";
      error = `Correction failed: ${why}. The last result is kept.`;
    }).finally(() => { inFlight = null; busy = false; });
  };

  /** the corrected picture's own colours per object, read back right after it was drawn */
  const readRendered = (ids: string[]): RenderedColours | null => {
    const meshes = ids.map((id) => sim.scene.meshes.get(id)!);
    const levels = renderer.readLevels?.(root, sim.camera, meshes);
    return levels ? maskMedians(levels.ids, levels.width, levels.height, ids, levels.before, levels.after) : null;
  };

  /** D2: one step per readback. D3 (d): a protection pair that came close to its floor asks for a new solve */
  const protect = (got: EvaluationV2, objects: ObjectV2[], sent: Snapshot, observer: Observer) => {
    const bad = got.renderedWorst[0];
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
    if (bad && solved2) {
      // v2.1 (3): first time this pair falls below its floor: take the colour back now, and solve once more with the pair as a hard constraint
      const pairKey = [...bad].sort().join("|");
      if (!hardPairs.has(pairKey)) {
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
      const offenders = bad.flatMap((id) => {
        const o = objects.find((x) => x.id === id)!;
        const same = (e: (typeof entries)[number]) => e.lamp === o.lamp && meaningOf(e) === meaningOf(o)
          && deltaLab(linearToLab(e.rgb), linearToLab(o.rgb)) <= 2;
        // a member of the solve, else an object that appeared since: the entry of its colour
        const k = entries.findIndex((e, n) => !reverted.has(e.key) && solved.entries[n].shift > 0 && (e.members.some((m) => m.id === id) || same(e)));
        return k < 0 ? [] : [{ k, shift: solved.entries[k].shift, priority: o.priority }];
      }).sort((p, q) => q.shift - p.shift || p.priority - q.priority);
      if (offenders.length) {
        const entry = entries[offenders[0].k];
        reverted.add(entry.key);
        // through the object guard again, so that no palette-level protection is lost by taking one colour back
        cache.absorb(sent, toOverridesV2(sent, objects, coloursEnhanced(objects, solved2!, observer, reverted)), false);
        rollbacks.push({ time: sim.time, pair: bad, reverted: entry.key, objects: entry.members.length });
        console.info(`[correction v2] rollback: ${bad.join(" / ")} fell below its rendered floor; reverted ${entry.key} (${entry.members.length} objects)`);
        solvedAt = sim.time;
        return;
      }
    }
    if (!safeAtSolve) safeAtSolve = new Set(got.safe);
    else if (got.tight.some((k) => safeAtSolve!.has(k))) { force = true; safeAtSolve = null; }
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
    const lit = s.path === "v2" ? null : paletteObjects(visibleSent, priorityOfId());
    const native = lit ? { original: new Map(lit.map((o) => [o.id, o.rgb])), shown: shownColours(sent, applied) } : undefined;
    changed = shown?.length ?? 0;
    textured = (shown ?? []).filter((p) => sim.scene.meshes.get(p.id)?.material.map).length;
    coverage = { corrected: coverageOf(materials(), (shown ?? []).map((p) => p.id)), scene: coverageOf(materials(), sim.scene.meshes.keys()) };
    measured = readRendered(objects.map((o) => o.id));
    const settled = sim.time - solvedAt >= SETTLE_S && !busy, at = solvedAt;
    checking = true;
    runner.run({ kind: "evaluate2", objects, shown: mine, observer: s.observer, view: { aspect: sim.camera.aspect },
      rendered: measured, placed: new Set(placedIds), native }).then((got) => {
      if (gone) return;
      pairs = got;
      cues = cuesFor(got, objects);
      if (s.path === "v2" && settled && !again && at === solvedAt) protect(got, objects, visibleSent, s.observer!);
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
      if (s.step === "experience" && !noCorrection && t >= nextAsk) { nextAsk = t + ASK_S; ask(s); }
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
