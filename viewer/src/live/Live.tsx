// #/explore: steps 3 to 6 on one canvas and one simulation, so no step or activity ever reloads the scene.
// Original -> What was identified -> Activities -> Experience (Original | As I see it | Corrected).
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { PROFILE_PREFIX, go, useAppState } from "../appState";
import { activePath, devTools } from "../devTools";
import type { Snapshot } from "../../../adapters/threejs";
import { setRealistic } from "./realistic";
import { setLook } from "./look";
import type * as THREE from "three";
import { isLampKind, type LampSpot } from "./lampAssist";
import { buildCvdUniforms, type ObserverLike } from "../cvd";
import { savedSuggestions } from "../activities/analysisCache";
import { CORRECT_NAMES, type CorrectMode } from "../activities/tiers";
import { UNKNOWN_COLOUR, classColours } from "../activities/classColours";
import { ROLES, type Role } from "../explore/context";
import { getExploreScene, setExploreScene, setUploadNotice } from "../explore/store";
import { manifestForFile, manifestById } from "../library";
import { discover, genericActivities, matches } from "../library/match";
import { LIBRARY_KEY, openCurated } from "../library/open";
import type { ManifestActivity, SceneManifest } from "../library/types";
import { ThreePanels } from "../panels";
import { fetchObservers, fetchProfiles } from "../screens";
import { cappedPixelRatio } from "../ui/budget";
import { usePrefs } from "../ui/prefs";
import { Stepper } from "../ui/Stepper";
import { startFlow } from "../ui/flow";
import type { LoadStage } from "../uploadScene/GLBLoader";
import { LoadProgress } from "../uploadScene/LoadProgress";
import { saveLabels } from "../uploadScene/persist";
import { restoreUpload } from "../uploadScene/restore";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { MODE_HELP, MODE_NAMES, NO_FLOOR } from "./controls";
import { createEngine, type Engine, type ExperienceView, type Report, type Settings } from "./engine";
import { heatColour } from "./markers";
import { Overlay, type OverlayHandle } from "./Overlay";
import { SYMBOL } from "./colourName";
import { defaultMode } from "./correctionMode";
import { createRunner } from "./jobs";
import { fetchProfileSummary } from "../sim/hud/models";
import { Drawer } from "../sim/hud/Drawer";
import { LivePanel, type ViewerState } from "../pagp/LivePanel";
import { pagpGate, runner as pagpRunner } from "../pagp/runner";
import { newFrameId, type LiveFrame } from "../pagp/frames";
import type { ObserverInfo } from "../pagp/liveClient";
import { livePerformance, pairAccuracy } from "../ui/livePerformance";
import { Stats } from "../stats";
import type { Row } from "./evaluateV2";
import { GLYPH } from "./cuesV2";
import { headlineV2, profileOf, type ProfileSource } from "./paletteCorrectorV2";
import { SUPPORT, type MaterialClass } from "./paletteApplyV2";
import type { CorrectionPath } from "./pathChoice";
import { TAG_ROWS, tagLine, tipLines } from "./priority";
import { scaleNote } from "./scale";
import { EGO, MOVE_KEYS, Simulation, type Interaction } from "./simulation";
import { STEPS, STEP_OFFSET, analysisReport, certainty, nounOf, displayNoun, sourceName, type Box, type Step } from "./state";
import { CORE_WORD, VOCABULARY } from "./vocabulary";
import "./live.css";

const DRAG_PX = 4;
const STEP_NAMES: Record<Step, string> = { original: "Original", identified: "What was identified", activities: "Activities", experience: "Experience" };
/** a saved profile with test trials is a screening estimate; typed values and presets are manual */
const sourceOf = (m: ObserverLike): ProfileSource => {
  const o = m as { source?: string; n_trials?: number };
  if (o.source === "clinician_assessed") return "clinician_assessed";
  return (o.n_trials ?? 0) > 0 ? "screening_estimate" : "manual";
};
const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
const NOTHING: Report = { ranked: [], tags: [], busy: false, error: "", reply: null, pairs: null, changed: 0, textured: 0, cuesOmitted: 0,
  coverage: null, rollbacks: [], retry: { retried: 0, recovered: 0 }, noCorrection: false, tier1Lock: false, tier1: null };
const OUTCOME: Record<Row["outcome"], string> = { colour: "PASS", cue: "cue", unresolved: "unresolved", "model-dependent": "model-dependent", clear: "already clear" };
const PATH_NAMES: Record<CorrectionPath, string> = { v2: "v2 constrained (default)", new: "v1 palette corrector", old: "Server + lamp step (oldest)" };
const profileForPagp = (id: string): Promise<unknown> =>
  id.startsWith(PROFILE_PREFIX) ? fetchProfileSummary(id) : Promise.resolve(null);

function PairTable({ rows }: { rows: readonly Row[] }) {
  return (
    <table className="lv-pairtable"><thead><tr><th>pair</th><th>before</th><th>after / target</th><th /></tr></thead>
      <tbody>{rows.map((p) => (
        <tr key={`${p.a}|${p.b}`} data-pass={p.outcome === "colour"}>
          <td title={`${p.a} · ${p.b}`}>{SYMBOL[p.names[0]]} {p.names[0]} / {SYMBOL[p.names[1]]} {p.names[1]}{p.lamp ? " lamps" : ""}</td>
          <td>{p.before.toFixed(1)}</td><td>{p.after.toFixed(1)} / {p.target.toFixed(0)}</td><td><b>{OUTCOME[p.outcome]}</b></td>
        </tr>))}</tbody></table>
  );
}

