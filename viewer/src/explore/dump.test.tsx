// @vitest-environment jsdom
// New chip rows, the lamp-gate count, and what the Dump button downloads.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Overrides, Snapshot } from "../../../adapters/threejs/protocol.gen";
import { summarise } from "./diagnostics";
import { DiagnosticsChip } from "./DiagnosticsChip";
import { addedTags, buildDump } from "./dump";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const snap = (tags: string[]) => ({ frame: 7, observer_id: "tr-0-000", objects: [{ id: "a", task_tags: tags }] }) as unknown as Snapshot;
const reply = {
  frame: 7, diagnostics: { fallback_flags: ["lamp_gate:confusing=2,kept=1,reverted=3,unmet=1"] },
} as unknown as Overrides;
const model = { model: "machado", kind: "deutan", severity: 0.8 } as const;

it("shows kind, severity, confusable pairs and lamp exclusions", () => {
  const info = summarise({ ...snap([]), objects: [] }, reply, 5, 10);
  expect(info.lampExcluded).toBe(3);
  const onDump = async () => ({ name: "x.json", json: "{}" });
  render(<DiagnosticsChip observerId="tr-0-000" model={model} info={info} onDump={onDump} />);
  const text = screen.getByLabelText("correction diagnostics").textContent;
  expect(text).toContain("deutan, 0.80");
  expect(text).toContain("confusable pairs under observer (< 10 dE00), before → after0 → 0 of 0");
  expect(text).toContain("objects excluded by lamp protection3");
});

const solve = () => ({ snapshot: snap(["info", "signal"]), reply, observer: model, added_tags: addedTags(snap(["info"]), snap(["info", "signal"])) });
const chip = () => render(
  <DiagnosticsChip observerId="tr-0-000" model={model} info={null} onDump={() => buildDump("http://x", solve())} />,
);
const click = (name: string) => act(async () => { fireEvent.click(screen.getByText(name)); });
const read = (b: Blob) => new Promise<string>((done) => {
  const r = new FileReader();
  r.onload = () => done(r.result as string);
  r.readAsText(b);
});
const expected = () => ({ ...solve(), added_tags: { a: ["signal"] }, observer: { ...model, id: "tr-0-000" } });

it("Dump clicks an attached anchor with the filename and JSON, revokes after 1 s, and says Saved", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  let blob: Blob | undefined;
  const revoke = vi.fn();
  URL.createObjectURL = (b) => { blob = b as Blob; return "blob:x"; };
  URL.revokeObjectURL = revoke;
  const clicked: { name: string; href: string; attached: boolean }[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ name: this.download, href: this.href, attached: this.parentElement === document.body });
  });
  chip();
  await click("Dump");
  expect(clicked).toEqual([{ name: "explore_dump_7.json", href: "blob:x", attached: true }]);
  expect(document.querySelector("a")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("Saved explore_dump_7.json");
  vi.advanceTimersByTime(999);
  expect(revoke).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(revoke).toHaveBeenCalledWith("blob:x");
  vi.useRealTimers();
  expect(JSON.parse(await read(blob!))).toEqual(expected());
});

it("shows the error text when saving fails", async () => {
  URL.createObjectURL = () => { throw new Error("blocked by policy"); };
  chip();
  await click("Dump");
  expect(screen.getByRole("status").textContent).toBe("blocked by policy");
});

it("copies the same JSON, or shows why it could not", async () => {
  const writeText = vi.fn(async (_: string) => {});
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  chip();
  await click("Copy JSON to clipboard");
  expect(JSON.parse(writeText.mock.calls[0][0])).toEqual(expected());
  expect(screen.getByRole("status").textContent).toBe("Copied explore_dump_7.json to clipboard");
  writeText.mockRejectedValueOnce(new Error("denied"));
  await click("Copy JSON to clipboard");
  expect(screen.getByRole("status").textContent).toBe("denied");
});
