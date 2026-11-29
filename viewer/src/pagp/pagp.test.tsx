// @vitest-environment jsdom
// The fixture numbers below are TEST INPUTS chosen to make derived values easy to check. They are not benchmark results.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseHash } from "../appState";
import { backdropMode } from "../ui/Shell";
import { breadcrumb } from "../ui/TopBar";
import { ticks } from "./charts";
import { summariseVerification } from "./Correctness";
import { PagpDashboard, TABS } from "./Dashboard";
import {
  BACKENDS, backendRow, bestHybridMargin, compareToSequential, defaultConfig, fastestConfig, fmtTime, heldOutSummary, share, validate,
  variationFactor, type Config, type PagpData, type Row, type Session, type VerifyRow,
} from "./data";

const cfg = (name: string, backend: Config["backend"], extra: Partial<Config> = {}): Config => ({
  name, backend, threads: backend === "omp" ? 10 : null, schedule: backend === "omp" ? "guided" : null,
  gpu_fraction: null, cpu_backend: null, min_gpu_distances: null, note: null, options: [], ...extra,
});
const CONFIGS = Object.fromEntries([
  cfg("seq", "seq"), cfg("neon", "neon"), cfg("omp10-guided", "omp"), cfg("omp4-static", "omp", { threads: 4, schedule: "static" }),
  cfg("metal", "metal"), cfg("hybrid-50", "hybrid", { gpu_fraction: 0.5, cpu_backend: "omp", threads: 10 }),
  cfg("hybrid-policy", "hybrid", { gpu_fraction: 1, cpu_backend: "omp", threads: 10 }),
].map((c) => [c.name, c]));

const TIMES: Record<string, number> = { seq: 8000, neon: 6400, "omp10-guided": 2000, "omp4-static": 1600, metal: 500, "hybrid-50": 1000, "hybrid-policy": 400 };
const rowsOf = (workload: string, distances: number, scale: number): Row[] => Object.entries(TIMES).map(([config, t]) => ({
  workload, config, threads_used: config.startsWith("omp") ? CONFIGS[config].threads! : 1, samples: 45,
  median_us: t * scale, p95_us: t * scale * 1.1, round_median_min_us: t * scale * 0.9, round_median_max_us: t * scale * 1.05,
  speedup: 8000 / t, efficiency: config.startsWith("omp") ? 8000 / t / CONFIGS[config].threads! : null,
  B: 1, M: 1, P: distances, distances, set: "held_out", max_abs_de00_vs_seq: config === "metal" ? 2e-11 : 0,
  gpu_ms: config === "metal" ? 0.2 : null, upload_ms: config === "metal" ? 0.05 : null, readback_ms: config === "metal" ? 0.05 : null,
  encode_ms: config === "metal" ? 0.01 : null, wait_ms: config === "metal" ? 0.3 : null, fallback_ms: config === "metal" ? 0.1 : null,
  fallback_pairs: config === "metal" ? 10 : null, launch_sync_ms: config === "metal" ? 0.1 : null,
  cpu_candidates: config === "hybrid-50" ? 3 : null, gpu_candidates: config === "hybrid-50" ? 3 : null,
}));

const conditions = { started: "2026-01-01 10:00", finished: "2026-01-01 10:05", low_power_mode: "1", power_source: "battery", battery_percent: 40, load_before: [1, 1, 1], thermal: "none", provisional: true, provisional_reasons: ["Low Power Mode was on"] };
const hardware = { chip: "Test chip", model: "T", performance_cores: "4", efficiency_cores: "6", memory_gb: 16, macos: "0", compiler: "cc" };
const GPU: Session = {
  id: "gpu-1", source: "fixture/gpu", kind: "gpu", quick: false, rounds: 3, hardware, conditions, policy: { threshold: 100, fraction: 1 },
  configs: CONFIGS, rows: [...rowsOf("night_all", 9000, 1), ...rowsOf("toy_b6", 60, 0.001)], cold: [],
};
const CPU: Session = { ...GPU, id: "cpu-1", source: "fixture/cpu", kind: "cpu", policy: null, rows: rowsOf("night_all", 9000, 2).filter((r) => ["seq", "neon", "omp4-static"].includes(r.config)) };
const shape = (name: string, distances: number, family: string) => ({ name, file: `w/${name}.bin`, family, captured: family === "night", description: `about ${name}`, B: 1, E: 3, M: 1, P: distances, distances, adaptation: false, white_xyz: null, observer_models: { matrix: 1 } });
const vrow = (config: string, over: Partial<VerifyRow> = {}): VerifyRow => ({ config, kind: config === "metal" ? "gpu" : "cpu", case: "a", source: "synthetic", distances: 10, failures: 0, max_err_general: 1e-13, max_err_near_neutral: 0, max_err_lab: 1e-13, max_diff_seq_de00: 0, max_diff_seq_lab: 0, bit_identical: config !== "metal", fallback_pairs: 0, slices_in_place: null, ...over });

