// One editable row per uploaded mesh.
import { roleOf } from "../explore/context";
import { isUnknown } from "./analysis";
import { clusterMembers, isAiLabel, type Suggestions } from "../labeller/v1/analysis";
import { SuggestionCell } from "./SuggestionCell";
import { CLASS_OPTIONS, STATE_OPTIONS, TAG_OPTIONS, type Label, type Labels } from "./uploadedScene";

const parseTags = (s: string) => [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))];

export function LabelTable({ labels, onChange, suggestions = {}, onAccept }: {
  labels: Labels; onChange(next: Labels): void; suggestions?: Suggestions; onAccept?(ids: string[]): void;
}) {
  // a hand edit replaces whatever analysis said about this mesh
  const edit = (id: string, patch: Partial<Label>) => {
    const { role: _role, confidence: _confidence, rule: _rule, ...kept } = labels[id];
    onChange({ ...labels, [id]: { ...kept, ...patch, source: "manual" } });
  };
  return (
    <>
      <datalist id="sv-classes">{CLASS_OPTIONS.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="sv-states">{STATE_OPTIONS.map((c) => <option key={c} value={c} />)}</datalist>
      <table>
        <thead><tr><th>mesh</th><th>class</th><th>state</th><th>task tags ({TAG_OPTIONS.join(", ")})</th><th>role</th><th>suggested</th><th>source</th><th>confidence</th></tr></thead>
        <tbody>
          {Object.entries(labels).map(([id, l]) => (
            <tr key={id}>
              <th scope="row">{id}</th>
              <td><input aria-label={`class of ${id}`} list="sv-classes" value={l.class}
                onChange={(e) => edit(id, { class: e.target.value })} /></td>
              <td><input aria-label={`state of ${id}`} list="sv-states" value={l.state}
                onChange={(e) => edit(id, { state: e.target.value })} /></td>
              {/* uncontrolled: re-joining parsed tags would swallow a typed comma */}
              <td><input key={`${id}:${["cue", "clip", "cluster-copy"].includes(l.source ?? "") ? "ai" : "own"}`} aria-label={`tags of ${id}`} defaultValue={l.task_tags.join(", ")}
                onChange={(e) => edit(id, { task_tags: parseTags(e.target.value) })} /></td>
              <td>{isUnknown(l) ? "unknown" : l.role ?? roleOf(l.class)}</td>
              <td data-col="suggested">{isUnknown(l) && suggestions[id] && onAccept
                ? <SuggestionCell suggestion={suggestions[id]} members={clusterMembers(labels, suggestions, id)} id={id} onAccept={onAccept} />
                : isAiLabel(l) ? <span className="sv-ai">AI-suggested</span> : "–"}</td>
              <td data-col="source">{l.source === "cue" ? `cue #${l.rule}` : l.source ?? (isUnknown(l) ? "–" : "name")}</td>
              <td data-col="confidence">{typeof l.confidence === "number" ? l.confidence.toFixed(2) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
