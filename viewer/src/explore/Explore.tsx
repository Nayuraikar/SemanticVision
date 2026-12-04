// Explore: walk an uploaded scene, corrected by default. Keys 1-4 view modes, Space (held) original colours,
// D diagnostics (so D does not strafe here), H highlight changed objects, P pause animation and lamp states.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import * as THREE from "three";
import { postCorrect, type Overrides, type Snapshot } from "../../../adapters/threejs";
import { exportSnapshot } from "../../../adapters/threejs/snapshot";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import { look, setKeys, spawnPlayer, stepPlayer, walkTo, zoom } from "../../../adapters/threejs/play/movement";
import { API } from "../calibLib";
import { ThreePanels } from "../panels";
import { keysFrom, moveKey } from "../play/input";
import { pagpGate } from "../pagp/runner";
import { cappedPixelRatio } from "../ui/budget";
import { usePrefs } from "../ui/prefs";
import { fitFov, ndcIn } from "../sim/view/layout";
import { PROFILE_PREFIX } from "../appState";
import type { ObserverLike } from "../cvd";
import { fetchObservers, fetchProfiles } from "../screens";
import { failedSolve, summarise, type SolveInfo } from "./diagnostics";
import { devTools } from "../devTools";
import { DiagnosticsChip } from "./DiagnosticsChip";
import { addedTags, buildDump, type Solve } from "./dump";
import { createHighlight } from "./highlight";
import { VIEW_MODES, modeTiles, type ViewKey } from "./modes";
import { ObserverPicker, type ObserverLists } from "./ObserverPicker";
import { applyLabels, type Labels, type UploadedScene } from "../uploadScene/uploadedScene";
import {
  DEFAULT_PRIORS, UPDATE_S, deriveContext, pickBoost, reason, scoreRoles, steer,
  type Boost, type ContextState, type Gaze, type SmoothedImportance,
} from "./context";
import { createAnimator } from "../uploadScene/animation";
import { generateGround } from "./ground";
import { updateLampStates } from "./lamps";
import { anyMeshInView, nearestMeshCentre } from "./visible";
import { createSchedule, snapshotKey } from "./schedule";
import { darkFloor } from "./darkFloor";
import { CONFUSABLE_DE, SCOPE_NAMES, applyScope } from "./scope";
import { RequestTimeout, withTimeout } from "./request";

const BUDGET_MS = 2000, TOAST_MS = 3500, LOOK_RATE = 0.004, DRAG_PX = 4;
const SIZE = { w: 1200, h: 700 };

export type Renderer = Pick<ThreePanels, "resize" | "setOverrides" | "render" | "dispose">
  & Partial<Pick<ThreePanels, "setObserver">>;
export interface ExploreProps {
  scene: UploadedScene;
  labels: Labels;
  observerId: string;
  makeRenderer?: (canvas: HTMLCanvasElement) => Renderer;
  post?: (snap: Snapshot, signal?: AbortSignal) => Promise<Overrides>;
  onReload?: () => void;
  /** with it, the top bar gets an observer picker */
  onObserver?: (id: string) => void;
  loadObservers?: () => Promise<ObserverLists>;
}

const defaultRenderer = (c: HTMLCanvasElement): Renderer => new ThreePanels(c);
const defaultPost = (s: Snapshot, signal?: AbortSignal) => postCorrect(API, s, signal);
/** the saved upload is restored after a page reload, with a fresh WebGL context */
const reloadPage = () => location.reload();
/** either list may fail (no server): the other is still offered */
const fetchLists = async (): Promise<ObserverLists> => {
  const [presets, profiles] = await Promise.all([fetchObservers().catch(() => []), fetchProfiles().catch(() => [])]);
  return { presets, profiles };
};
function observerModel({ presets, profiles }: ObserverLists, id: string): ObserverLike | null {
  return presets.find((o) => o.id === id)
    ?? profiles.find((p) => p.observer_id === id || `${PROFILE_PREFIX}${p.id}` === id) ?? null;
}

