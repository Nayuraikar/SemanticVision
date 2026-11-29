// Which recorded benchmark is shown: session, workload, backend and setting. Shared by the report page (#/pagp) and
// the viewer's PAGP panel. These select RECORDS; they never describe the scene on screen.
import { useMemo } from "react";
import type { Selection } from "./context";
import { useRemembered } from "./memory";
import {
  BACKENDS, configLabel, configsFor, fmtInt, latestSession, rowsFor, sessionLabel, sessionWorkloads, backendRow,
  type BackendId, type PagpData, type Pick, type Session,
} from "./data";

/** remember: key under which the choices survive the component (the viewer's panel); omit on the report page */
export function useRecordSelection(data: PagpData, goTab: (tab: string) => void, remember?: string): Selection {
  const key = (name: string) => (remember ? `${remember}-${name}` : null);
  const first = latestSession(data, "gpu") ?? data.sessions[data.sessions.length - 1];
  const [sessionId, setSessionId] = useRemembered(key("session"), first.id);
  const [wanted, setWorkload] = useRemembered(key("workload"), "night_all");
  const [backend, setBackend] = useRemembered<BackendId>(key("backend"), "metal");
  const [pick, setPickState] = useRemembered<Pick>(key("pick"), "fixed");
  const [chosen, setChosenState] = useRemembered<Partial<Record<BackendId, string>>>(key("chosen"), {});
  const session = data.sessions.find((s) => s.id === sessionId) ?? first;
  const names = sessionWorkloads(session);
  const alias = wanted.startsWith("day150_") ? wanted.replace("day150_", "day_") : wanted.replace(/^day_/, "day150_");
  const workload = names.includes(wanted) ? wanted : names.includes(alias) ? alias : names.includes("night_all") ? "night_all" : names[0];
  return useMemo(() => ({
    data, session, workload, backend, pick, chosen, setWorkload, setBackend,
    setChosen: (b: BackendId, c: string) => { setChosenState((x) => ({ ...x, [b]: c })); setBackend(b); },
    setSession: (id: string) => { setSessionId(id); setChosenState({}); },
    setPick: (p: Pick) => { setPickState(p); setChosenState({}); },
    goTab,
  }), [data, session, workload, backend, pick, chosen, goTab, setWorkload, setBackend, setSessionId, setPickState, setChosenState]);
}

export function RecordControls({ sel }: { sel: Selection }) {
  const { data, session, workload, backend, pick, chosen } = sel;
  const current = backendRow(session, workload, backend, pick, chosen[backend]);
  const grouped = [...sessionWorkloads(session)].sort((a, b) => rowsFor(session, a).get("seq")!.distances - rowsFor(session, b).get("seq")!.distances);
  return (
    <div className="pg-controls" aria-label="demonstration controls">
      <label>Benchmark session
        <select aria-label="benchmark session" value={session.id} onChange={(e) => sel.setSession(e.target.value)}>
          {data.sessions.map((s) => <option key={s.id} value={s.id}>{sessionLabel(s)}</option>)}
        </select></label>
      <label>Workload
        <select aria-label="workload" value={workload} onChange={(e) => sel.setWorkload(e.target.value)}>
          {grouped.map((n) => <option key={n} value={n}>{`${n} (${fmtInt(rowsFor(session, n).get("seq")!.distances)})`}</option>)}
        </select></label>
      <label>Backend
        <select aria-label="backend" value={backend} onChange={(e) => sel.setBackend(e.target.value as BackendId)}>
          {BACKENDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select></label>
      <label>Setting
        <select aria-label="setting" value={current?.config ?? ""} disabled={!current} onChange={(e) => sel.setChosen(backend, e.target.value)}>
          {!current && <option value="">not measured</option>}
          {configsFor(session, workload, backend).map((k) => <option key={k} value={k}>{configLabel(session.configs[k], k)}</option>)}
        </select></label>
      <label className="pg-check"><input type="checkbox" checked={pick === "fastest"} onChange={(e) => sel.setPick(e.target.checked ? "fastest" : "fixed")} />
        fastest measured settings <small>(after the fact)</small></label>
    </div>
  );
}

export function ConditionsBanner({ data, session }: { data: PagpData; session: Session }) {
  const c = session.conditions;
  return (
    <div className={`pg-conditions ${c.provisional ? "pg-provisional" : ""}`} role="note" aria-label="measurement conditions">
      <strong>{c.provisional ? "PROVISIONAL timings" : "Measurement conditions"}</strong>
      {c.provisional && <span> — {c.provisional_reasons.join("; ")}.</span>}
      <span> {session.hardware.chip} ({session.hardware.performance_cores}P + {session.hardware.efficiency_cores}E cores, {session.hardware.memory_gb} GB), macOS {session.hardware.macos}; {c.power_source}{c.battery_percent !== null ? ` ${c.battery_percent} %` : ""}; Low Power Mode {c.low_power_mode === "1" ? "ON" : c.low_power_mode === "0" ? "off" : "unknown"}; {session.rounds} rounds; started {c.started}.</span>
      <details><summary>more</summary>
        <p>Compiler: {session.hardware.compiler}. Load before: {c.load_before?.map((v) => v.toFixed(2)).join(", ")}. Thermal: {c.thermal}</p>
        <p>Source: <code>{session.source}</code>{data.duplicates.map((d) => <span key={d.source}> · preserved identical copy: <code>{d.source}</code></span>)}</p>
        {data.excluded.length > 0 && <p>Not shown: {data.excluded.map((e) => `${e.source} (${e.reason})`).join("; ")}</p>}
        <p>Data exported {data.generated}.</p>
      </details>
    </div>
  );
}
