// #/scenes, step 2: six environments, or your own upload.
import { useEffect, useState } from "react";
import { go } from "../appState";
import { devTools } from "../devTools";
import { Stepper } from "../ui/Stepper";
import { ALL_MANIFESTS, type SceneManifest } from "./index";

/** demo build: only these scenes are shown as cards (the others stay in the registry and on disk) */
export const DEMO_SCENES: readonly string[] = ["road", "industrial", "railway", "hospital"];
/** the dev switch (devTools.ts) shows every registered scene: airport, supermarket and the three awaiting a model */
export const visibleCards = (dev: boolean): readonly SceneManifest[] => (dev ? ALL_MANIFESTS : ALL_MANIFESTS.filter((m) => DEMO_SCENES.includes(m.id)));
/** TEMPORARY (Phase 3F validation): the original curated cards (Road, Industrial, Railway, Hospital; more with the dev switch) are all shown, as before. Only the
 *  EXAMPLE folders are thinned: the generated gNN scenes, `test` and the template are hidden (City street and any scene of your own stay). Nothing is deleted
 *  (registry, examples/, eval splits untouched); set HIDDEN_EXAMPLES to null to show every example again. */
export const HIDDEN_CURATED: readonly string[] = [];
export const HIDDEN_EXAMPLES: RegExp | null = /^(gen_g\d+|test|_template)$/;
export const focusCards = (cards: readonly SceneManifest[]) => cards.filter((m) => !HIDDEN_CURATED.includes(m.id));
export const focusExamples = <T extends { slug: string }>(all: readonly T[]) => (HIDDEN_EXAMPLES ? all.filter((e) => !HIDDEN_EXAMPLES.test(e.slug)) : all);
import { FICTIONAL_NOTE } from "./pending";
import { discover, type Discovery } from "./match";
import { exampleList, exampleTitle, needsAttention, openExample, type ExampleInfo, type ExampleReport } from "./examples";
import { LIBRARY_KEY, openCurated, probeScene, sceneStatus, type OpenStage, type SceneStatus } from "./open";
import "./library.css";

const STAGE_TEXT: Record<OpenStage["name"], string> = {
  downloading: "Fetching the scene", reading: "Reading the file", parsing: "Parsing the model", preparing: "Preparing the scene",
  analysing: "Identifying objects (the first time can take a minute; the result is saved)",
};
const STAGES = ["downloading", "reading", "parsing", "preparing", "analysing"];

function Preview({ manifest, real }: { manifest: SceneManifest; real: boolean }) {
  const [missing, setMissing] = useState(false);
  // the last picture taken of this very file, else the shipped stand-in picture
  let saved: string | null = null;
  try { saved = localStorage.getItem(`sv.preview.${manifest.id}.${real ? "real" : "standin"}`); } catch { /* shipped picture */ }
  if (!saved && (real || missing)) return <div className="lib-nopreview">The preview appears after the first opening</div>;
  return <img src={saved ?? `/library/${manifest.id}.jpg`} alt={`Preview of ${manifest.title}`} onError={() => setMissing(true)} />;
}

const some = (ids: string[]) => `${ids.slice(0, 8).join(", ")}${ids.length > 8 ? `, … (${ids.length} in all)` : ""}`;
function ExampleReportPanel({ report, onContinue }: { report: ExampleReport; onContinue(): void }) {
  return (
    <section className="sv-panel sv-glass" aria-label="example scene report" data-testid="example-report">
      <h3>examples/{report.slug}</h3>
      <p>{report.authored} meshes labelled from labels.json.</p>
      {report.byName.length > 0 && <p>No entry, labelled from the mesh name ({report.byName.length}): {some(report.byName)}</p>}
      {report.uncertain.length > 0 && <p>No entry and no usable name, shown as uncertain ({report.uncertain.length}): {some(report.uncertain)}</p>}
      {report.unmatched.length > 0 && <p>labels.json entries with no mesh of that name, ignored ({report.unmatched.length}): {some(report.unmatched)}</p>}
      {report.manifest?.warnings.map((w) => <p key={w} className="sv-error" role="alert">manifest.json: {w}</p>)}
      <p><button className="sv-btn sv-btn-primary" onClick={onContinue}>Open the scene</button></p>
    </section>
  );
}

