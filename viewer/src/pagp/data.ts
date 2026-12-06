// Data layer of the PAGP dashboard: types for /pagp/data.json (written by `python -m bench.pagp_report export`)
// and pure selectors. Nothing here measures or invents a number: values are either read from the file ("measured", or
// derived by the benchmark scripts) or computed here from two measured values and shown as derived.

export type BackendId = "seq" | "neon" | "omp" | "metal" | "hybrid";

export interface BackendInfo { id: BackendId; label: string; color: string; short: string; how: string }
/** Colour follows the backend everywhere. Sequential is the neutral baseline; the other four passed the CVD validator. */
export const BACKENDS: BackendInfo[] = [
  { id: "seq", label: "Sequential C++", color: "#8a8794", short: "The reference: one core, one value at a time.", how: "Defines the correct answer. Every other backend is checked against it." },
  { id: "neon", label: "ARM NEON", color: "#f47230", short: "SIMD: two double-precision values per instruction on one core.", how: "Arithmetic, branches and square roots are vectorised; cbrt, hypot, atan2, sin, cos, exp and pow stay scalar library calls." },
  { id: "omp", label: "OpenMP (SMP)", color: "#257de0", short: "Multicore SMP: the loops are split across CPU threads.", how: "Two parallel loops (colours, then pairs). Each iteration writes only its own output slot." },
  { id: "metal", label: "Metal GPU", color: "#00b894", short: "GPU compute: one GPU thread per colour, then per pair.", how: "Double-float arithmetic (two 32-bit floats per number). Numerically sensitive pairs are recomputed on the CPU in double." },
  { id: "hybrid", label: "Hybrid CPU + GPU", color: "#6a4ce2", short: "Candidates are split between the CPU and the GPU, which run at the same time.", how: "The CPU part uses an unchanged CPU backend; the two result slices are joined in order." },
];
export const backendInfo = (id: BackendId) => BACKENDS.find((b) => b.id === id)!;

export interface Config {
  name: string; backend: BackendId; threads: number | null; schedule: string | null; gpu_fraction: number | null;
  cpu_backend: string | null; min_gpu_distances: number | null; note: string | null; options?: string[];
}
export interface Row {
  workload: string; config: string; threads_used: number; samples: number; median_us: number; p95_us: number;
  round_median_min_us: number; round_median_max_us: number; speedup: number; efficiency: number | null;
  B: number; M: number; P: number; distances: number; set?: string;
  alloc_ms?: number | null; upload_ms?: number | null; encode_ms?: number | null; gpu_ms?: number | null;
  wait_ms?: number | null; inflight_ms?: number | null; readback_ms?: number | null; fallback_ms?: number | null;
  fallback_pairs?: number | null; bytes_up?: number | null; bytes_down?: number | null; cpu_candidates?: number | null;
  gpu_candidates?: number | null; split_ms?: number | null; cpu_ms?: number | null; merge_ms?: number | null;
  launch_sync_ms?: number | null; max_abs_de00_vs_seq?: number | null;
}
export interface Conditions {
  started: string | null; finished: string | null; low_power_mode: string; power_source: string;
  battery_percent: number | null; load_before: number[] | null; thermal: string | null;
  provisional: boolean; provisional_reasons: string[];
}
export interface Hardware {
  chip: string | null; model: string | null; performance_cores: string | null; efficiency_cores: string | null;
  memory_gb: number | null; macos: string | null; compiler: string | null;
}
export interface Policy {
  threshold: number | null; fraction: number; chosen?: string; geometric_mean_speedup?: Record<string, number>;
}
export interface Session {
  id: string; source: string; kind: "cpu" | "gpu"; quick: boolean; rounds: number; hardware: Hardware;
  conditions: Conditions; policy: Policy | null; configs: Record<string, Config>; rows: Row[];
  cold: { workload: string; config: string; processes: number; setup_ms: number; first_call_ms: number }[];
}
export interface Workload {
  name: string; file: string; family: string; captured: boolean; description: string; B: number; E: number; M: number;
  P: number; distances: number; adaptation: boolean; white_xyz: number[] | null; observer_models: Record<string, number>;
}
export interface VerifyRow {
  config: string; kind: string; case: string; source: string; distances: number; failures: number;
  max_err_general: number; max_err_near_neutral: number; max_err_lab: number; max_diff_seq_de00: number;
  max_diff_seq_lab: number; bit_identical: boolean; fallback_pairs: number; slices_in_place: boolean | null;
}
export interface EdgeRow {
  case: string; fallback: string; distances: number; sent_to_cpu: number; max_diff_seq_de00: number;
  outside_tolerance_vs_seq: number; outside_tolerance_vs_python: number;
}
interface RunMeta { source: string; time: string; build: string; passed: boolean; runs: number }
export interface TestSuite { name: string; passed: number; failed: number; skipped: number; expected_failures: number; exit_code: number }
export interface Repeat { source: string; conditions: Conditions; rows: { workload: string; config: string; process: number; median_ms: number }[] }
export interface PagpData {
  schema: number; generated: string;
  tolerances: { de00: number; de00_near_neutral: number; near_neutral_chroma: number; lab: number; constants: number; sharma: number };
  sessions: Session[]; duplicates: { source: string; same_as: string }[]; excluded: { source: string; reason: string }[];
  repeats: Repeat[]; workloads: Record<string, Workload>;
  verification: (RunMeta & { rows: VerifyRow[] }) | null;
  verification_checked: (RunMeta & { rows: VerifyRow[] }) | null;
  gpu_edges: (RunMeta & { rows: EdgeRow[] }) | null;
  tests: { source: string; time: string; suites: TestSuite[] } | null;
}