const DATA: PagpData = {
  schema: 1, generated: "now", tolerances: { de00: 1e-9, de00_near_neutral: 1e-5, near_neutral_chroma: 1e-6, lab: 1e-10, constants: 1e-15, sharma: 5e-5 },
  sessions: [CPU, GPU], duplicates: [], excluded: [],
  repeats: [{ source: "fixture/repeat", conditions, rows: [{ workload: "night_all", config: "metal", process: 1, median_ms: 1 }, { workload: "night_all", config: "metal", process: 2, median_ms: 2 }] }],
  workloads: { night_all: shape("night_all", 9000, "night"), toy_b6: shape("toy_b6", 60, "tiny") },
  verification: { source: "fixture/verify", time: "t", build: "release", passed: false, runs: 3, rows: [vrow("neon"), vrow("metal"), vrow("metal", { case: "b", failures: 2 })] },
  verification_checked: null, gpu_edges: null, tests: null,
};

const serve = (body: string, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => ({ ok, status: ok ? 200 : 404, text: async () => body })));
beforeEach(() => serve(JSON.stringify(DATA)));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); location.hash = ""; });

describe("selectors and derived values", () => {
  it("rejects files that are not the exported schema", () => {
    expect(() => validate({ schema: 2 })).toThrow(/schema/);
    expect(() => validate({ schema: 1 })).toThrow(/sessions/);
    expect(validate(DATA)).toBe(DATA);
  });
  it("uses a fixed default setting unless asked for the fastest or given a choice", () => {
    expect(defaultConfig(GPU, "omp")).toBe("omp10-guided");
    expect(fastestConfig(GPU, "night_all", "omp")).toBe("omp4-static");
    expect(backendRow(GPU, "night_all", "omp", "fixed")!.config).toBe("omp10-guided");
    expect(backendRow(GPU, "night_all", "omp", "fastest")!.config).toBe("omp4-static");
    expect(backendRow(GPU, "night_all", "omp", "fixed", "omp4-static")!.config).toBe("omp4-static");
    expect(backendRow(GPU, "night_all", "omp", "fixed", "metal")!.config).toBe("omp10-guided"); // another backend's setting is ignored
  });
  it("returns nothing, not a substitute, for an unmeasured backend", () => {
    expect(backendRow(CPU, "night_all", "metal", "fixed")).toBeNull();
    expect(backendRow(CPU, "night_all", "metal", "fastest")).toBeNull();
    expect(fmtTime(null)).toBe("not measured");
  });
  it("does not call a gap established when it is inside run-to-run variation", () => {
    expect(variationFactor(DATA)).toBe(2);
    expect(variationFactor({ ...DATA, repeats: [] })).toBeNull();
    const seq = backendRow(GPU, "night_all", "seq", "fixed")!;
    const near = compareToSequential(backendRow(GPU, "night_all", "neon", "fixed")!, seq, 2);
    expect(near.ratio).toBeCloseTo(1.25);
    expect(near.established).toBe(false);
    const far = compareToSequential(backendRow(GPU, "night_all", "metal", "fixed")!, seq, 2);
    expect(far.ratio).toBe(16);
    expect(far.established).toBe(true);
    expect(compareToSequential({ ...seq, config: "neon", median_us: 16000 }, seq, null).text).toMatch(/slower.*not checked/);
  });
  it("derives the held-out policy ratio against the best CPU time", () => {
    expect(heldOutSummary(GPU, "hybrid-policy")!.ratios.map((r) => r.ratio)).toEqual([4]); // 1600 / 400; toy_b6 is below the threshold
    expect(heldOutSummary(CPU, "hybrid-policy")).toBeNull();
  });
  it("derives the hybrid margin over BOTH CPU-only and GPU-only", () => {
    expect(bestHybridMargin(DATA)).toEqual({ margin: 1.25, wins: 2, cases: 4 }); // policy 400 vs metal 500; hybrid-50 never wins
  });
  it("never rounds a non-zero share down to zero", () => {
    expect(share(546, 3828370)).toBe("< 0.1 %");
    expect(share(0, 10)).toBe("0.0 %");
    expect(share(1, 4)).toBe("25.0 %");
  });
  it("summarises verification without hiding failures", () => {
    const metal = summariseVerification(DATA.verification!.rows).find((s) => s.config === "metal")!;
    expect([metal.runs, metal.failedRuns, metal.identical]).toEqual([2, 1, 0]);
  });
  it("makes axis ticks that cover the data", () => {
    for (const m of [0.3, 1, 7, 26, 523, 4100]) expect(ticks(m).at(-1)!).toBeGreaterThanOrEqual(m);
  });
});

describe("routing", () => {
  it("parses the study routes and keeps it independent of the simulation", () => {
    expect(parseHash("#/pagp")).toEqual({ name: "pagp", tab: "overview" });
    expect(parseHash("#/pagp/gpu")).toEqual({ name: "pagp", tab: "gpu" });
    expect(parseHash("#/pagp/a/b")).toBeNull();
    expect(backdropMode(parseHash("#/pagp"))).toBe("off");
    expect(breadcrumb(parseHash("#/pagp"))).toEqual(["Menu", "PAGP study"]);
  });
});

