// The Metal execution path and the hybrid analysis, from the selected session's measurements.
import { useState } from "react";
import { DotStrip, HBars } from "./charts";
import { useSelection } from "./context";
import {
  share, backendInfo, backendRow, bestHybridMargin, variationFactor, configLabel, fmtInt, fmtMs, fmtTime, fmtX, heldOutSummary, rowsFor, sessionLabel, sessionWorkloads, sci,
  type BackendId, type Row,
} from "./data";

const MEASURED = <span className="pg-chip">measured</span>;
const DERIVED = <span className="pg-chip pg-chip-derived">derived</span>;
const metalColor = backendInfo("metal").color;

function Pipeline({ row }: { row: Row }) {
  const steps: { title: string; where: "CPU" | "GPU"; text: string; time: string }[] = [
    { title: "1 · Input preparation", where: "CPU", text: "Validate the workload; refuse colours above the GPU range.", time: "not measured separately" },
    { title: "2 · Buffer preparation", where: "CPU", text: "Reuse shared-memory buffers; convert each 64-bit number into two 32-bit floats.", time: `upload ${fmtMs(row.upload_ms)}; encode ${fmtMs(row.encode_ms)}` },
    { title: "3 · Colour transformation", where: "GPU", text: "One GPU thread per candidate, observer and colour: adapt, simulate, convert to Lab.", time: "timed together with step 4" },
    { title: "4 · ΔE00 calculation", where: "GPU", text: "One GPU thread per candidate, observer and pair. Flags pairs it cannot decide reliably.", time: `GPU execution, steps 3+4: ${fmtMs(row.gpu_ms)}` },
    { title: "5 · CPU fallback", where: "CPU", text: "Flagged pairs are recomputed in 64-bit with the sequential reference, on one thread.", time: `${fmtMs(row.fallback_ms)} for ${row.fallback_pairs == null ? "?" : fmtInt(row.fallback_pairs)} pairs (${row.fallback_pairs == null ? "–" : share(row.fallback_pairs, row.distances)} of all)` },
    { title: "6 · Output reconstruction", where: "CPU", text: "Join the two floats back into doubles, in the reference's output order.", time: `readback ${fmtMs(row.readback_ms)}` },
  ];
  return (
    <ol className="pg-pipeline" aria-label="Metal execution path">
      {steps.map((s) => <li key={s.title} data-where={s.where}><span className="pg-where">{s.where}</span><b>{s.title}</b><p>{s.text}</p><code>{s.time}</code></li>)}
    </ol>
  );
}

