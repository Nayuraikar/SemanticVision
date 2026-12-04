// Typed-in observer values, saved to the server's profile store (needs extras.profile_app).
import { useState } from "react";
import { API } from "./calibLib";
import { PROFILE_PREFIX } from "./appState";

const KINDS = [["protan", "protan (red-weak)"], ["deutan", "deutan (green-weak)"], ["tritan", "tritan (blue-weak)"]];
export const NO_ENDPOINT = "This server cannot save typed values. Start it with: uvicorn extras.profile_app:app --port 8000";

export type Channels = Partial<Record<"protan" | "deutan" | "tritan", number>>;
export interface ManualValues { kind: string; severity: number; k: number; channels?: Channels }

/** Server 422 body -> "severity: Input should be less than or equal to 1; channels.deutan: ..." */
async function rejection(r: Response): Promise<string> {
  try {
    const d = (await r.json()).detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return d.map((x: { loc?: unknown[]; msg?: string }) => `${(x.loc ?? []).filter((l) => l !== "body").join(".") || "values"}: ${x.msg ?? "invalid"}`).join("; ");
  } catch { /* fall through */ }
  return "invalid values";
}

/** Client-side check of the per-channel inputs (the number boxes accept anything typed). */
export function channelProblem(kind: string, severity: number, extra: Record<string, string>): string | null {
  for (const [name, raw] of Object.entries(extra)) {
    if (name === kind || raw === "") continue;
    const v = Number(raw);
    if (!Number.isFinite(v)) return `${name} intensity must be a number.`;
    if (v < 0 || v > 1) return `${name} intensity must be between 0 and 1.`;
    if (v > 0 && v >= severity) return `${name} intensity must be below the severity (${severity.toFixed(2)}) of the chosen type.`;
  }
  return null;
}

export async function saveManualProfile(values: ManualValues): Promise<string> {
  const r = await fetch(`${API}/profiles/manual`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values),
  });
  // core.server alone has no such route: 404, or 405 because GET /profiles/{id} matches the path
  if (r.status === 404 || r.status === 405) throw new Error(NO_ENDPOINT);
  if (r.status === 422) throw new Error(`The server rejected these values: ${await rejection(r)}`);
  if (!r.ok) throw new Error(`POST /profiles/manual ${r.status}`);
  return `${PROFILE_PREFIX}${(await r.json()).id}`;
}

export function ManualObserver({ onSaved }: { onSaved(observerId: string): void }) {
  const [kind, setKind] = useState("");
  const [severity, setSeverity] = useState(0.5);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form className="sv-form" onSubmit={(e) => {
      e.preventDefault();
      setBusy(true); setErr("");
      saveManualProfile({ kind, severity, k: 1 }).then(onSaved)
        .catch((x) => { setErr(x instanceof Error ? x.message : String(x)); setBusy(false); });
    }}>
      <label>Type
        <select aria-label="type" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">choose…</option>
          {KINDS.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      </label>
      <label>Severity {severity.toFixed(2)} <small>0 typical, 1 strongest</small>
        <input type="range" aria-label="severity" min={0} max={1} step={0.05} value={severity}
          onChange={(e) => setSeverity(Number(e.target.value))} />
      </label>
      <p className="sv-note" data-testid="observer-scope"><small>Type and severity only. The viewer simulates and corrects with these two values; sensitivity and per-channel values are not used.</small></p>
      {err && <p className="sv-error" role="alert">{err}</p>}
      <button className="sv-btn sv-btn-primary" type="submit" disabled={!kind || busy}>{busy ? "Saving…" : "Save and continue"}</button>
    </form>
  );
}
