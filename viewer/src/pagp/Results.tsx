// Backend comparison, performance charts and the workload explorer.
import { useState } from "react";
import { HBars, LogScatter, type Bar, type Series } from "./charts";
import { useSelection } from "./context";
import {
  BACKENDS, FAMILIES, backendInfo, backendRow, compareToSequential, configLabel, configsFor, correctnessText, fmtInt, fmtMs,
  fmtTime, fmtX, latestSession, rowsFor, sessionLabel, sessionWorkloads, variationFactor,
  type BackendId, type Row, type Session,
} from "./data";

const MEASURED = <span className="pg-chip">measured</span>;
const DERIVED = <span className="pg-chip pg-chip-derived">derived</span>;
const ms = (us: number) => us / 1000;
const fmtAxisMs = (v: number) => fmtMs(v);

function timeBar(s: Session, row: Row, backend: BackendId): Bar {
  return {
    key: backend, label: backendInfo(backend).label, sub: configLabel(s.configs[row.config], row.config), color: backendInfo(backend).color,
    value: ms(row.median_us), lo: ms(row.round_median_min_us), hi: ms(row.round_median_max_us), p95: ms(row.p95_us),
    detail: `${fmtInt(row.samples)} timed calls`,
  };
}
const missingBar = (backend: BackendId): Bar =>
  ({ key: backend, label: backendInfo(backend).label, value: null, color: backendInfo(backend).color, detail: "not measured in this session" });

function CliCommand({ row }: { row: Row }) {
  const { session, workload, data } = useSelection();
  const cfg = session.configs[row.config];
  const options = cfg?.options ?? [];
  const file = data.workloads[workload]?.file ?? `native/build/workloads/${workload}.workload.bin`;
  return (
    <details className="pg-details">
      <summary>Run this backend yourself (terminal)</summary>
      <p className="pg-small">This recorded result is not re-run from here. From the repository root, after <code>make -C native</code>:</p>
      <pre>{`native/build/pagp_kernel bench ${file} /tmp/pagp-result.bin \\\n  --warmup 3 --reps 15 ${options.join(" ")}`.trim()}</pre>
      <p className="pg-small">The file is a saved input of this workload; every session that has it saved a byte-identical copy (a test checks this). It exists only on a machine that has run the benchmark. A new run will not reproduce these times exactly.</p>
    </details>
  );
}

