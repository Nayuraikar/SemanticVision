// The stimulus: one scene, one fixed camera per question, the world paused, drawn as ONE condition.
// Reuses the live engine (correction v2 in the browser), ThreePanels and Overlay unchanged.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { UNKNOWN_COLOUR } from "../activities/classColours";
import { buildCvdUniforms } from "../cvd";
import { manifestById } from "../library";
import { freeExplore } from "../library/common";
import { defaultMode } from "../live/correctionMode";
import { activePath } from "../devTools";
import { createEngine, type Engine, type Report, type Settings } from "../live/engine";
import { createRunner } from "../live/jobs";
import { Overlay, type OverlayHandle } from "../live/Overlay";
import { Simulation } from "../live/simulation";
import { ThreePanels } from "../panels";
import { cappedPixelRatio } from "../ui/budget";
import { usePrefs } from "../ui/prefs";
import { worldBoxOf } from "../live/state";
import "../live/live.css";
import { conditionRenderer, renderConfig } from "./render";
import { loadStudyScene } from "./sceneCache";
import type { Condition, Group, Question, StudyScene } from "./types";

export interface Stimulus { changedObjects: number; cues: number; ready: boolean }
export interface Marker { id: string; x: number; y: number; lift: number }
export interface StageProps {
  sceneId: StudyScene; question: Question | null; condition: Condition; group: Group;
  correction: { kind: "protan" | "deutan" | "tritan"; severity: number };
  /** option ids in the order of their marker numbers */
  optionOrder: string[];
  /** a condition's picture is ready: correction solved (corrected) and drawn */
  onReady(s: Stimulus): void;
  onPick(id: string): void;
  onFailure(msg: string): void;
  /** called with each scene's live registry once (label, role, lamp state per id) */
  onScene?(sim: Simulation): void;
  /** markers and clicks are live only while a question is being answered */
  markersOn?: boolean;
}
export const READY_AFTER_S = 3.2, READY_TIMEOUT_S = 25, READY_MIN_FRAMES = 4;
const STEP_DT = 1 / 30;
const NOTHING: Report = { ranked: [], tags: [], busy: false, error: "", reply: null, pairs: null, changed: 0, textured: 0, cuesOmitted: 0,
  coverage: null, rollbacks: [], retry: { retried: 0, recovered: 0 }, noCorrection: false, tier1Lock: false, tier1: null };

/** markers closer than a badge are lifted on a stem, so none covers another's click target and every pin still points at its object */
export const BADGE_PX = 34;
export function spreadMarkers(ms: Marker[]): Marker[] {
  const placed: Marker[] = [];
  for (const m of ms) {
    m.lift = 0;
    while (placed.some((p) => Math.abs(p.x - m.x) < BADGE_PX && Math.abs(p.y - p.lift - (m.y - m.lift)) < BADGE_PX)) m.lift += BADGE_PX + 2;
    placed.push(m);
  }
  return ms;
}

export function applyView(sim: Simulation, q: Question) {
  sim.setMode("orbit");
  sim.worldPaused = true;
  sim.orbit.target.set(...q.view.target);
  sim.orbit.radius = q.view.radius; sim.orbit.azimuth = q.view.azimuth; sim.orbit.elevation = q.view.elevation;
}

