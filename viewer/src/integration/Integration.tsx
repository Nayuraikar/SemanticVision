// #/integration: the exported SceneAct artifacts of the test asset, shown next to the viewer's own priority engine.
import { useEffect, useMemo, useState } from "react";
import { go } from "../appState";
import { integrationManifest } from "./manifest";
import { recognitionConsistency, visualEvidenceCount, meshIdsByObject } from "./artifacts";
import { loadIntegration, openInViewer, type Integrated } from "./load";
import { rankForActivity } from "./priority";

export function IntegrationApp() {
  const [data, setData] = useState<Integrated | null>(null), [error, setError] = useState(""), [pick, setPick] = useState(0);
  useEffect(() => { loadIntegration().then(setData).catch((e) => setError(e instanceof Error ? e.message : String(e))); }, []);
  const manifest = useMemo(() => data && integrationManifest(data.bundle), [data]);
  const ranked = useMemo(() => (data && manifest ? rankForActivity(data.bundle, manifest.activities[Math.min(pick, manifest.activities.length - 1)]) : []), [data, manifest, pick]);
  if (error) return <main className="sv-page" role="alert"><h1>Integration test asset</h1><p>{error}</p></main>;
  if (!data || !manifest) return <main className="sv-page" role="status"><p>Loading artifacts…</p></main>;
  const b = data.bundle, rec = recognitionConsistency(b), cues = meshIdsByObject(b, data.nodeNames);
  return (
    <main className="sv-page" data-testid="integration" style={{ padding: 16, maxWidth: 1100, margin: "0 auto" }}>
      <h1>Integration test asset: test_industrial_cell</h1>
      <p data-testid="asset-note"><strong>Not the viewer's Industrial plant.</strong> A separate exported scene ({b.graph.nodes.length} nodes). Labels, activities and
        relationships below are an <strong>offline SceneAct inference snapshot</strong> exported from Kaggle, not live model inference.</p>
      <p data-testid="recognition" role={rec.consistent ? undefined : "alert"}>Visual recognition: {visualEvidenceCount(b)} objects with CLIP evidence. {rec.note}.</p>
      <p>Observer: {b.observer.subtype} severity {b.observer.severity} ({b.observer.clinical_assessment_status}). {b.observer.disclaimer}</p>
      <p><button onClick={() => { openInViewer(data); go("#/explore"); }} data-testid="open-viewer">Open in the viewer (Original · As I see it · Corrected)</button></p>
      <h2>Recognised objects</h2>
      <table data-testid="objects"><thead><tr><th>Object</th><th>Label</th><th>Confidence</th><th>Evidence</th></tr></thead><tbody>
        {b.registry.filter((o) => !o.is_structure).map((o) => (
          <tr key={o.object_id}><td>{o.object_id}</td><td>{o.unknown ? "unknown object" : o.predicted_class}</td><td>{o.confidence.toFixed(2)}</td>
            <td>{o.evidence.map((e) => e.source.split(":")[0]).join(", ")}</td></tr>))}
      </tbody></table>
      <h2>Activities (SceneAct snapshot)</h2>
      <ul data-testid="activities">{b.activities.filter((a) => a.accepted).map((a) => <li key={a.activity}>{a.activity} ({a.confidence.toFixed(2)}): {a.evidence.join("; ")}</li>)}</ul>
      <h2>Relationships</h2>
      <ul data-testid="relationships">{b.relationships.map((r, i) => <li key={i}>{r.source} {r.relation} {r.target} ({r.provenance})</li>)}</ul>
      <h2>Priority: viewer engine for the selected activity</h2>
      <label>Activity <select value={pick} onChange={(e) => setPick(+e.target.value)} data-testid="activity-select">
        {manifest.activities.map((a, i) => <option key={a.id} value={i}>{a.label}</option>)}</select></label>
      <table data-testid="priority"><thead><tr><th>Object</th><th>P</th><th>A</th><th>Safety</th></tr></thead><tbody>
        {ranked.slice(0, 12).map((r) => <tr key={r.id}><td>{r.id}</td><td>{r.priority.toFixed(2)}</td><td>{r.factors.a.toFixed(2)}</td><td>{r.safetyWhy}</td></tr>)}
      </tbody></table>
      <h2>Accessibility cues → objects</h2>
      <ul data-testid="cues">{b.cues.map((c) => <li key={c.object_id}>{c.symbol} {c.label} → {c.object_id} → mesh {(cues.get(c.object_id) ?? ["NOT FOUND"]).join(", ")} ({c.view})</li>)}</ul>
      <h2>Imported corrected materials</h2>
      <ul data-testid="materials">{data.materialChecks.map((m) => <li key={m.name}>{m.name}: {m.ok ? "matches the corrected GLB" : "MISMATCH"}</li>)}</ul>
      <p>{data.labelled} meshes labelled from the registry{data.missing.length ? `; unmatched: ${data.missing.join(", ")}` : ""}.</p>
    </main>
  );
}
