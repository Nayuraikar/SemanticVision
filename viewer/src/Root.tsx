import { useEffect, useState } from "react";
import { App } from "./App";
import { LiveApp } from "./live/Live";
import { Library } from "./library/Library";
import { UploadSceneApp } from "./uploadScene/UploadScene";
import { PagpDashboard } from "./pagp/Dashboard";
import { StudyApp } from "./study/Study";
import { StudyDashboard } from "./study/Dashboard";
import { IntegrationApp } from "./integration/Integration";
import { Calibration } from "./Calibration";
import { EvalLabeller } from "./labeller/EvalLabeller";
import { AppStateProvider, PROFILE_PREFIX, go, loadSavedObserver, parseHash, saveObserver, useAppState, useHash, type Route } from "./appState";
import { ObserverStep, Welcome, fetchObservers, fetchProfiles } from "./screens";
import { PrefsProvider } from "./ui/prefs";
import { ScreenTransition } from "./ui/ScreenTransition";
import { Shell } from "./ui/Shell";
import { afterObserver, startFlow } from "./ui/flow";
import { routeVisible } from "./devTools";

/** study, integration, eval-labeller and guided exist only with the dev switch (devTools.ts) */
const visibleRoute = (hash: string): Route | null => { const r = parseHash(hash); return r && routeVisible(r.name) ? r : null; };

/** these cannot be reached until an observer is saved */
const GATED: Route["name"][] = ["scenes", "sim", "explore", "upload-scene", "guided"];
const gated = (r: Route | null) => !!r && GATED.includes(r.name);

/** null: the server could not be asked */
async function savedStillExists(id: string): Promise<boolean | null> {
  try {
    if (id.startsWith(PROFILE_PREFIX)) return (await fetchProfiles()).some((p) => p.observer_id === id);
    return (await fetchObservers()).some((o) => o.id === id);
  } catch { return null; }
}

function Router() {
  const hash = useHash();
  const { observerId, setObserver, setScene } = useAppState();
  const route = visibleRoute(hash);
  // entry points (no hash / #/welcome) resolve the saved observer once: skip ahead, else set one up first.
  // A deep link behind the gate is checked too: a saved id the server no longer knows is not a saved profile.
  const [booting, setBooting] = useState(() => !route || route.name === "welcome" || (gated(route) && !!loadSavedObserver()));

  useEffect(() => {
    if (!booting) return;
    let live = true;
    const saved = loadSavedObserver();
    (saved ? savedStillExists(saved) : Promise.resolve(false)).then((ok) => {
      if (!live) return;
      const cur = visibleRoute(location.hash);
      // a deep link stays put if the server cannot be asked (the screen reports that itself)
      if (gated(cur) && saved && ok !== false) { setBooting(false); return; }
      if (ok) { setObserver(saved); go("#/scenes"); }
      else { if (saved) { setObserver(null); saveObserver(null); } go("#/observer"); }
      setBooting(false);
    });
    return () => { live = false; };
  }, [booting, setObserver]);

  const needsObserver = gated(route) && !observerId;
  // read location (not the possibly stale hash state) so a navigation issued this tick is not overridden
  useEffect(() => {
    if (booting) return;
    const cur = visibleRoute(location.hash);
    // sent back from the upload flow for want of an observer: the observer screen leads back into it
    if (cur && !observerId && (cur.name === "upload-scene" || cur.name === "guided")) startFlow();
    if (!cur || (gated(cur) && !observerId)) go("#/observer");
  }, [booting, route, needsObserver, hash, observerId]);
  useEffect(() => { if (route?.name === "sim") setScene(route.sceneId); }, [route && route.name === "sim" ? route.sceneId : null, setScene]);

  const ready = !booting && !!route && !needsObserver;
  const screenFor = (r: Route) => {
    switch (r.name) {
      case "welcome": return <Welcome />;
      case "observer": return <ObserverStep />;
      case "calibrate":
        return <Calibration onBack={() => go("#/observer")} onFinish={(pid) => { setObserver(`${PROFILE_PREFIX}${pid}`); afterObserver(); }} />;
      case "scenes": return <Library />;
      case "upload-scene": return <UploadSceneApp />;
      case "explore": return <LiveApp />;
      case "guided": return <LiveApp />;
      case "eval-labeller": return <EvalLabeller />;
      case "sim": return <App sceneId={r.sceneId} />;
      case "study": return r.results ? <StudyDashboard /> : <StudyApp />; // standalone study: its own consent, no observer gate
      case "integration": return <IntegrationApp />; // test asset page: no observer gate
      case "pagp": return <PagpDashboard tab={r.tab} />; // standalone study page: no observer, no backend
    }
  };
  // the shell (and its live background) stays mounted across every route
  return (
    <Shell route={ready ? route : null}>
      {ready && <ScreenTransition screenKey={route.name}>{screenFor(route)}</ScreenTransition>}
    </Shell>
  );
}

export function Root() {
  return <PrefsProvider><AppStateProvider><Router /></AppStateProvider></PrefsProvider>;
}