export function Compare() {
  const sel = useSelection();
  const { data, session, workload, backend, pick, chosen } = sel;
  const [shown, setShown] = useState<BackendId[]>(BACKENDS.map((b) => b.id));
  const rows = rowsFor(session, workload);
  const seq = rows.get("seq")!;
  const variation = variationFactor(data);
  const picked = BACKENDS.map((b) => ({ id: b.id, row: backendRow(session, workload, b.id, pick, chosen[b.id]) }));
  const focus = picked.find((p) => p.id === backend)!.row;
  const verdict = focus ? compareToSequential(focus, seq, variation) : null;
  const visible = picked.filter((p) => shown.includes(p.id));
  return (
    <>
      <section className="pg-card" aria-label="selected backend against sequential">
        <h3>{backendInfo(backend).label} against Sequential C++ · {workload}</h3>
        {focus && verdict ? (
          <>
            <div className="pg-kpis">
              <div><span>Sequential median {MEASURED}</span><b>{fmtTime(seq.median_us)}</b></div>
              <div><span>{backendInfo(backend).label} median {MEASURED}</span><b>{fmtTime(focus.median_us)}</b>
                <small>{configLabel(session.configs[focus.config], focus.config)}</small></div>
              <div><span>Speedup {DERIVED}</span><b>{fmtX(focus.speedup)}</b><small>sequential median ÷ backend median</small></div>
              <div><span>Correctness</span><b className="pg-kpi-text">{correctnessText(session, focus).text}</b><small>checked before this session was timed</small></div>
            </div>
            <p className={`pg-callout ${verdict.established ? "" : "pg-callout-warn"}`}>{verdict.text}</p>
            {session.configs[focus.config]?.backend === "hybrid" && (
              <p className="pg-callout pg-callout-warn">Hybrid has <b>not</b> shown a consistent advantage over the better of CPU-only and GPU-only. See “GPU &amp; hybrid”.</p>
            )}
            <CliCommand row={focus} />
          </>
        ) : <p className="pg-empty">{backendInfo(backend).label} was not measured for this workload in this session. Choose another session or backend.</p>}
      </section>

      <section className="pg-card">
        <h3>All five backends · {workload} ({fmtInt(seq.distances)} distances)</h3>
        <p className="pg-small">End-to-end time of one kernel call (for GPU paths: upload, GPU work, waiting, readback and CPU fallback included). {pick === "fastest"
          ? <b>Showing the fastest measured setting per backend, picked after seeing results: this favours each backend.</b>
          : "Showing fixed default settings; change any row's setting below."}</p>
        <div className="pg-scroll">
          <table className="pg-table pg-compare" aria-label="backend comparison">
            <thead><tr><th>backend</th><th>setting</th><th>median {MEASURED}</th><th>P95 {MEASURED}</th><th>round medians {MEASURED}</th><th>calls</th><th>speedup {DERIVED}</th><th>parallel efficiency {DERIVED}</th><th>correctness</th></tr></thead>
            <tbody>
              {picked.map(({ id, row }) => (
                <tr key={id} data-selected={id === backend}>
                  <td><button className="pg-link" onClick={() => sel.setBackend(id)}><i style={{ background: backendInfo(id).color }} />{backendInfo(id).label}</button></td>
                  <td>{row ? (
                    <select aria-label={`${backendInfo(id).label} setting`} value={row.config} onChange={(e) => sel.setChosen(id, e.target.value)}>
                      {configsFor(session, workload, id).map((c) => <option key={c} value={c}>{configLabel(session.configs[c], c)}</option>)}
                    </select>) : "–"}</td>
                  {row ? (
                    <>
                      <td>{fmtTime(row.median_us)}</td><td>{fmtTime(row.p95_us)}</td>
                      <td>{fmtTime(row.round_median_min_us)} – {fmtTime(row.round_median_max_us)}</td><td>{fmtInt(row.samples)}</td>
                      <td>{fmtX(row.speedup)}</td>
                      <td>{id !== "omp" ? "n/a" : row.efficiency === null ? "n/a (ran on 1 thread)" : row.efficiency.toFixed(2)}</td>
                      <td>{correctnessText(session, row).text}</td>
                    </>
                  ) : <td colSpan={7} className="pg-empty">not measured in this session</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pg-small">Efficiency = speedup ÷ threads actually used; it is only defined here for OpenMP. This Mac mixes performance and efficiency cores and threads were not pinned.</p>
      </section>

      <fieldset className="pg-toggles">
        <legend>Backends in the charts</legend>
        {BACKENDS.map((b) => (
          <label key={b.id}><input type="checkbox" checked={shown.includes(b.id)}
            onChange={(e) => setShown(e.target.checked ? BACKENDS.map((x) => x.id).filter((x) => x === b.id || shown.includes(x)) : shown.filter((x) => x !== b.id))} />
            <i style={{ background: b.color }} />{b.label}</label>
        ))}
      </fieldset>
      <div className="pg-two">
        <HBars title="Execution time (lower is better)" note={<>End-to-end median per kernel call, {workload}. {MEASURED}</>} axis="milliseconds per call" format={fmtAxisMs}
          bars={visible.map((p) => (p.row ? timeBar(session, p.row, p.id) : missingBar(p.id)))} />
        <HBars title="Speedup over sequential (higher is better)" note={<>Sequential median ÷ backend median, {workload}. {DERIVED}</>} axis="times faster than sequential" format={(v) => fmtX(v)}
          reference={{ value: 1, label: "1× = sequential" }}
          bars={visible.map((p) => ({ key: p.id, label: backendInfo(p.id).label, sub: p.row ? configLabel(session.configs[p.row.config], p.row.config) : undefined, color: backendInfo(p.id).color, value: p.row ? p.row.speedup : null }))} />
      </div>
    </>
  );
}

const SCATTER: Series[] = [
  { id: "seq", label: "Sequential C++", color: backendInfo("seq").color, shape: "circle" },
  { id: "neon", label: "ARM NEON", color: backendInfo("neon").color, shape: "square" },
  { id: "omp", label: "OpenMP", color: backendInfo("omp").color, shape: "triangle" },
  { id: "metal", label: "Metal GPU", color: backendInfo("metal").color, shape: "diamond" },
  { id: "hybrid", label: "Hybrid", color: backendInfo("hybrid").color, shape: "square" },
];

function ThreadScaling() {
  const { data, workload } = useSelection();
  const cpu = latestSession(data, "cpu");
  const [own, setOwn] = useState<string | null>(null);
  if (!cpu) return <p className="pg-empty">No CPU thread-scaling session (bench.pagp_cpu) in the exported data.</p>;
  const names = sessionWorkloads(cpu);
  const alias = workload.replace("day150_", "day_");
  const current = own && names.includes(own) ? own : names.includes(alias) ? alias : names.includes("night_all") ? "night_all" : names[0];
  const rows = rowsFor(cpu, current);
  const threads = [...rows.values()].filter((r) => cpu.configs[r.config]?.backend === "omp" && cpu.configs[r.config].schedule === "static" && !cpu.configs[r.config].note)
    .sort((a, b) => (cpu.configs[a.config].threads! - cpu.configs[b.config].threads!));
  const label = (r: Row) => `${cpu.configs[r.config].threads} thread${cpu.configs[r.config].threads === 1 ? "" : "s"} requested`;
  const used = (r: Row) => (r.threads_used === cpu.configs[r.config].threads ? undefined : `ran on ${r.threads_used} (below serial cut-off)`);
  const color = backendInfo("omp").color;
  return (
    <section className="pg-card">
      <h3>OpenMP thread scaling</h3>
      <p className="pg-small">From <b>{sessionLabel(cpu)}</b>, the only session that measured 1, 2, 4, 6, 8 and 10 threads (static schedule). It is a separate session: do not mix its times with the others.</p>
      <label className="pg-inline">Scaling workload
        <select aria-label="scaling workload" value={current} onChange={(e) => setOwn(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
      <div className="pg-two">
        <HBars title="Time by thread count" note={<>{current}. {MEASURED}</>} axis="milliseconds per call" format={fmtAxisMs}
          bars={threads.map((r) => ({ ...timeBar(cpu, r, "omp"), key: r.config, label: label(r), sub: used(r), color }))} />
        <HBars title="Parallel efficiency (1.0 would be ideal)" note={<>Speedup ÷ threads used. {DERIVED}</>} axis="efficiency" format={(v) => v.toFixed(2)}
          reference={{ value: 1, label: "ideal" }}
          bars={threads.map((r) => ({ key: r.config, label: label(r), sub: used(r), color, value: r.efficiency, missing: "not reported for a run on 1 thread", detail: `speedup ${fmtX(r.speedup)}` }))} />
      </div>
      <p className="pg-small">For {current}, round medians of one setting differ by up to {Math.max(...threads.map((r) => r.round_median_max_us / r.round_median_min_us)).toFixed(2)}× within this session {DERIVED} (see whiskers). Separate processes differ more, so a small step up or down between thread counts is not a trend.</p>
    </section>
  );
}

export function Performance() {
  const { session, pick, chosen } = useSelection();
  const [three, setThree] = useState<BackendId[]>(session.kind === "gpu" ? ["omp", "metal"] : ["neon", "omp"]);
  const [heldOnly, setHeldOnly] = useState(false);
  const names = sessionWorkloads(session);
  const series: BackendId[] = ["seq", ...three];
  const points = names.flatMap((w) => series.flatMap((b) => {
    const r = backendRow(session, w, b, pick, chosen[b]);
    return r ? [{ key: `${w}|${b}`, x: r.distances, y: ms(r.median_us), series: b, label: w }] : [];
  }));
  const gpuNames = names.filter((w) => rowsFor(session, w).has("metal")).filter((w) => !heldOnly || rowsFor(session, w).get("metal")!.set === "held_out")
    .sort((a, b) => rowsFor(session, a).get("metal")!.distances - rowsFor(session, b).get("metal")!.distances);
  return (
    <>
      <ThreadScaling />
      <section className="pg-card">
        <h3>Workload size against execution time</h3>
        <fieldset className="pg-toggles">
          <legend>Up to three backends besides Sequential (more would not stay distinguishable)</legend>
          {BACKENDS.filter((b) => b.id !== "seq").map((b) => (
            <label key={b.id}><input type="checkbox" checked={three.includes(b.id)} disabled={!three.includes(b.id) && three.length >= 3}
              onChange={(e) => setThree(e.target.checked ? [...three, b.id] : three.filter((x) => x !== b.id))} /><i style={{ background: b.color }} />{b.label}</label>
          ))}
        </fieldset>
        <LogScatter title="Execution time by workload size" note={<>End-to-end median, one session, {pick === "fixed" ? "fixed default settings" : "fastest measured setting per backend (picked after the fact)"}. {MEASURED}</>}
          points={points} series={SCATTER.filter((s) => series.includes(s.id as BackendId))} xLabel="distances per call" yLabel="ms per call" formatY={fmtAxisMs} />
      </section>
      <section className="pg-card">
        <h3>Metal GPU against the CPU</h3>
        {gpuNames.length ? (
          <>
            <label className="pg-inline"><input type="checkbox" checked={heldOnly} onChange={(e) => setHeldOnly(e.target.checked)} /> only held-out scenes</label>
            <HBars title="End-to-end speedup over sequential: OpenMP and Metal" note={<>Rows ordered by workload size. OpenMP uses the {pick === "fixed" ? "fixed default setting" : "fastest measured setting"}. {DERIVED}</>}
              axis="times faster than sequential" format={(v) => fmtX(v)} extraHead="workload and backend" reference={{ value: 1, label: "sequential" }}
              bars={gpuNames.flatMap((w) => (["omp", "metal"] as BackendId[]).map((b) => {
                const r = backendRow(session, w, b, pick, chosen[b]);
                return { key: `${w}|${b}`, label: b === "omp" ? w : "", sub: b === "omp" ? `${fmtInt(rowsFor(session, w).get("seq")!.distances)} distances` : "Metal", color: backendInfo(b).color, value: r ? r.speedup : null, detail: `${w}, ${backendInfo(b).label}` };
              }))} />
            <ul className="pg-legend">{(["omp", "metal"] as BackendId[]).map((b) => <li key={b}><i style={{ background: backendInfo(b).color }} />{backendInfo(b).label}</li>)}</ul>
            <HBars title="Separate measure: GPU execution only (kernel-only)" note={<><b>Not comparable with the chart above.</b> Sequential time ÷ the GPU's own execution time: upload, waiting, readback and the CPU fallback are left out. {DERIVED}</>}
              axis="kernel-only ratio to sequential" format={(v) => fmtX(v)}
              bars={gpuNames.map((w) => {
                const r = rowsFor(session, w).get("metal")!, seq = rowsFor(session, w).get("seq")!;
                return { key: w, label: w, color: backendInfo("metal").color, value: r.gpu_ms ? seq.median_us / (r.gpu_ms * 1000) : null, detail: `GPU time ${fmtMs(r.gpu_ms)}; end-to-end ${fmtTime(r.median_us)}` };
              })} />
          </>
        ) : <p className="pg-empty">This session did not measure the GPU. Select a “all five backends” session above.</p>}
      </section>
    </>
  );
}

export function Workloads() {
  const sel = useSelection();
  const { data, session, workload } = sel;
  const [family, setFamily] = useState("all");
  const all = Object.values(data.workloads).filter((w) => !w.name.endsWith("_perception")).sort((a, b) => a.distances - b.distances);
  const list = all.filter((w) => family === "all" || (family === "captured" ? w.captured : w.family === family));
  const info = data.workloads[workload];
  const measuredIn = data.sessions.filter((s) => rowsFor(s, workload).size);
  const smallest = sessionWorkloads(session).map((w) => rowsFor(session, w)).filter((r) => r.has("metal"))
    .sort((a, b) => a.get("metal")!.distances - b.get("metal")!.distances)[0];
  return (
    <>
      <section className="pg-card">
        <h3>Workload explorer</h3>
        <div className="pg-chips" role="group" aria-label="workload family">
          {[["all", "All"], ...FAMILIES, ["captured", "Captured application scenes"]].map(([id, label]) => (
            <button key={id} className="pg-filter" aria-pressed={family === id} onClick={() => setFamily(id)}>{label}</button>
          ))}
        </div>
        <div className="pg-scroll pg-tall">
          <table className="pg-table" aria-label="workloads">
            <thead><tr><th>workload</th><th>source</th><th>candidates (B)</th><th>observers (M)</th><th>colours (E)</th><th>pairs (P)</th><th>distances B×M×P</th><th>in selected session</th></tr></thead>
            <tbody>{list.map((w) => {
              const here = rowsFor(session, w.name).size > 0;
              return (
                <tr key={w.name} data-selected={w.name === workload}>
                  <td>{here ? <button className="pg-link" onClick={() => sel.setWorkload(w.name)}>{w.name}</button> : w.name}</td>
                  <td>{w.captured ? "captured scene" : "synthetic"}</td><td>{fmtInt(w.B)}</td><td>{w.M}</td><td>{w.E}</td><td>{fmtInt(w.P)}</td><td>{fmtInt(w.distances)}</td>
                  <td>{here ? "yes" : "no"}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </section>
      {info && (
        <section className="pg-card">
          <h3>{info.name}</h3>
          <p>{info.description}</p>
          <dl className="pg-dl">
            <dt>Shape</dt><dd>{info.B} candidates × {info.M} observers × {fmtInt(info.P)} pairs = {fmtInt(info.distances)} distances, over {info.E} colours per candidate</dd>
            <dt>White-point adjustment</dt><dd>{info.adaptation ? `on (white XYZ ${info.white_xyz!.map((v) => v.toFixed(3)).join(", ")})` : "off"}</dd>
            <dt>Observer models</dt><dd>{Object.entries(info.observer_models).map(([k, v]) => `${v} × ${k}`).join(", ") || "none"}</dd>
            <dt>Workload file</dt><dd><code>{info.file}</code></dd>
          </dl>
          <h4>Measured results available</h4>
          <div className="pg-scroll">
            <table className="pg-table"><thead><tr><th>session</th><th>conditions</th><th>backend (fixed default setting)</th><th>median {MEASURED}</th><th>speedup {DERIVED}</th></tr></thead>
              <tbody>{measuredIn.flatMap((s) => BACKENDS.flatMap((b) => {
                const r = backendRow(s, workload, b.id, "fixed");
                return r ? [<tr key={s.id + b.id}><td>{sessionLabel(s)}</td><td>{s.conditions.provisional ? "provisional" : "not flagged"}</td><td>{b.label} · {configLabel(s.configs[r.config], r.config)}</td><td>{fmtTime(r.median_us)}</td><td>{fmtX(r.speedup)}</td></tr>] : [];
              }))}</tbody></table>
          </div>
        </section>
      )}
      <section className="pg-card">
        <h3>Why workload size changes the best backend</h3>
        <ul>
          <li><b>NEON</b> has no start-up cost, so it helps even the smallest call, but only by the share of work that can be vectorised.</li>
          <li><b>OpenMP</b> pays to wake and synchronise threads. Below a fixed cut-off the kernel stays on one thread.</li>
          <li><b>Metal</b> pays for encoding, launch and completion on every call, however small, plus one-time set-up.
            {smallest && <> In this session’s smallest GPU workload ({smallest.get("metal")!.workload}), launch and synchronisation alone took {fmtMs(smallest.get("metal")!.launch_sync_ms)} {DERIVED}, while the whole sequential call took {fmtTime(smallest.get("seq")!.median_us)}.</>}</li>
          <li><b>Not only size:</b> pairs the GPU cannot decide reliably are recomputed on one CPU thread. A mid-sized workload with many of them (fog) can lose to the CPU.</li>
        </ul>
      </section>
    </>
  );
}
