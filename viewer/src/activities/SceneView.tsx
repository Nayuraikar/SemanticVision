// The uploaded scene drawn in flat per-object colours. Click picks an object, drag looks around.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { fitFov, ndcIn } from "../sim/view/layout";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import type { Viewpoint } from "./sceneSetup";

const HEIGHT = 440, LOOK_RATE = 0.004, DRAG_PX = 4;
/** rank badges shown on the view */
export const BADGES = 12;

export interface SceneViewProps {
  scene: UploadedScene;
  view: Viewpoint;
  colourOf(id: string): string;
  /** ids by rank, best first */
  ranked: readonly string[];
  selected: string | null;
  onPick(id: string): void;
}

export function SceneView({ scene, view, colourOf, ranked, selected, onPick }: SceneViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState("");
  const [turned, setTurned] = useState(0);
  const [badges, setBadges] = useState<{ id: string; n: number; x: number; y: number }[]>([]);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);
  const materials = useRef(new Map<string, THREE.Material>());
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    try { renderer.current = new THREE.WebGLRenderer({ canvas: canvasRef.current!, antialias: true }); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    const made = materials.current;
    const canvas = canvasRef.current;
    return () => {
      const gone = renderer.current;
      // a step change unmounts this canvas: give its WebGL context back (not when React re-runs the effect on it)
      queueMicrotask(() => { if (canvas && !canvas.isConnected) gone?.forceContextLoss(); });
      renderer.current?.dispose(); renderer.current = null;
      made.forEach((m) => m.dispose()); made.clear();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!, r = renderer.current;
    if (!r) return;
    const w = canvas.clientWidth || 900;
    r.setSize(w, HEIGHT, false);
    const { camera } = view;
    camera.aspect = w / HEIGHT;
    camera.fov = fitFov(view.baseFov, camera.aspect);
    camera.updateProjectionMatrix();
    const own: [SVMesh, THREE.Material][] = [];
    for (const [id, m] of scene.meshes) {
      const colour = id === selected ? "#ff00ff" : colourOf(id);
      let flat = materials.current.get(colour);
      if (!flat) materials.current.set(colour, flat = new THREE.MeshMatcapMaterial({ color: colour, side: THREE.DoubleSide }));
      own.push([m, m.material]);
      (m as THREE.Mesh).material = flat;
    }
    try { r.render(scene.root, camera); } finally { for (const [m, mat] of own) m.material = mat as SVMesh["material"]; }
    const p = new THREE.Vector3();
    setBadges(ranked.slice(0, BADGES).flatMap((id, i) => {
      const m = scene.meshes.get(id);
      if (!m) return [];
      new THREE.Box3().setFromObject(m).getCenter(p).project(camera);
      return p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1
        ? [{ id, n: i + 1, x: ((p.x + 1) / 2) * 100, y: ((1 - p.y) / 2) * 100 }] : [];
    }));
  }, [scene, view, colourOf, ranked, selected, turned]);

  const pick = (x: number, y: number, w: number, h: number) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(...ndcIn({ x: 0, y: 0, w, h }, x, y)), view.camera);
    const hit = ray.intersectObjects([...scene.meshes.values()], false)[0]?.object;
    const found = hit && [...scene.meshes].find(([, m]) => m === hit);
    if (found) onPick(found[0]);
  };

  return (
    <div>
      {error && <p className="sv-error" role="alert">The 3D view could not start: {error}</p>}
      {/* the badges are placed in percent of this box: it must hold the canvas and nothing else */}
      <div className="sv-guided-view">
      <canvas ref={canvasRef} data-testid="class-view" style={{ width: "100%", height: HEIGHT, touchAction: "none" }}
        role="img" aria-label="Detected objects coloured by class. Click an object to edit its label, drag to look around."
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < DRAG_PX) return;
          d.moved = true; d.x = e.clientX; d.y = e.clientY;
          view.turn(dx * LOOK_RATE, dy * LOOK_RATE);
          setTurned((v) => v + 1);
        }}
        onPointerUp={(e) => {
          const d = drag.current, box = e.currentTarget.getBoundingClientRect();
          drag.current = null;
          if (d && !d.moved) pick(e.clientX - box.left, e.clientY - box.top, box.width, box.height);
        }} />
      {badges.map((b) => <span key={b.id} className="sv-rank-badge" title={b.id}
        style={{ left: `${b.x}%`, top: `${b.y}%` }}>{b.n}</span>)}
      </div>
      {!!ranked.length && <p data-testid="in-view">{badges.length} of {Math.min(BADGES, ranked.length)} ranked objects are
        within this view's frame (a numbered one may be hidden behind another object). Drag to look around.</p>}
    </div>
  );
}