export function Explore({ scene, labels, observerId, makeRenderer = defaultRenderer, post = defaultPost, onReload = reloadPage,
  onObserver, loadObservers = fetchLists }: ExploreProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [toast, setToast] = useState("");
  const [comparing, setComparing] = useState(false);
  const [info, setInfo] = useState<SolveInfo | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    setElapsed(0);
    if (!correcting) return;
    const from = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - from) / 1000)), 250);
    return () => clearInterval(id);
  }, [correcting]);
  const lastSolve = useRef<Solve | null>(null);
  const [paused, setPaused] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [lists, setLists] = useState<ObserverLists>({ presets: [], profiles: [] });
  const prefs = usePrefs();
  const { viewMode: mode, highlight: highlighting, scope } = prefs;
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  /** shows the last reply again under the current scope */
  const reshow = useRef<() => void>(() => {});
  useEffect(() => { reshow.current(); }, [scope]);
  const setPrefs = useRef(prefs.set);
  setPrefs.current = prefs.set;
  const view = useRef({ mode, paused, highlighting });
  view.current = { mode, paused, highlighting };
  const observer = useRef(observerId);
  observer.current = observerId;
  const rendererRef = useRef<Renderer | null>(null);
  const model = observerModel(lists, observerId);
  const modelRef = useRef(model);
  modelRef.current = model;
  const [empty, setEmpty] = useState(false);
  const [failure, setFailure] = useState("");
  const compare = useRef(false);
  const gaze = useRef<Gaze>([0.5, 0.5]);
  const held = useRef(new Set<string>());
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const world = useRef<{ walk(x: number, y: number): void; look(dx: number, dy: number): void } | null>(null);
  const performanceMode = useRef(prefs.performance);
  performanceMode.current = prefs.performance;

  useEffect(() => {
    let live = true;
    loadObservers().then((l) => { if (live) setLists(l); }).catch((e) => console.warn("[explore] observers", e));
    return () => { live = false; };
  }, [observerId]);
  useEffect(() => { rendererRef.current?.setObserver?.(model); }, [model?.model, model?.kind, model?.severity]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
    // a re-run must not keep the pill (or an old failure) from the run before
    compare.current = false;
    setComparing(false);
    setFailure("");
    setCorrecting(false);
    setTimedOut(false);
    let renderer: Renderer;
    try { renderer = makeRenderer(canvas); } catch (e) { setFailure(`renderer: ${why(e)}`); return; }
    rendererRef.current = renderer;
    if (modelRef.current) renderer.setObserver?.(modelRef.current);
    setInfo(null);
    lastSolve.current = null;
    let stop = () => {};
    try { stop = start(canvas, renderer); } catch (e) { setFailure(why(e)); renderer.dispose(); }
    return () => stop();

    function start(canvas: HTMLCanvasElement, renderer: Renderer): () => void {
    applyLabels(scene, labels);
    const roles = new Map(Object.entries(labels).flatMap(([id, l]) => (l.role ? [[id, l.role] as const] : [])));
    const root = scene.root;
    const animator = createAnimator(scene.animation, scene.meshes.values()); // before bounds: the pose at time 0
    root.updateMatrixWorld(true);
    const ground = generateGround(scene.meshes.values(), scene.spawn);
    const player = spawnPlayer(ground);
    const fov = (scene.spawn as THREE.PerspectiveCamera | null)?.isPerspectiveCamera ? (scene.spawn as THREE.PerspectiveCamera).fov : 50;
    const reach = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).length();
    const camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.05, Math.max(1000, 20 * reach));
    let lights = 0;
    root.traverse((o) => { if ((o as THREE.Light).isLight) lights++; });
    console.info(`[explore] objects ${scene.meshes.size}, lights ${lights}${scene.defaultLighting ? " (default lighting added)" : ""}, camera (${
      [player.x, ground.eye, player.z].map((v) => v.toFixed(2)).join(", ")}) from ${scene.spawn ? scene.spawn.name || "file camera" : "floor centre"}`);
    console.info(`[explore] animation: ${animator.report}`);
    let firstAt: number | null = null;
    const newSession = () => `explore-${Math.random().toString(36).slice(2)}`;
    let session = newSession(), solvedFor = observer.current;
    let changed: string[] = [];
    let inFlight: { abort(): void } | null = null;
    const highlight = createHighlight();
    const schedule = createSchedule();
    const size = { w: 0, h: 0, ratio: 0 };
    const prev = new Map<string, [number, number]>();
    let context: ContextState | null = null, boost: Boost | null = null;
    let scores = new Map<string, SmoothedImportance>(), confusable = new Set<string>();
    let raf = 0, frame = 0, lastMs: number | undefined, prevT: number | undefined, busy = false, gone = false, said = "";

    const aim = () => {
      camera.position.set(player.x, ground.eye, player.z);
      camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
      camera.fov = fitFov(fov * player.zoom, camera.aspect);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    };
    const update = (t: number) => {
      if (!view.current.paused) updateLampStates(scene.meshes.values());
      const observerId = observer.current;
      if (observerId !== solvedFor) {
        // another observer's corrected colours are never shown as this one's
        solvedFor = observerId; session = newSession(); confusable = new Set(); changed = [];
        schedule.reset();
        reshow.current = () => {}; // the old observer's reply must not come back
        inFlight?.abort(); // its reply would be discarded; the next request waits only for the abort to settle
        renderer.setOverrides(root, { frame }, applyOverrides, []);
        setInfo(null);
        lastSolve.current = null;
      }
      const started = performance.now();
      const snap = exportSnapshot(root, camera, { frame, t, observerId, budgetMs: BUDGET_MS, prev, prevT,
        keepHidden: (tag) => tag.cls === "light" || tag.cls === "indicator" });
      // context and toasts look at what is on screen; the request also carries every lamp
      const inView = { ...snap, objects: (snap.objects ?? []).filter((o) => o.screen_area > 0) };
      if (firstAt === null) {
        firstAt = t;
        console.info(`[explore] first snapshot: ${inView.objects.length} objects in view, ${snap.objects?.length ?? 0} sent (${
          Math.round(performance.now() - started)} ms)`);
      }
      setEmpty(!inView.objects.length);
      const dt = prevT === undefined ? 0 : t - prevT;
      prevT = t;
      const objects = inView.objects;
      const motion = { speed: Math.hypot(player.vx, player.vz) / ground.speed, gaze: gaze.current };
      context = deriveContext(inView, motion, context);
      scores = scoreRoles(objects, context, DEFAULT_PRIORS, scores, dt,
        { gaze: gaze.current, refDepth: ground.speed * 2, confusable, roles });
      boost = pickBoost(scores, boost, t);
      // one toast per change of context or of the prioritised set
      const key = `${context.context}|${boost.ids.join()}`;
      if (key !== said) {
        said = key;
        const lit = scene.defaultLighting && t - firstAt < TOAST_MS / 1000 ? "default lighting added · " : "";
        setToast(lit + reason(context, boost));
      }
      if (busy || pagpGate.holding) return;
      const steered = steer(snap, boost);
      const request = snapshotKey(steered);
      if (!schedule.due(request, t)) return;
      schedule.sent(request, t);
      busy = true;
      setCorrecting(true);
      pagpGate.solveStarted();
      const sent: Snapshot = { ...steered, session_id: session };
      const asked = performance.now();
      const observerUsed = modelRef.current, added = addedTags(snap, sent);
      const request_ = withTimeout((signal) => post(sent, signal));
      inFlight = request_;
      request_.promise
        .then((o) => {
          if (gone || sent.observer_id !== observer.current) return;
          const floor = darkFloor(sent, o);
          const asked_ms = performance.now() - asked;
          const show = () => {
            // the unsteered snapshot: priority tags must not widen the scope
            const applied = applyScope(floor.overrides, snap.objects ?? [], scopeRef.current);
            renderer.setOverrides(root, applied, applyOverrides, sent.objects);
            // for scripts/e2e_check.py: exactly what was handed to the renderer
            dispatchEvent(new CustomEvent("sv:applied", { detail: { snapshot: sent, unsteered: snap, applied } }));
            const next = { ...summarise(sent, applied, asked_ms, CONFUSABLE_DE), darkRejected: floor.rejected.length };
            changed = next.changed;
            setInfo(next);
          };
          reshow.current = show;
          setTimedOut(false);
          show();
          // a rate-limited change is still on its way: ask again for the rest of it
          if (o.diagnostics?.slew_clamped) schedule.retry();
          confusable = new Set((o.confusion_pairs ?? []).filter((p) => p.de00_before < CONFUSABLE_DE).flatMap((p) => p.ids));
          lastSolve.current = { snapshot: sent, reply: o, observer: observerUsed, added_tags: added };
        })
        .catch((e) => {
          if (gone || sent.observer_id !== observer.current) return;
          schedule.retry();
          setTimedOut(e instanceof RequestTimeout);
          setInfo(failedSolve(why(e), performance.now() - asked));
        })
        .finally(() => { inFlight = null; busy = false; pagpGate.solveEnded(); if (!gone) setCorrecting(false); });
    };
    let nextUpdate = 0;
    /** once, after the first render: an empty view is logged and the camera put back on the spawn point */
    const checkFirstView = () => {
      if (anyMeshInView(scene.meshes.values(), camera)) return;
      const bounds = new THREE.Box3().setFromObject(root);
      const at = (v: THREE.Vector3) => `(${v.toArray().map((n) => n.toFixed(2)).join(", ")})`;
      console.warn(`[explore] no mesh in view: camera ${at(camera.position)}, scene box ${at(bounds.min)} to ${at(bounds.max)}, lights ${lights}`);
      const home = spawnPlayer(ground);
      const eye = new THREE.Vector3(home.x, ground.eye, home.z);
      const target = nearestMeshCentre(scene.meshes.values(), eye);
      if (target) {
        const d = target.clone().sub(eye);
        home.yaw = Math.atan2(-d.x, -d.z);
        home.pitch = 0;
        look(home, 0, Math.atan2(d.y, Math.hypot(d.x, d.z))); // within the player's pitch limits
      }
      Object.assign(player, home);
      aim();
      if (!anyMeshInView(scene.meshes.values(), camera)) setFailure("no mesh is visible from the spawn point");
    };
    const draw = (ms: number) => {
      const dt = lastMs === undefined ? 0 : Math.min(0.1, (ms - lastMs) / 1000);
      lastMs = ms;
      const w = canvas.parentElement?.clientWidth || SIZE.w, h = canvas.parentElement?.clientHeight || SIZE.h;
      const ratio = cappedPixelRatio(globalThis.devicePixelRatio, performanceMode.current);
      if (w !== size.w || h !== size.h || ratio !== size.ratio) {
        Object.assign(size, { w, h, ratio });
        renderer.resize(w, h, ratio);
        camera.aspect = w / h;
      }
      stepPlayer(player, ground, dt);
      if (!view.current.paused) animator.update(dt);
      aim();
      let overlay: THREE.Scene | null = null;
      if (view.current.highlighting) {
        root.updateMatrixWorld(true);
        highlight.update(scene.meshes, changed, ms / 1000);
        overlay = highlight.scene;
      }
      renderer.render(root, camera, modeTiles(view.current.mode, w, h), w,
        { overlay, cinematic: false, uncorrected: compare.current });
      if (frame === 0) checkFirstView();
      const t = ms / 1000;
      if (t >= nextUpdate) { nextUpdate = t + UPDATE_S; update(t); }
      frame++;
    };
    const loop = (ms: number) => {
      try { draw(ms); } catch (e) { console.error("[explore] render failed", e); setFailure(why(e)); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    world.current = {
      look: (dx, dy) => look(player, dx * LOOK_RATE, dy * LOOK_RATE),
      walk: (x, y) => {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(...ndcIn({ x: 0, y: 0, w: size.w, h: size.h }, x, y)), camera);
        // the clicked surface, else the floor
        const hit = ray.intersectObjects([...scene.meshes.values()], false)[0]?.point
          ?? ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -ground.floorY), new THREE.Vector3());
        if (hit) walkTo(player, ground, hit.x, hit.z);
      },
    };
    const setCompare = (v: boolean) => { compare.current = v; setComparing(v); };
    const move = () => setKeys(player, keysFrom(held.current));
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLInputElement | null;
      if (e.key === " ") {
        if (el && ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) return;
        e.preventDefault(); // a focused button must not be pressed too
        setCompare(true);
        return;
      }
      const target = el && { tagName: el.tagName, type: el.type, role: el.getAttribute?.("role") };
      if (!(el && ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName))) {
        const key = e.key.toLowerCase();
        if (key === "h") { if (!e.repeat) setPrefs.current({ highlight: !view.current.highlighting }); return; }
        const toggle = key === "d" ? setDiagOpen : key === "p" ? setPaused : null;
        if (toggle) { if (!e.repeat) toggle((v) => !v); return; }
        if (["1", "2", "3", "4"].includes(key)) { setPrefs.current({ viewMode: Number(key) as ViewKey }); return; }
      }
      const k = moveKey(e.key, target);
      if (k) { e.preventDefault(); held.current.add(k); move(); }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") { e.preventDefault(); setCompare(false); }
      else if (held.current.delete(e.key.toLowerCase())) move();
    };
    const blur = () => { held.current.clear(); move(); setCompare(false); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(player, Math.exp(e.deltaY * 0.0012)); };
    // a keyup can be missed whenever focus or the page changes: drop every held key then
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur);
    addEventListener("hashchange", blur); document.addEventListener("visibilitychange", blur);
    canvas.addEventListener("wheel", wheel, { passive: false });
    const lost = () => setFailure("the WebGL context was lost");
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true; reshow.current = () => {}; inFlight?.abort(); cancelAnimationFrame(raf); world.current = null; held.current.clear(); compare.current = false;
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur);
      removeEventListener("hashchange", blur); document.removeEventListener("visibilitychange", blur);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("webglcontextlost", lost);
      animator.dispose();
      highlight.dispose();
      rendererRef.current = null;
      applyOverrides(root, {}); // the uploaded scene keeps its authored colours
      renderer.dispose();
    };
    }
  }, [scene, labels]);

  const local = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r.width || SIZE.w, r.height || SIZE.h] as const;
  };

  return (
    <div className="sv-sim" data-mode="explore">
      <div className="sv-view">
        <canvas ref={canvasRef} className="sv-view-input" role="img"
          aria-label="3D scene, explore mode. W A S or arrows move, Q and E turn, drag to look, scroll to zoom, click to walk, hold Space to compare, 1 to 4 view modes, D diagnostics, H highlight changes, P pause."
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => {
            const [x, y, w, h] = local(e);
            gaze.current = [x / w, y / h];
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (!d.moved && Math.hypot(dx, dy) < DRAG_PX) return;
            d.moved = true; d.x = e.clientX; d.y = e.clientY;
            world.current?.look(dx, dy);
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (d && !d.moved) { const [x, y] = local(e); world.current?.walk(x, y); }
          }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerLeave={() => { gaze.current = [0.5, 0.5]; }} />
      </div>
      <div className="sv-topleft">
        <span className="sv-pill sv-solidpill" aria-live="polite">
          {comparing ? "Original colours" : `${mode} ${VIEW_MODES[mode].name}${
            VIEW_MODES[mode].feel && !model ? " (observer model unavailable: not simulated)" : ""
          }${paused ? " · paused" : ""}${highlighting ? " · highlighting changes" : ""}${
            mode === 2 ? " · hold Space to compare" : ""} · ${SCOPE_NAMES[scope]}`}
        </span>
        {/* the first request has its own waiting message below */}
        {correcting && info && !failure && <span className="sv-pill sv-solidpill" role="status">
          <span className="sv-spinner" aria-hidden="true" />Correcting…{" "}<span>{elapsed} s</span></span>}
      </div>
      {!info && !failure && !empty && <p className="sv-glass sv-waiting" aria-label="correction progress">
        <span className="sv-spinner" aria-hidden="true" />Waiting for the first correction ({elapsed} s): original colours until then</p>}
      {onObserver && <ObserverPicker value={observerId} lists={lists} onChange={onObserver} />}
      {diagOpen && devTools() && (
        <DiagnosticsChip observerId={observerId} model={model} info={info}
          onDump={info && lastSolve.current ? () => buildDump(API, lastSolve.current!) : undefined} />
      )}
      {info && !info.ok && !failure && <p className="sv-banner" role="alert">{timedOut
        ? `Correction timed out: ${info.error}. Last good colours kept.` : `Correction server unreachable: ${info.error}`}</p>}
      {failure && (
        <div className="sv-glass sv-alert" role="alert">
          <p>Scene failed to render: {failure}</p>
          <button className="sv-btn sv-btn-primary" onClick={onReload}>Reload scene</button>
        </div>
      )}
      {empty && info?.ok !== false && !failure && <p className="sv-glass sv-alert" role="alert">No objects in view: drag to look around.</p>}
      {toast && <p className="sv-glass sv-toast" role="status">{toast}</p>}
    </div>
  );
}
