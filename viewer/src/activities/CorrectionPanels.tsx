// Original | as I see it | corrected, as I see it: the ThreePanels view with a draggable divider, hold-to-compare,
// a simulation-strength slider and "Why was this changed?" on highlighted objects. Drawn once per change.
import { useEffect, useMemo, useRef, useState } from "react";
import { applyOverrides } from "../../../adapters/threejs/overrides";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { buildCvdUniforms, type ObserverLike } from "../cvd";
import { ThreePanels } from "../panels";
import { clamp, fitFov, type Rect } from "../sim/view/layout";
import { usePrefs } from "../ui/prefs";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import { COMPARE_NAMES, compareTiles, screenRect, swatches, type CompareView } from "./compare";
import type { Viewpoint } from "./sceneSetup";
import { WhyCard, type WhyInfo } from "./WhyCard";

const HEIGHT = 360;
export const PANEL_NAMES = ["Original", "As I see it", "Corrected, as I see it"];

export interface PanelWhy {
  activity: string;
  tiers: Record<string, number>;
  roleText(id: string): string;
  changed: { id: string; de: number }[];
}

export function CorrectionPanels({ scene, view, observer, applied, sent, why }: {
  scene: UploadedScene; view: Viewpoint; observer: ObserverLike; applied: Overrides; sent: Snapshot; why: PanelWhy;
}) {
  const prefs = usePrefs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panels = useRef<ThreePanels | null>(null);
  const [error, setError] = useState("");
  const [divider, setDivider] = useState(0.5);
  const [held, setHeld] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [width, setWidth] = useState(1000);
  const [marks, setMarks] = useState<{ id: string; rect: Rect }[]>([]);
  const mode = prefs.compareView, strength = prefs.simStrength;

  useEffect(() => {
    try { panels.current = new ThreePanels(canvasRef.current!); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    const measure = () => setWidth(canvasRef.current?.clientWidth || 1000);
    measure();
    addEventListener("resize", measure);
    return () => {
      removeEventListener("resize", measure);
      applyOverrides(scene.root, {}); // the uploaded scene keeps its authored colours
      panels.current?.dispose(); panels.current = null;
    };
  }, [scene]);

  const observerUniforms = useMemo(() => buildCvdUniforms(observer), [observer]);

  useEffect(() => {
    const r = panels.current;
    const tiles = compareTiles(mode, divider, strength, width, HEIGHT);
    const frame = tiles[0].view.w;
    const camera = view.camera.clone();
    camera.aspect = frame / HEIGHT;
    camera.fov = fitFov(view.baseFov, camera.aspect);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const corrected = tiles.find((t) => t.pane === "C")!;
    setMarks(why.changed.flatMap(({ id }) => {
      const m = scene.meshes.get(id), rect = m && screenRect(m, camera, corrected);
      return rect ? [{ id, rect }] : [];
    }));
    if (!r) return;
    try {
      r.resize(width, HEIGHT, Math.min(2, globalThis.devicePixelRatio || 1));
      r.setObserver(observer);
      r.setOverrides(scene.root, applied, applyOverrides, sent.objects);
      r.render(scene.root, camera, tiles, frame, { overlay: null, cinematic: false, uncorrected: held });
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }, [scene, view, observer, applied, sent, mode, divider, strength, width, held, why.changed]);

  // the explicit choice, else the largest change that is in view, else the largest change
  const has = (id: string | null) => !!id && why.changed.some((c) => c.id === id);
  const current = has(selected) ? selected! : marks[0]?.id ?? why.changed[0]?.id ?? null;
  const info: WhyInfo | null = current ? {
    id: current, activity: why.activity, tier: why.tiers[current], role: why.roleText(current),
    de: why.changed.find((c) => c.id === current)!.de,
    colours: swatches(sent, applied, current, observerUniforms),
    partners: (applied.confusion_pairs ?? []).filter((p) => p.ids.includes(current)).map((p) => p.ids.find((i) => i !== current)!),
  } : null;

  const corrected = compareTiles(mode, divider, strength, width, HEIGHT).find((t) => t.pane === "C")!.view;
  const drag = (clientX: number) => {
    const box = canvasRef.current!.getBoundingClientRect();
    setDivider(clamp((clientX - box.left - corrected.x) / corrected.w, 0, 1));
  };
  const hold = (on: boolean) => () => setHeld(on);

  return (
    <div data-testid="correction-panels">
      {error && <p className="sv-error" role="alert">The panels could not be drawn: {error}</p>}
      <div className="sv-toolbar">
        <div className="sv-pickrow" role="radiogroup" aria-label="comparison view">
          {(Object.keys(COMPARE_NAMES) as CompareView[]).map((k) => (
            <button key={k} className="sv-pill" role="radio" aria-checked={mode === k} aria-pressed={mode === k}
              onClick={() => prefs.set({ compareView: k })}>{COMPARE_NAMES[k]}</button>
          ))}
        </div>
        <button className="sv-pill" aria-pressed={held} onPointerDown={hold(true)} onPointerUp={hold(false)}
          onPointerLeave={hold(false)} onPointerCancel={hold(false)} onBlur={hold(false)}
          onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setHeld(true); } }}
          onKeyUp={hold(false)}>Hold to compare (before)</button>
        <label className="sv-strength">colour-blind simulation strength
          <input type="range" min={0} max={100} step={5} value={Math.round(100 * strength)} aria-label="colour-blind simulation strength"
            onChange={(e) => prefs.set({ simStrength: Number(e.target.value) / 100 })} />
          <output>{Math.round(100 * strength)}%</output>
        </label>
      </div>
      <div className="sv-panel-names" data-mode={mode}>
        {mode === "three" ? PANEL_NAMES.map((n, i) => <b key={n}>{i === 2 && held ? "Before (held)" : n}</b>)
          : <><b>{PANEL_NAMES[0]}</b><b>◂ {PANEL_NAMES[1]} | {held ? "Before (held)" : PANEL_NAMES[2]} ▸</b></>}
      </div>
      <div className="sv-compare">
        <canvas ref={canvasRef} role="img" aria-label={`Three views: ${PANEL_NAMES.join(", ")}`}
          style={{ width: "100%", height: HEIGHT }} />
        {marks.filter((m) => m.id === current || prefs.highlightStyle !== "off").map((m) => {
          // keep the label inside the corrected frame
          const middle = m.rect.x + m.rect.w / 2 - corrected.x;
          const edge = middle < 90 ? "left" : middle > corrected.w - 90 ? "right" : undefined;
          const on = m.id === current, dot = prefs.highlightStyle === "dot" && !on;
          return <button key={m.id} className="sv-mark" data-style={dot ? "dot" : "box"} data-selected={on} data-edge={edge}
            aria-label={`Why was ${m.id} changed?`} aria-pressed={on}
            style={dot ? { left: m.rect.x + m.rect.w / 2 - 6, top: m.rect.y + m.rect.h / 2 - 6, width: 12, height: 12 }
              : { left: m.rect.x - 2, top: m.rect.y - 2, width: Math.max(10, m.rect.w + 4), height: Math.max(10, m.rect.h + 4) }}
            onMouseEnter={() => setSelected(m.id)} onClick={() => setSelected(m.id)}>
            {on && <span>Why was this changed?</span>}
          </button>;
        })}
        {mode === "divider" && <div className="sv-divider" role="slider" tabIndex={0} aria-label="comparison divider"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * divider)}
          style={{ left: corrected.x + divider * corrected.w }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drag(e.clientX); }}
          onPointerMove={(e) => { if (e.buttons & 1) drag(e.clientX); }}
          onKeyDown={(e) => {
            const step = e.key === "ArrowLeft" ? -0.05 : e.key === "ArrowRight" ? 0.05 : 0;
            if (step) { e.preventDefault(); setDivider((d) => clamp(d + step, 0, 1)); }
          }}><span>drag</span></div>}
      </div>
      {info ? <>
        <WhyCard info={info} />
        <p className="sv-note">{marks.some((m) => m.id === current) ? "Hover or click a highlighted object."
          : "This object is not in the corrected view as framed. Choose another below, or move the divider."}</p>
        <div className="sv-pickrow sv-scroll" aria-label="changed objects">
          {why.changed.map((c) => <button key={c.id} className="sv-pill" aria-pressed={c.id === current}
            onClick={() => setSelected(c.id)}>{c.id}</button>)}
        </div>
      </> : <p className="sv-note" data-testid="nothing-changed">The correction changed no object visibly.</p>}
    </div>
  );
}
