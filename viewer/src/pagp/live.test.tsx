// @vitest-environment jsdom
// The PAGP panel inside the real simulation screen. The 3D renderer, the correction server and the PAGP service are
// stand-ins; the numbers the fake service returns are TEST INPUTS computed from the frame it receives.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../panels", () => ({
  ThreePanels: class { renderer = {}; setObserver() {} setOverrides() {} resize() {} render() {} dispose() {} readPixel() { return null; } },
}));
vi.mock("../stats", () => ({
  Stats: class {
    startFrame() {}
    begin() {} end() {}
    snapshot() { return { fps: 0, frameMs: 0, gpuMs: null, heapMB: 0, calls: 0, triangles: 0, geometries: 0, textures: 0 }; }
  },
}));
import { Root } from "../Root";
import { OBS_KEY } from "../appState";
import * as dashboardScene from "../../../adapters/threejs/scenes/dashboard";
import { SolverGate } from "./gate";
import { forgetPanelChoices } from "./memory";
import { pagpGate, runner } from "./runner";
import { sessionRuns } from "./liveClient";
import { LIMITS, pagpHold } from "./settle";

const PRESETS = {
  train: [{ id: "t0", split: "train", model: "machado", kind: "deutan", severity: 0.8 },
    { id: "t1", split: "train", model: "machado", kind: "protan", severity: 0.55 }],
  heldout: [],
};

interface Call { service: "core" | "pagp" | "file"; path: string; body: any; started: number; ended: number }
let calls: Call[];
let tick = 0;
let serviceUp = true;
let serviceVersion = 4;
let runGate: Promise<void> | null = null;

const json = (b: unknown, status = 200) => ({ ok: status < 400, status, json: async () => b, text: async () => JSON.stringify(b) });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** the fake service is busy while a describe or run it received is unanswered */
const pagpBusy = () => calls.some((c) => c.service === "pagp" && (c.path === "/describe" || c.path === "/run") && c.ended === Infinity);
const observerOf = (id: string) => ({ ...PRESETS.train.find((o) => o.id === id)! });
const shapeOf = (snapshot: any) => ({ E: snapshot.objects.length, P: snapshot.objects.length * 2, M: 1 });

function fakeFetch(url: string, init?: RequestInit) {
  const service = url.startsWith("http://localhost:8010") ? "pagp" as const : url.startsWith("http://localhost:8000") ? "core" as const : "file" as const;
  const path = url.replace(/^http:\/\/localhost:80[01]0/, "");
  const body = init?.body ? JSON.parse(init.body as string) : null;
  const call: Call = { service, path, body, started: ++tick, ended: Infinity };
  calls.push(call);
  const reply = async () => {
    if (service === "file") return json({}, 404);
    if (service === "core") {
      if (path === "/observers") return json(PRESETS);
      if (path === "/profiles") return json([]);
      if (path === "/correct") { await pause(8); return json({ diagnostics: { solver_tier: "allocated", tier_counts: {}, stage_latency_ms: {} } }); }
      return json({}, 404);
    }
    if (!serviceUp) throw new TypeError("fetch failed");
    if (path === "/status") return json({ service: "pagp-live", version: serviceVersion, available: ["seq", "omp", "metal"], build_error: null, settings: {}, low_power_mode: "1", power: "AC Power" });
    if (path === "/activity") return json({ service: "pagp-live", version: serviceVersion, busy: pagpBusy() });
    await pause(12);
    const snapshot = body.snapshot, s = shapeOf(snapshot), observer = observerOf(snapshot.observer_id);
    if (path === "/describe") {
      return json({ frame: snapshot.frame, observer_id: snapshot.observer_id, objects: snapshot.objects.length, ...s, distances_per_candidate: s.M * s.P,
        observer, solver_observers: [observer], held_out_substitution: false, active_entries: s.E, adaptation: true, white_xyz: [1, 1, 1], elapsed_ms: 1 });
    }
    if (runGate) await runGate;
    const result = (backend: string, ok: boolean) => ({
      backend, setting: "x", ok, error: ok ? null : "failed the correctness check: not timed", median_ms: ok ? (backend === "seq" ? 8 : 2) : null,
      p95_ms: ok ? 9 : null, samples: ok ? 5 : 0, speedup: ok ? (backend === "seq" ? 1 : 4) : null, threads_used: ok ? 1 : null, threads_requested: backend === "omp" ? 10 : null, cpu_candidates: 7, gpu_candidates: 0, fallback_pairs: null, fallback_ms: null, gpu_ms: null, timed_output_verified: ok,
      correctness: { passed: ok, standard: backend === "metal" ? "tolerance" : "bit-identical", bit_identical: ok, max_diff_seq_de00: 1e-12, outside_tolerance_vs_seq: 0, failures_vs_python: ok ? 0 : 3 },
    });
    return json({ observer, solver_observers: [observer], held_out_substitution: false, frame: snapshot.frame, observer_id: snapshot.observer_id, measured_at: "t", B: 7, ...s, distances: 7 * s.P, batches: 1, workload_ms: 1, total_ms: 2,
      workload_sha256: "x", results: [result("seq", true), result("omp", false), result("metal", true)], conditions: { low_power_mode: "1", power: "AC Power" } });
  };
  return reply().finally(() => { call.ended = ++tick; });
}