export function Library() {
  const CARDS = focusCards(visibleCards(devTools()));
  const [opening, setOpening] = useState<{ id: string; stage: OpenStage } | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<SceneStatus>({});
  const [allExamples, setExamples] = useState<ExampleInfo[]>([]);
  const examples = focusExamples(allExamples);
  const [exampleReport, setExampleReport] = useState<ExampleReport | null>(null);
  const [found, setFound] = useState<Record<string, Discovery | string>>({});
  useEffect(() => { let live = true; exampleList().then((e) => { if (live) setExamples(e); }); return () => { live = false; }; }, []);
  useEffect(() => {
    let live = true;
    sceneStatus().then(async (s) => {
      if (!live) return;
      setStatus(s);
      for (const m of CARDS) {
        if (m.standIn.kind === "none" && !s[m.id]?.real) continue;
        const got = await probeScene(m, !!s[m.id]?.real).then((o) => discover(m.activities, o))
          .catch((e) => `activities unknown: ${e instanceof Error ? e.message : String(e)}`);
        if (!live) return;
        setFound((f) => ({ ...f, [m.id]: got }));
      }
    }).catch((e) => { if (live) setError(String(e)); });
    return () => { live = false; };
  }, []);
  const open = async (m: SceneManifest) => {
    setError("");
    setOpening({ id: m.id, stage: { name: "downloading" } });
    try {
      await openCurated(m, (stage) => setOpening({ id: m.id, stage }));
      go("#/explore");
    } catch (e) { setError(`${m.title} could not be opened: ${e instanceof Error ? e.message : String(e)}`); setOpening(null); }
  };
  const openYours = async (e: ExampleInfo) => {
    setError(""); setExampleReport(null);
    setOpening({ id: `example:${e.slug}`, stage: { name: "downloading" } });
    try {
      const report = await openExample(e.slug, (stage) => setOpening({ id: `example:${e.slug}`, stage }));
      setOpening(null);
      if (needsAttention(report)) setExampleReport(report); else go("#/explore");
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); setOpening(null); }
  };
  const progress = opening?.stage && "progress" in opening.stage ? opening.stage.progress : undefined;
  return (
    <div className="sv-page">
      <Stepper current={1} reachable={1} onGo={(i) => { if (i === 0) go("#/observer"); }} />
      <h2 className="sv-title">Choose a scene</h2>
      {opening && <div className="sv-panel sv-glass" role="status" data-testid="library-loading">
        <p>{STAGE_TEXT[opening.stage.name]}{progress && progress.total > 1 ? ` (${progress.done} of ${progress.total})` : ""}</p>
        <progress aria-label="loading" max={STAGES.length} value={STAGES.indexOf(opening.stage.name) + 0.5} />
      </div>}
      {error && <p className="sv-error" role="alert">{error}</p>}
      {exampleReport && <ExampleReportPanel report={exampleReport} onContinue={() => go("#/explore")} />}
      <div className="lib-grid">
        {CARDS.map((m) => {
          const real = !!status[m.id]?.real, got = found[m.id];
          const fictional = m.description === FICTIONAL_NOTE;
          if (m.standIn.kind === "none" && !real) return (
            <button key={m.id} className="lib-card sv-glass" data-testid={`card-${m.id}`} disabled>
              <b>{m.title}</b>
              <em className="lib-badge" data-testid="awaiting-model">awaiting model</em>
              <span>{m.description}</span>
              <small>Disabled: there is no model for this scene yet. It opens when viewer/public/scenes/{m.id}.glb exists.</small>
            </button>
          );
          return (
            <button key={m.id} className="lib-card sv-glass" data-testid={`card-${m.id}`} disabled={!!opening} onClick={() => open(m)}>
              {status[m.id] && <Preview manifest={m} real={real} />}
              <b>{m.title}</b>
              {status[m.id] && !real && <em className="lib-badge" data-testid="stand-in">stand-in scene</em>}
              <span>{fictional ? FICTIONAL_NOTE : m.description}</span>
              {!got && <small>checking which activities this scene supports…</small>}
              {typeof got === "string" && <small>{got}</small>}
              {typeof got === "object" && <>
                <ul data-testid="card-activities">{got.offered.map((a) => <li key={a.id}>{a.label}</li>)}</ul>
                {got.hidden.map((h) => <small key={h.id} data-testid="card-hidden">Hidden: {h.label} ({h.reason}).</small>)}
              </>}
            </button>
          );
        })}
        {examples.map((e) => (
          <button key={e.slug} className="lib-card sv-glass" data-testid="card-example" disabled={!!opening} onClick={() => void openYours(e)}>
            <b>{exampleTitle(e, examples)}</b>
            <span>examples/{e.slug}/scene.glb, labelled from your labels.json{e.manifest ? " and manifest.json" : ""}. CLIP is not run on it.</span>
          </button>
        ))}
        <button className="lib-card lib-upload sv-glass" data-testid="card-upload" disabled={!!opening}
          onClick={() => { try { sessionStorage.removeItem(LIBRARY_KEY); } catch { /* none */ } go("#/upload-scene"); }}>
          <i aria-hidden="true">+</i>
          <b>Upload your own scene</b>
          <span>A .glb file. Best effort: objects are identified from the file's names, rules and a local vision model, and activities are offered for what is found.</span>
        </button>
      </div>
    </div>
  );
}
