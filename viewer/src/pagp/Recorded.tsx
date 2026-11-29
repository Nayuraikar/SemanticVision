// The recorded benchmark evidence inside the viewer's PAGP panel: the report's own sections, as collapsible parts of
// one scrolling panel. Read from the exported file; nothing here depends on, or is changed by, the live scene.
import { useCallback, useEffect, useRef, useState } from "react";
import { Correctness } from "./Correctness";
import { SelectionContext } from "./context";
import { loadData, type PagpData } from "./data";
import { useRemembered } from "./memory";
import { GpuHybrid } from "./Gpu";
import { Compare, Performance, Workloads } from "./Results";
import { ConditionsBanner, RecordControls, useRecordSelection } from "./Selection";
import { Architecture, Overview } from "./Story";

export const PARTS = [
  { id: "overview", title: "About the kernel and backends", Body: Overview },
  { id: "compare", title: "Backend comparison", Body: Compare },
  { id: "performance", title: "Scaling and size charts", Body: Performance },
  { id: "workloads", title: "Benchmark workloads", Body: Workloads },
  { id: "gpu", title: "GPU and hybrid analysis", Body: GpuHybrid },
  { id: "correctness", title: "Correctness evidence and limitations", Body: Correctness },
  { id: "architecture", title: "Architecture", Body: Architecture },
];

function Sections({ data }: { data: PagpData }) {
  const [open, setOpen] = useRemembered<string[]>("recorded-open", []);
  const nodes = useRef(new Map<string, HTMLElement>());
  const show = useCallback((id: string) => {
    setOpen((o) => (o.includes(id) ? o : [...o, id]));
    nodes.current.get(id)?.scrollIntoView?.({ block: "start" });
  }, [setOpen]);
  const sel = useRecordSelection(data, show, "recorded");
  return (
    <SelectionContext.Provider value={sel}>
      <p className="pg-small">Saved records: these selectors do not follow the screen.</p>
      <RecordControls sel={sel} />
      <ConditionsBanner data={data} session={sel.session} />
      {PARTS.map(({ id, title, Body }) => (
        <details key={id} className="pg-part" open={open.includes(id)} data-testid={`recorded-${id}`}
          ref={(el) => { if (el) nodes.current.set(id, el); }}>
          <summary onClick={(e) => { e.preventDefault(); setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])); }}>{title}</summary>
          {open.includes(id) && <Body />}
        </details>
      ))}
    </SelectionContext.Provider>
  );
}

export function Recorded() {
  const [state, setState] = useState<{ data: PagpData | null; error: string }>({ data: null, error: "" });
  useEffect(() => {
    let live = true;
    loadData().then((data) => { if (live) setState({ data, error: "" }); })
      .catch((e) => { if (live) setState({ data: null, error: e instanceof Error ? e.message : String(e) }); });
    return () => { live = false; };
  }, []);
  return (
    <section aria-label="recorded benchmarks">
      <h3>Recorded benchmarks <span className="pg-tag pg-tag-recorded">historical</span></h3>
      {state.data?.sessions.length ? <Sections data={state.data} /> : (
        <p className="pg-empty">{state.error || (state.data ? "The export has no benchmark session." : "Loading…")}
          {(state.error || state.data) && <> Export it with <code>python -m bench.pagp_report export</code>.</>}</p>
      )}
    </section>
  );
}
