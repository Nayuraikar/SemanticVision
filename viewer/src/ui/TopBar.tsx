// Persistent top bar (breadcrumb, screen controls, back pill) and the settings drawer.
import { useEffect, useState } from "react";
import { getScene } from "../../../adapters/threejs/scenes/registry";
import { go, type Route } from "../appState";
import { usePrefs } from "./prefs";
import { Switch } from "./Switch";
import { CORRECT_NAMES, type CorrectMode } from "../activities/tiers";
import { ObserverBadge } from "./ObserverBadge";

export function breadcrumb(route: Route | null): string[] {
  if (!route) return ["Menu"];
  if ("sceneId" in route) return ["Menu", "Scenes", getScene(route.sceneId)?.title ?? route.sceneId];
  const trail = { welcome: [], observer: ["Observer"], calibrate: ["Observer", "Calibration"], scenes: ["Scene library"], "upload-scene": ["Upload scene"], guided: ["Scene"], explore: ["Scene"], "eval-labeller": ["Labeller evaluation"], pagp: ["PAGP study"], study: ["Human evaluation"], integration: ["Integration test asset"] };
  return ["Menu", ...trail[route.name]];
}

/** "Menu" is the scene picker from inside a scene, otherwise the welcome screen. */
export const menuPath = (route: Route | null) => (route?.name === "sim" ? "#/scenes" : "#/welcome");

interface Props {
  route: Route | null;
  barSlot: (el: HTMLElement | null) => void;
}

export function TopBar({ route, barSlot }: Props) {
  const prefs = usePrefs();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const crumbs = breadcrumb(route);
  return (
    <>
      <header className="sv-bar sv-glass">
        <nav aria-label="breadcrumb">
          <ol className="sv-crumbs">
            {crumbs.map((c, i) => <li key={c} aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c}</li>)}
          </ol>
        </nav>
        <div className="sv-slot" ref={barSlot} />
        <ObserverBadge />
        {route && route.name !== "welcome" && (
          <button className="sv-pill" onClick={() => go(menuPath(route))}>Back to menu</button>
        )}
        <button className="sv-pill" aria-expanded={open} aria-controls="sv-drawer" onClick={() => setOpen(!open)}>Settings</button>
      </header>
      <aside id="sv-drawer" className="sv-drawer sv-glass" data-open={open} aria-label="settings">
        <h2>Settings</h2>
        <h4>Appearance</h4>
        <Switch label="Light theme" checked={prefs.theme === "light"} onChange={(v) => prefs.set({ theme: v ? "light" : "dark" })} />
        <Switch label="Reduce motion" checked={prefs.reduceMotion} onChange={(v) => prefs.set({ reduceMotion: v })} />
        <Switch label="Realistic lighting" checked={prefs.realistic} onChange={(v) => prefs.set({ realistic: v })} />
        <Switch label="Original geometry (no added props)" checked={prefs.originalGeometry} onChange={(v) => prefs.set({ originalGeometry: v })} />
        <Switch label="Lamp assist (red/amber/green)" checked={prefs.lampAssist} onChange={(v) => prefs.set({ lampAssist: v })} />
        <Switch label="Lamp assist: ring pattern" checked={prefs.lampRing} onChange={(v) => prefs.set({ lampRing: v })} />
        <Switch label="Performance mode" checked={prefs.performance} onChange={(v) => prefs.set({ performance: v })} />
        <h4>Activity correction</h4>
        <fieldset className="sv-modes">
          <legend>Correct:</legend>
          <label>
            <input type="radio" name="sv-correct" checked={prefs.correct === null} onChange={() => prefs.set({ correct: null })} />
            {" Automatic"}
          </label>
          {(Object.keys(CORRECT_NAMES) as CorrectMode[]).map((k) => (
            <label key={k}>
              <input type="radio" name="sv-correct" checked={prefs.correct === k} onChange={() => prefs.set({ correct: k })} />
              {` ${CORRECT_NAMES[k]}`}
            </label>
          ))}
        </fieldset>
        <p><button className="sv-pill" onClick={() => setOpen(false)}>Close</button></p>
      </aside>
    </>
  );
}
