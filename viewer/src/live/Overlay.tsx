// The 2D layer over the 3D view: screen boxes (repeated in every panel, named in the first), hover factors, and the
// non-colour cue tags of the corrected panel.
import { forwardRef, useImperativeHandle, useState } from "react";
import type { Rect } from "../sim/view/layout";
import { clamp } from "../sim/view/layout";
import { CUEBAR_H, GUIDE_H, type PlacedCue } from "./cues";
import { layoutBoxTags, paneAvoid } from "./tagLayout";
import { tipLines, type Ranked } from "./priority";
import type { Box } from "./state";
import { LAMP_RGB, RING, assisted, type LampSpot } from "./lampAssist";
import { srgbEncode } from "./colour";

export interface PaneRect extends Rect { name: string }
export interface Frame {
  /** in canvas px, relative to their panel */
  boxes: Box[];
  panes: PaneRect[];
  /** index of the panel the cue tags and their key belong to: the corrected one seen through the observer */
  cuePane?: number;
  /** in canvas px, in the corrected panel only */
  cues: PlacedCue[];
  cuesOmitted: number;
  cueDrops: { offscreen: number; clipped: number; nospot: number };
  w: number; h: number;
  factors: ReadonlyMap<string, Ranked>;
  /** lamps of the key pairs, for the lamp-assist dots (corrected panels only) */
  lamps?: LampSpot[];
}
export interface OverlayHandle { show(f: Frame): void }

const EMPTY: Frame = { boxes: [], panes: [], cues: [], cuesOmitted: 0, cueDrops: { offscreen: 0, clipped: 0, nospot: 0 }, w: 1, h: 1, factors: new Map() };
const TIP_W = 340, TIP_H = 100;

export interface LampAssistProps { on: boolean; ring: boolean; pulsing: boolean }
const css = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(255 * srgbEncode(Math.min(1, Math.max(0, v))))).join(",")})`;

export const Overlay = forwardRef<OverlayHandle, { showBoxes: boolean; selected: string | null; onPick(box: Box): void; lampAssist?: LampAssistProps }>(
  function Overlay({ showBoxes, selected, onPick, lampAssist }, ref) {
    const [frame, setFrame] = useState(EMPTY);
    const [hover, setHover] = useState<string | null>(null);
    useImperativeHandle(ref, () => ({ show: setFrame }), []);
    const hovered = frame.boxes.find((b) => b.id === hover);
    // the first panel names the boxes: each name is clamped inside the panel and moved off any other name (tagLayout.ts)
    const laid = layoutBoxTags(frame.boxes.map((b) => ({ key: `${b.kind}:${b.id}`, rect: b.rect, label: b.label, count: b.ids.length })),
      frame.panes[0] ?? { w: 1, h: 1 }, frame.panes[0] ? paneAvoid(frame.panes[0], frame.h, frame.panes.length > 1) : []);
    const tags = new Map(laid.tags.map((t) => [t.key, t]));
    return (
      <div className="lv-overlay">
        {frame.panes.map((p, i) => (
          <div key={p.name} className="lv-pane" data-testid="pane" style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>
            {showBoxes && frame.boxes.map((b) => {
              return (
                <div key={`${b.kind}:${b.id}`} className="lv-box" data-box={i ? undefined : b.id} data-kind={b.kind}
                  data-selected={b.ids.includes(selected ?? "")}
                  style={{ left: b.rect.x, top: b.rect.y, width: b.rect.w, height: b.rect.h, borderColor: b.colour }} />
              );
            })}
            {!i && laid.tags.some((t) => t.leader) && <svg className="lv-leaders" aria-hidden="true">
              {laid.tags.filter((t) => t.leader).map((t) => <line key={t.key} x1={t.x + t.w / 2} y1={t.y + 7.5} x2={t.leader!.x} y2={t.leader!.y} />)}</svg>}
            {/* the names sit in the panel itself, not inside a box: a box's border would shift them */}
            {showBoxes && !i && frame.boxes.map((b) => {
              const tag = tags.get(`${b.kind}:${b.id}`);
              return tag && <button key={`tag:${b.kind}:${b.id}`} className="lv-tag" aria-label={tag.full} title={tag.shortened ? tag.full : undefined}
                style={{ borderColor: b.colour, left: tag.x, top: tag.y, width: tag.w }}
                onPointerEnter={() => setHover(b.id)} onPointerLeave={() => setHover(null)} onClick={() => onPick(b)}>
                <i style={{ background: b.colour }} /><span className="lv-tagtext">{tag.text}</span>
              </button>;
            })}
            {!i && laid.hidden.length > 0 && <span className="lv-hidden" data-testid="hidden-tags">{laid.hidden.length} more unnamed here</span>}
            {lampAssist?.on && p.name.startsWith("Corrected") && (frame.lamps ?? []).map((l) => {
              const d = Math.max(8, Math.min(22, Math.min(l.rect.w, l.rect.h) * 0.6)), cx = l.rect.x + l.rect.w / 2, cy = l.rect.y + l.rect.h / 2;
              return <span key={`lamp:${l.id}`} className="lv-lampassist" data-testid="lamp-assist" data-kind={l.kind} data-ring={lampAssist.ring ? RING[l.kind] : undefined}
                style={{ position: "absolute", left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: "50%", pointerEvents: "none",
                  background: css(assisted(LAMP_RGB[l.kind], l.kind, performance.now() / 1000, lampAssist.pulsing)),
                  ...(lampAssist.ring ? { outline: `2px ${RING[l.kind]} #fff`, outlineOffset: 2 } : {}) }} />;
            })}
            {frame.panes.length > 1 && <span className="lv-panelname">{p.name}</span>}
          </div>
        ))}
        {frame.cues.some((c) => c.leader) && <svg className="lv-leaders" aria-hidden="true">
          {frame.cues.filter((c) => c.leader).map((c) => <line key={c.id} x1={c.tag.x + c.tag.w / 2} y1={c.tag.y + c.tag.h / 2} x2={c.leader!.x} y2={c.leader!.y} />)}</svg>}
        {frame.cues.map((c) => (
          <span key={c.id} className="lv-cue" data-testid="cue" data-colour={c.name} data-id={c.id}
            data-shape={c.shape} aria-label={c.label} title={c.shown ? c.label : undefined} style={{ left: c.tag.x, top: c.tag.y, width: c.tag.w, height: c.tag.h, fontSize: Math.round(c.tag.h * 0.68),
              lineHeight: `${c.tag.h}px` }}>{c.shown ?? c.label}</span>
        ))}
        {!!frame.cues.length && !!frame.panes.length && (() => {
          // its own band above the controls hint, never inside the hint's area
          return <div className="lv-cuebar" data-testid="cue-bar" style={{ left: 8, top: frame.h - GUIDE_H - CUEBAR_H, height: CUEBAR_H }}>
            <span>lamps: ✓ go/normal · ▲ caution/warning · ! stop/critical · – off</span>
            <span>others: ○ status · □ wayfinding · ▲ hazard/moving · – other</span>
          </div>;
        })()}
        {hovered && frame.panes[0] && (
          <pre className="lv-tip" data-testid="box-factors" style={{
            left: clamp(frame.panes[0].x + hovered.rect.x, 4, Math.max(4, frame.w - TIP_W)),
            top: clamp(frame.panes[0].y + hovered.rect.y + 4, 4, Math.max(4, frame.h - TIP_H)) }}>
            {tipLines(frame.factors.get(hovered.id)).join("\n")}</pre>
        )}
      </div>
    );
  });