export function Stage(props: StageProps) {
  const prefs = usePrefs();
  const [sim, setSim] = useState<Simulation | null>(null);
  const [status, setStatus] = useState("Loading scene…");
  const canvasRef = useRef<HTMLCanvasElement>(null), overlay = useRef<OverlayHandle>(null);
  const live = useRef(props); live.current = props;
  const [markers, setMarkers] = useState<Marker[]>([]);
  const readyFor = useRef(""), began = useRef({ t: 0, frames: 0, key: "" });

  useEffect(() => {
    let alive = true, made: Simulation | null = null;
    setSim(null); setStatus("Loading scene…");
    (async () => {
      const m = manifestById(props.sceneId);
      if (!m) throw new Error(`unknown scene ${props.sceneId}`);
      const got = await loadStudyScene(props.sceneId, (s) => alive && setStatus(`Loading scene: ${s.name}…`));
      made = new Simulation(got.scene, got.labels, m);
      if (!alive) { made.dispose(); return; }
      setSim(made); props.onScene?.(made);
    })().catch((e) => alive && props.onFailure(`Scene ${props.sceneId} failed to load: ${e instanceof Error ? e.message : e}`));
    return () => { alive = false; made?.dispose(); };
  }, [props.sceneId]);

  const model = useMemo(() => ({ model: "machado", kind: props.correction.kind, severity: props.correction.severity }), [props.correction.kind, props.correction.severity]);
  const uniforms = useMemo(() => buildCvdUniforms(model), [model]);
  const report = useRef<Report>(NOTHING);

  useEffect(() => {
    if (!sim) return;
    const canvas = canvasRef.current!;
    let panels: ThreePanels;
    try { panels = new ThreePanels(canvas); } catch (e) { props.onFailure(`The 3D view could not start: ${e instanceof Error ? e.message : e}`); return; }
    panels.setObserver(model);
    const activity = freeExplore();
    const settings = (): Settings => {
      const p = live.current, cfg = renderConfig(p.condition, p.group);
      return { step: "experience", activity, observerId: "study", uniforms, correct: prefs.correct ?? defaultMode(p.correction.severity, sim.scene.meshes.size),
        path: activePath(prefs.correctionPath), observer: { kind: p.correction.kind, severity: p.correction.severity }, strength: 1, held: !cfg.corrected,
        view: "split", split: 0, only: null, colourOf: () => UNKNOWN_COLOUR };
    };
    const draw = conditionRenderer(panels, () => renderConfig(live.current.condition, live.current.group));
    const engine: Engine = createEngine(sim, draw, settings, (r) => { report.current = r; }, createRunner());
    let raf = 0, last: number | undefined, size = "", nextMark = 0;
    const loop = (ms: number) => {
      try {
        const p = live.current;
        const dt = last === undefined ? 0 : Math.min(0.1, (ms - last) / 1000);
        last = ms;
        const w = canvas.clientWidth || 900, h = canvas.clientHeight || 600;
        const ratio = cappedPixelRatio(globalThis.devicePixelRatio, prefs.performance);
        if (`${w}x${h}@${ratio}` !== size) { size = `${w}x${h}@${ratio}`; panels.resize(w, h, ratio); }
        if (p.question) applyView(sim, p.question);
        const frame = engine.frame(dt || STEP_DT, w, h);
        const cfg = renderConfig(p.condition, p.group);
        // cue tags belong to the corrected picture only; the uncorrected picture carries nothing added
        overlay.current?.show({ ...frame, cues: cfg.corrected ? frame.cues : [] });
        if (p.question) {
          const key = `${p.question.id}|${p.condition}`;
          if (began.current.key !== key) { began.current = { t: sim.time, frames: 0, key }; readyFor.current = ""; }
          began.current.frames++;
          const waited = sim.time - began.current.t;
          const solved = !cfg.corrected || (!report.current.busy && !!report.current.reply && waited >= READY_AFTER_S);
          const timedOut = waited >= READY_TIMEOUT_S;
          if (readyFor.current !== key && began.current.frames >= READY_MIN_FRAMES && (solved || timedOut)) {
            readyFor.current = key;
            p.onReady({ changedObjects: cfg.corrected ? report.current.changed : 0, cues: cfg.corrected ? frame.cues.length : 0, ready: solved });
          }
          if (ms >= nextMark) {
            nextMark = ms + 100;
            const cam = sim.camera, box = new THREE.Box3(), v = new THREE.Vector3(), out: Marker[] = [];
            for (const id of p.optionOrder) {
              const m = sim.scene.meshes.get(id);
              if (!m) continue;
              worldBoxOf(m, box).getCenter(v);
              v.y = box.max.y;
              v.project(cam);
              out.push({ id, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, lift: 0 });
            }
            spreadMarkers(out);
            setMarkers((old) => (old.length === out.length && old.every((o, i) => Math.abs(o.x - out[i].x) < 1 && Math.abs(o.y - out[i].y) < 1 && o.id === out[i].id && o.lift === out[i].lift) ? old : out));
          }
        }
        Object.assign(window, { __study: { time: sim.time, condition: p.condition, report: { changed: report.current.changed, busy: report.current.busy, reply: report.current.reply?.n ?? 0 }, cues: frame.cues.length } });
      } catch (e) { console.error("[study] render failed", e); props.onFailure(`Scene failed to render: ${e instanceof Error ? e.message : e}`); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); engine.dispose(); panels.dispose(); };
  }, [sim, model, uniforms]);

  const pickFromCanvas = (e: React.PointerEvent) => {
    if (!sim) return;
    const r = e.currentTarget.getBoundingClientRect(), ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, sim.camera);
    const hit = ray.intersectObjects([...sim.scene.meshes.values()], false)[0];
    const id = hit && [...sim.scene.meshes].find(([, m]) => m === hit.object)?.[0];
    if (id && live.current.optionOrder.includes(id)) live.current.onPick(id);
  };

  return (
    <div className="lv-stage st-stage" data-testid="study-stage" data-condition={props.condition} >
      <canvas ref={canvasRef} className="lv-canvas" style={{ cursor: "crosshair" }} role="img" aria-label="3D scene with numbered markers" onPointerUp={(e) => props.markersOn && pickFromCanvas(e)} />
      <Overlay ref={overlay} showBoxes={false} selected={null} onPick={() => {}} />
      {props.question && props.markersOn && markers.map((m) => (
        <button key={m.id} className="st-marker" data-testid="marker" data-id={m.id} style={{ left: m.x, top: m.y, ['--lift' as string]: `${m.lift}px` }}
          aria-label={`Marker ${props.optionOrder.indexOf(m.id) + 1}`} onClick={() => props.onPick(m.id)}>{props.optionOrder.indexOf(m.id) + 1}</button>
      ))}
      {!sim && <p className="st-loading" role="status">{status}</p>}
    </div>
  );
}
