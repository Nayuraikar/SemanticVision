// Overview and architecture: what is being parallelised, and how the pieces fit. Text, plus a few measured values.
import { useSelection } from "./context";
import { BACKENDS, backendRow, configLabel, fmtInt, fmtTime, fmtX, rowsFor, sessionLabel, type BackendId } from "./data";

export function Overview() {
  const sel = useSelection();
  const { data, session, workload } = sel;
  const seq = rowsFor(session, workload).get("seq")!;
  const info = data.workloads[workload];
  return (
    <>
      <section className="pg-card pg-intro">
        <h3>What this study does</h3>
        <p>SemanticVision's colour correction repeatedly asks one question: <i>for each candidate palette, as each observer would see it, how different are these pairs of colours?</i> That single calculation (the <b>kernel</b>) is what PAGP parallelises, five ways, and measures.</p>
        <ol className="pg-kernel" aria-label="the kernel">
          {["Candidate colour (linear RGB)", "White-point adjustment", "Observer colour-vision simulation", "Convert to CIELAB", "CIEDE2000 distance for each pair"].map((s) => <li key={s}>{s}</li>)}
        </ol>
        <p><b>Why parallel execution:</b> the work grows as candidates × observers × pairs, and every distance is independent of the others.
          {info && <> The selected workload, <b>{workload}</b>, is {fmtInt(info.B)} × {info.M} × {fmtInt(info.P)} = <b>{fmtInt(info.distances)}</b> distances; one sequential call took <b>{fmtTime(seq.median_us)}</b> in the selected session.</>}</p>
        <p className="pg-callout"><b>Standalone benchmark module.</b> Nothing here is connected to the live colour-correction solver, so these speedups are speedups of the kernel, not of the application.</p>
      </section>

      <section className="pg-card">
        <h3>Five execution backends</h3>
        <div className="pg-backends">
          {BACKENDS.map((b) => {
            const row = backendRow(session, workload, b.id, "fixed");
            return (
              <article key={b.id} style={{ borderTopColor: b.color }}>
                <h4>{b.label}</h4><p>{b.short}</p><p className="pg-small">{b.how}</p>
                <p className="pg-metric">{row ? <><b>{fmtTime(row.median_us)}</b> <span>{b.id === "seq" ? "baseline" : `${fmtX(row.speedup)} vs sequential`}</span><small>{workload} · {configLabel(session.configs[row.config], row.config)}</small></> : <span>not measured in this session</span>}</p>
                <button className="pg-link" onClick={() => { sel.setBackend(b.id as BackendId); sel.goTab("compare"); }}>Compare →</button>
              </article>
            );
          })}
        </div>
        <p className="pg-small">Values: {sessionLabel(session)}. Medians are measured; “× vs sequential” is derived.</p>
      </section>

      <section className="pg-card">
        <h3>Three kinds of parallelism</h3>
        <div className="pg-three">
          <div><h4>SIMD (NEON)</h4><div className="pg-lanes" aria-hidden="true"><span /><span /></div><p>One core, one instruction, <b>two doubles</b>. Helps only the instructions that exist in vector form.</p></div>
          <div><h4>Multicore (OpenMP)</h4><div className="pg-cores" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} data-eff={i >= 4} />)}</div><p>Independent loop iterations on up to <b>10 threads</b> (this Mac: 4 performance + 6 efficiency cores).</p></div>
          <div><h4>GPU (Metal)</h4><div className="pg-gpu" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <span key={i} />)}</div><p><b>One GPU thread per distance.</b> Large launch and transfer costs per call; pays off when there is enough work.</p></div>
        </div>
        <p><b>Hybrid</b> runs a CPU backend and the GPU at the same time on different candidates. <b>NEON and OpenMP are not combined</b> in this implementation.</p>
      </section>

      <section className="pg-card">
        <h3>What the benchmark is for</h3>
        <p>To find, with correctness checked first, how much each approach speeds up the kernel at different sizes, what it costs (synchronisation, transfer, fallback), and where it stops helping. A negative result counts: if hybrid or the GPU does not help somewhere, the dashboard says so.</p>
        <h4>Demonstration in seven steps</h4>
        <ol className="pg-steps">
          <li>Pick a <b>workload</b> above (start with night_all, then toy_b6).</li>
          <li>Pick a <b>backend</b> above.</li>
          <li><button className="pg-link" onClick={() => sel.goTab("compare")}>Compare</button>: read its measured time.</li>
          <li>Read it against sequential, and whether the gap exceeds run-to-run variation.</li>
          <li><button className="pg-link" onClick={() => sel.goTab("correctness")}>Correctness</button>: inspect criteria and numerical error.</li>
          <li><button className="pg-link" onClick={() => sel.goTab("gpu")}>GPU &amp; hybrid</button>: follow the CPU → GPU → CPU path.</li>
          <li><button className="pg-link" onClick={() => sel.goTab("architecture")}>Architecture</button>: see how results reach this page.</li>
        </ol>
      </section>

      <section className="pg-card" aria-labelledby="pagp-related-work">
        <h3 id="pagp-related-work">Related IEEE Access research</h3>
        <p>These publications inform the parallel architecture and evaluation questions. Their results use different algorithms, hardware, and baselines, so they are not direct speedup comparisons for this kernel.</p>
        <ul>
          <li><a href="https://doi.org/10.1109/ACCESS.2025.3548563" target="_blank" rel="noreferrer">Black et al. (2025), Euclidean distance transforms</a>: multithreaded CPU and multi-vendor GPU implementations. The paper reports large 2D/3D EDT speedups and separate application gains. EDT is not CIEDE2000; PAGP currently targets Apple Metal rather than multi-vendor GPUs.</li>
          <li><a href="https://doi.org/10.1109/ACCESS.2024.3525025" target="_blank" rel="noreferrer">Hor et al. (2025), triangle collision detection</a>: octree/AABB culling with Unity compute shaders. The paper reports 1.01–45.62× results but notes that it does not provide an effective direct CPU-versus-GPU comparison. Its geometric pruning differs from PAGP's indexed colour-pair work.</li>
          <li><a href="https://doi.org/10.1109/ACCESS.2021.3072338" target="_blank" rel="noreferrer">D’Orto et al. (2021), Newton–Raphson power flow</a>: CPU, GPU, and staged hybrid LU/QR solver approaches. Its best hybrid places different solver stages on CPU and GPU, illustrating that heterogeneous placement is workload-dependent.</li>
        </ul>
        <p><b>Project-specific scope:</b> these three papers do not establish CIEDE2000 acceleration or CVD-aware palette correction. PAGP's demonstrated work is the standalone observer-conditioned CIEDE2000 kernel, its correctness checks, and measured size-dependent backend comparisons. The live colour-correction solver does not call it.</p>
        <p className="pg-small">Full literature review, hardware/result caveats, research-gap analysis, and the contribution matrix: <code>docs/PAGP.md</code>.</p>
      </section>
    </>
  );
}