export const SCHEMA = 1;
export const DATA_URL = "/pagp/data.json";

export function validate(raw: unknown): PagpData {
  const d = raw as PagpData;
  if (!d || typeof d !== "object" || d.schema !== SCHEMA) throw new Error("unrecognised data file (schema mismatch): re-export it");
  for (const k of ["sessions", "repeats", "duplicates", "excluded"] as const) if (!Array.isArray(d[k])) throw new Error(`data file has no ${k} list`);
  if (!d.tolerances || !d.workloads) throw new Error("data file is incomplete: re-export it");
  return d;
}

export async function loadData(): Promise<PagpData> {
  const r = await fetch(DATA_URL, { cache: "no-store" });
  if (!r.ok) throw new Error(`GET ${DATA_URL}: ${r.status}`);
  const text = await r.text();
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error("no data file yet (the server returned a page instead)"); }
  return validate(raw);
}

// ---------------------------------------------------------------- selectors

export const latestSession = (d: PagpData, kind: "cpu" | "gpu") => [...d.sessions].reverse().find((s) => s.kind === kind) ?? null;

export function sessionLabel(s: Session): string {
  const what = s.kind === "cpu" ? "CPU backends (stage 2)" : "All five backends (stage 3)";
  return `${what} · ${s.conditions.started ?? s.id}`;
}

/** Workload names of a session in file order, without the pair-free "perception only" probes. */
export const sessionWorkloads = (s: Session) =>
  [...new Set(s.rows.map((r) => r.workload))].filter((w) => !w.endsWith("_perception"));

export function rowsFor(s: Session, workload: string): Map<string, Row> {
  return new Map(s.rows.filter((r) => r.workload === workload).map((r) => [r.config, r]));
}

/** Fixed default configuration per backend (chosen for the interface, not per workload after seeing times). */
export function defaultConfig(s: Session, backend: BackendId): string {
  return { seq: "seq", neon: "neon", omp: s.kind === "gpu" ? "omp10-guided" : "omp10-static", metal: "metal", hybrid: "hybrid-50" }[backend];
}

/** Configurations of a backend measured for a workload, in file order. Build variants of sequential are left out. */
export function configsFor(s: Session, workload: string, backend: BackendId): string[] {
  const rows = rowsFor(s, workload);
  return [...rows.keys()].filter((c) => s.configs[c]?.backend === backend && c !== "seq-novec");
}

/** The measured configuration with the lowest median: picked AFTER seeing results, so it favours the backend. */
export function fastestConfig(s: Session, workload: string, backend: BackendId): string | null {
  const rows = rowsFor(s, workload);
  return configsFor(s, workload, backend).reduce<string | null>(
    (best, c) => (best === null || rows.get(c)!.median_us < rows.get(best)!.median_us ? c : best), null);
}

export type Pick = "fixed" | "fastest";
export function backendRow(s: Session, workload: string, backend: BackendId, pick: Pick, chosen?: string): Row | null {
  const rows = rowsFor(s, workload);
  const name = chosen && rows.has(chosen) && s.configs[chosen]?.backend === backend ? chosen
    : pick === "fastest" ? fastestConfig(s, workload, backend) : defaultConfig(s, backend);
  return (name && rows.get(name)) || null;
}

export function configLabel(c: Config | undefined, name: string): string {
  if (!c) return name;
  if (c.backend === "omp") return `${c.threads} threads, ${c.schedule}${c.note ? " (forced parallel)" : ""}`;
  if (c.backend === "hybrid") {
    const cpu = c.cpu_backend === "omp" ? `OpenMP ${c.threads}` : c.cpu_backend?.toUpperCase();
    const policy = name === "hybrid-policy" ? "held-out policy: " : "";
    return `${policy}${Math.round((c.gpu_fraction ?? 0) * 100)} % GPU, CPU: ${cpu}`;
  }
  if (c.backend === "neon") return "1 thread";
  if (c.backend === "metal") return "all candidates on the GPU";
  return "1 thread";
}

/** Largest max/min of process medians among identical settings in the repeat checks (derived). null = never checked. */
export function variationFactor(d: PagpData): number | null {
  let worst: number | null = null;
  for (const rep of d.repeats) {
    const groups = new Map<string, number[]>();
    for (const r of rep.rows) {
      const k = `${r.workload}|${r.config}`;
      groups.set(k, [...(groups.get(k) ?? []), r.median_ms]);
    }
    for (const v of groups.values()) worst = Math.max(worst ?? 1, Math.max(...v) / Math.min(...v));
  }
  return worst;
}