const open = async (tab: string) => {
  const view = render(<PagpDashboard tab={tab} />);
  await screen.findByTestId(`pagp-tab-${tab}`);
  return view;
};
const rowOf = (table: HTMLElement, name: string) => within(table).getByRole("button", { name }).closest("tr")!;

describe("dashboard", () => {
  it("renders every section with all five backends reachable", async () => {
    for (const [tab] of TABS) {
      const view = await open(tab);
      const options = [...(screen.getByLabelText("backend") as HTMLSelectElement).options].map((o) => o.text);
      expect(options).toEqual(BACKENDS.map((b) => b.label));
      view.unmount();
    }
  });

  it("opens on the newest GPU session and labels it provisional", async () => {
    await open("overview");
    expect((screen.getByLabelText("benchmark session") as HTMLSelectElement).value).toBe("gpu-1");
    const note = screen.getByRole("note", { name: "measurement conditions" });
    expect(note.textContent).toMatch(/PROVISIONAL.*Low Power Mode was on/);
  });

  it("compares all five backends and follows workload selection", async () => {
    await open("compare");
    const table = screen.getByRole("table", { name: "backend comparison" });
    for (const b of BACKENDS) expect(rowOf(table, b.label)).toBeTruthy();
    expect(rowOf(table, "Metal GPU").textContent).toContain("0.500 ms");
    expect(rowOf(table, "Metal GPU").textContent).toMatch(/16\.00×.*Within tolerance/);
    expect(rowOf(table, "ARM NEON").textContent).toContain("Bit-identical to sequential");
    fireEvent.change(screen.getByLabelText("workload"), { target: { value: "toy_b6" } });
    expect(rowOf(table, "Metal GPU").textContent).toContain("0.5 µs");
  });

  it("changes the highlighted comparison with the backend and flags gaps inside the variation", async () => {
    await open("compare");
    fireEvent.change(screen.getByLabelText("backend"), { target: { value: "neon" } });
    const panel = screen.getByRole("region", { name: "selected backend against sequential" });
    expect(panel.textContent).toMatch(/ARM NEON against Sequential C\+\+/);
    expect(panel.textContent).toMatch(/not an established difference/);
    fireEvent.change(screen.getByLabelText("backend"), { target: { value: "hybrid" } });
    expect(panel.textContent).toMatch(/Hybrid has not shown a consistent advantage/);
  });

  it("says not measured for backends a session never ran", async () => {
    await open("compare");
    fireEvent.change(screen.getByLabelText("benchmark session"), { target: { value: "cpu-1" } });
    const table = screen.getByRole("table", { name: "backend comparison" });
    for (const label of ["Metal GPU", "Hybrid CPU + GPU"]) expect(rowOf(table, label).textContent).toContain("not measured in this session");
    expect(screen.getByRole("region", { name: "selected backend against sequential" }).textContent).toMatch(/was not measured/);
  });

  it("explains the GPU path, fallback and hybrid limitation", async () => {
    await open("gpu");
    const path = screen.getByRole("list", { name: "Metal execution path" });
    expect(within(path).getAllByRole("listitem")).toHaveLength(6);
    expect(path.textContent).toMatch(/CPU fallback.*10 pairs/);
    expect(document.body.textContent).toMatch(/Hybrid has not demonstrated a consistent performance advantage/);
  });

  it("keeps repeat checks from different conditions in separate charts", async () => {
    const second = { source: "fixture/repeat2", conditions: { ...conditions, started: "later", power_source: "AC power" }, rows: DATA.repeats[0].rows };
    serve(JSON.stringify({ ...DATA, repeats: [...DATA.repeats, second] }));
    await open("gpu");
    const titles = screen.getAllByRole("img", { name: /Identical settings, separate processes/ });
    expect(titles).toHaveLength(2);
    expect(document.body.textContent).toMatch(/AC power; Low Power Mode ON/);
  });

  it("reports failed verification runs and missing test results honestly", async () => {
    await open("correctness");
    expect(screen.getByTestId("verify-summary").textContent).toMatch(/2 of 3 runs met their criteria; 1 did not/);
    expect(document.body.textContent).toContain("No saved test results");
    expect(document.body.textContent).toContain("no saved run in this export");
  });

  it("filters the workload explorer", async () => {
    await open("workloads");
    const table = screen.getByRole("table", { name: "workloads" });
    fireEvent.click(screen.getByRole("button", { name: "Tiny" }));
    expect(within(table).queryByRole("button", { name: "night_all" })).toBeNull();
    fireEvent.click(within(table).getByRole("button", { name: "toy_b6" }));
    expect((screen.getByLabelText("workload") as HTMLSelectElement).value).toBe("toy_b6");
  });

  it.each([["a missing file", "not found", false], ["a page returned instead", "<!doctype html>", true], ["a wrong schema", "{\"schema\":9}", true]])(
    "shows no numbers for %s", async (_name, body, ok) => {
      serve(body, ok);
      render(<PagpDashboard tab="compare" />);
      await waitFor(() => expect(screen.getByRole("status").textContent).toContain("No benchmark data to show"));
      expect(screen.queryByRole("table")).toBeNull();
    });
});
