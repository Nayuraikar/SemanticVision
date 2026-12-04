// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { parseHash } from "../appState";
import { Root } from "../Root";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); location.hash = ""; });

it("opens and exits #/upload-scene", async () => {
  expect(parseHash("#/upload-scene")).toEqual({ name: "upload-scene" });
  expect(parseHash("#/upload-scene/x")).toBeNull();
  // the page is behind the observer gate
  vi.stubGlobal("localStorage", { getItem: () => "t0", setItem: () => {}, removeItem: () => {} });
  vi.stubGlobal("fetch", async () => { throw new Error("no server in this test"); });
  location.hash = "#/upload-scene";
  render(<Root />);
  const input = await screen.findByLabelText("GLB file");
  fireEvent.change(input, { target: { files: [new File(["junk"], "junk.glb")] } });
  expect((await screen.findByRole("alert")).textContent).toMatch(/Cannot load junk\.glb/);
  fireEvent.click(screen.getByRole("button", { name: "Back to menu" }));
  await waitFor(() => expect(screen.queryByLabelText("GLB file")).toBeNull());
  expect(location.hash).not.toBe("#/upload-scene");
});