export interface Comparison { ratio: number; established: boolean; text: string }
/** Sequential median / backend median, and whether the gap exceeds the observed run-to-run variation. */
export function compareToSequential(row: Row, seq: Row, variation: number | null): Comparison {
  const ratio = seq.median_us / row.median_us;
  const size = Math.max(ratio, 1 / ratio);
  const word = ratio >= 1 ? "faster" : "slower";
  if (row.config === seq.config) return { ratio: 1, established: true, text: "This is the baseline." };
  if (variation === null) return { ratio, established: false, text: `Median ${size.toFixed(2)}× ${word}. Run-to-run variation was not checked.` };
  if (size < variation) {
    return { ratio, established: false, text: `Median ${size.toFixed(2)}× ${word}. That is smaller than the largest run-to-run variation in the repeat check (${variation.toFixed(1)}× for identical settings; the check did not repeat every setting), so it is treated as not an established difference.` };
  }
  return { ratio, established: true, text: `Median ${size.toFixed(2)}× ${word}: larger than the largest run-to-run variation in the repeat check (${variation.toFixed(1)}× for identical settings).` };
}

export function correctnessText(s: Session, row: Row): { kind: "reference" | "identical" | "tolerance"; text: string } {
  const backend = s.configs[row.config]?.backend;
  if (backend === "seq") return { kind: "reference", text: "Reference; matched Python within tolerance" };
  if (backend === "neon" || backend === "omp") return { kind: "identical", text: "Bit-identical to sequential" };
  const err = row.max_abs_de00_vs_seq;
  return { kind: "tolerance", text: `Within tolerance; max |ΔE00 − seq| ${err == null ? "not recorded" : sci(err)}` };
}

/** Held-out workloads at or above the policy threshold: best CPU time / path time (>1 = path faster). Derived. */
export function heldOutSummary(s: Session, config: "hybrid-policy" | "metal") {
  if (!s.policy || s.policy.threshold === null) return null;
  const ratios: { workload: string; ratio: number }[] = [];
  for (const w of sessionWorkloads(s)) {
    const rows = rowsFor(s, w), mine = rows.get(config);
    if (!mine || mine.set !== "held_out" || mine.distances < s.policy.threshold) continue;
    const cpu = Math.min(...(["seq", "neon", "omp"] as BackendId[]).flatMap((b) => configsFor(s, w, b)).map((c) => rows.get(c)!.median_us));
    ratios.push({ workload: w, ratio: cpu / mine.median_us });
  }
  if (!ratios.length) return null;
  return {
    ratios, geometricMean: Math.exp(ratios.reduce((a, r) => a + Math.log(r.ratio), 0) / ratios.length),
    wins: ratios.filter((r) => r.ratio > 1).length, worst: Math.min(...ratios.map((r) => r.ratio)),
  };
}

/** Largest margin by which any hybrid median beat BOTH the best CPU-only and the GPU-only median (derived). */
export function bestHybridMargin(d: PagpData): { margin: number; wins: number; cases: number } | null {
  let margin = 1, wins = 0, cases = 0;
  for (const s of d.sessions.filter((x) => x.kind === "gpu")) {
    for (const w of sessionWorkloads(s)) {
      const rows = rowsFor(s, w), metal = rows.get("metal");
      if (!metal) continue;
      const cpu = Math.min(...(["seq", "neon", "omp"] as BackendId[]).flatMap((b) => configsFor(s, w, b)).map((c) => rows.get(c)!.median_us));
      for (const c of configsFor(s, w, "hybrid")) {
        const r = Math.min(cpu, metal.median_us) / rows.get(c)!.median_us;
        cases++;
        if (r > 1) { wins++; margin = Math.max(margin, r); }
      }
    }
  }
  return cases ? { margin, wins, cases } : null;
}

export const FAMILIES: [string, string][] = [["tiny", "Tiny"], ["day", "Day"], ["night", "Night"], ["fog", "Fog"], ["synthetic", "Synthetic"]];

// ---------------------------------------------------------------- formatting

export function fmtTime(us: number | null | undefined): string {
  if (us === null || us === undefined) return "not measured";
  if (us < 100) return `${us.toFixed(1)} µs`;
  const ms = us / 1000;
  return `${ms < 1 ? ms.toFixed(3) : ms < 10 ? ms.toFixed(2) : ms.toFixed(1)} ms`;
}
export const fmtMs = (ms: number | null | undefined) => (ms === null || ms === undefined ? "not measured" : fmtTime(ms * 1000));
export const fmtX = (v: number | null | undefined) => (v === null || v === undefined ? "–" : `${v < 0.1 ? v.toFixed(3) : v.toFixed(2)}×`);
export const fmtInt = (v: number) => v.toLocaleString("en-GB");
export const share = (part: number, whole: number) => {
  const p = (100 * part) / whole;
  return p > 0 && p < 0.1 ? "< 0.1 %" : `${p.toFixed(1)} %`;
};
export const sci = (v: number) => (v === 0 ? "0" : v.toExponential(1));
