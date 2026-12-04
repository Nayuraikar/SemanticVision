// #/eval-labeller: run the labeller on one GLB and score it against its labels.json.
import { useEffect, useRef, useState } from "react";
import { loadGLB } from "../uploadScene/GLBLoader";
import { createClipClassifier, type Classifier } from "./classifier";
import { labelScene } from "./CropLabeller";
import { createCropRenderer, type CropSource } from "./CropRenderer";
import { CAVEAT, parseTruth, score, toCSV, type Report } from "./evaluate";

export interface EvalDeps { classifier(): Classifier; crops(): CropSource }
const BROWSER: EvalDeps = { classifier: createClipClassifier, crops: () => createCropRenderer() };

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

export function EvalLabeller({ deps = BROWSER }: { deps?: EvalDeps }) {
  const [glbFile, setGlb] = useState<File | null>(null);
  const [labelsFile, setLabels] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ report: Report; scene: string } | null>(null);
  const classifier = useRef<Classifier | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; classifier.current?.dispose(); classifier.current = null; };
  }, []);

  const run = async () => {
    if (!glbFile || !labelsFile) return;
    setBusy(true); setErr(""); setResult(null); setStatus("Loading the scene…");
    let crops: CropSource | null = null;
    try {
      const truth = parseTruth(await labelsFile.text());
      const scene = await loadGLB(glbFile);
      crops = deps.crops();
      classifier.current ??= deps.classifier();
      setStatus("Classifying (the first run downloads the model)…");
      const start = performance.now();
      const proposals = await labelScene(scene, {
        crops, classifier: classifier.current,
        onProgress: (done, total) => { if (alive.current) setStatus(`Classified ${done} of ${total} crops…`); },
      });
      const report = score(proposals, truth, (performance.now() - start) / 1000);
      if (alive.current) { setResult({ report, scene: glbFile.name }); setStatus("Done."); }
    } catch (e) {
      if (alive.current) { setErr(e instanceof Error ? e.message : String(e)); setStatus(""); }
    } finally {
      crops?.dispose();
      if (alive.current) setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([toCSV(result.report, result.scene)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `labeller_eval_${result.scene.replace(/\.glb$/i, "")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const r = result?.report;
  const pick = (label: string, accept: string, set: (f: File | null) => void) => (
    <p><label>{label} <input type="file" accept={accept} aria-label={label} disabled={busy}
      onChange={(e) => { set(e.target.files?.[0] ?? null); setResult(null); setErr(""); setStatus(""); }} /></label></p>
  );
  return (
    <div className="sv-page">
      <h2 className="sv-title">Labeller evaluation</h2>
      <p className="sv-lead">{CAVEAT}</p>
      {pick("GLB file", ".glb", setGlb)}
      {pick("labels.json", ".json", setLabels)}
      <p><button className="sv-btn sv-btn-primary" disabled={busy || !glbFile || !labelsFile} onClick={() => void run()}>Run labeller</button></p>
      {status && <p role="status">{status}</p>}
      {err && <p className="sv-error" role="alert">{err}</p>}
      {r && (
        <>
          <h3>Results: {CAVEAT}</h3>
          <p>
            Class accuracy {pct(r.classAccuracy)} · role accuracy {pct(r.roleAccuracy)} · unknown rate {pct(r.unknownRate)} ·
            run time {r.runtimeS.toFixed(1)} s (includes any model download)
          </p>
          <p>
            {r.n} meshes scored ({r.bySource.name} from name, {r.bySource.clip} from CLIP tier); {r.unlabelledMeshes} meshes
            without a label; {r.noTruth} excluded as no truth; {r.missingIds.length} labels without a mesh.
          </p>
          <table>
            <thead><tr><th>class</th><th>n</th><th>correct</th><th>accuracy</th></tr></thead>
            <tbody>
              {r.perClass.map((c) => (
                <tr key={c.class}><th scope="row">{c.class}</th><td>{c.n}</td><td>{c.correct}</td><td>{pct(c.correct / c.n)}</td></tr>
              ))}
            </tbody>
          </table>
          <p><button className="sv-btn" onClick={download}>Download CSV</button></p>
        </>
      )}
    </div>
  );
}
