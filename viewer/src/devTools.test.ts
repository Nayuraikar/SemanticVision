// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEV_KEY, activePath, devTools, routeVisible } from "./devTools";

// Node's experimental global localStorage shadows jsdom's; use an in-memory Storage.
beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) });
});
afterEach(() => { vi.unstubAllGlobals(); history.replaceState(null, "", "/"); });

describe("one dev switch", () => {
  it("is off by default: dev routes hidden, v2 forced", () => {
    expect(devTools()).toBe(false);
    for (const r of ["study", "integration", "eval-labeller", "guided"]) expect(routeVisible(r)).toBe(false);
    for (const r of ["welcome", "observer", "scenes", "explore", "upload-scene", "pagp", "calibrate", "sim"]) expect(routeVisible(r)).toBe(true);
    expect(activePath("old")).toBe("v2");
    expect(activePath("new")).toBe("v2");
  });
  it("?dev=1 turns everything on and is remembered; ?dev=0 turns it off", () => {
    history.replaceState(null, "", "/?dev=1");
    expect(devTools()).toBe(true);
    history.replaceState(null, "", "/");
    expect(devTools()).toBe(true);
    expect(routeVisible("study")).toBe(true);
    expect(activePath("old")).toBe("old");
    history.replaceState(null, "", "/?dev=0");
    expect(devTools()).toBe(false);
  });
});
