// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudyApp } from "./Study";
import { StudyDashboard } from "./Dashboard";
import { STORE_KEY } from "./store";

const mem = new Map<string, string>();
beforeEach(() => { mem.clear(); vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function toDetails() {
  render(<StudyApp />);
  fireEvent.click(screen.getByText("Continue"));
  expect((screen.getByText("Continue") as HTMLButtonElement).disabled).toBe(true); // no consent, no way on
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Continue"));
}

describe("participant flow", () => {
  it("states voluntary participation and collects no personal data", () => {
    render(<StudyApp />);
    expect(screen.getByText(/voluntary and you can stop at any time/i)).toBeTruthy();
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByText(/No name, email address, medical record/i)).toBeTruthy();
  });
  it("needs consent, a name-free code and a correction profile; formal runs need the ethics confirmation; CVD group has no simulated arm", () => {
    toDetails();
    const start = () => screen.getByText("Start") as HTMLButtonElement;
    expect(start().disabled).toBe(true); // category unknown, no correction profile chosen
    fireEvent.change(screen.getByLabelText(/Anonymous participant code/), { target: { value: "jane doe" } });
    expect(screen.getByText(/No names/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Anonymous participant code/), { target: { value: "P-TEST1" } });
    fireEvent.change(screen.getByLabelText(/Correction profile/), { target: { value: "deutan" } });
    expect(start().disabled).toBe(false); // pilot by default
    fireEvent.click(screen.getByLabelText(/Pilot run/));
    expect(start().disabled).toBe(true); // formal: needs ethics confirmation
    fireEvent.click(screen.getByLabelText(/ethics approval/));
    expect(start().disabled).toBe(false);
    expect(screen.queryByLabelText(/simulated-CVD conditions/)).toBeNull(); // CVD group
    fireEvent.click(screen.getByLabelText(/Normal colour vision/));
    expect(screen.getByLabelText(/simulated-CVD conditions/)).toBeTruthy();
    for (const o of ["Protan", "Deutan", "Tritan", "Unknown"]) expect(screen.queryByText(new RegExp(o))).toBeNull(); // category is a CVD-group field only
  });
  it("offers the four self-report categories to CVD participants", () => {
    toDetails();
    for (const o of [/Protan/, /Deutan/, /Tritan/, /Unknown \/ prefer not to disclose/]) expect(screen.getByText(o)).toBeTruthy();
  });
});

describe("dashboard", () => {
  it("shows an empty state, never sample data", () => {
    render(<StudyDashboard />);
    expect(screen.getByTestId("empty")).toBeTruthy();
    expect(screen.queryAllByTestId("slice")).toHaveLength(0);
    expect(screen.getByText(/research target, not a finding/)).toBeTruthy();
  });
  it("labels pilot data and shows a paired comparison note, then deletes on request", () => {
    const p = { code: "P-1", group: "cvd", category: "protan", consent: true, simulatedArm: false, correctionKind: "protan", correctionSeverity: 1, conditionOrder: ["uncorrected", "corrected"], pilot: true, startedAt: 0, completedAt: 1, bankHash: "h", seed: 1 };
    const t = (cond: string, i: number, ok: boolean) => ({ participant: "P-1", index: i, block: 0, practice: false, condition: cond, questionId: `${cond}${i}`, sceneId: "road", category: "danger_object", difficulty: "easy", critical: true,
      targetId: `t${cond}${i}`, targetLabel: "cone", answerLabel: ok ? "cone" : "car", optionOrder: ["a", "b", "c"], answer: "a", correct: ok, confidence: 3, responseMs: 900, inputMode: "list", stimulus: null, valid: true, invalidReason: "", shownAt: 0 });
    localStorage.setItem(STORE_KEY, JSON.stringify({ participants: [p], trials: [...[0, 1, 2, 3, 4, 5].map((i) => t("uncorrected", i, i < 3)), ...[0, 1, 2, 3, 4, 5].map((i) => t("corrected", i, i < 5))] }));
    render(<StudyDashboard />);
    expect(screen.getByText(/pilot data, not a formal result/)).toBeTruthy();
    expect(screen.getByTestId("paired").textContent).toMatch(/insufficient sample for inference/);
    expect(screen.getByTestId("paired").textContent).not.toMatch(/p =/);
    window.confirm = () => true;
    fireEvent.click(screen.getByText("Delete all local data"));
    expect(screen.getByTestId("empty")).toBeTruthy();
    expect(localStorage.getItem(STORE_KEY)).toBeNull();
  });
});
