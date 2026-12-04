// Open suggestions, one card per cluster.
import { openSuggestions, type Suggestions } from "../labeller/v1/analysis";
import type { Labels } from "../uploadScene/uploadedScene";

export function SuggestionList({ labels, suggestions, onPick, onAccept }: {
  labels: Labels; suggestions: Suggestions; onPick(id: string): void; onAccept(ids: string[]): void;
}) {
  const clusters = new Map<number, string[]>();
  for (const id of openSuggestions(labels, suggestions)) {
    const members = clusters.get(suggestions[id].cluster);
    if (members) members.push(id); else clusters.set(suggestions[id].cluster, [id]);
  }
  if (!clusters.size) return <p className="sv-note">No open suggestions.</p>;
  return (
    <ul className="sv-suggestions sv-scroll" data-testid="suggestions">
      {[...clusters.values()].sort((a, b) => b.length - a.length).map((ids) => {
        const s = suggestions[ids[0]];
        return (
          <li key={s.cluster}>
            <span className="sv-ai">AI-suggested</span>
            <b>{s.class}</b>{s.confidence === null ? "" : ` ${s.confidence.toFixed(2)}`}
            <button className="sv-link" onClick={() => onPick(ids[0])}>{ids[0]}{ids.length > 1 ? ` and ${ids.length - 1} identical` : ""}</button>
            <button className="sv-pill" onClick={() => onAccept(ids)}>{ids.length > 1 ? `Accept cluster (${ids.length})` : "Accept"}</button>
          </li>
        );
      })}
    </ul>
  );
}
