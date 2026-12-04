// Local-only storage (localStorage, in-memory fallback). Nothing leaves the browser; deleteAll() wipes it.
import type { Participant, Trial } from "./types";

export const STORE_KEY = "sv.study.v1";
export interface StudyData { participants: Participant[]; trials: Trial[] }
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

const memory = (): KV => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const fallback = memory();
/** resolved on every call, so a missing or blocked localStorage degrades to memory instead of breaking */
const browser = (): KV => {
  const kv = (): KV => { try { const s = globalThis.localStorage; s.getItem(STORE_KEY); return s; } catch { return fallback; } };
  return { getItem: (k) => kv().getItem(k), setItem: (k, v) => kv().setItem(k, v), removeItem: (k) => kv().removeItem(k) };
};

/** a valid participant code carries no name: letters, digits and dashes only */
export const CODE_RE = /^[A-Za-z0-9-]{3,16}$/;
export function newCode(): string {
  const a = new Uint8Array(4);
  globalThis.crypto.getRandomValues(a);
  return `P-${[...a].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function createStore(kv: KV = browser()) {
  let warned = "";
  const read = (): StudyData => {
    try { const d = JSON.parse(kv.getItem(STORE_KEY) ?? "null") as StudyData | null; if (d && Array.isArray(d.participants) && Array.isArray(d.trials)) return d; } catch { /* unreadable: start empty */ }
    return { participants: [], trials: [] };
  };
  const write = (d: StudyData) => { try { kv.setItem(STORE_KEY, JSON.stringify(d)); warned = ""; } catch (e) { warned = `Data could not be saved locally: ${e instanceof Error ? e.message : e}. Export now.`; } };
  return {
    all: read,
    get warning() { return warned; },
    /** participants of this group so far (counterbalancing row) */
    indexFor(group: Participant["group"], pilot: boolean) { return read().participants.filter((p) => p.group === group && p.pilot === pilot).length; },
    addParticipant(p: Participant) {
      const d = read();
      if (d.participants.some((x) => x.code === p.code)) throw new Error(`participant code ${p.code} is already in use`);
      write({ ...d, participants: [...d.participants, p] });
    },
    addTrial(t: Trial) { const d = read(); write({ ...d, trials: [...d.trials, t] }); },
    complete(code: string, at: number) { const d = read(); write({ ...d, participants: d.participants.map((p) => (p.code === code ? { ...p, completedAt: at } : p)) }); },
    deleteAll() { try { kv.removeItem(STORE_KEY); } catch { /* nothing stored */ } },
    deleteParticipant(code: string) { const d = read(); write({ participants: d.participants.filter((p) => p.code !== code), trials: d.trials.filter((t) => t.participant !== code) }); },
  };
}
export type Store = ReturnType<typeof createStore>;
