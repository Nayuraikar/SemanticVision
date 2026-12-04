// @vitest-environment jsdom
// No saved profile: only observer setup. A new severity reaches /correct as a new observer with new parameters.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("./panels", () => ({
  ThreePanels: class { setObserver() {} setOverrides() {} resize() {} render() {} dispose() {} },
}));
import { OBS_KEY } from "./appState";
import { setExploreScene } from "./explore/store";
import { Root } from "./Root";
import { PREFS_KEY } from "./ui/prefs";
import { loadGLB } from "./uploadScene/GLBLoader";
import { glb } from "./uploadScene/testGlb";

const json = (b: unknown, status = 200) => ({ ok: status < 400, status, json: async () => b, text: async () => "" });
let store: Map<string, string>, profiles: Map<string, { kind: string; severity: number; channels?: object }>, bodies: any[];
beforeEach(() => {
  store = new Map(); profiles = new Map(); bodies = [];
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
  });
  location.hash = "";
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 20) as unknown as number);
  vi.stubGlobal("cancelAnimationFrame", (h: number) => clearTimeout(h));
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const path = url.replace("http://localhost:8000", "");
    if (path === "/observers") return json({ train: [], heldout: [] });
    if (path === "/profiles/manual") {
      const id = `m${profiles.size + 1}`;
      profiles.set(id, JSON.parse(init!.body as string));
      return json({ id }, 201);
    }
    if (path === "/profiles") {
      return json([...profiles].map(([id, p]) => ({ id, observer_id: `profile:${id}`, n_trials: 0, model: "machado", ...p })));
    }
    if (path === "/correct") { bodies.push(JSON.parse(init!.body as string)); return json({}); }
    return json({}, 404);
  }));
});
afterEach(() => { cleanup(); setExploreScene(null); vi.unstubAllGlobals(); location.hash = ""; });

it.each(["", "#/upload-scene", "#/explore", "#/scenes"])("without a saved profile, %j opens observer setup", async (hash) => {
  location.hash = hash;
  render(<Root />);
  await screen.findByText("Set up your observer");
  await waitFor(() => expect(location.hash).toBe("#/observer"));
  expect(screen.queryByLabelText("GLB file")).toBeNull();
  for (const t of ["Take the test", "Enter your values", "Preset observer"]) expect(screen.getByText(t)).toBeTruthy();
  expect(screen.getByTestId("active-observer").textContent).toBe("No observer");
});

it("a saved id the server no longer knows does not open the upload page", async () => {
  store.set(OBS_KEY, "profile:gone");
  location.hash = "#/upload-scene";
  render(<Root />);
  await screen.findByText("Set up your observer");
  expect(store.has(OBS_KEY)).toBe(false);
});

async function enter(severity: string, deutan?: string) {
  const before = profiles.size;
  fireEvent.change(await screen.findByLabelText("type"), { target: { value: "protan" } });
  fireEvent.change(screen.getByLabelText("severity"), { target: { value: severity } });
  expect(screen.queryByLabelText("deutan intensity")).toBeNull(); // type and severity only
  fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
  await waitFor(() => expect(location.hash).toBe("#/scenes"));
  expect(profiles.size).toBe(before + 1);
}

it("changing the severity changes the observer in the /correct request body", async () => {
  const scene = await loadGLB(new File([await glb(["traffic_light_red", "exit_sign"]).arrayBuffer()], "t.glb"));
  const observers: { id: string; severity: number }[] = [];
  // only the old path calls /correct; the default path corrects in the browser
  store.set(PREFS_KEY, JSON.stringify({ correctionPath: "old" }));
  store.set("sv.dev", "1"); // the old path is a dev tool (devTools.ts)
  render(<Root />);
  for (const [severity, deutan] of [["0.35", undefined], ["0.95", "0.2"]] as const) {
    await screen.findByText("Set up your observer");
    await enter(severity, deutan);
    const id = store.get(OBS_KEY)!;
    await waitFor(() => expect(screen.getByTestId("active-observer").textContent).toContain(`${id} · protan ${severity}`));
    const from = bodies.length;
    setExploreScene({ scene, labels: scene.labels });
    location.hash = "#/explore";
    // a correction is asked for in the experience step: Original -> Identified -> Activities -> Experience
    for (let step = 0; step < 3; step++) fireEvent.click(await screen.findByTestId("next"));
    await waitFor(() => expect(bodies.length).toBeGreaterThan(from), { timeout: 3000 });
    const sent = bodies.at(-1).observer_id as string;
    expect(sent).toBe(id);
    observers.push({ id: sent, severity: profiles.get(sent.replace("profile:", ""))!.severity });
    fireEvent.click(screen.getByTestId("active-observer"));
  }
  expect(observers.map((o) => o.severity)).toEqual([0.35, 0.95]);
  expect(observers[0].id).not.toBe(observers[1].id);
  expect(profiles.get("m2")!.channels).toBeUndefined(); // type and severity only
});