async function observerFor(id: string): Promise<ObserverLike | null> {
  const [presets, profiles] = await Promise.all([fetchObservers().catch(() => []), fetchProfiles().catch(() => [])]);
  return presets.find((o) => o.id === id)
    ?? profiles.find((p) => p.observer_id === id || `${PROFILE_PREFIX}${p.id}` === id) ?? null;
}

export function Live({ scene, labels, observerId }: { scene: UploadedScene; labels: Labels; observerId: string }) {
  const prefs = usePrefs();
  const manifest: SceneManifest | null = scene.library ? manifestById(scene.library.id) : null;
  const [sim, setSim] = useState<Simulation | null>(null);
  const [revision, setRevision] = useState(0);
  const [step, setStep] = useState<Step>("original");
  const [furthest, setFurthest] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);
  const [view, setView] = useState<ExperienceView>("three");
  const [strength, setStrength] = useState(1);
  const [split, setSplit] = useState(0.5);
  const [held, setHeld] = useState(false);
  const [showBoxes, setShowBoxes] = useState(true);
  const [cabin, setCabin] = useState(false);
  const [vehicle, setVehicle] = useState(EGO);
  const [selected, setSelected] = useState<string | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const [used, setUsed] = useState<Interaction | "none" | null>(null);
  const [report, setReport] = useState<Report>(NOTHING);
  const [pagpOpen, setPagpOpen] = useState(false);
  const [pagpFrame, setPagpFrame] = useState<LiveFrame | null>(null);
  const [model, setModel] = useState<ObserverLike | null | undefined>(undefined);
  const [failure, setFailure] = useState("");
  const [, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<OverlayHandle>(null);
  const renderer = useRef<ThreePanels | null>(null);
  const engine = useRef<Engine | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const pagpOpenRef = useRef(false);
  pagpOpenRef.current = pagpOpen;
  const metricsRef = useRef({ report, model });
  metricsRef.current = { report, model };
  const pagpPaused = useSyncExternalStore(pagpGate.subscribe, () => pagpGate.frozen);
  const sceneId = scene.library?.id ?? (scene.hash || "uploaded");
  const sceneTitle = manifest?.title ?? "Your scene";
  const environment = `${scene.library?.id ?? "uploaded"}:${prefs.realistic ? "realistic" : "standard"}:${prefs.originalGeometry ? "original" : "props"}`;
  const pagpMeta = useRef({ sceneId, sceneTitle, environment });
  pagpMeta.current = { sceneId, sceneTitle, environment };

  useEffect(() => {
    const made = new Simulation(scene, labels, manifest);
    made.worldPaused = devTools() && !!(globalThis as { __svPause?: boolean }).__svPause; // ?dev=1 only: scripts/f_*.py fix the world for deterministic comparisons
    setSim(made);
    return () => { made.dispose(); setSim(null); };
  }, [scene, labels, manifest]);

  useEffect(() => {
    let live = true;
    setModel(undefined);
    observerFor(observerId).then((m) => { if (live) setModel(m); });
    return () => { live = false; };
  }, [observerId]);
  const uniforms = useMemo(() => (model ? buildCvdUniforms(model) : null), [model]);

  const discovery = useMemo(() => {
    if (!sim) return null;
    return discover(manifest?.activities ?? genericActivities(), [...scene.meshes.keys()].map((id) => sim.desc(id)), sim.world.hasFloor);
  }, [sim, manifest, scene, revision]);
  const activity: ManifestActivity | null = discovery
    ? discovery.offered.find((a) => a.id === chosen) ?? discovery.offered[0] ?? null : null;

  const colours = useMemo(() => classColours(Object.values(labels).map(nounOf)), [labels, revision]);
  const observer = useMemo(() => (model ? { kind: model.kind as "protan" | "deutan" | "tritan", severity: model.severity } : null), [model]);
  const mode = prefs.correct ?? defaultMode(model?.severity ?? 0, scene.meshes.size);
  const settings = useRef<Settings>(null!);
  if (activity) {
    settings.current = { step, activity, observerId, uniforms, correct: mode, path: activePath(prefs.correctionPath), variant: prefs.correctionVariant, lockTier1: prefs.lockTier1, observer, strength, held, view, split, only,
      colourOf: (id) => (certainty(labels[id]) === "unknown" ? UNKNOWN_COLOUR : colours.get(nounOf(labels[id])) ?? UNKNOWN_COLOUR) };
  }
  const performanceMode = useRef(prefs.performance);
  performanceMode.current = prefs.performance;
  const realisticMode = useRef(prefs.realistic);
  realisticMode.current = prefs.realistic;
  const originalGeometry = useRef(prefs.originalGeometry);
  originalGeometry.current = prefs.originalGeometry;
  /** the look pass first, then the lighting, so the added props also cast and receive shadows */
  const applyLook = (s: Simulation, gl: THREE.WebGLRenderer) => {
    setRealistic(s.scene.root, gl, false);
    setLook(s.scene.root, scene.library?.id, s.scene.meshes as unknown as Map<string, THREE.Mesh>, !originalGeometry.current);
    setRealistic(s.scene.root, gl, realisticMode.current, performanceMode.current);
  };
  useEffect(() => { if (sim && renderer.current?.renderer) applyLook(sim, renderer.current.renderer); }, [sim, prefs.realistic, prefs.performance, prefs.originalGeometry]); // eslint-disable-line react-hooks/exhaustive-deps

  // control mode: orbit until the experience, then the activity's own. The scene is never reloaded
  const control = step === "experience" && activity ? activity.control : "orbit";
  useEffect(() => { sim?.setMode(control); }, [sim, control]);
  useEffect(() => { if (sim) sim.cabin = cabin; }, [sim, cabin]);
  useEffect(() => { sim?.setVehicle(vehicle); }, [sim, vehicle]);
  useEffect(() => { renderer.current?.setObserver(model ?? null); }, [model, sim]);
  useEffect(() => { engine.current?.cache.clear(); }, [observerId]);

  const ready = !!sim && !!activity;
  useEffect(() => {
    if (!sim || !ready) return;
    const canvas = canvasRef.current!;
    let r: ThreePanels;
    try { r = new ThreePanels(canvas); } catch (e) { setFailure(`The 3D view could not start: ${why(e)}`); return; }
    renderer.current = r;
    if (r.renderer) applyLook(sim, r.renderer);
    r.setObserver(model ?? null);
    const run = createEngine(sim, r, () => settings.current, setReport, createRunner(), {
      solverGate: pagpGate,
      wantsPagpFrame: () => pagpRunner.wantsFrame,
      onSnapshot: (snapshot) => {
        if (!pagpOpenRef.current && !pagpRunner.wantsFrame) return;
        const meta = pagpMeta.current;
        const frame: LiveFrame = {
          id: newFrameId(), snapshot: structuredClone(snapshot), sceneId: meta.sceneId, environment: meta.environment,
          playMode: true, step: Math.round(sim.time * 60), sceneObjects: snapshot.objects?.length ?? 0, at: Date.now(),
        };
        pagpRunner.offer(frame);
        setPagpFrame(frame);
      },
    });
    engine.current = run;
    const stats = r.renderer ? new Stats(r.renderer) : null;
    let raf = 0, last: number | undefined, size = "", frames = 0, nextTick = 0, nextMetrics = 0, saved = false;
    const loop = (ms: number) => {
      try {
        const fixed = devTools() ? (globalThis as { __svDt?: number }).__svDt : undefined; // scripts/f_*.py: fixed step, so the clock does not depend on wall time
        const dt = last === undefined || pagpGate.frozen ? 0 : fixed ?? Math.min(0.1, (ms - last) / 1000);
        last = ms;
        stats?.startFrame();
        const w = canvas.clientWidth || 900, h = canvas.clientHeight || 600;
        const ratio = cappedPixelRatio(globalThis.devicePixelRatio, performanceMode.current);
        if (`${w}x${h}@${ratio}` !== size) { size = `${w}x${h}@${ratio}`; r.resize(w, h, ratio); }
        const frame = run.frame(dt, w, h);
        const lampSpots: LampSpot[] = [];
        for (const c of frame.cues) {
          if (!c.lamp) continue;
          const kind = String((sim.scene.meshes.get(c.id)?.userData.sv as { state?: string } | undefined)?.state), box = frame.boxes.find((b) => b.ids.includes(c.id));
          if (box && isLampKind(kind)) lampSpots.push({ id: c.id, kind, rect: box.rect });
        }
        overlay.current?.show({ ...frame, lamps: lampSpots });
        frames++;
        if (sim.time > nextTick) { nextTick = sim.time + 0.4; setTick((n) => n + 1); }
        if (!saved && frames === 8 && scene.library) {
          saved = true;
          savePreview(canvas, scene.library);
        }
        // for scripts/live_check.py
        Object.assign(window, { __sim: sim, __engine: run, ...(devTools() ? { __panels: r } : {}), __live: {
          frames, time: sim.time, step: settings.current.step, activity: settings.current.activity.id, control: sim.mode,
          hasFloor: sim.world.hasFloor, standIn: scene.library?.standIn ?? null,
          camera: { ...sim.camera.position }, quaternion: sim.camera.quaternion.toArray(), player: { x: sim.player.x, z: sim.player.z, yaw: sim.player.yaw },
          car: sim.car, panes: frame.panes, boxes: frame.boxes.map((b) => ({ id: b.id, label: b.label, kind: b.kind, colour: b.colour, rect: b.rect })),
          cues: frame.cues.map((c) => ({ id: c.id, name: c.name, shape: c.shape, text: c.text, lamp: c.lamp, tag: c.tag })), cuesOmitted: frame.cuesOmitted, cueDrops: frame.cueDrops,
          moving: [...sim.perception.objects].filter(([, o]) => o.moving).map(([id, o]) => ({ id, speed: o.speed, trend: o.trend })),
          ranking: run.ranked.slice(0, 12).map((p) => ({ id: p.id, priority: p.priority, factors: p.factors, safety: p.safety })),
          path: settings.current.path, mode: settings.current.correct, observer: settings.current.observer, observerId: settings.current.observerId, cvd: r.cvd ? { mode: r.cvd.mode, kind: r.cvd.kind, severity: r.cvd.severity, blend: r.cvd.blend, M: r.cvd.M } : null, strength: settings.current.strength, rendered: run.measuredColours, labels: sim.labels,
          tags: run.tags, reply: run.reply, pairs: run.pairs, coverage: run.coverage, rollbacks: run.rollbacks.length, retry: run.retry, nearest: sim.nearest(), collected: sim.collected.length,
        } });
        stats?.end(ms);
        if (stats && ms >= nextMetrics) {
          nextMetrics = ms + 500;
          const current = metricsRef.current;
          const observerSplit = settings.current.observerId.startsWith("he-") ? "heldout" : null;
          livePerformance.publish({
            stats: stats.snapshot(),
            latency: current.report.reply ? { total: current.report.reply.ms, solve: current.report.reply.ms } : {},
            observerSplit,
            pairAccuracy: pairAccuracy(current.report.pairs?.rows.map((row) => ({ feasible: row.outcome === "colour" })) ?? [], observerSplit),
          });
        }
      } catch (e) { console.error("[live] render failed", e); setFailure(`Scene failed to render: ${why(e)}`); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const typing = (el: HTMLInputElement | null) => !!el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT"
      || (el.tagName === "INPUT" && !["range", "radio", "checkbox", "button"].includes(el.type)));
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLInputElement | null;
      if (typing(el)) return;
      const k = e.key.toLowerCase();
      if (k === "escape") { setSelected(null); return; }
      if (k === "p") { setPagpOpen((open) => !open); return; }
      if (k === "c") { setHeld(true); return; }
      if (k === "e") { if (!e.repeat && sim.mode !== "orbit") { setUsed(sim.interact() ?? "none"); } return; }
      if (el?.tagName === "INPUT" && k.startsWith("arrow")) return; // sliders and radios keep their arrows
      if (MOVE_KEYS.has(k) || k === " ") { e.preventDefault(); sim.keys.add(k); }
    };
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (k === "c") setHeld(false); else sim.keys.delete(k); };
    const blur = () => { sim.keys.clear(); setHeld(false); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); sim.zoomBy(Math.exp(e.deltaY * 0.0012)); };
    const locked = (e: MouseEvent) => { if (document.pointerLockElement === canvas) sim.look(e.movementX, e.movementY); };
    const lost = () => setFailure("The WebGL context was lost. Reload the page.");
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur); addEventListener("mousemove", locked);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); removeEventListener("mousemove", locked);
      canvas.removeEventListener("wheel", wheel); canvas.removeEventListener("webglcontextlost", lost);
      run.dispose(); engine.current = null;
      livePerformance.publish(null);
      r.dispose(); renderer.current = null;
    };
  }, [sim, ready]);

  const goStep = (next: Step) => {
    const i = STEPS.indexOf(next);
    setFurthest((f) => Math.max(f, Math.min(STEPS.length - 1, i + 1)));
    setStep(next); setSelected(null); setOnly(null); setUsed(null);
  };
  const choose = (id: string) => { setChosen(id); setUsed(null); };
  const edit = (id: string, noun: string, role: Role) => {
    // one canonical label table, shared with the simulation
    const { confidence: _c, rule: _r, ...kept } = labels[id];
    labels[id] = { ...kept, noun, class: CORE_WORD[noun] ?? noun, role, source: "manual" };
    if (!scene.library) saveLabels(labels).catch((e) => setFailure(`The label could not be saved: ${why(e)}`));
    setRevision((n) => n + 1);
  };
  const pick = (b: Box) => setSelected(b.id);

  if (!sim || !discovery || !activity) return <div className="sv-page"><p className="sv-lead" role="status">Preparing the simulation…</p></div>;

  const experience = step === "experience";
  const label = selected ? labels[selected] : null;
  const seen = selected ? sim.perception.objects.get(selected) : undefined;
  const top = report.ranked[0]?.priority ?? 0;
  const counts = new Map<string, string[]>();
  for (const [id, l] of Object.entries(labels)) {
    const key = certainty(l) === "unknown" ? "unknown" : nounOf(l);
    counts.set(key, [...(counts.get(key) ?? []), id]);
  }
  const analysis = analysisReport(labels);
  const animated = new Set([...sim.animated.moving, ...sim.animated.changing,
    ...(scene.driver ? [...scene.meshes.keys()].filter((id) => scene.driver!.dynamic(id)) : [])]);
  const stillScene = !!activity.movers && ![...scene.meshes.keys()].some((id) => matches(activity.movers!, sim.desc(id))
    && (animated.has(id) || sim.perception.objects.get(id)?.moving));
  const movement = (id: string) => {
    const o = sim.perception.objects.get(id);
    const kinds = [sim.animated.moving.has(id) || scene.driver?.dynamic(id) ? "moves in this scene" : "",
      sim.animated.changing.has(id) ? "changes lamp state" : ""].filter(Boolean).join(", ") || "no animation";
    return o?.moving ? `${kinds} · now ${o.speed.toFixed(1)} m/s, ${o.trend}` : `${kinds} · now still`;
  };
  const near = experience && sim.mode !== "orbit" ? sim.nearest() : null;
  const evaluation = report.pairs;
  const title = sceneTitle;
  const observerInfo: ObserverInfo | null = model ? {
    id: observerId, split: observerId.startsWith("he-") ? "heldout" : "unknown",
    model: model.model, kind: model.kind, severity: model.severity,
  } : null;
  const pagpView: ViewerState = {
    sceneId, sceneTitle, playMode: true, step: Math.round(sim.time * 60), playing: !pagpPaused && !sim.worldPaused,
    environment, environmentKind: scene.library ? "environment" : "fixed", observerId, observer: observerInfo, pausedByPagp: pagpPaused,
  };

  const chips = (
    <section>
      <h3>Activity</h3>
      <div className="lv-chips" data-testid="activities">
        {discovery.offered.map((a) => <button key={a.id} className="sv-pill" aria-pressed={activity.id === a.id}
          onClick={(e) => { choose(a.id); e.currentTarget.blur(); }}>{a.label}</button>)}
      </div>
      <p className="sv-note" data-testid="objective">{activity.objective}</p>
      {activity.note && <p className="lv-flag" data-testid="activity-note">{activity.note}</p>}
      {stillScene && <p className="lv-flag" data-testid="no-movers">There are no moving objects in this scene.</p>}
      {experience && activity.id === "inspect_fault" && <p className="sv-note">Faults found with E: {sim.faultsFound.size}</p>}
      {experience && manifest?.interaction?.items && <p className="sv-note" data-testid="counter">
        {manifest.interaction.items.effect === "collect" ? `${sim.collected.length} ${manifest.interaction.items.counter}`
          : sim.followed ? `${manifest.interaction.items.counter}: ${sim.followed}` : "no item selected"}</p>}
      {!!discovery.hidden.length && <ul className="sv-note" data-testid="hidden-activities">
        {discovery.hidden.map((h) => <li key={h.id}>Hidden: {h.label} ({h.reason}).</li>)}</ul>}
    </section>
  );

  const priorityList = (
    <section data-testid="priority">
      <h3>Priority for “{activity.label}”</h3>
      <div className="lv-fac-head" aria-hidden="true"><span>object</span>{["A", "T", "S", "V", "F", "P"].map((c) => <b key={c}>{c}</b>)}</div>
      <ol>{report.ranked.slice(0, TAG_ROWS).map((p) => (
        <li key={p.id} data-id={p.id}><button title={tipLines(p).join("\n")} onClick={() => setSelected(p.id)}>
          <i style={{ background: heatColour(p.priority, top) }} />{nounOf(labels[p.id] ?? { class: "?" } as Labels[string])} <small>{p.id}</small>
          {report.tags.some((t) => t.id === p.id) && <em className="lv-tag-of">{report.tags.find((t) => t.id === p.id)!.tag}</em>}
          <span className="lv-fac" data-testid="factors">{[p.factors.a, p.factors.t, p.factors.s, p.factors.v, p.factors.f].map((v, i) => <small key={i}>{v.toFixed(2)}</small>)}</span>
          <b>{p.priority.toFixed(3)}</b></button></li>))}</ol>
      <p className="lv-tags" data-testid="solver-tags"><b>Coarse tags sent to the solver (from the rows above):</b> {tagLine(report.tags)}</p>
    </section>
  );

  const labelList = (
    <section data-testid="labels">
      <h3>Labels ({scene.meshes.size} objects)</h3>
      <div className="lv-scroll"><table>
        <thead><tr><th>object</th><th>class</th><th>role</th><th>source</th><th>certainty</th></tr></thead>
        <tbody>{[...scene.meshes.keys()].filter((id) => labels[id] && (!only || (certainty(labels[id]) === "unknown" ? "unknown" : nounOf(labels[id])) === only))
          .slice(0, 400).map((id) => <tr key={id} onClick={() => setSelected(id)}>
            <th scope="row" title={id}>{id}</th><td>{displayNoun(labels[id])}</td><td>{labels[id].role ?? "—"}</td><td data-testid="label-source">{sourceName(labels[id], !!scene.library?.standIn && scene.library.id === "road")}</td><td>{certainty(labels[id])}</td>
          </tr>)}</tbody>
      </table></div>
    </section>
  );

  return (
    <>
    <div className="lv" data-testid="live" data-step={step}>
      <div className="lv-head"><Stepper current={STEP_OFFSET + STEPS.indexOf(step)} reachable={STEP_OFFSET + furthest} onGo={(i) => {
        if (i === 0) { startFlow(); go("#/observer"); } else if (i === 1) go(scene.library ? "#/scenes" : "#/upload-scene");
        else goStep(STEPS[i - STEP_OFFSET]);
      }} /></div>
      <div className="lv-stage">
        <canvas ref={canvasRef} className="lv-canvas" role="img" aria-label={`3D scene. ${MODE_HELP[control]}.`}
          onPointerDown={(e) => { (document.activeElement as HTMLElement | null)?.blur?.();
            drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (!d.moved && Math.hypot(dx, dy) < DRAG_PX) return;
            d.moved = true; d.x = e.clientX; d.y = e.clientY;
            sim.look(dx, dy);
          }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
        <Overlay ref={overlay} showBoxes={showBoxes && step !== "original"} selected={selected} onPick={pick} lampAssist={{ on: prefs.lampAssist, ring: prefs.lampRing, pulsing: !prefs.still }} />
        {experience && view === "split" && <div className="lv-split" style={{ left: `${100 * split}%` }}>
          <span className="lv-side-left">As I see it</span><span className="lv-side-right">{held ? "Uncorrected (held)" : "Corrected"}</span>
        </div>}
        <div className="lv-status">
          <span className="lv-chip">{title}{scene.library?.standIn ? " · stand-in scene" : ""}</span>
          {experience && <span className="lv-chip" data-testid="mode">{MODE_NAMES[sim.mode]} mode</span>}
          <span className="lv-chip" data-testid="sim-time">simulation time {sim.time.toFixed(1)} s</span>
          {held && <span className="lv-chip lv-flag">holding: uncorrected colours</span>}
          {!!scene.scale && scene.scale !== 1 && <span className="lv-chip" data-testid="scaled">{scaleNote(scene.scale)}</span>}
          {!sim.world.hasFloor && <span className="lv-chip" data-testid="no-floor">{NO_FLOOR}</span>}
          {report.busy && experience && <span className="lv-chip" role="status" data-testid="correcting-chip"><i className="sv-spinner" aria-hidden="true" />
            {report.reply ? "Correcting…" : "Waiting for the first correction: original colours until then"}</span>}
          {report.noCorrection && experience && <span className="lv-chip" role="status" data-testid="no-correction-chip">No correction needed (severity 0: normal colour vision)</span>}
        </div>
        <div className="lv-guide" data-testid="control-guide">{MODE_HELP[control]}</div>
        {experience && near && !used && <div className="lv-prompt">E: {nounOf(labels[near.id])}</div>}
        {experience && used && <div className="lv-used" data-testid="interaction">
          {used === "none" ? "Nothing interactive within reach." : <>
            <b>{used.noun}</b> <small>{used.id}</small><div>{used.result}</div>
            <div>state now: {sim.perception.objects.get(used.id)?.health ?? sim.perception.objects.get(used.id)?.lamp ?? "—"} · role {used.role.replace("_", " ")}</div>
            {used.simulated && <div className="lv-flag">{used.simulated}</div>}</>}
          <button className="sv-pill" onClick={() => setUsed(null)}>Close</button>
        </div>}
        {(report.error || failure) && <p className="lv-error sv-error" role="alert">{failure || report.error}</p>}
        {selected && label && (
          <div className="lv-info" data-testid="object-info">
            <b>{selected}</b>
            <label className="lv-field">class <input aria-label="class" list="lv-nouns" defaultValue={nounOf(label)} key={`${selected}:${nounOf(label)}`}
              onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== nounOf(label)) edit(selected, v, label.role ?? "neutral"); }}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>
            <datalist id="lv-nouns">{VOCABULARY.map((n) => <option key={n} value={n} />)}</datalist>
            <label className="lv-field">role <select aria-label="role" value={label.role ?? sim.desc(selected).role}
              onChange={(e) => edit(selected, nounOf(label), e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}</select></label>
            <dl className="sv-facts">
              <dt>certainty</dt><dd>{certainty(label)}</dd>
              <dt>source</dt><dd>{sourceName(label, scene.library?.id === "road" && !!scene.library.standIn)}{label.confidence != null ? ` · ${label.confidence.toFixed(2)}` : ""}</dd>
              <dt>movement</dt><dd data-testid="movement">{movement(selected)}</dd>
              <dt>lamp state</dt><dd>{seen?.health ?? seen?.lamp ?? "—"}</dd>
            </dl>
            {step !== "identified" && <pre>{tipLines(report.ranked.find((p) => p.id === selected)).join("\n")}</pre>}
            <button className="sv-pill" onClick={() => setSelected(null)}>Close</button>
          </div>
        )}
      </div>
      <aside className="lv-panel" aria-label="scene panel" key={step} data-motion={prefs.reduceMotion ? "off" : "on"}>
        <section>
          <h3>{STEP_NAMES[step]}</h3>
          {scene.library?.standIn && <p><em className="lib-badge">stand-in scene</em></p>}
          {step === "original" && <>
            <p className="sv-note">The scene as it is: its animations play, drag to orbit, scroll to zoom. No overlays and no correction.</p>
            {!!scene.warnings?.length && <ul className="sv-note" data-testid="model-warnings">{scene.warnings.map((w) => <li key={w}>⚠ {w}</li>)}</ul>}
          </>}
          {step === "identified" && <>
            <div className="lv-report" data-testid="analysis-report">
              <div><b>{analysis.identified}</b>identified</div><div><b>{analysis.uncertain}</b>uncertain</div>
              <div><b>{analysis.unknown}</b>unknown</div><div><b>{animated.size}</b>animated</div>
            </div>
            <p className="sv-note">Dashed boxes are uncertain (“?”) or unknown. Click a box tag or a table row to see or edit a label and its movement.</p>
            <div className="lv-legend" data-testid="legend">
              {[...counts].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([key, ids]) => (
                <button key={key} className="sv-pill" aria-pressed={only === key} onClick={() => setOnly(only === key ? null : key)}>
                  <i style={{ background: key === "unknown" ? UNKNOWN_COLOUR : colours.get(key) ?? UNKNOWN_COLOUR }} />{key} {ids.length}
                </button>))}
            </div>
          </>}
          <button className="sv-btn sv-btn-primary lv-next" data-testid="next" hidden={experience}
            onClick={() => goStep(STEPS[STEPS.indexOf(step) + 1])}>
            {step === "activities" ? "Start the experience" : `Next: ${STEP_NAMES[STEPS[Math.min(3, STEPS.indexOf(step) + 1)]]}`}</button>
        </section>
        {(step === "activities" || experience) && chips}
        {experience && <>
          {sim.mode === "drive" && <section>
            <h3>Vehicle</h3>
            <label>Drive <select aria-label="vehicle" value={vehicle} onChange={(e) => { setVehicle(e.target.value); e.target.blur(); }}>
              <option value={EGO}>generic vehicle (added by the viewer)</option>
              {sim.vehicles().map((v) => <option key={v.name} value={v.name}>the scene's {v.name}</option>)}
            </select></label>{" "}
            <button className="sv-pill" aria-pressed={cabin} onClick={(e) => { setCabin((v) => !v); e.currentTarget.blur(); }}>In-cabin view</button>
          </section>}
          {sim.mode === "walk" && <section><button className="sv-pill" onClick={() => canvasRef.current?.requestPointerLock?.()}>
            Capture mouse for mouse look (Esc frees it)</button></section>}
          <section data-testid="correction">
            <h3>Correction</h3>
            <button className="sv-pill" data-testid="open-pagp" aria-controls="lv-pagp" onClick={() => setPagpOpen(true)}>
              PAGP live performance
            </button>
            <fieldset className="lv-row" data-testid="correct-mode"><legend>Correct{prefs.correct === null ? " (automatic)" : ""}</legend>
              {(Object.keys(CORRECT_NAMES) as CorrectMode[]).map((k) => (
                <label key={k}><input type="radio" name="lv-correct" checked={mode === k} onChange={() => prefs.set({ correct: k })} /> {CORRECT_NAMES[k]}</label>
              ))}
              {prefs.correct !== null && <button className="sv-pill" onClick={() => prefs.set({ correct: null })}>Automatic</button>}
            </fieldset>
            <fieldset className="lv-row" data-testid="correct-variant" title="Enhanced: signals and signs keep their colour; other objects are recoloured so you can tell them apart.">
              <legend>Correction</legend>
              {(["standard", "enhanced", ...(devTools() ? ["b1" as const] : [])] as const).map((k) => (
                <label key={k} title={k === "b1" ? "Experimental (dev): the offline B1 solver, one shot; Tier-1 colours are kept exactly." : "Enhanced: signals and signs keep their colour; other objects are recoloured so you can tell them apart."}><input type="radio" name="lv-variant"
                  checked={prefs.correctionVariant === k} onChange={() => prefs.set({ correctionVariant: k })} /> {k === "standard" ? "Standard" : k === "enhanced" ? "Enhanced" : "B1 (experimental)"}</label>
              ))}
            </fieldset>
            {devTools() && prefs.correctionVariant === "enhanced" && <label className="lv-row" data-testid="lock-tier1" title="Experimental: Tier-1 objects (lamps, signs, signals) keep their authored colour exactly">
              <input type="checkbox" checked={prefs.lockTier1} onChange={(e) => prefs.set({ lockTier1: e.target.checked })} /> Lock Tier-1 colours (experimental)</label>}
            {devTools() && <fieldset className="lv-row" data-testid="correct-path"><legend>Correction path (dev)</legend>
              {(["v2", "new", "old"] as const).map((k) => (
                <label key={k}><input type="radio" name="lv-path" checked={prefs.correctionPath === k}
                  onChange={() => prefs.set({ correctionPath: k })} /> {PATH_NAMES[k]}</label>
              ))}
            </fieldset>}
            <div className="lv-row" role="radiogroup" aria-label="view">
              {(["three", "split"] as const).map((k) => <button key={k} className="sv-pill" role="radio" aria-checked={view === k}
                aria-pressed={view === k} onClick={() => setView(k)}>{k === "three" ? "Four panels" : "Split"}</button>)}
              <button className="sv-pill" aria-pressed={held} onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)}
                onPointerLeave={() => setHeld(false)}>Hold to compare (C)</button>
              <label><input type="checkbox" checked={showBoxes} onChange={(e) => { setShowBoxes(e.target.checked); e.target.blur(); }} /> boxes</label>
            </div>
            <label className="lv-slider">Split position<input type="range" min={0} max={100} aria-label="split position" disabled={view !== "split"}
              value={Math.round(100 * split)} onChange={(e) => setSplit(Number(e.target.value) / 100)} /></label>
            <label className="lv-slider">Correction strength {Math.round(100 * strength)}%<input type="range" min={0} max={100} step={5}
              aria-label="correction strength" value={Math.round(100 * strength)} onChange={(e) => setStrength(Number(e.target.value) / 100)} /></label>
            {model && <p className="sv-note" data-testid="observer-source">Observer: {model.kind} {model.severity.toFixed(2)} ({profileOf(
              { kind: model.kind as "protan", severity: model.severity }, sourceOf(model)).subtype}) · source: {sourceOf(model).replace("_", " ")} · estimated, not a diagnosis</p>}
            {model === null && <p className="sv-error" role="alert">Observer model unavailable (is the correction server running?).</p>}
            {report.reply && <p className="sv-note" data-testid="reply-line">{CORRECT_NAMES[report.reply.mode]} · last solve {(report.reply.ms / 1000).toFixed(1)} s ·
              {" "}{report.changed} objects recoloured now
              {report.reply.status ? ` · ${report.reply.colours} palette colours, ${report.reply.status}, shift mean ${report.reply.shiftMean.toFixed(1)} / max ${report.reply.shiftMax.toFixed(1)} ΔE00` : ""}
              {report.reply.dropped ? ` · ${report.reply.dropped} objects did not fit the palette and keep their colours` : ""}
              {report.reply.separated ? ` · ${report.reply.separated} lamps separated in the viewer` : ""}
              {report.reply.rejected ? ` · ${report.reply.rejected} darkening changes refused` : ""}</p>}
            {!!report.textured && <p className="lv-flag" data-testid="textured-note">{report.textured} recoloured objects are textured: each is only tinted as a
              whole. Different colours inside one texture are NOT corrected separately (that needs a shader change).</p>}
          </section>
          <section data-testid="pairs">
            <h3>Key confusable pairs in view</h3>
            {!evaluation && report.noCorrection && <p className="sv-note" data-testid="no-correction">No correction needed: severity 0 is normal colour vision, so the picture is shown unchanged, with no pairs and no cue tags.</p>}
            {!evaluation && !report.noCorrection && <p className="sv-note">Waiting for the first correction.</p>}
            {evaluation && <>
              <p><b data-testid="pair-summary">{headlineV2(evaluation.rows)}</b></p>
              <p className="sv-note" data-testid="pair-counts">Measured on the rendered Corrected picture ({evaluation.measured} objects readable).
                {" "}{evaluation.flagged} pairs differ by more than 3 between palette and rendered level.
                {evaluation.proxy && <> Proxy discriminability {evaluation.proxy.before.toFixed(2)} → {evaluation.proxy.after.toFixed(2)} (NOT a measure of human performance).</>}</p>
              {!evaluation.key.length && <p className="sv-note">No key pair in view needs correction for your observer model.</p>}
              {!!evaluation.key.length && <PairTable rows={evaluation.key} />}
              <p className={evaluation.worsened ? "lv-flag" : "sv-note"} data-testid="worsened">Clear object pairs made worse: {evaluation.worsenedPalette} at palette level, {evaluation.worsenedRendered} as rendered</p>
              {!!report.rollbacks.length && <p className="lv-flag" data-testid="rollbacks">{report.rollbacks.length} corrections rolled back after a rendered pair fell below its floor (retried {report.retry.retried}, recovered {report.retry.recovered}).</p>}
              <h4>Lamp pairs ({evaluation.lamps.filter((p) => p.outcome === "colour").length} of {evaluation.lamps.length} pass by colour)</h4>
              {!!evaluation.lamps.length && <div className="lv-scroll"><PairTable rows={evaluation.lamps} /></div>}
              <details><summary>All {evaluation.rows.length} key pairs in view</summary><div className="lv-scroll"><PairTable rows={evaluation.rows} /></div></details>
            </>}
            {report.coverage && <p className="sv-note" data-testid="coverage">Materials of recoloured objects: {(Object.keys(SUPPORT) as MaterialClass[])
              .filter((k) => report.coverage!.corrected[k]).map((k) => `${report.coverage!.corrected[k]} ${k}${SUPPORT[k] === "corrected" ? "" : ` (${SUPPORT[k]})`}`).join(", ") || "none"}.
              {report.coverage.scene["vertex-coloured"] ? ` ${report.coverage.scene["vertex-coloured"]} vertex-coloured objects are unsupported and keep their colours.` : ""}</p>}
            {!!report.cuesOmitted && <p className="sv-note">{report.cuesOmitted} cue tags had no free place outside their object and are not drawn.</p>}
            <div className="lv-cuekey" data-testid="cue-legend" aria-label="cue legend"><b>Cue legend</b>
              <span>lamps: {GLYPH.check} go / normal · {GLYPH.triangle} caution / warning · {GLYPH.exclamation} stop / critical · {GLYPH.dash} off</span>
              <span>others (colour name + role): {GLYPH.ring} status, interactive · {GLYPH.square} wayfinding, path · {GLYPH.triangle} hazard, moving · {GLYPH.dash} other</span>
            </div>
            <p className="sv-note">Tags appear only in the corrected panel. Differences are simulated with your observer type and severity (Machado; at severity 1.0 cross-checked with a second model) on the rendered pixels before the display simulation. Simulated numbers, not a test with people.</p>
          </section>
        </>}
        {(step === "activities" || experience) && priorityList}
        {(step === "identified" || experience) && labelList}
      </aside>
    </div>
    <Drawer id="lv-pagp" title="PAGP performance" open={pagpOpen} onClose={() => setPagpOpen(false)}>
      <LivePanel gate={pagpGate} frame={pagpFrame} profileFor={profileForPagp} view={pagpView}
        captureOnStart={experience && !!observer} />
    </Drawer>
    </>
  );
}

