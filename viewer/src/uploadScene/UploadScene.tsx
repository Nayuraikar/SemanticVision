// #/upload-scene: a GLB, optionally its manifest.json and a labels.json, then the editable label table.
import { useMemo, useRef, useState } from "react";
import { analysisReport, animatedIds } from "../live/state";
import { UNAVAILABLE, mergeAnalysis, unknownRate, type Progress } from "./analysis";
import { acceptSuggestions, openSuggestions, type AnalysisV1, type Suggestions } from "../labeller/v1/analysis";
import { LoadingScreen } from "./LoadingScreen";
import { Stepper } from "../ui/Stepper";
import { startFlow } from "../ui/flow";
import { cachedAnalyse } from "../activities/analysisCache";
import { StageTimes, useStageTimes } from "../activities/StageTimes";
import { go } from "../appState";
import { getUploadNotice, setExploreScene, setUploadNotice } from "../explore/store";
import { loadGLB, readBytes, type LoadStage } from "./GLBLoader";
import { LabelTable } from "./LabelTable";
import { DropZone, formatSize, type ZoneState } from "./DropZone";
import { ROLES } from "../explore/context";
import { loadSummary } from "./meshPrep";
import { saveLabels, saveManifest, saveUpload } from "./persist";
import { applyLabelFile, applyManifest, type SidecarReport } from "./sidecar";
import { SidecarPanel } from "./SidecarPanel";
import type { Labels, UploadedScene } from "./uploadedScene";

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
const readText = async (f: File) => new TextDecoder().decode(await readBytes(f));
type Kind = "manifest.json" | "labels.json";

export type Analyse = (scene: UploadedScene, labels: Labels, onProgress: (p: Progress) => void) => Promise<AnalysisV1>;
const browserAnalyse: Analyse = (scene, labels, onProgress) => cachedAnalyse(scene, labels, onProgress);
const STAGE_NAMES = { reading: "reading", parsing: "parsing", preparing: "preparing", cache: "cache lookup",
  names: "name tier", cues: "clusters + cue rules", model: "AI model + first groups", classifying: "classifying" };

type Status = { running: Progress } | { failure: string | null; before: number; cached?: boolean } | null;
const percent = (x: number) => `${Math.round(100 * x)}%`;

function AnalysisStatus({ status, labels }: { status: Status; labels: Labels }) {
  if (!status || "running" in status) return null;
  const rate = `unknown ${percent(status.before)} before analysis, ${percent(unknownRate(labels))} now`;
  return status.failure
    ? <p className="sv-banner-inline sv-error" role="alert" data-testid="analysis" data-state="failed">
        <b>{UNAVAILABLE}</b> ({status.failure}). {rate}.</p>
    : <p role="status" data-testid="analysis" data-state="done" data-cached={!!status.cached}>
        Scene analysis finished{status.cached ? " (saved result, no model run)" : ""}: {rate}.</p>;
}

