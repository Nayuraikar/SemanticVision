// Saved verification, edge-case and test-suite results. Counts and errors come from the files; nothing is assumed.
import { useSelection } from "./context";
import { fmtInt, share, sci, type VerifyRow } from "./data";

export interface ConfigSummary {
  config: string; kind: string; runs: number; identical: number; failedRuns: number; general: number; near: number; lab: number;
  vsSeq: number; placed: number | null;
}

/** One line per configuration, over all workloads (derived from the saved per-run rows). */
export function summariseVerification(rows: VerifyRow[]): ConfigSummary[] {
  const names = [...new Set(rows.map((r) => r.config))];
  return names.map((config) => {
    const mine = rows.filter((r) => r.config === config);
    const max = (f: (r: VerifyRow) => number) => Math.max(...mine.map(f));
    return {
      config, kind: mine[0].kind, runs: mine.length, identical: mine.filter((r) => r.bit_identical).length,
      failedRuns: mine.filter((r) => r.failures > 0).length, general: max((r) => r.max_err_general),
      near: max((r) => r.max_err_near_neutral), lab: max((r) => r.max_err_lab), vsSeq: max((r) => r.max_diff_seq_de00),
      placed: config.startsWith("hybrid") ? mine.filter((r) => r.slices_in_place === true).length : null,
    };
  });
}

