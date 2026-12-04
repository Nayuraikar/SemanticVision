// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeIndexedDB } from "../explore/fakeIndexedDB";
import { getExploreScene, setExploreScene } from "../explore/store";
import { certainty } from "../live/state";
import { loadGLB } from "../uploadScene/GLBLoader";
import { readUpload } from "../uploadScene/persist";
import { glb } from "../uploadScene/testGlb";
import { applyAuthoredLabels, exampleList, exampleTitle, openExample } from "./examples";
import { Library } from "./Library";

const LABELS = { stopcar: { class: "car", role: "agent" }, lamp_a: { class: "traffic light", role: "status_indicator", state: "red" }, ghost: { class: "x", role: "neutral" } };
const NAMES = ["stopcar", "lamp_a", "wall_b", "zzq"];

/** a dev server with one example folder */
function serve(files: Record<string, string | undefined>, bytes: ArrayBuffer) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url === "/examples-glb/index") return new Response(JSON.stringify([{ slug: "mine", labels: true, manifest: false }]));
    if (url === "/library-glb/status") return new Response("{}");
    const name = url.split("/").pop()!;
    if (name === "scene.glb") return new Response(bytes);
    const text = files[name];
    return text === undefined ? new Response("no", { status: 404 }) : new Response(text);
  }));
}
const bytesOf = async () => new Uint8Array(await glb(NAMES).arrayBuffer()).buffer as ArrayBuffer;

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); setExploreScene(null); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("authored entries win; the rest fall back to the name, then uncertain; the report lists them", async () => {
  const scene = await loadGLB(glb(NAMES));
  const { labels, report } = applyAuthoredLabels(JSON.stringify(LABELS), scene, "mine");
  expect(labels.stopcar).toMatchObject({ class: "car", role: "agent", source: "authored" });
  expect(labels.lamp_a).toMatchObject({ class: "light", noun: "traffic light", role: "status_indicator", state: "red", source: "authored" });
  expect(labels.lamp_a.task_tags).toContain("signal");
  expect(report.authored).toBe(2);
  expect(report.byName).toEqual(["wall_b"]);
  expect(labels.wall_b.class).toBe("wall");
  expect(report.uncertain).toEqual(["zzq"]);
  expect(certainty(labels.zzq)).toBe("uncertain");
  expect(certainty(labels.stopcar)).toBe("identified");
  expect(report.unmatched).toEqual(["ghost"]);
});

it.each([
  ["not json", "{oops", /examples\/mine\/labels\.json is not valid JSON/],
  ["an array", "[]", /must be a JSON object/],
  ["no class", JSON.stringify({ stopcar: { role: "agent" } }), /labels\.json, entry "stopcar": missing "class"/],
  ["no role", JSON.stringify({ lamp_a: { class: "light" } }), /entry "lamp_a": missing "role"/],
  ["bad role", JSON.stringify({ lamp_a: { class: "light", role: "boss" } }), /entry "lamp_a": unknown role "boss"/],
  ["entry not an object", JSON.stringify({ wall_b: "wall" }), /entry "wall_b": expected an object/],
])("malformed labels.json (%s) names the file and entry", async (_n, text, message) => {
  const scene = await loadGLB(glb(NAMES));
  expect(() => applyAuthoredLabels(text, scene, "mine")).toThrow(message);
});

it("openExample loads through loadGLB, skips analysis and saves like an upload", async () => {
  serve({ "labels.json": JSON.stringify(LABELS), "manifest.json": JSON.stringify({ spawn: { position: [1, 1.7, 2], yaw_deg: 0 } }) }, await bytesOf());
  const r = await openExample("mine");
  const open = getExploreScene()!;
  expect(open.labels.stopcar.source).toBe("authored");
  expect(open.scene.spawn!.position.toArray()).toEqual([1, 1.7, 2]);
  expect(r.manifest!.used[0]).toMatch(/^spawn/);
  const saved = await readUpload();
  expect(saved!.labels.lamp_a.source).toBe("authored");
  expect(saved!.manifest).toContain("spawn");
});

it("a missing labels.json or a bad manifest is an error naming the file", async () => {
  serve({}, await bytesOf());
  await expect(openExample("mine")).rejects.toThrow(/examples\/mine\/labels\.json is missing/);
  serve({ "labels.json": "{}", "manifest.json": "nope" }, await bytesOf());
  await expect(openExample("mine")).rejects.toThrow(/examples\/mine\/manifest\.json: not valid JSON/);
});

it("exampleList is empty when the route does not exist; the title depends on the count", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
  expect(await exampleList()).toEqual([]);
  const one = [{ slug: "a", labels: true, manifest: false }];
  expect(exampleTitle(one[0], one)).toBe("Your scene");
  expect(exampleTitle(one[0], [...one, { slug: "b", labels: true, manifest: false }])).toBe("Your scene: a");
});

it("the library shows a fifth card only when an example exists, and a bad labels.json is a message", async () => {
  serve({ "labels.json": JSON.stringify({ stopcar: { class: "car" } }) }, await bytesOf());
  render(<Library />);
  const card = await screen.findByTestId("card-example");
  expect(card.textContent).toContain("Your scene");
  expect(screen.getByTestId("card-upload")).toBeTruthy();
  fireEvent.click(card);
  expect((await screen.findByRole("alert")).textContent).toMatch(/labels\.json, entry "stopcar": missing "role"/);
  cleanup();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => (url === "/library-glb/status" ? new Response("{}") : new Response("[]"))));
  render(<Library />);
  await waitFor(() => expect(screen.getByTestId("card-upload")).toBeTruthy());
  expect(screen.queryByTestId("card-example")).toBeNull();
});