function Box({ title, text, kind }: { title: string; text: string; kind?: string }) {
  return <div className="pg-box" data-kind={kind}><b>{title}</b><span>{text}</span></div>;
}
const Down = ({ label }: { label?: string }) => <div className="pg-down" aria-hidden="true">↓{label && <small>{label}</small>}</div>;

export function Architecture() {
  return (
    <>
      <section className="pg-card">
        <h3>From scene to chart</h3>
        <div className="pg-arch" role="img" aria-label="Architecture: workload generation feeds the Python harness, which writes workload files for the native executable; its sequential, OpenMP, NEON, Metal and hybrid backends are verified and benchmarked; results are exported to this dashboard. None of it is connected to the live solver.">
          <Box title="Workload generation" text="native/workloads.py: seeded synthetic colours, plus recorded app scenes; candidates from the unmodified solver" />
          <Down label="colours, observers, pairs" />
          <Box title="Python harness" text="native/harness.py: writes binary workload files and computes expected values with the unchanged Python colour code" />
          <Down label="workload files" />
          <div className="pg-native">
            <h4>Native executable (C++20): native/build/pagp_kernel</h4>
            <Box title="Sequential reference" text="src/kernel.cpp: defines the correct answer" kind="seq" />
            <div className="pg-fan">
              <Box title="OpenMP" text="src/kernel_omp.cpp: same functions, shared-out loops" kind="omp" />
              <Box title="NEON" text="src/kernel_neon.cpp: vector arithmetic, scalar maths calls" kind="neon" />
              <Box title="Metal" text="src/metal_backend.mm → metal/kernel.metal shaders, CPU fallback" kind="metal" />
              <Box title="Hybrid" text="src/kernel_hybrid.cpp: splits candidates between a CPU backend and Metal" kind="hybrid" />
            </div>
          </div>
          <Down label="result files" />
          <div className="pg-fan pg-fan-2">
            <Box title="Correctness" text="native/verify.py and tests: against sequential and Python" />
            <Box title="Benchmark collection" text="bench/pagp_cpu.py, bench/pagp_gpu.py: gate, then timing, into bench/results/" />
          </div>
          <Down label="saved CSV and JSON" />
          <Box title="Export" text="bench/pagp_report.py export → viewer/public/pagp/data.json (values passed through unchanged)" />
          <Down />
          <Box title="This dashboard" text="viewer route #/pagp: static, reads data.json, runs nothing" />
        </div>
      </section>
      <section className="pg-card pg-isolated">
        <h3>Not connected: the correction solver</h3>
        <p>The A/B/C simulation and the colour-correction solver in <code>core/</code> do not call any PAGP backend. The colour-correction component is frozen. Connecting a faster kernel to the time-budgeted solver could change which colours it chooses, so it is deliberately out of scope.</p>
        <p>The viewer's PAGP panel can send a <b>copy</b> of the frame on screen to a separate PAGP process (<code>bench/pagp_live.py</code>), which runs the kernel on it. Nothing flows back into the correction, and the viewer holds its correction requests meanwhile so the two never compete.</p>
      </section>
    </>
  );
}