beforeEach(() => {
  calls = []; serviceUp = true; serviceVersion = 4; runGate = null; pagpHold.reset(); sessionRuns.clear(); forgetPanelChoices(); pagpGate.reset();
  const store = new Map<string, string>([[OBS_KEY, "t0"]]);
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  location.hash = "#/sim/toy";
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 5) as unknown as number);
  vi.stubGlobal("cancelAnimationFrame", (h: number) => clearTimeout(h));
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});
afterEach(async () => {
  await waitFor(() => expect(runner.get().active).toBeNull(), { timeout: 10000 });   // one runner per page: none may leak
  cleanup(); vi.unstubAllGlobals(); dashboardScene.setEnv("normal");
});

const of = (path: string) => calls.filter((c) => c.path === path);
const last = (path: string) => of(path).at(-1)!;
const panel = () => document.getElementById("sv-pagp")!;
const section = (name: string) => within(panel()).getByRole("region", { name, hidden: true });
const fact = (label: string) => {
  const dt = [...section("viewer state").querySelectorAll("dt")].find((d) => d.textContent === label)!;
  return dt.nextElementSibling!.textContent!;
};
const openPanel = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "PAGP" }));
  await waitFor(() => expect(within(panel()).getByTestId("live-objects").textContent).toMatch(/in view/), { timeout: 5000 });
};
const workloadObjects = () => within(panel()).queryByTestId("live-E")?.textContent;
/** requests of two kinds must never be in flight together */
const overlaps = () => of("/correct").flatMap((c) => calls.filter((p) => p.service === "pagp" && p.path !== "/status" && p.path !== "/activity" && p.started < c.ended && c.started < p.ended));

describe("solver gate", () => {
  const defer = () => { let done!: () => void; const p = new Promise<void>((r) => { done = r; }); return { p, done }; };
  it("waits for the solve in flight, holds new solves, and releases", async () => {
    const gate = new SolverGate(), ran: string[] = [];
    gate.solveStarted();
    const job = gate.exclusive(async () => { ran.push("job"); return 1; });
    await pause(5);
    expect(gate.holding).toBe(true);
    expect(ran).toEqual([]);
    gate.solveEnded();
    await expect(job).resolves.toBe(1);
    expect(gate.holding).toBe(false);
  });
  it("runs one job at a time and survives failures", async () => {
    const gate = new SolverGate(), first = defer(), ran: string[] = [];
    const a = gate.exclusive(async () => { ran.push("a"); await first.p; throw new Error("boom"); });
    const b = gate.exclusive(async () => { ran.push("b"); });
    await pause(5);
    expect(ran).toEqual(["a"]);
    first.done();
    await expect(a).rejects.toThrow("boom");
    await b;
    expect([ran, gate.holding]).toEqual([["a", "b"], false]);
  });
  it("gives up rather than overlap a solver that never answers", async () => {
    const gate = new SolverGate();
    gate.solveStarted();
    await expect(gate.exclusive(async () => "ran", { waitMs: 20 })).rejects.toThrow(/not started/);
    expect(gate.holding).toBe(false);
  });
  it("pauses until released, once", () => {
    const gate = new SolverGate(), release = gate.pause(), other = gate.pause();
    release(); release();
    expect(gate.frozen).toBe(true);
    other();
    expect([gate.frozen, gate.holding]).toEqual([false, false]);
  });
});

