// {snapshot, reply, observer} of the last solve, for offline replay (python -m extras.explore_replay).
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { PROFILE_PREFIX } from "../appState";
import type { ObserverLike } from "../cvd";

export interface Solve {
  snapshot: Snapshot;
  reply: Overrides;
  observer: ObserverLike | null;
  /** object id -> tags Explore's steering added to the sent snapshot */
  added_tags: Record<string, string[]>;
}

export function addedTags(before: Snapshot, sent: Snapshot): Record<string, string[]> {
  const had = new Map((before.objects ?? []).map((o) => [o.id, o.task_tags ?? []]));
  const out: Record<string, string[]> = {};
  for (const o of sent.objects ?? []) {
    const extra = (o.task_tags ?? []).filter((t) => !had.get(o.id)?.includes(t));
    if (extra.length) out[o.id] = extra;
  }
  return out;
}

export interface DumpFile { name: string; json: string }

/** A calibrated profile also needs its stored summary: the server builds the solver's observer from it. */
export async function buildDump(api: string, s: Solve): Promise<DumpFile> {
  const id = s.snapshot.observer_id;
  let summary: unknown;
  if (id.startsWith(PROFILE_PREFIX)) {
    try {
      const r = await fetch(`${api}/profiles/${id.slice(PROFILE_PREFIX.length)}`);
      if (r.ok) summary = (await r.json()).summary;
    } catch (e) { console.warn("[explore] profile summary not dumped", e); }
  }
  const body = { ...s, observer: { ...s.observer, id, ...(summary ? { profile_summary: summary } : {}) } };
  return { name: `explore_dump_${s.snapshot.frame ?? 0}.json`, json: JSON.stringify(body) };
}

const REVOKE_MS = 1000;

/** The anchor is in the document when clicked, and the URL outlives the click: the download starts after it returns. */
export function saveFile({ name, json }: DumpFile): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  try {
    document.body.appendChild(a);
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS);
  }
}

export async function copyText(text: string): Promise<void> {
  if (!navigator.clipboard) throw new Error("clipboard unavailable (needs https or localhost)");
  await navigator.clipboard.writeText(text);
}