/** the library card shows the last picture of the scene it opened */
function savePreview(canvas: HTMLCanvasElement, library: { id: string; standIn: boolean }) {
  // drawn in the same task as the frame, so the buffer still holds it
  try {
    const small = document.createElement("canvas");
    small.width = 480; small.height = 270;
    const k = Math.max(480 / canvas.width, 270 / canvas.height);
    small.getContext("2d")!.drawImage(canvas, (480 - k * canvas.width) / 2, (270 - k * canvas.height) / 2, k * canvas.width, k * canvas.height);
    localStorage.setItem(`sv.preview.${library.id}.${library.standIn ? "standin" : "real"}`, small.toDataURL("image/jpeg", 0.8));
  } catch { /* the shipped picture stays */ }
}

/** #/explore. After a reload the library scene is reopened, or the saved upload restored. */
export function LiveApp() {
  const { observerId } = useAppState();
  const [upload, setUpload] = useState(getExploreScene);
  const [stage, setStage] = useState<LoadStage | null>(null);
  useEffect(() => {
    if (upload) return;
    let live = true;
    const back = (reason: string) => { if (live) { setUploadNotice(reason); go("#/upload-scene"); } };
    let id: string | null = null;
    try { id = sessionStorage.getItem(LIBRARY_KEY); } catch { /* none */ }
    const manifest = id ? manifestById(id) ?? manifestForFile(id) : null;
    if (manifest) {
      openCurated(manifest, () => {}).then(() => { if (live) setUpload(getExploreScene()); }).catch(() => { if (live) go("#/scenes"); });
    } else {
      restoreUpload((s) => { if (live) setStage(s); }).then(async (saved) => {
        if (saved) saved.scene.suggestions = await savedSuggestions(saved.scene.hash ?? "").catch(() => ({}));
        if (!live) return;
        if (!saved) return back("There is no saved scene. Choose a .glb file.");
        setExploreScene(saved); setUpload(saved);
      }).catch((e) => back(`The saved scene could not be restored (${why(e)}). Choose the file again.`));
    }
    return () => { live = false; };
  }, [upload]);
  if (upload && observerId) return <Live scene={upload.scene} labels={upload.labels} observerId={observerId} />;
  return (
    <div className="sv-page">
      <h2 className="sv-title">Opening the scene</h2>
      <p className="sv-lead" role="status">Restoring the saved scene…</p>
      {stage && <LoadProgress stage={stage} />}
    </div>
  );
}
