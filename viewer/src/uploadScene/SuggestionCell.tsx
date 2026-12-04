import type { Suggestion } from "../labeller/v1/analysis";

export function SuggestionCell({ id, suggestion, members, onAccept }: {
  id: string; suggestion: Suggestion; members: string[]; onAccept(ids: string[]): void;
}) {
  return (
    <span className="sv-suggestion">
      <span className="sv-ai">AI-suggested</span>
      <span>{suggestion.class}{suggestion.confidence === null ? "" : ` (${suggestion.confidence.toFixed(2)})`}</span>
      <button className="sv-pill" aria-label={`accept suggestion for ${id}`} onClick={() => onAccept([id])}>Accept</button>
      {members.length > 1 && <button className="sv-pill" aria-label={`accept suggestion for the cluster of ${id}`}
        onClick={() => onAccept(members)}>Accept cluster ({members.length})</button>}
    </span>
  );
}