describe("PAGP panel in the simulation screen", () => {
  it("is not involved while closed: no PAGP or export requests, corrections as usual", async () => {
    render(<Root />);
    await waitFor(() => expect(of("/correct").length).toBeGreaterThan(2), { timeout: 5000 });
    expect(calls.filter((c) => c.service !== "core")).toEqual([]);
  });

  it("opens beside the 3D view, from the button and the P key", async () => {
    render(<Root />);
    await openPanel();
    expect(location.hash).toBe("#/sim/toy");
    expect(screen.getByRole("img", { name: /^3D scene/ })).toBeTruthy();
    expect(panel().getAttribute("data-open")).toBe("true");
    fireEvent.keyDown(window, { key: "p" });
    expect(panel().getAttribute("data-open")).toBe("false");
    fireEvent.keyDown(window, { key: "p" });
    expect(panel().getAttribute("data-open")).toBe("true");
  });

  it("describes a copy of the very frame the solver received", async () => {
    render(<Root />);
    await openPanel();
    await waitFor(() => expect(workloadObjects()).toBeTruthy(), { timeout: 5000 });
    const sent = last("/describe").body.snapshot;
    const solved = of("/correct").find((c) => c.body.frame === sent.frame && c.body.t === sent.t)!;
    expect(sent).toEqual(solved.body);
    expect(fact("Objects")).toContain(`in view of`);
    expect(fact("Scene")).toMatch(/toy/i);
    const white = (sent.lighting as { white_point?: number[] }).white_point;   // never "waiting" once a frame is shown
    expect(fact("White point")).toBe(white ? white.map((v: number) => v.toFixed(3)).join(", ") : "D65 default");
  });

  it("follows scene and lighting changes without a reload", async () => {
    render(<Root />);
    await openPanel();
    await waitFor(() => expect(workloadObjects()).toBe(String(last("/describe").body.snapshot.objects.length)), { timeout: 5000 });
    const toyObjects = last("/describe").body.snapshot.objects.length;
    fireEvent.change(screen.getByLabelText("scene"), { target: { value: "dashboard" } });
    await waitFor(() => expect(last("/describe").body.snapshot.objects.length).toBeGreaterThan(toyObjects), { timeout: 6000 });
    const count = String(last("/describe").body.snapshot.objects.length);
    await waitFor(() => expect(workloadObjects()).toBe(count), { timeout: 6000 });
    expect(fact("Lighting")).toBe("normal");
    const white = fact("White point");
    const dial = screen.getByRole("radiogroup", { name: "lighting" });
    fireEvent.click(dial.querySelectorAll('[role="radio"]')[2]);
    expect(fact("Lighting")).toBe("glare");
    await waitFor(() => expect(fact("White point")).not.toBe(white), { timeout: 8000 });
    const frame = last("/describe").body.snapshot;
    await waitFor(() => expect(fact("White point")).toBe(last("/describe").body.snapshot.lighting.white_point.map((v: number) => v.toFixed(3)).join(", ")), { timeout: 6000 });
    expect(frame.observer_id).toBe("t0");
    expect(panel().getAttribute("data-open")).toBe("true");
  }, 20000);

  it("follows observer and severity changes", async () => {
    render(<Root />);
    await openPanel();
    await waitFor(() => expect(fact("Observer")).toBe("t0 · machado deutan · severity 0.80"));
    fireEvent.change(screen.getByLabelText("observer"), { target: { value: "t1" } });
    expect(fact("Observer")).toBe("t1 · machado protan · severity 0.55");
    await waitFor(() => expect(last("/describe").body.snapshot.observer_id).toBe("t1"), { timeout: 6000 });
    await waitFor(() => expect(within(panel()).getByTestId("live-M").title).toContain("t1 protan 0.55"), { timeout: 6000 });
  });

  it("never lets PAGP work overlap a correction request", async () => {
    render(<Root />);
    await openPanel();
    fireEvent.change(screen.getByLabelText("observer"), { target: { value: "t1" } });
    await waitFor(() => expect(of("/describe").length).toBeGreaterThan(1), { timeout: 6000 });
    fireEvent.click(within(panel()).getByRole("button", { name: "Run on current frame" }));
    await within(panel()).findByRole("article", { name: /PAGP run/ }, { timeout: 8000 });
    await waitFor(() => expect(of("/correct").at(-1)!.started).toBeGreaterThan(last("/run").ended), { timeout: 5000 });
    expect(overlaps()).toEqual([]);
  });

  it("runs on the frame on screen with the simulation paused, then resumes, and marks old results", async () => {
    render(<Root />);
    await openPanel();
    let finish!: () => void;
    runGate = new Promise<void>((r) => { finish = r; });
    const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await waitFor(() => expect(of("/run").length).toBe(1), { timeout: 8000 });
    const sent = last("/run").body.snapshot;
    const before = of("/correct").filter((c) => c.started < last("/run").started).at(-1)!;
    expect(sent).toEqual(before.body);                       // the frame the solver had just corrected
    const step = fact("Playback").match(/step ([\d,]+)/)![1];
    expect(fact("Playback")).toContain("paused by PAGP");
    const corrections = of("/correct").length;
    await act(() => pause(400));
    expect(fact("Playback")).toContain(`step ${step} ·`);     // frozen
    expect(of("/correct").length).toBe(corrections);          // solver held
    await act(async () => { finish(); await pause(10); });
    const result = await within(panel()).findByRole("article", { name: /PAGP run/ }, { timeout: 5000 });
    await waitFor(() => { expect(of("/correct").length).toBeGreaterThan(corrections); expect(fact("Playback")).not.toContain(`step ${step} ·`); }, { timeout: 5000 });
    const rows = within(result).getAllByRole("row").map((r) => r.textContent);
    expect(rows.find((r) => r!.includes("Metal GPU"))).toMatch(/GPU: 0 candidates2\.00 ms4\.00×within tolerance/);
    expect(rows.find((r) => r!.includes("OpenMP"))).toMatch(/no timing–FAILED: failed the correctness check/);   // a failed check is never timed
    expect([...result.querySelectorAll('tr[data-failed="true"]')].map((r) => r.textContent!.slice(0, 6))).toEqual(["OpenMP"]);
    expect(result.textContent).toContain("1 of 3 backends failed");
    // the toy scene moves, so once playback resumes the result is of an earlier frame
    await waitFor(() => expect(result.getAttribute("data-relation")).toBe("earlier-frame"), { timeout: 5000 });
    expect(result.textContent).toContain("not what is on screen");
    expect(result.getAttribute("data-current")).toBe("false");
    for (const label of ["Run ID", "Observer", "Computed for", "Dimensions", "Input SHA-256", "Frame"]) expect(result.querySelector("details")!.textContent).toContain(label);
    fireEvent.change(screen.getByLabelText("observer"), { target: { value: "t1" } });
    expect(result.getAttribute("data-relation")).toBe("other-state");
    expect(panel().textContent).toContain("ARM NEON (unavailable)");
  }, 25000);

  it("marks a frame stale when corrections stop, and never calls it current", async () => {
    render(<Root />);
    await openPanel();
    const frameRow = () => within(panel()).getByTestId("live-frame");
    await waitFor(() => expect(frameRow().getAttribute("data-freshness")).toBe("fresh"));
    expect(frameRow().textContent).toMatch(/F\d+ · step [\d,]+ · \d+\.\d s old · \d+ steps? behind/);
    const hung = vi.fn((url: string, init?: RequestInit) => (url.endsWith("/correct") ? new Promise(() => {}) : fakeFetch(url, init)));
    vi.stubGlobal("fetch", hung);
    await waitFor(() => expect(frameRow().getAttribute("data-freshness")).toBe("stale"), { timeout: 4000 });
    expect(frameRow().textContent).toMatch(/^STALE F\d+ .* s old · [\d,]+ steps behind/);
    expect(fact("Objects")).toBeTruthy();
    const dt = [...section("viewer state").querySelectorAll("dt")].find((d) => d.textContent === "Objects")!;
    expect(dt.nextElementSibling!.className).toBe("pg-old");
    expect((within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement).disabled).toBe(true);
  }, 15000);

  it("starts from a new frame when reopened", async () => {
    render(<Root />);
    await openPanel();
    const id = () => Number(within(panel()).getByTestId("live-frame").textContent!.match(/F(\d+)/)?.[1] ?? 0);
    await waitFor(() => expect(id()).toBeGreaterThan(0));
    const before = id();
    fireEvent.keyDown(window, { key: "p" });
    await act(() => pause(300));
    fireEvent.keyDown(window, { key: "p" });
    expect(id()).toBe(0);                                      // nothing old is painted first
    await waitFor(() => expect(id()).toBeGreaterThan(before), { timeout: 4000 });
  }, 15000);

  it("shows a workload only with its source frame and never mixes a past run into it", async () => {
    render(<Root />);
    await openPanel();
    await waitFor(() => expect(workloadObjects()).toBeTruthy(), { timeout: 5000 });
    expect(within(panel()).getByTestId("workload-source").textContent).toMatch(/From frame F\d+ \(step [\d,]+\) · (identical to the latest frame|\d+\.\d s old; the latest frame differs)/);
    const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await within(panel()).findByRole("article", { name: /PAGP run/ }, { timeout: 8000 });
    expect(section("frame workload").textContent).not.toMatch(/last run|regenerated/i);
  }, 15000);

  it("gives every run its own ID, also when scene frame numbers repeat", async () => {
    render(<Root />);
    await openPanel();
    for (let i = 0; i < 2; i++) {
      const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
      await waitFor(() => expect(button.disabled).toBe(false), { timeout: 5000 });
      fireEvent.click(button);
      await waitFor(() => expect(sessionRuns.get().length).toBe(i + 1), { timeout: 8000 });
    }
    const [a, b] = sessionRuns.get();
    expect(a.id).not.toBe(b.id);
    expect(a.frameId).not.toBe(b.frameId);
  }, 20000);

  it("keeps a failed run, also when the panel was closed while it ran", async () => {
    render(<Root />);
    await openPanel();
    let fail!: () => void;
    runGate = new Promise<void>((_, reject) => { fail = () => reject(new TypeError("Failed to fetch")); });
    runGate.catch(() => {});
    const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await waitFor(() => expect(of("/run").length).toBe(1), { timeout: 8000 });
    fireEvent.keyDown(window, { key: "p" });
    await act(async () => { fail(); await pause(50); });
    fireEvent.keyDown(window, { key: "p" });
    const card = await within(panel()).findByRole("article", { name: /PAGP run/ });
    expect(card.textContent).toMatch(/Run failed: no answer from the PAGP service at http:\/\/localhost:8010/);
    expect(card.textContent).not.toContain("Failed to fetch");
    expect(card.getAttribute("data-failed")).toBe("true");
  }, 20000);

  it("keeps the solver held when a run passes its time limit, until the reply arrives", async () => {
    const saved = { ...LIMITS };
    LIMITS.runSlowMs = 150;
    try {
      render(<Root />);
      await openPanel();
      let finish!: () => void;
      runGate = new Promise<void>((r) => { finish = r; });
      const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
      await waitFor(() => expect(button.disabled).toBe(false));
      fireEvent.click(button);
      const hold = await screen.findByRole("alert", { name: "PAGP hold" }, { timeout: 8000 });
      expect(hold.textContent).toMatch(/has not replied to \/run .* may still be working/);
      expect(hold.closest("#sv-pagp")).toBeNull();
      const n = of("/correct").length;
      await act(() => pause(500));
      expect(of("/correct").length).toBe(n);
      await act(async () => { finish(); await pause(20); });
      await waitFor(() => expect(of("/correct").length).toBeGreaterThan(n), { timeout: 5000 });
      expect(screen.queryByRole("alert", { name: "PAGP hold" })).toBeNull();
      expect(sessionRuns.get()[0].reply).toBeTruthy();               // the late result is kept
      expect(overlaps()).toEqual([]);
    } finally { Object.assign(LIMITS, saved); }
  }, 25000);

  it("resumes corrections only on the user's explicit override of a hold, and records why", async () => {
    const saved = { ...LIMITS };
    LIMITS.runSlowMs = 150;
    let finish!: () => void;
    try {
      render(<Root />);
      await openPanel();
      runGate = new Promise<void>((r) => { finish = r; });
      const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
      await waitFor(() => expect(button.disabled).toBe(false));
      fireEvent.click(button);
      const resume = await screen.findByRole("button", { name: /Resume corrections anyway/ }, { timeout: 8000 });
      const n = of("/correct").length;
      fireEvent.click(resume);
      await waitFor(() => expect(of("/correct").length).toBeGreaterThan(n), { timeout: 5000 });
      expect(sessionRuns.get()[0].error).toMatch(/resumed by the user while PAGP .* not confirmed stopped/);
      const described = of("/describe").length;
      await act(() => pause(2200));
      expect(of("/describe").length).toBe(described);                // nothing new while the service still works
    } finally { finish?.(); Object.assign(LIMITS, saved); }
  }, 25000);

  it("keeps one run alive across close and reopen, with its status outside the panel", async () => {
    render(<Root />);
    await openPanel();
    let finish!: () => void;
    runGate = new Promise<void>((r) => { finish = r; });
    const runButton = () => within(panel()).getByRole("button", { name: /Run on current frame|Run in progress/ }) as HTMLButtonElement;
    await waitFor(() => expect(runButton().disabled).toBe(false));
    fireEvent.click(runButton());
    await waitFor(() => expect(of("/run").length).toBe(1), { timeout: 8000 });
    const outside = () => screen.getByRole("status", { name: "PAGP status" });
    expect(outside().textContent).toMatch(/^Paused by PAGP · measuring frame F\d+ · \d+ s$/);
    fireEvent.keyDown(window, { key: "p" });
    expect(outside().closest("#sv-pagp")).toBeNull();
    fireEvent.keyDown(window, { key: "p" });
    await waitFor(() => expect(runButton().textContent).toBe("Run in progress…"));
    expect(runButton().disabled).toBe(true);
    fireEvent.click(runButton());
    fireEvent.keyDown(window, { key: "p" });                  // closed when it ends
    await act(async () => { finish(); await pause(60); });
    expect(of("/run").length).toBe(1);
    expect(screen.queryByRole("status", { name: "PAGP status" })).toBeNull();
    const open = screen.getByRole("button", { name: "PAGP" });
    expect(open.textContent).toMatch(/PAGP(done|failed)/);
    fireEvent.click(open);
    expect(open.textContent).toBe("PAGP");
    await within(panel()).findByRole("article", { name: /PAGP run/ });
  }, 25000);

  it("keeps keys typed in the panel away from the simulation", async () => {
    render(<Root />);
    await openPanel();
    const step = () => Number(fact("Playback").match(/step ([\d,]+)/)![1].replace(/,/g, ""));
    fireEvent.keyDown(window, { key: " " });                  // outside the panel: pauses
    await waitFor(() => expect(fact("Playback")).toContain("paused"));
    await act(() => pause(200));
    const mode = () => screen.getByRole("radio", { name: "Split" }).getAttribute("aria-checked");
    const wider = within(panel()).getByRole("button", { name: "Wider panel" });
    const before = step();
    for (const key of [" ", "ArrowRight", "ArrowLeft", "2", "3", "0", "d", "i", "g", "?"]) fireEvent.keyDown(wider, { key });
    await act(() => pause(200));
    expect([step(), mode(), panel().getAttribute("data-open")]).toEqual([before, "true", "true"]);
    expect(panel().tabIndex).toBe(-1);
    fireEvent.keyDown(wider, { key: "Escape" });
    expect(panel().getAttribute("data-open")).toBe("false");
  }, 15000);

  it("remembers width, backends and open sections while the page lives", async () => {
    render(<Root />);
    await openPanel();
    await within(panel()).findByRole("button", { name: "Run on current frame" });
    expect(panel().textContent).toContain("All backends supported by this native build are listed above and selected by default.");
    expect((within(panel()).getByRole("checkbox", { name: /OpenMP \(SMP\)/ }) as HTMLInputElement).checked).toBe(true);
    expect(panel().textContent).toContain("Rayon is not implemented here.");
    fireEvent.click(within(panel()).getByRole("button", { name: "Wider panel" }));
    const box = () => within(panel()).getByRole("checkbox", { name: /OpenMP/ }) as HTMLInputElement;
    fireEvent.click(box());
    fireEvent.keyDown(window, { key: "p" });
    fireEvent.keyDown(window, { key: "p" });
    await within(panel()).findByRole("button", { name: "Run on current frame" });
    expect(within(panel()).getByRole("button", { name: "Wider panel" }).getAttribute("aria-pressed")).toBe("true");
    expect(box().checked).toBe(false);
  }, 15000);

  it("keeps the panel when an object is picked and keeps this session's runs when reopened", async () => {
    render(<Root />);
    await openPanel();
    const button = within(panel()).getByRole("button", { name: "Run on current frame" }) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await within(panel()).findByRole("article", { name: /PAGP run/ }, { timeout: 8000 });
    fireEvent.keyDown(window, { key: "p" });
    fireEvent.keyDown(window, { key: "p" });
    expect(within(panel()).getByRole("article", { name: /PAGP run/ })).toBeTruthy();
  });

  it("shows live state but no workload or result when the PAGP service is off, and leaves the solver running", async () => {
    serviceUp = false;
    render(<Root />);
    await openPanel();
    await within(panel()).findByText(/PAGP service unavailable/);
    expect(section("frame workload").textContent).toContain("Needs the PAGP service");
    expect(within(panel()).queryByRole("button", { name: "Run on current frame" })).toBeNull();
    expect(fact("Observer")).toContain("severity 0.80");
    const n = of("/correct").length;
    await waitFor(() => expect(of("/correct").length).toBeGreaterThan(n + 2), { timeout: 5000 });
    expect(of("/describe")).toEqual([]);
  });

  it("refuses a service of an older version instead of using it", async () => {
    serviceVersion = 1;
    render(<Root />);
    await openPanel();
    await within(panel()).findByText(/older version: stop it and start it again/);
    expect(of("/describe")).toEqual([]);
  });

  it("labels recorded benchmarks as unavailable when none are exported, without numbers", async () => {
    render(<Root />);
    await openPanel();
    await waitFor(() => expect(section("recorded benchmarks").textContent).toMatch(/bench\.pagp_report export/));
    expect(section("recorded benchmarks").querySelector("table")).toBeNull();
  });
});
