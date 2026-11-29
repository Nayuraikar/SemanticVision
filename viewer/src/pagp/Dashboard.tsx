// PAGP study dashboard (#/pagp, #/pagp/<tab>). Static: it reads the exported benchmark and verification files.
import { useEffect, useState } from "react";
import { go } from "../appState";
import { Correctness } from "./Correctness";
import { SelectionContext } from "./context";
import { loadData, type PagpData } from "./data";
import { GpuHybrid } from "./Gpu";
import { Compare, Performance, Workloads } from "./Results";
import { ConditionsBanner, RecordControls, useRecordSelection } from "./Selection";
import { Architecture, Overview } from "./Story";
import "./pagp.css";

export const TABS: [string, string][] = [
  ["overview", "Overview"], ["compare", "Compare backends"], ["performance", "Performance charts"], ["workloads", "Workloads"],
  ["gpu", "GPU & hybrid"], ["correctness", "Correctness"], ["architecture", "Architecture"],
];

const goTab = (t: string) => go(`#/pagp/${t}`);

function Loaded({ data, tab }: { data: PagpData; tab: string }) {
  const value = useRecordSelection(data, goTab);
  const Section = { overview: Overview, compare: Compare, performance: Performance, workloads: Workloads, gpu: GpuHybrid, correctness: Correctness, architecture: Architecture }[tab] ?? Overview;
  return (
    <SelectionContext.Provider value={value}>
      <RecordControls sel={value} />
      <ConditionsBanner data={data} session={value.session} />
      <nav className="pg-tabs" aria-label="dashboard sections">
        {TABS.map(([id, label]) => <a key={id} href={`#/pagp/${id}`} aria-current={tab === id ? "page" : undefined}>{label}</a>)}
      </nav>
      <div className="pg-body" data-testid={`pagp-tab-${tab}`}><Section /></div>
    </SelectionContext.Provider>
  );
}

export function PagpDashboard({ tab }: { tab: string }) {
  const [state, setState] = useState<{ data: PagpData | null; error: string }>({ data: null, error: "" });
  useEffect(() => {
    let live = true;
    loadData().then((data) => { if (live) setState({ data, error: "" }); })
      .catch((e) => { if (live) setState({ data: null, error: e instanceof Error ? e.message : String(e) }); });
    return () => { live = false; };
  }, []);
  const known = TABS.some(([id]) => id === tab) ? tab : "overview";
  return (
    <div className="pagp">
      <header className="pg-head">
        <p className="pg-eyebrow">Parallel and GPU programming study</p>
        <h2>PAGP: one colour-difference kernel, five ways to run it</h2>
        <p>Standalone benchmark module · measured results only · not connected to the live colour-correction solver</p>
      </header>
      {state.data && state.data.sessions.length > 0 ? <Loaded data={state.data} tab={known} /> : (
        <section className="pg-card" role="status">
          <h3>{state.error || state.data ? "No benchmark data to show" : "Loading benchmark data…"}</h3>
          {(state.error || state.data) && (
            <>
              <p>{state.error || "The export contains no benchmark session."} Nothing is shown rather than placeholder numbers. From the repository root:</p>
              <pre>{".venv/bin/python -m bench.pagp_gpu          # measure (a few minutes)\n.venv/bin/python -m bench.pagp_report export"}</pre>
              <p>Then reload this page.</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
