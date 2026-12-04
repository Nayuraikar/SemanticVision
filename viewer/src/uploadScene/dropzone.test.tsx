// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeIndexedDB } from "../explore/fakeIndexedDB";
import { formatSize } from "./DropZone";
import { glb } from "./testGlb";
import { UploadSceneApp } from "./UploadScene";

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const choose = (label: string, f: File) => fireEvent.change(screen.getByLabelText(label), { target: { files: [f] } });
const drop = (testId: string, f: File) => fireEvent.drop(screen.getByTestId(testId), { dataTransfer: { files: [f] } });

it("formats sizes", () => { expect([formatSize(500), formatSize(2048), formatSize(5 * 1048576)]).toEqual(["500 B", "2.0 KB", "5.0 MB"]); });

it("shows file name and size, and the how-to, for both slots", async () => {
  render(<UploadSceneApp analyse={async () => ({ updates: {}, failure: null })} />);
  expect(screen.getByTestId("labels-howto").textContent).toMatch(/How to write labels\.json.*role/s);
  const f = glb(["thing"]);
  choose("GLB file", f);
  await waitFor(() => expect(screen.getByTestId("drop-glb-status").textContent).toMatch(/1 mesh|loaded|meshes/i));
  expect(screen.getByTestId("drop-glb-file").textContent).toContain(f.name);
  expect(screen.getByTestId("drop-glb-file").textContent).toMatch(/\d+(\.\d)? (B|KB|MB)/);
});

it("rejects a non-GLB and a json dropped in the GLB slot, with a message", async () => {
  render(<UploadSceneApp analyse={async () => ({ updates: {}, failure: null })} />);
  drop("drop-glb", new File(["x"], "scene.obj"));
  expect((await screen.findByTestId("drop-glb-reject")).textContent).toMatch(/not a \.glb file/);
  drop("drop-glb", new File(["{}"], "labels.json"));
  expect(screen.getByTestId("drop-glb-reject").textContent).toMatch(/labels\.json area/);
  drop("drop-labels", new File(["x"], "scene.glb"));
  expect(screen.getByTestId("drop-labels-reject").textContent).toMatch(/scene area/);
});

it("a labels.json chosen before the GLB is applied once the scene has loaded", async () => {
  render(<UploadSceneApp analyse={async () => ({ updates: {}, failure: null })} />);
  drop("drop-labels", new File([JSON.stringify({ thing: { class: "sign" } })], "l.json"));
  expect(screen.getByTestId("drop-labels-status").textContent).toMatch(/Waiting for the \.glb/);
  choose("GLB file", glb(["thing"]));
  await waitFor(() => expect((screen.getByLabelText("class of thing") as HTMLInputElement).value).toBe("sign"));
  await waitFor(() => expect(screen.getByTestId("drop-labels-status").textContent).toMatch(/Applied/));
});

it("a malformed labels.json says so in its own slot", async () => {
  render(<UploadSceneApp analyse={async () => ({ updates: {}, failure: null })} />);
  choose("GLB file", glb(["thing"]));
  await screen.findByLabelText("class of thing");
  choose("labels.json", new File(["{oops"], "bad.json"));
  await waitFor(() => expect(screen.getByTestId("drop-labels-status").textContent).toMatch(/Not applied.*not valid JSON/));
  expect(screen.getByTestId("drop-labels-status").getAttribute("role")).toBe("alert");
});