export function UploadSceneApp({ analyse = browserAnalyse }: { analyse?: Analyse }) {
  const [loaded, setLoaded] = useState<{ n: number; name: string; scene: UploadedScene } | null>(null);
  const [labels, setLabels] = useState<Labels>({});
  /** remounts the table, whose tag inputs are uncontrolled, after labels.json */
  const [revision, setRevision] = useState(0);
  const [reports, setReports] = useState<Partial<Record<Kind, SidecarReport>>>({});
  const [stage, setStage] = useState<LoadStage | null>(null);
  const [analysis, setAnalysis] = useState<Status>(null);
  const [err, setErr] = useState("");
  const [sideErr, setSideErr] = useState("");
  const [notice, setNotice] = useState(getUploadNotice);
  const [saveErr, setSaveErr] = useState("");
  const [glbFile, setGlbFile] = useState<{ name: string; size: number } | null>(null);
  const [labelFile, setLabelFile] = useState<{ name: string; size: number } | null>(null);
  const [labelState, setLabelState] = useState<{ state: ZoneState; status: string }>({ state: "empty", status: "" });
  /** a labels.json chosen before the GLB: applied as soon as the scene is loaded */
  const pending = useRef<File | null>(null);
  const latest = useRef(0);
  const times = useStageTimes();
  const labelsRef = useRef(labels);
  labelsRef.current = labels;
  const unsaved = (e: unknown) => setSaveErr(`This scene could not be saved and will not survive a reload: ${why(e)}`);
  const edit = (next: Labels) => { labelsRef.current = next; setLabels(next); saveLabels(next).catch(unsaved); };

  const analyseLoaded = async (n: number, scene: UploadedScene) => {
    const before = scene.labels, rate = unknownRate(before);
    setAnalysis({ running: { stage: "model", done: 0, total: 1 } });
    let got: AnalysisV1;
    try {
      got = await analyse(scene, before, (running) => {
        if (n !== latest.current) return;
        times.mark(STAGE_NAMES[running.stage]);
        setAnalysis({ running });
      });
    } catch (e) { got = { updates: {}, failure: why(e) }; }
    if (n !== latest.current) return;
    times.finish();
    if (got.failure) console.warn(`[upload] ${UNAVAILABLE}: ${got.failure}`);
    scene.suggestions = got.suggestions ?? {};
    edit(mergeAnalysis(before, labelsRef.current, got.updates));
    setAnalysis({ failure: got.failure, before: rate, cached: got.cached });
  };

  const open = async (file: File) => {
    const n = ++latest.current;
    setAnalysis(null);
    times.reset();
    setErr(""); setSideErr(""); setLoaded(null); setReports({}); setSaveErr(""); setNotice(""); setUploadNotice("");
    setGlbFile({ name: file.name, size: file.size });
    try {
      const scene = await loadGLB(file, (s) => { if (n === latest.current) { times.mark(STAGE_NAMES[s.name]); setStage(s); } });
      if (n !== latest.current) return; // a newer file was chosen
      labelsRef.current = scene.labels;
      setLabels(scene.labels); setLoaded({ n, name: file.name, scene });
      setExploreScene(null); // an earlier scene must not be explored in place of this one
      saveUpload(file.name, readBytes(file), scene.labels).catch(unsaved);
      if (pending.current) { const f = pending.current; pending.current = null; await openSide("labels.json", f, { n, name: file.name, scene }); }
      void analyseLoaded(n, scene);
    } catch (e) {
      if (n === latest.current) { times.finish(); setErr(why(e)); }
    } finally {
      if (n === latest.current) setStage(null);
    }
  };

  const openSide = async (kind: Kind, file: File, now?: { n: number; name: string; scene: UploadedScene }) => {
    const target = now ?? loaded;
    if (!target) {
      if (kind === "labels.json") { pending.current = file; setLabelFile({ name: file.name, size: file.size }); setLabelState({ state: "working", status: "Waiting for the .glb: the labels are applied when it has loaded." }); }
      return;
    }
    setSideErr("");
    if (kind === "labels.json") { setLabelFile({ name: file.name, size: file.size }); setLabelState({ state: "working", status: "Reading…" }); }
    try {
      const source = await readText(file);
      if (target.n !== latest.current) return;
      if (kind === "manifest.json") {
        const report = applyManifest(source, target.scene, target.name);
        saveManifest(source).catch(unsaved);
        setReports((r) => ({ ...r, [kind]: report }));
      } else {
        const got = applyLabelFile(source, labelsRef.current);
        edit(got.labels);
        setRevision((v) => v + 1);
        setReports((r) => ({ ...r, [kind]: got.report }));
        setLabelState({ state: "ok", status: `Applied: ${got.report.used[0] ?? "no labels used"}.` });
      }
    } catch (e) {
      if (kind === "labels.json") setLabelState({ state: "failed", status: `Not applied: ${why(e)}` });
      else setSideErr(why(e));
    }
  };

  const running = analysis && "running" in analysis ? analysis.running : null;
  const animated = useMemo(() => {
    if (!loaded || running) return null;
    const a = animatedIds(loaded.scene);
    return new Set([...a.moving, ...a.changing]).size;
  }, [loaded, !!running]);
  const counts = analysisReport(labels);
  const loading = stage ?? running;
  const suggestions: Suggestions = loaded?.scene.suggestions ?? {};
  const accept = (ids: string[]) => {
    edit(acceptSuggestions(labelsRef.current, suggestions, ids));
    setRevision((v) => v + 1);
  };
  const next = (path: string) => () => { setExploreScene({ scene: loaded!.scene, labels }); go(path); };

  const optional = (kind: Kind) => (
    <label className="sv-pill"><span>{kind} (optional)</span>
      <input type="file" accept=".json,application/json" aria-label={kind}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void openSide(kind, f); }} />
    </label>
  );

  return (
    <div className="sv-page">
      <Stepper current={1} reachable={loaded && !running ? 2 : 1} onGo={(i) => {
        if (i === 0) { startFlow(); go("#/observer"); } else if (i === 1) go("#/scenes"); else if (loaded) next("#/explore")();
      }} />
      <div className="sv-step">
      <h2 className="sv-title">Upload a scene</h2>
      <p className="sv-lead">Choose a .glb file. Optionally add a labels.json that names what the objects are, then check the labels.</p>
      <div className="sv-panel sv-glass">
        <div className="sv-drops">
          <DropZone title="Scene (.glb)" testId="drop-glb" ariaLabel="GLB file" accept=".glb"
            hint="Required. One .glb file; every named mesh becomes an object."
            file={glbFile} state={err ? "failed" : loading ? "working" : loaded ? "ok" : "empty"}
            status={err ? err : loading ? "Loading…" : loaded ? loadSummary(loaded.scene.meshes.size, loaded.scene.skipped) : ""}
            reject={(f) => /\.json$/i.test(f.name) ? "This is a .json file. Drop it in the labels.json area; this slot takes the .glb scene."
              : /\.glb$/i.test(f.name) ? null : `"${f.name}" is not a .glb file (${formatSize(f.size)}). Export the scene as binary glTF (.glb).`}
            onFile={(f) => void open(f)} />
          <DropZone title="labels.json (optional)" testId="drop-labels" ariaLabel="labels.json" accept=".json,application/json"
            hint="Optional. Names what each mesh is; without it the labels come from the mesh names and the scene analysis."
            file={labelFile} state={labelState.state} status={labelState.status}
            reject={(f) => /\.glb$/i.test(f.name) ? "This is a .glb file. Drop it in the scene area; this slot takes labels.json." : /\.json$/i.test(f.name) ? null : `"${f.name}" is not a .json file.`}
            onFile={(f) => void openSide("labels.json", f)} />
        </div>
        <details className="sv-howto" data-testid="labels-howto"><summary>How to write labels.json</summary>
          <p>One entry per mesh name (the node name in the .glb). Only the meshes you list are labelled; the rest use their names.
            Fields: <code>class</code> (what it is), <code>role</code> (one of {ROLES.join(", ")}), optional <code>state</code> and <code>task_tags</code>.
            Short form: <code>"mesh_name": "sign"</code>. Example files are in <code>examples/_template/</code>; the step-by-step guide is in <code>docs/USER_GUIDE.md</code>.</p>
          <pre>{`{
  "lamp_red":   { "class": "traffic light", "role": "status_indicator", "state": "red" },
  "sign_exit":  { "class": "sign", "role": "wayfinding" }
}`}</pre>
        </details>
      </div>
      {loading && <LoadingScreen now={loading} stages={times.stages} />}
      {notice && <p className="sv-error" role="alert">{notice}</p>}
      {saveErr && <p className="sv-error" role="alert">{saveErr}</p>}
      {loaded && (
        <div className="sv-appear">
          <div className="sv-panel sv-glass">
            <p role="status">{loadSummary(loaded.scene.meshes.size, loaded.scene.skipped)}</p>
            {!!loaded.scene.warnings?.length && <ul className="sv-warnings" data-testid="model-warnings">
              {loaded.scene.warnings.map((w) => <li key={w}>⚠ {w}</li>)}</ul>}
            <AnalysisStatus status={analysis} labels={labels} />
            {!running && animated !== null && <p data-testid="analysis-report">Analysis report: {counts.identified} identified ·{" "}
              {counts.uncertain} uncertain · {counts.unknown} unknown · {animated} animated</p>}
            {!running && <StageTimes stages={times.stages} />}
            <p>
              <button className="sv-btn sv-btn-primary" disabled={!!running} onClick={next("#/explore")}>Open the scene</button>
            </p>
          </div>
          <div className="sv-panel sv-glass">
            <p className="sv-row">{optional("manifest.json")}</p>
            {sideErr && <p className="sv-error" role="alert">{sideErr}</p>}
            {(["manifest.json", "labels.json"] as const).map((k) => reports[k] && <SidecarPanel key={k} name={k} report={reports[k]!} />)}
          </div>
          <div className="sv-panel sv-glass">
            <h3>Labels</h3>
            {!!openSuggestions(labels, suggestions).length && <p className="sv-note">
              <span className="sv-ai">AI-suggested</span> {openSuggestions(labels, suggestions).length} unknown objects have a
              suggestion. Nothing is applied until you accept it; unknown objects are low priority.</p>}
            <div className="sv-scroll-tall">
              <LabelTable key={`${loaded.n}.${revision}`} labels={labels} onChange={edit} suggestions={suggestions} onAccept={accept} />
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
