// @vitest-environment jsdom
// Observer setup is the first screen; typed values go to the profile store; view settings drive Explore's prefs.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OBS_KEY } from "./appState";
import { NO_ENDPOINT } from "./ManualObserver";
import { Root } from "./Root";
import { posteriorOf } from "./sim/hud/models";
import { DEFAULT_PREFS, PREFS_KEY, loadPrefs } from "./ui/prefs";

const json = (b: unknown, status = 200) => ({ ok: status < 400, status, json: async () => b, text: async () => "" });
let saved: unknown[], manualStatus: number, store: Map<string, string>;
beforeEach(() => {
  saved = []; manualStatus = 201; store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
  });
  location.hash = "";
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/observers")) return json({ train: [{ id: "t0", split: "train", model: "machado", kind: "deutan", severity: 0.8 }], heldout: [] });
    if (url.endsWith("/profiles/manual")) {
      saved.push(JSON.parse(init!.body as string));
      return manualStatus === 201 ? json({ id: "m1" }, 201) : json({}, manualStatus);
    }
    if (url.endsWith("/profiles")) return json([]);
    return json({}, 404);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); location.hash = ""; });

const fill = async () => {
  const save = await screen.findByRole("button", { name: "Save and continue" }) as HTMLButtonElement;
  expect(save.disabled).toBe(true); // no type is assumed
  fireEvent.change(screen.getByLabelText("type"), { target: { value: "protan" } });
  fireEvent.change(screen.getByLabelText("severity"), { target: { value: "0.7" } });
  expect(screen.queryByLabelText("sensitivity")).toBeNull(); // type and severity only
  fireEvent.click(save);
};

it("opens on observer setup with the test, typed values and presets", async () => {
  render(<Root />);
  await screen.findByText("Set up your observer");
  expect(location.hash).toBe("#/observer");
  expect(screen.getByText(/not a diagnosis/)).toBeTruthy();
  for (const t of ["Take the test", "Enter your values", "Preset observer"]) expect(screen.getByText(t)).toBeTruthy();
});

it("typed values are saved and become the observer", async () => {
  render(<Root />);
  await fill();
  await waitFor(() => expect(location.hash).toBe("#/scenes"));
  expect(saved).toEqual([{ kind: "protan", severity: 0.7, k: 1 }]);
  expect(store.get(OBS_KEY)).toBe("profile:m1");
});

it.each([404, 405])("a server without the endpoint (%i) is named, and nothing is selected", async (status) => {
  manualStatus = status;
  render(<Root />);
  await fill();
  expect((await screen.findByText(NO_ENDPOINT)).getAttribute("role")).toBe("alert");
  expect(location.hash).toBe("#/observer");
  expect(store.has(OBS_KEY)).toBe(false);
});

it("hand-entered values are not shown with an interval", () => {
  const stat = { mean: 0.7, lo: 0.7, hi: 0.7 };
  const p = posteriorOf("profile:m1", [], [{ id: "m1", observer_id: "profile:m1", n_trials: 0, kind: "protan", severity: 0.7, model: "machado" }],
    { source: "manual", params: { e_protan: stat, k: stat } } as never)!;
  expect(p.rows.every((r) => r.lo === null && r.hi === null)).toBe(true);
  expect(p.notes.join()).toMatch(/entered by hand/i);
});

it("a stored view mode that is not one of the four falls back to the defaults", () => {
  store.set(PREFS_KEY, JSON.stringify({ viewMode: 9 }));
  expect(loadPrefs()).toEqual(DEFAULT_PREFS);
});