export function GpuHybrid() {
  const sel = useSelection();
  const { data, session, workload, pick } = sel;
  const rows = rowsFor(session, workload);
  const metal = rows.get("metal");
  const edge = bestHybridMargin(data), variation = variationFactor(data);
  const hybrids = [...rows.keys()].filter((c) => session.configs[c]?.backend === "hybrid");
  const [split, setSplit] = useState("hybrid-75");
  if (!metal) return <section className="pg-card"><p className="pg-empty">No GPU measurements for {workload} in this session. Choose an “all five backends” session and a workload it contains.</p></section>;
  const cpuRow = backendRow(session, workload, "omp", pick)!;
  const chosen = rows.get(split) ?? rows.get(hybrids[0]);
  const cold = session.cold.filter((c) => c.workload === workload && ["seq", "omp10-guided", "metal"].includes(c.config));
  const stages: [string, number | null | undefined, string][] = [
    ["Upload (convert + copy)", metal.upload_ms, "measured"], ["Encode commands", metal.encode_ms, "measured"],
    ["GPU execution", metal.gpu_ms, "measured by Metal"], ["Launch + synchronisation", metal.launch_sync_ms, "derived: commit-to-completion − GPU time"],
    ["Readback", metal.readback_ms, "measured"], ["CPU fallback", metal.fallback_ms, "measured"],
  ];
  const gpuWorkloads = sessionWorkloads(session).filter((w) => rowsFor(session, w).has("metal"));
  const allocation = [
    { name: cpuRow.config, label: "0 % GPU (CPU only)", color: backendInfo("omp").color },
    ...["hybrid-25", "hybrid-50", "hybrid-75", "hybrid-90"].map((c) => ({ name: c, label: configLabel(session.configs[c], c).split(",")[0], color: backendInfo("hybrid").color })),
    { name: "metal", label: "100 % GPU (Metal only)", color: metalColor },
    { name: "hybrid-neon-50", label: "50 % GPU, NEON CPU", color: backendInfo("hybrid").color },
    { name: "hybrid-policy", label: "fixed policy (held-out)", color: backendInfo("hybrid").color },
  ].filter((a) => rows.has(a.name));
  // one chart per repeat check: they were taken at different times under different power conditions
  const checks = data.repeats.map((rep) => {
    const names = [...new Set(rep.rows.map((r) => r.workload))];
    const w = names.includes(workload) ? workload : names.includes("night_all") ? "night_all" : names[0];
    const groups = [...new Set(rep.rows.filter((r) => r.workload === w).map((r) => r.config))].map((c) => ({
      key: c, label: `${w} · ${c}`, values: rep.rows.filter((r) => r.workload === w && r.config === c).map((r) => r.median_ms),
      color: backendInfo(c.startsWith("omp") ? "omp" : c.startsWith("hybrid") ? "hybrid" : "metal").color,
    }));
    return { rep, workload: w, groups };
  });
  return (
    <>
      <section className="pg-card">
        <h3>Metal execution path · {workload}</h3>
        <p className="pg-small">Medians for one call. <b>Total end-to-end: {fmtTime(metal.median_us)}</b> {MEASURED}. Each stage figure is that stage's own median, so stages need not add up to the total.</p>
        <Pipeline row={metal} />
        <HBars title="Where the time goes" note="Median per stage (not stacked: see above). The GPU does not report separate times for its two shaders."
          axis="milliseconds" format={(v) => fmtMs(v)} extraHead="how obtained"
          bars={stages.map(([label, value, how]) => ({ key: label, label, value: value ?? null, color: label === "CPU fallback" ? backendInfo("seq").color : metalColor, detail: how }))} />
        <div className="pg-callout">
          <b>Why double-float?</b> Metal shaders have no 64-bit float, and plain 32-bit cannot meet the tolerances. Each number is carried as a high and a low 32-bit float (about 14 significant digits). This requires Metal's <i>safe</i> math mode: fast math reorders the arithmetic and breaks it.
          The fallback's trigger relies on a GPU error bound that was <b>measured, not proven</b>.
        </div>
      </section>

      <section className="pg-card">
        <h3>How much goes back to the CPU</h3>
        <HBars title="CPU fallback as a share of the whole Metal call" note={<>Fallback median ÷ end-to-end median. {DERIVED}</>} axis="percent of end-to-end time" format={(v) => `${v.toFixed(0)} %`}
          bars={gpuWorkloads.map((w) => {
            const r = rowsFor(session, w).get("metal")!;
            return { key: w, label: w, color: backendInfo("seq").color, value: r.fallback_ms == null ? null : (100 * r.fallback_ms) / (r.median_us / 1000), detail: `${fmtInt(r.fallback_pairs ?? 0)} of ${fmtInt(r.distances)} pairs recomputed` };
          })} />
        {cold.length > 0 && (
          <>
            <h4>First call in a new process (cold start) · {workload}</h4>
            <table className="pg-table"><thead><tr><th>setting</th><th>one-time GPU set-up</th><th>first call</th><th>later calls (end-to-end median)</th><th>processes</th></tr></thead>
              <tbody>{cold.map((c) => <tr key={c.config}><td>{c.config}</td><td>{c.config === "metal" ? fmtMs(c.setup_ms) : "none"}</td><td>{fmtMs(c.first_call_ms)}</td><td>{fmtTime(rows.get(c.config)?.median_us)}</td><td>{c.processes}</td></tr>)}</tbody></table>
            <p className="pg-small">Cold figures are medians over processes {DERIVED}. macOS may cache compiled shaders; a first-ever compilation was not measured.</p>
          </>
        )}
      </section>

      <section className="pg-card">
        <h3>Hybrid CPU + GPU · {workload}</h3>
        <p className="pg-callout pg-callout-warn"><b>Hybrid has not demonstrated a consistent performance advantage.</b> Across all GPU sessions{edge && <>, a hybrid median beat both the best CPU-only and the GPU-only median in {edge.wins} of {edge.cases} workload × split measurements, by at most {fmtX(edge.margin)} {DERIVED}</>}.{variation !== null && <> Identical settings have differed by up to {fmtX(variation)} between runs.</>} The best ratio changed with the workload.</p>
        <HBars title="Allocation comparison" note={<>End-to-end median by share of candidates sent to the GPU. {MEASURED}</>} axis="milliseconds per call" format={(v) => fmtMs(v)}
          bars={allocation.map((a) => {
            const r = rows.get(a.name)!;
            return { key: a.name, label: a.label, sub: a.name === cpuRow.config ? configLabel(session.configs[a.name], a.name) : undefined, color: a.color, value: r.median_us / 1000, lo: r.round_median_min_us / 1000, hi: r.round_median_max_us / 1000, p95: r.p95_us / 1000, detail: `${r.samples} calls` };
          })} />
        {chosen && (
          <>
            <label className="pg-inline">Inspect split
              <select aria-label="hybrid split" value={chosen.config} onChange={(e) => setSplit(e.target.value)}>{hybrids.map((c) => <option key={c} value={c}>{configLabel(session.configs[c], c)}</option>)}</select></label>
            {chosen.gpu_candidates != null && chosen.cpu_candidates != null && (
              <div className="pg-share" role="img" aria-label={`CPU ${chosen.cpu_candidates} candidates, GPU ${chosen.gpu_candidates} candidates`}>
                {chosen.cpu_candidates > 0 && <span style={{ flexGrow: chosen.cpu_candidates, background: backendInfo("omp").color }} />}
                {chosen.gpu_candidates > 0 && <span style={{ flexGrow: chosen.gpu_candidates, background: metalColor }} />}
              </div>
            )}
            <dl className="pg-dl">
              <dt>Candidate share (CPU / GPU)</dt><dd><i className="pg-key" style={{ background: backendInfo("omp").color }} />CPU {chosen.cpu_candidates ?? "–"} · <i className="pg-key" style={{ background: metalColor }} />GPU {chosen.gpu_candidates ?? "–"}{(chosen.cpu_candidates ?? 0) + (chosen.gpu_candidates ?? 0) === 1 ? " (one candidate cannot be split)" : ""}</dd>
              <dt>CPU backend</dt><dd>{session.configs[chosen.config].cpu_backend === "omp" ? `OpenMP, ${session.configs[chosen.config].threads} threads, ${session.configs[chosen.config].schedule}` : session.configs[chosen.config].cpu_backend?.toUpperCase()}</dd>
              <dt>Total (end-to-end median)</dt><dd>{fmtTime(chosen.median_us)}</dd>
              <dt>CPU part / waited for GPU afterwards</dt><dd>{fmtMs(chosen.cpu_ms)} / {fmtMs(chosen.wait_ms)} (GPU execution {fmtMs(chosen.gpu_ms)})</dd>
              <dt>Splitting / joining</dt><dd>{fmtMs(chosen.split_ms)} / {fmtMs(chosen.merge_ms)}</dd>
              <dt>Against CPU only / GPU only {DERIVED}</dt><dd>{fmtX(cpuRow.median_us / chosen.median_us)} vs {configLabel(session.configs[cpuRow.config], cpuRow.config)} · {fmtX(metal.median_us / chosen.median_us)} vs Metal only (above 1× = hybrid faster)</dd>
            </dl>
          </>
        )}
        <h4>The one fixed hybrid policy, tested on held-out scenes (every GPU session)</h4>
        <p className="pg-small">Rule fixed before timing: a GPU size threshold and one CPU/GPU share chosen from day-scene and synthetic tuning data only, then measured on other scenes. Ratios are against the best CPU backend for each held-out workload above the threshold. {DERIVED}</p>
        <div className="pg-scroll"><table className="pg-table" aria-label="hybrid policy">
          <thead><tr><th>session</th><th>threshold (distances)</th><th>chosen split</th><th>policy: geometric mean / wins / worst</th><th>Metal only: geometric mean / wins / worst</th></tr></thead>
          <tbody>{data.sessions.filter((s) => s.policy).map((s) => {
            const p = heldOutSummary(s, "hybrid-policy"), m = heldOutSummary(s, "metal");
            const show = (x: ReturnType<typeof heldOutSummary>) => (x ? `${fmtX(x.geometricMean)} / ${x.wins} of ${x.ratios.length} / ${fmtX(x.worst)}` : "–");
            return <tr key={s.id}><td>{sessionLabel(s)}</td><td>{s.policy!.threshold === null ? "never use GPU" : fmtInt(s.policy!.threshold)}</td><td>{s.policy!.fraction === 1 ? "100 % GPU (pure Metal)" : `${s.policy!.fraction * 100} % GPU`}</td><td>{show(p)}</td><td>{show(m)}</td></tr>;
          })}</tbody>
        </table></div>
      </section>

      <section className="pg-card">
        <h3>How repeatable are these timings?</h3>
        {checks.length ? (
          <>
            <p className="pg-small">One chart per saved check; each has its own axis. The workload shown is {workload} if that check included it, otherwise night_all.</p>
            {checks.map(({ rep, workload: w, groups }) => (
              <DotStrip key={rep.source} title={`Identical settings, separate processes · ${w} · ${rep.conditions.started}`}
                note={<>{rep.conditions.power_source}; Low Power Mode {rep.conditions.low_power_mode === "1" ? "ON" : rep.conditions.low_power_mode === "0" ? "off" : "unknown"}; load before {rep.conditions.load_before?.[0]?.toFixed(1) ?? "unknown"}{rep.conditions.provisional ? "; provisional" : ""}. {MEASURED}</>}
                groups={groups} format={(v) => fmtMs(v)} axis="median milliseconds per process" />
            ))}
            <p className="pg-callout pg-callout-warn">Identical settings differ by large factors here. Treat smaller gaps between backends as unestablished. The cause was not identified.</p>
          </>
        ) : <p className="pg-empty">No repeat check in the exported data (python -m bench.pagp_gpu --repeat-check).</p>}
      </section>
      <p className="pg-small">Check the GPU maths on the <button className="pg-link" onClick={() => sel.goTab("correctness")}>Correctness</button> tab (error without the fallback reaches {data.gpu_edges ? sci(Math.max(...data.gpu_edges.rows.filter((r) => r.fallback === "off").map((r) => r.max_diff_seq_de00))) : "–"} ΔE00).</p>
    </>
  );
}