function Table({ title, rows, gpu }: { title: string; rows: ConfigSummary[]; gpu: boolean }) {
  return (
    <>
      <h4>{title}</h4>
      <div className="pg-scroll"><table className="pg-table" aria-label={title}>
        <thead><tr><th>configuration</th><th>runs</th><th>runs outside criteria</th><th>bit-identical to sequential</th><th>max |ΔE00 − sequential|</th><th>max error vs Python (normal / near-grey / Lab)</th>{gpu && <th>hybrid slices in place</th>}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.config} data-failed={r.failedRuns > 0}><td>{r.config}</td><td>{r.runs}</td><td>{r.failedRuns}</td><td>{r.identical} of {r.runs}</td><td>{sci(r.vsSeq)}</td><td>{sci(r.general)} / {sci(r.near)} / {sci(r.lab)}</td>{gpu && <td>{r.placed === null ? "n/a" : `${r.placed} of ${r.runs}`}</td>}</tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

export function Correctness() {
  const { data } = useSelection();
  const v = data.verification, t = data.tolerances;
  const summary = v ? summariseVerification(v.rows) : [];
  const failed = v ? v.rows.filter((r) => r.failures > 0).length : 0;
  const metalRows = v?.rows.filter((r) => r.config === "metal") ?? [];
  return (
    <>
      <section className="pg-card">
        <h3>Two different standards of “correct”</h3>
        <div className="pg-two">
          <div className="pg-standard"><h4>CPU backends: bit-identical</h4><p>NEON and OpenMP must reproduce the sequential C++ output <b>byte for byte</b>. They perform the same IEEE double operations on the same operands.</p></div>
          <div className="pg-standard"><h4>Metal and hybrid: numerically equivalent</h4><p>The GPU computes in double-float, so outputs differ in the last digits. They must stay within the <b>same fixed tolerances</b> against both sequential C++ and Python. A hybrid's CPU slice must additionally be bit-identical, and its GPU slice must equal pure Metal.</p></div>
        </div>
        <h4>Tolerances (native/tolerances.py, written before the kernel and never changed)</h4>
        <table className="pg-table" aria-label="tolerances"><thead><tr><th>quantity</th><th>limit</th></tr></thead><tbody>
          <tr><td>ΔE00, normal colours</td><td>{sci(t.de00)}</td></tr>
          <tr><td>ΔE00, near-grey pairs (chroma below {sci(t.near_neutral_chroma)})</td><td>{sci(t.de00_near_neutral)}</td></tr>
          <tr><td>Lab, per component</td><td>{sci(t.lab)}</td></tr>
          <tr><td>Embedded colour constants</td><td>{sci(t.constants)}</td></tr>
          <tr><td>Published CIEDE2000 test values (4 decimals)</td><td>{sci(t.sharma)}</td></tr>
        </tbody></table>
      </section>

      <section className="pg-card">
        <h3>Saved verification run</h3>
        {v ? (
          <>
            <p className="pg-callout" data-testid="verify-summary">{fmtInt(v.rows.length - failed)} of {fmtInt(v.rows.length)} runs met their criteria; {failed} did not. {v.build} build, {v.time}. {new Set(v.rows.map((r) => r.case)).size} workloads × {summary.length} configurations.</p>
            <Table title="CPU configurations (criterion: bit-identical)" rows={summary.filter((r) => r.kind === "cpu")} gpu={false} />
            {summary.some((r) => r.kind === "gpu") && <Table title="Metal and hybrid configurations (criterion: within tolerance)" rows={summary.filter((r) => r.kind === "gpu")} gpu />}
            {metalRows.length > 0 && (
              <details className="pg-details"><summary>Pairs recomputed on the CPU, per verification workload</summary>
                <table className="pg-table"><thead><tr><th>workload</th><th>distances</th><th>recomputed on the CPU</th><th>share (derived)</th></tr></thead>
                  <tbody>{metalRows.map((r) => <tr key={r.case}><td>{r.case}</td><td>{fmtInt(r.distances)}</td><td>{fmtInt(r.fallback_pairs)}</td><td>{share(r.fallback_pairs, r.distances)}</td></tr>)}</tbody></table>
              </details>
            )}
            <p className="pg-small">Checked build (undefined-behaviour sanitiser and library bounds checks): {data.verification_checked ? `${data.verification_checked.rows.filter((r) => !r.failures).length} of ${data.verification_checked.rows.length} runs met their criteria, ${data.verification_checked.time}.` : "no saved run in this export."} Source: <code>{v.source}</code></p>
          </>
        ) : <p className="pg-empty">No saved verification run. Run: python -m native.verify, then export again.</p>}
      </section>

      <section className="pg-card">
        <h3>GPU edge cases: with and without the CPU fallback</h3>
        {data.gpu_edges ? (
          <>
            <p className="pg-small">Exact and near 180° and 0°/360° hue boundaries, plus seeded ill-conditioned stress sets. “off” is a diagnostic that shows what the fallback protects against; it is not a supported mode. {data.gpu_edges.time}.</p>
            <div className="pg-scroll"><table className="pg-table" aria-label="gpu edge cases">
              <thead><tr><th>case</th><th>fallback</th><th>distances</th><th>sent to CPU</th><th>max |ΔE00 − sequential|</th><th>values outside tolerance (vs sequential)</th></tr></thead>
              <tbody>{data.gpu_edges.rows.map((r, i) => <tr key={i} data-failed={r.fallback === "on" && r.outside_tolerance_vs_seq > 0}><td>{r.case}</td><td>{r.fallback}</td><td>{fmtInt(r.distances)}</td><td>{fmtInt(r.sent_to_cpu)}</td><td>{sci(r.max_diff_seq_de00)}</td><td>{fmtInt(r.outside_tolerance_vs_seq)}</td></tr>)}</tbody>
            </table></div>
            <p className="pg-small">The first version of the fallback rule missed 2 values on one edge workload; it was replaced by a rule based on how errors are amplified, then checked on these stress sets. Tolerances did not change (see native/README.md).</p>
          </>
        ) : <p className="pg-empty">No saved edge-case run. Run: python -m native.verify --gpu-edges, then export again.</p>}
      </section>

      <section className="pg-card">
        <h3>Test suites</h3>
        {data.tests ? (
          <>
            <table className="pg-table" aria-label="test results"><thead><tr><th>suite</th><th>passed</th><th>failed</th><th>skipped</th><th>expected failures</th></tr></thead>
              <tbody>{data.tests.suites.map((s) => <tr key={s.name} data-failed={s.failed > 0}><td>{s.name}</td><td>{s.passed}</td><td>{s.failed}</td><td>{s.skipped}</td><td>{s.expected_failures}</td></tr>)}</tbody></table>
            <p className="pg-small">Recorded {data.tests.time} (<code>{data.tests.source}</code>). An expected failure is a documented known mismatch outside PAGP (the renderer draws no shadows).</p>
          </>
        ) : <p className="pg-empty">No saved test results. Run: python -m bench.pagp_report tests, then export again.</p>}
        <h4>What the PAGP tests cover</h4>
        <ul>
          <li>Black, white, exact and near greys, dark and out-of-range colours, the Lab curve's transition point.</li>
          <li>Published CIEDE2000 values, hue wrapping, hues exactly and nearly 180° apart, the blue rotation term.</li>
          <li>Empty, tiny and odd-sized inputs; output ordering; many CPU/GPU split ratios with every result in its own place.</li>
          <li>Refusal of NaN, infinite, out-of-range and damaged inputs; identical output on repeated runs.</li>
          <li>Accuracy of each GPU math function; Metal API and shader validation on edge inputs.</li>
        </ul>
      </section>

      <section className="pg-card">
        <h3>Known limitations</h3>
        <ul>
          <li><b>No race detector:</b> ThreadSanitizer and AddressSanitizer do not work with this toolchain. Race safety rests on the partitioning design, compiler-enforced data sharing and repeated bit-level comparisons, which cannot prove absence of races.</li>
          <li><b>GPU fallback bound:</b> it assumes a GPU Lab error bound that was measured, with little headroom, not proven.</li>
          <li><b>One machine, one OS version, one compiler.</b></li>
          <li><b>Colour-model scope:</b> matching Python proves the implementations agree, not that the colour model matches what a screen shows.</li>
          <li><b>Captured workloads:</b> scenes are recorded from the app; candidate colours were regenerated, so batch mixes are not live traffic.</li>
        </ul>
      </section>
    </>
  );
}
