import { useState } from "react";
import type { ObserverLike } from "../cvd";
import type { SolveInfo } from "./diagnostics";
import { copyText, saveFile, type DumpFile } from "./dump";

export function DiagnosticsChip({ observerId, model, info, onDump }: {
  observerId: string; model: ObserverLike | null; info: SolveInfo | null;
  /** builds the file to save or copy; absent until there is a solve to dump */
  onDump?: () => Promise<DumpFile>;
}) {
  const [status, setStatus] = useState("");
  const run = async (use: (f: DumpFile) => void | Promise<void>, done: (f: DumpFile) => string) => {
    try {
      const file = await onDump!();
      await use(file);
      setStatus(done(file));
    } catch (e) { setStatus(e instanceof Error ? e.message : String(e)); }
  };
  const rows: [string, string][] = [
    ["observer", observerId],
    ["observer kind, severity", model ? `${model.kind}, ${model.severity.toFixed(2)}` : "unknown"],
  ];
  if (!info) rows.push(["last /correct", "waiting for the first reply"]);
  else {
    rows.push(["last /correct", info.ok ? "ok" : `failed: ${info.error}`], ["response time", `${Math.round(info.ms)} ms`]);
    if (info.ok) {
      const tiers = Object.entries(info.tiers).map(([k, v]) => `${k} ${v}`).join(", ");
      rows.push(
        ["overrides returned", String(info.overrides)],
        ["objects changed > 1 dE00", String(info.changed.length)],
        ["max change", `${info.maxDe.toFixed(2)} dE00`],
        ["solver tier", `${info.tier}${tiers ? ` (${tiers})` : " (no tier counts)"}`],
        ["confusable pairs under observer (< 10 dE00), before → after", `${info.before} → ${info.after} of ${info.pairs}`],
        ["objects excluded by lamp protection", String(info.lampExcluded)],
        ["overrides not applied (darkened > 30%)", String(info.darkRejected ?? 0)],
      );
    }
  }
  return (
    <dl className="sv-glass sv-diag" aria-label="correction diagnostics">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      <button className="sv-btn" disabled={!onDump} onClick={() => run(saveFile, (f) => `Saved ${f.name}`)}>Dump</button>
      <button className="sv-btn" disabled={!onDump}
        onClick={() => run((f) => copyText(f.json), (f) => `Copied ${f.name} to clipboard`)}>Copy JSON to clipboard</button>
      {status && <p role="status">{status}</p>}
    </dl>
  );
}
