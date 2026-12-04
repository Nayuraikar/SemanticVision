// One file slot of the upload page: click or drop, shows the file name and size and a status line.
import { useState, type ReactNode } from "react";

export const formatSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export type ZoneState = "empty" | "working" | "ok" | "failed";
export interface ZoneProps {
  title: string; hint: ReactNode; accept: string; ariaLabel: string; testId: string;
  file: { name: string; size: number } | null; state: ZoneState; status: string;
  /** a dropped file this zone does not take: returns the reason, or null to accept */
  reject?(f: File): string | null;
  onFile(f: File): void;
}

export function DropZone({ title, hint, accept, ariaLabel, testId, file, state, status, reject, onFile }: ZoneProps) {
  const [over, setOver] = useState(false);
  const [bad, setBad] = useState("");
  const take = (f: File | undefined) => {
    if (!f) return;
    const why = reject?.(f) ?? null;
    setBad(why ?? "");
    if (!why) onFile(f);
  };
  return (
    <label className="sv-drop" data-testid={testId} data-over={over} data-state={state}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
      <b>{title}</b>
      <span className="sv-drop-hint">{hint}</span>
      <span className="sv-drop-file" data-testid={`${testId}-file`}>{file ? `${file.name} · ${formatSize(file.size)}` : "No file chosen. Drop it here or click to browse."}</span>
      <input type="file" className="sv-drop-input" accept={accept} aria-label={ariaLabel}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; take(f); }} />
      {bad ? <span className="sv-error" role="alert" data-testid={`${testId}-reject`}>{bad}</span>
        : status && <span className={state === "failed" ? "sv-error" : "sv-note"} role={state === "failed" ? "alert" : "status"} data-testid={`${testId}-status`}>{status}</span>}
    </label>
  );
}
