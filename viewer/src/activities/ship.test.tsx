// @vitest-environment jsdom
// Correction defaults, comparison geometry, the "Why was this changed?" card, the stepper and the loading screen.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { DEFAULT_PREFS, PREFS_KEY, PrefsProvider, loadPrefs } from "../ui/prefs";
import { FLOW_STEPS } from "../ui/flow";
import { Stepper } from "../ui/Stepper";
import { LoadingScreen } from "../uploadScene/LoadingScreen";
import type { UploadedScene } from "../uploadScene/uploadedScene";
import { compareTiles, screenRect } from "./compare";
import { CorrectionPanels } from "./CorrectionPanels";

const drawn: { sim: number[]; uncorrected: boolean }[] = [];
vi.mock("../panels", () => ({
  ThreePanels: class {
    resize() {} setObserver() {} setOverrides() {} dispose() {}
    render(_s: unknown, _c: unknown, tiles: { sim: number }[], _w: number, fx: { uncorrected: boolean }) {
      drawn.push({ sim: tiles.map((t) => t.sim), uncorrected: fx.uncorrected });
    }
  },
}));
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("correction defaults", () => {
  it("automatic mode and the chosen path by default, also over a stored old default; a choice of Top is kept", () => {
    expect([DEFAULT_PREFS.correct, DEFAULT_PREFS.correctionPath]).toEqual([null, "v2"]);
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correct: "top" }));
    expect(loadPrefs().correct).toBeNull();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correct: "medium", v: 2 })); // v 2 wrote its default
    expect(loadPrefs().correct).toBeNull();
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correct: "top", v: 2 }));
    expect(loadPrefs().correct).toBe("top");
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correct: "medium", correctionPath: "old", v: 3 }));
    expect([loadPrefs().correct, loadPrefs().correctionPath]).toEqual(["medium", "old"]);
    // v 3 wrote "new" as its default; from v 4 a stored "new" is a choice of the v1 corrector
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correctionPath: "new", v: 3 }));
    expect(loadPrefs().correctionPath).toBe("v2");
    localStorage.setItem(PREFS_KEY, JSON.stringify({ correctionPath: "new", v: 4 }));
    expect(loadPrefs().correctionPath).toBe("new");
  });
});

describe("comparison geometry", () => {
  it("divider: two equal frames, B left of the divider and C right of it; strength scales B and C only", () => {
    const [a, b, c] = compareTiles("divider", 0.25, 0.4, 806, 300);
    expect([a.view.w, b.view.w, c.view.w]).toEqual([400, 400, 400]);
    expect([b.clip.x, b.clip.w, c.clip.x, c.clip.w]).toEqual([406, 100, 506, 300]);
    expect([a.sim, b.sim, c.sim]).toEqual([0, 0.4, 0.4]);
    expect(compareTiles("three", 0.5, 0, 900, 300).map((t) => t.sim)).toEqual([0, 0, 0]);
  });
  it("a box behind the camera has no rectangle", () => {
    const camera = new THREE.PerspectiveCamera(60, 1);
    camera.updateMatrixWorld();
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const tile = compareTiles("three", 0.5, 1, 900, 300)[2];
    m.position.z = -5; m.updateMatrixWorld();
    expect(screenRect(m, camera, tile)!.w).toBeGreaterThan(0);
    m.position.z = 5; m.updateMatrixWorld();
    expect(screenRect(m, camera, tile)).toBeNull();
  });
});

describe("comparison panels", () => {
  it("shows why an object changed, holds to compare and scales the simulation", () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    m.userData.sv = { id: "lamp_a" };
    const root = new THREE.Scene();
    root.add(m);
    const camera = new THREE.PerspectiveCamera(50, 1);
    camera.position.set(0.3, 0, 6);
    const sent = {
      lighting: { coeffs: Array.from({ length: 9 }, (_, i) => (i ? [0, 0, 0] : [3, 3, 3])) },
      objects: [{ id: "lamp_a", albedo_rgb: [0.5, 0.1, 0.1] }],
    } as unknown as Snapshot;
    const applied = { frame: 0, palette_overrides: [{ id: "lamp_a", albedo: [0.1, 0.1, 0.5] }] } as Overrides;
    render(<PrefsProvider><CorrectionPanels scene={{ root, meshes: new Map([["lamp_a", m]]) } as unknown as UploadedScene}
      view={{ camera, walk: 1, baseFov: 50, turn: () => {} }} observer={{ model: "machado", kind: "protan", severity: 1 }}
      applied={applied} sent={sent} why={{ activity: "Read indicators", tiers: { lamp_a: 2 }, roleText: () => "wayfinding",
        changed: [{ id: "lamp_a", de: 12.3 }] }} /></PrefsProvider>);
    const card = screen.getByTestId("why-card").textContent!;
    for (const part of ["Why was this changed?", "lamp_a", "Read indicators", "2 (medium", "wayfinding", "ΔE00 12.3", "before", "after"]) {
      expect(card).toContain(part);
    }
    expect(screen.getByRole("button", { name: "Why was lamp_a changed?" })).toBeTruthy();
    const hold = screen.getByRole("button", { name: "Hold to compare (before)" });
    fireEvent.pointerDown(hold);
    expect(drawn.at(-1)!.uncorrected).toBe(true);
    fireEvent.pointerUp(hold);
    expect(drawn.at(-1)!.uncorrected).toBe(false);
    fireEvent.change(screen.getByLabelText("colour-blind simulation strength"), { target: { value: "40" } });
    expect(drawn.at(-1)!.sim).toEqual([0, 0.4, 0.4]);
    const divider = screen.getByRole("slider", { name: "comparison divider" });
    fireEvent.keyDown(divider, { key: "ArrowLeft" });
    expect(divider.getAttribute("aria-valuenow")).toBe("45");
    fireEvent.click(screen.getByRole("radio", { name: "Three panels side by side" }));
    expect(screen.queryByRole("slider", { name: "comparison divider" })).toBeNull();
  });
});

describe("flow", () => {
  it("stepper: six steps; only reachable ones open", () => {
    const opened: number[] = [];
    render(<Stepper current={2} reachable={3} onGo={(i) => opened.push(i)} />);
    const buttons = screen.getAllByRole("button") as HTMLButtonElement[];
    expect(buttons.map((b) => b.textContent!.replace(/^[✓\d]+/, ""))).toEqual([...FLOW_STEPS]);
    expect(buttons.map((b) => b.disabled)).toEqual([false, false, true, false, true, true]);
    fireEvent.click(buttons[3]);
    expect(opened).toEqual([3]);
  });
  it("loading screen shows a fraction only where there is one", () => {
    const { rerender } = render(<LoadingScreen now={{ name: "reading", fraction: 0.4 }} stages={[]} />);
    expect(screen.getByRole("progressbar").getAttribute("value")).toBe("0.4");
    rerender(<LoadingScreen now={{ name: "parsing" }} stages={[]} />);
    expect(screen.getByRole("progressbar").hasAttribute("value")).toBe(false);
    rerender(<LoadingScreen now={{ stage: "classifying", done: 8, total: 20 }} stages={[]} />);
    expect(screen.getByTestId("analysis").textContent).toContain("8 of 20 groups");
    expect(screen.getByLabelText("scene analysis").getAttribute("value")).toBe("8");
  });
});
