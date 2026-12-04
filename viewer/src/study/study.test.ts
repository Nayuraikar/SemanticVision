import { describe, expect, it } from "vitest";
import { freeExplore } from "../library/common";
import { buildCvdUniforms } from "../cvd";
import { manifestById } from "../library";
import { createEngine, type Report, type Settings } from "../live/engine";
import { directRunner } from "../live/jobs";
import { Simulation } from "../live/simulation";
import { buildTrafficScene } from "../library/traffic";
import { applyView } from "./Stage";
import { generateSceneQuestions } from "./bank";
import { buildExport, toCsv, TRIAL_COLUMNS, PARTICIPANT_COLUMNS } from "./export";
import { conditionRenderer, renderConfig } from "./render";
import { balancedLatin, conditionsFor, equivalentSets, orderFor, planSession } from "./schedule";
import { accuracy, computeMetrics, confusion, pairedComparison, wilson } from "./stats";
import { CODE_RE, createStore, newCode, type KV } from "./store";
import { makeTrial } from "./trial";
import type { Bank, Category, Condition, Difficulty, Participant, Question, Trial } from "./types";

const CATS: Category[] = ["signal_colour", "danger_object", "attention_object", "distinguish_pair"];
const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
function question(i: number, scene: "road" | "railway" = "road"): Question {
  const ids = [`o${i}`, `d${i}a`, `d${i}b`];
  return { id: `${scene}-q${i}`, sceneId: scene, view: { id: `v${i}`, target: [0, 0, 0], radius: 5, azimuth: 0, elevation: 0.2 }, prompt: "p", targetId: ids[0], optionIds: ids,
    correctAnswer: ids[0], category: CATS[i % 4], difficulty: DIFFS[i % 3], role: "hazard", critical: i % 2 === 0, conditions: ["uncorrected", "corrected", "sim_uncorrected", "sim_corrected"],
    expect: { noun: "cone", role: "hazard", lamp: "none" }, minSimDe: 50 - i };
}
const bank = (n: number, scenes: ("road" | "railway")[] = ["road"]): Bank =>
  ({ version: 1, hash: "h", seed: 1, questions: scenes.flatMap((s) => Array.from({ length: n }, (_, i) => question(i, s))), shortages: [] });

describe("counterbalancing", () => {
  it("balanced Latin square: every condition at every position equally, rows rotate for two conditions", () => {
    const rows = [0, 1, 2, 3].map((r) => balancedLatin(4, r));
    for (let pos = 0; pos < 4; pos++) expect(new Set(rows.map((r) => r[pos])).size).toBe(4);
    const follows = new Map<string, number>();
    for (const r of rows) for (let k = 0; k < 3; k++) follows.set(`${r[k]}>${r[k + 1]}`, (follows.get(`${r[k]}>${r[k + 1]}`) ?? 0) + 1);
    expect(new Set(follows.values())).toEqual(new Set([1])); // each ordered pair once
    expect([0, 1, 2, 3].map((i) => orderFor(["uncorrected", "corrected"], i)[0])).toEqual(["uncorrected", "corrected", "uncorrected", "corrected"]);
  });
  it("never offers a simulated condition to a participant with CVD", () => {
    expect(() => conditionsFor("cvd", true)).toThrow(/normal-colour-vision/);
    expect(conditionsFor("cvd", false)).toEqual(["uncorrected", "corrected"]);
    expect(conditionsFor("normal", true)).toHaveLength(4);
    expect(() => renderConfig("sim_uncorrected", "cvd")).toThrow(/double-simulate/);
    expect(() => renderConfig("sim_corrected", "cvd")).toThrow();
  });
});

describe("rendering per condition", () => {
  it("uncorrected = authored colours unsimulated; corrected = corrected colours unsimulated; simulation only for sim arms", () => {
    expect(renderConfig("uncorrected", "cvd")).toEqual({ pane: "B", sim: 0, corrected: false });
    expect(renderConfig("corrected", "cvd")).toEqual({ pane: "C", sim: 0, corrected: true });
    expect(renderConfig("uncorrected", "normal")).toEqual({ pane: "B", sim: 0, corrected: false });
    expect(renderConfig("sim_uncorrected", "normal")).toEqual({ pane: "B", sim: 1, corrected: false });
    expect(renderConfig("sim_corrected", "normal")).toEqual({ pane: "C", sim: 1, corrected: true });
  });
  it("the wrapped renderer draws exactly one full tile of the condition, whatever the engine asked for", () => {
    const seen: { pane: string; sim: number; w: number }[][] = [];
    const real = { render: (_s: never, _c: never, tiles: { pane: string; sim: number; view: { w: number } }[]) => { seen.push(tiles.map((t) => ({ pane: t.pane, sim: t.sim, w: t.view.w }))); }, other: () => 7 };
    let cond: Condition = "corrected";
    const r = conditionRenderer(real as never, () => renderConfig(cond, "cvd")) as unknown as { render: (...a: unknown[]) => void; other(): number };
    const asked = [{ pane: "B", sim: 1, view: { x: 0, y: 0, w: 900, h: 500 }, clip: { x: 0, y: 0, w: 0, h: 500 } }, { pane: "C", sim: 1, view: { x: 0, y: 0, w: 900, h: 500 }, clip: { x: 0, y: 0, w: 900, h: 500 } }];
    r.render({}, {}, asked, 900);
    cond = "uncorrected"; r.render({}, {}, asked, 900);
    expect(seen).toEqual([[{ pane: "C", sim: 0, w: 900 }], [{ pane: "B", sim: 0, w: 900 }]]);
    expect(r.other()).toBe(7);
  });
});

describe("trial plan", () => {
  const conds: Condition[] = ["uncorrected", "corrected"];
  it("is deterministic per seed and differs between seeds", () => {
    const a = planSession({ bank: bank(24), conditions: conds, participantIndex: 0, seed: 5, loaded: ["road"] });
    const b = planSession({ bank: bank(24), conditions: conds, participantIndex: 0, seed: 5, loaded: ["road"] });
    const c = planSession({ bank: bank(24), conditions: conds, participantIndex: 0, seed: 6, loaded: ["road"] });
    expect(a.main.map((t) => t.question.id)).toEqual(b.main.map((t) => t.question.id));
    expect(a.main.map((t) => t.question.id)).not.toEqual(c.main.map((t) => t.question.id));
  });
  it("shows no question twice, none of the practice questions in the main trials, and no repeated target", () => {
    const p = planSession({ bank: bank(24), conditions: conds, participantIndex: 1, seed: 3, loaded: ["road"] });
    const all = [...p.practice, ...p.main].map((t) => t.question.id);
    expect(new Set(all).size).toBe(all.length);
    const targets = [...p.practice, ...p.main].map((t) => t.question.targetId);
    expect(new Set(targets).size).toBe(targets.length);
    expect(p.practice.length).toBeGreaterThan(0);
  });
  it("matches the question sets of the conditions on category, difficulty and criticality", () => {
    const sets = equivalentSets(bank(24).questions, 2, 9);
    expect(Math.abs(sets[0].length - sets[1].length)).toBeLessThanOrEqual(1);
    const count = (qs: Question[], f: (q: Question) => string) => qs.reduce((m, q) => m.set(f(q), (m.get(f(q)) ?? 0) + 1), new Map<string, number>());
    for (const f of [(q: Question) => q.category, (q: Question) => q.difficulty, (q: Question) => String(q.critical)]) {
      const a = count(sets[0], f), b = count(sets[1], f);
      for (const k of new Set([...a.keys(), ...b.keys()])) expect(Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0))).toBeLessThanOrEqual(3);
    }
  });
  it("counterbalances condition order and swaps which set each condition gets", () => {
    const p0 = planSession({ bank: bank(24), conditions: conds, participantIndex: 0, seed: 1, loaded: ["road"] });
    const p1 = planSession({ bank: bank(24), conditions: conds, participantIndex: 1, seed: 1, loaded: ["road"] });
    expect(p0.main[0].condition).not.toBe(p1.main[0].condition);
    const q0 = new Set(p0.main.filter((t) => t.condition === "corrected").map((t) => t.question.id));
    const q1 = new Set(p1.main.filter((t) => t.condition === "corrected").map((t) => t.question.id));
    const overlap = [...q0].filter((x) => q1.has(x)).length;
    expect(overlap).toBeLessThan(q0.size / 2); // the other participant saw most of these in the other condition
  });
  it("blocks are per scene and condition so each scene is loaded once; options are a permutation of the question's", () => {
    const p = planSession({ bank: bank(12, ["road", "railway"]), conditions: conds, participantIndex: 0, seed: 2, loaded: ["road", "railway"] });
    const seq = p.main.map((t) => t.question.sceneId);
    const changes = seq.filter((s, i) => i && s !== seq[i - 1]).length;
    expect(changes).toBe(1);
    for (const t of p.main) expect([...t.optionOrder].sort()).toEqual([...t.question.optionIds].sort());
  });
  it("reports scenes with no questions as skipped rather than inventing any", () => {
    const b: Bank = { ...bank(12), shortages: [{ sceneId: "supermarket", have: 0, reason: "scene not loaded" }] };
    const p = planSession({ bank: b, conditions: conds, participantIndex: 0, seed: 2, loaded: ["road"] });
    expect(p.skipped).toEqual([{ sceneId: "supermarket", reason: "scene not loaded" }]);
    expect(p.main.every((t) => t.question.sceneId === "road")).toBe(true);
  });
});

describe("trial record", () => {
  const planned = (cond: Condition = "uncorrected") => { const q = question(0); return { index: 0, block: 0, practice: false, condition: cond, question: q, optionOrder: [q.optionIds[1], q.optionIds[0], q.optionIds[2]] }; };
  const base = { confidence: 4, inputMode: "scene" as const, labelOf: (id: string) => id, now: 1, stimulus: { changedObjects: 3, cues: 2, ready: true } };
  it("scores correctness and computes response time", () => {
    const right = makeTrial(planned(), { code: "P-1" }, { ...base, answer: "o0", shownAtMs: 1000, answeredAtMs: 3456.4 });
    expect([right.correct, right.responseMs, right.valid]).toEqual([true, 2456, true]);
    const wrong = makeTrial(planned(), { code: "P-1" }, { ...base, answer: "d0a", shownAtMs: 10, answeredAtMs: 20 });
    expect([wrong.correct, wrong.answerLabel]).toEqual([false, "d0a"]);
  });
  it("a missing response is neither right nor wrong and has no time", () => {
    const t = makeTrial(planned(), { code: "P-1" }, { ...base, answer: null, confidence: null, shownAtMs: 10, answeredAtMs: null });
    expect([t.answer, t.correct, t.responseMs, t.inputMode, t.valid]).toEqual([null, null, null, null, true]);
    expect(accuracy([t]).valid).toBe(0);
    expect(accuracy([t]).missing).toBe(1);
  });
  it("rejects answers that were not offered and confidence outside 1-5", () => {
    expect(() => makeTrial(planned(), { code: "P" }, { ...base, answer: "zzz", shownAtMs: 0, answeredAtMs: 1 })).toThrow(/not an option/);
    for (const c of [0, 6, 2.5]) expect(() => makeTrial(planned(), { code: "P" }, { ...base, confidence: c, answer: "o0", shownAtMs: 0, answeredAtMs: 1 })).toThrow(/confidence/);
  });
  it("a Corrected trial whose correction was not drawn is invalid, with the reason on record", () => {
    const t = makeTrial(planned("corrected"), { code: "P" }, { ...base, stimulus: { changedObjects: 0, cues: 0, ready: false }, answer: "o0", shownAtMs: 0, answeredAtMs: 5 });
    expect([t.valid, t.invalidReason]).toEqual([false, "corrected stimulus not ready"]);
    expect(accuracy([t]).valid).toBe(0);
  });
  it("an answer after the 60 s limit is invalid", () => {
    const t = makeTrial(planned(), { code: "P" }, { ...base, answer: "o0", shownAtMs: 0, answeredAtMs: 61_000 });
    expect(t.valid).toBe(false);
  });
});

const person = (code: string, over: Partial<Participant> = {}): Participant => ({ code, group: "cvd", category: "deutan", consent: true, simulatedArm: false, correctionKind: "deutan", correctionSeverity: 1,
  conditionOrder: ["uncorrected", "corrected"], pilot: true, startedAt: 0, completedAt: 1, bankHash: "h", seed: 1, ...over });
function trials(code: string, cond: Condition, correct: number, wrong: number, extra: Partial<Trial> = {}): Trial[] {
  return Array.from({ length: correct + wrong }, (_, i) => ({ participant: code, index: i, block: 0, practice: false, condition: cond, questionId: `${code}${cond}${i}`, sceneId: "road", category: "danger_object",
    difficulty: "easy", critical: true, targetId: `t${i}`, targetLabel: "cone", answerLabel: i < correct ? "cone" : "car", optionOrder: ["a", "b", "c"], answer: i < correct ? "a" : "b", correct: i < correct,
    confidence: 3, responseMs: 1000 + i, inputMode: "list", stimulus: cond.endsWith("corrected") && !cond.includes("un") ? { changedObjects: 2, cues: 1, ready: true } : null, valid: true, invalidReason: "", shownAt: 0, ...extra } as Trial));
}

describe("statistics", () => {
  it("Accuracy = correct / valid x 100 with valid and missing counts", () => {
    const ts = [...trials("A", "uncorrected", 3, 1), ...trials("A", "uncorrected", 0, 0), { ...trials("A", "uncorrected", 1, 0)[0], valid: false, invalidReason: "x" }, { ...trials("A", "uncorrected", 1, 0)[0], answer: null, correct: null }];
    const a = accuracy(ts);
    expect([a.correct, a.valid, a.missing, a.pct]).toEqual([3, 4, 2, 75]);
    expect(a.skipped).toBe(1);
    expect(a.pctStrict).toBeCloseTo(60, 6);
  });
  it("practice trials are never counted", () => { expect(accuracy(trials("A", "uncorrected", 5, 0, { practice: true })).valid).toBe(0); });
  it("Wilson interval is sane", () => {
    const [lo, hi] = wilson(9, 10)!;
    expect(lo).toBeGreaterThan(55); expect(hi).toBeLessThan(100); expect(lo).toBeLessThan(90); expect(wilson(0, 0)).toBeNull();
  });
  it("gives no p-value or interval below 10 paired participants", () => {
    const ts = [1, 2, 3].flatMap((i) => [...trials(`P${i}`, "uncorrected", 5, 5), ...trials(`P${i}`, "corrected", 9, 1)]);
    const r = pairedComparison(ts, "uncorrected", "corrected");
    expect([r.nPaired, r.p, r.ci]).toEqual([3, null, null]);
    expect(r.meanDiff).toBeCloseTo(40, 6);
    expect(r.note).toMatch(/insufficient/);
  });
  it("gives an interval and an exact p with enough pairs; never for a tie-free null", () => {
    const ts = Array.from({ length: 12 }, (_, i) => [...trials(`P${i}`, "uncorrected", 5, 5), ...trials(`P${i}`, "corrected", 8 + (i % 2), 2 - (i % 2))]).flat();
    const r = pairedComparison(ts, "uncorrected", "corrected");
    expect(r.nPaired).toBe(12);
    expect(r.p).not.toBeNull(); expect(r.p!).toBeLessThan(0.01);
    expect(r.ci![0]).toBeGreaterThan(0);
    const same = Array.from({ length: 12 }, (_, i) => [...trials(`Q${i}`, "uncorrected", 5 + (i % 3), 5 - (i % 3)), ...trials(`Q${i}`, "corrected", 5 + ((i + 1) % 3), 5 - ((i + 1) % 3))]).flat();
    expect(pairedComparison(same, "uncorrected", "corrected").p!).toBeGreaterThan(0.05);
  });
  it("drops participants who lack enough valid responses in a condition", () => {
    const ts = [...trials("A", "uncorrected", 2, 1), ...trials("A", "corrected", 3, 0)];
    expect(pairedComparison(ts, "uncorrected", "corrected").nPaired).toBe(0);
  });
  it("confusion counts only valid errors", () => {
    const c = confusion([...trials("A", "uncorrected", 2, 3), ...trials("A", "uncorrected", 1, 1, { valid: false })]);
    expect(c).toEqual([{ truth: "cone", chosen: "car", count: 3 }]);
  });
  it("keeps CVD / normal, pilot / formal and simulated results apart and never pools CVD categories", () => {
    const ps = [person("C1", { category: "protan" }), person("C2", { category: "deutan" }), person("N1", { group: "normal", category: "unknown" }), person("F1", { pilot: false })];
    const ts = [...trials("C1", "uncorrected", 5, 5), ...trials("C2", "uncorrected", 9, 1), ...trials("N1", "uncorrected", 10, 0), ...trials("N1", "sim_uncorrected", 4, 6), ...trials("F1", "corrected", 7, 3)];
    const m = computeMetrics(ps, ts);
    const labels = m.slices.map((s) => s.label);
    expect(labels).toEqual(expect.arrayContaining(["CVD participants · PILOT", "Normal colour vision · PILOT", "Normal colour vision (SIMULATED CVD) · PILOT", "CVD participants · formal"]));
    const cvdPilot = m.slices.find((s) => s.label === "CVD participants · PILOT")!;
    expect(cvdPilot.overall.pct).toBe(70);
    expect(cvdPilot.byCvdCategory.map((c) => [c.key, c.acc.pct])).toEqual([["deutan", 90], ["protan", 50]]);
    expect(m.slices.find((s) => s.label.includes("SIMULATED"))!.overall.pct).toBe(40);
    expect(m.slices.find((s) => s.label === "Normal colour vision · PILOT")!.overall.pct).toBe(100);
  });
  it("is empty for no data: nothing is fabricated", () => { expect(computeMetrics([], []).slices).toEqual([]); });
  it("counts corrected trials that showed a change", () => {
    const m = computeMetrics([person("C1")], [...trials("C1", "corrected", 3, 0), ...trials("C1", "corrected", 1, 0, { stimulus: { changedObjects: 0, cues: 0, ready: true } })]);
    expect(m.slices[0].corrected).toEqual({ trials: 4, withVisibleChange: 3, notReady: 0 });
  });
});

describe("local store and export", () => {
  const kv = (): KV & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
  it("stores, counts for counterbalancing, rejects duplicate codes and deletes everything", () => {
    const k = kv(), s = createStore(k);
    s.addParticipant(person("P-A")); s.addParticipant(person("P-B", { group: "normal" }));
    expect(s.indexFor("cvd", true)).toBe(1);
    expect(() => s.addParticipant(person("P-A"))).toThrow(/already in use/);
    s.addTrial(trials("P-A", "corrected", 1, 0)[0]);
    s.complete("P-A", 99);
    expect(s.all().participants.find((p) => p.code === "P-A")!.completedAt).toBe(99);
    s.deleteParticipant("P-B");
    expect(s.all().participants.map((p) => p.code)).toEqual(["P-A"]);
    s.deleteAll();
    expect(k.m.size).toBe(0);
    expect(s.all()).toEqual({ participants: [], trials: [] });
  });
  it("codes carry no names; generated codes pass the rule", () => {
    expect(CODE_RE.test(newCode())).toBe(true);
    for (const bad of ["ab", "jane doe", "a@b.com", "x".repeat(17)]) expect(CODE_RE.test(bad)).toBe(false);
  });
  it("exports anonymous CSV/JSON; no identifying columns; practice kept apart; formulas neutralised", () => {
    const ps = [person("P-A")];
    const ts = [...trials("P-A", "corrected", 2, 1), ...trials("P-A", "corrected", 1, 0, { practice: true }), ...trials("P-A", "uncorrected", 1, 0, { answerLabel: "=HYPERLINK(\"x\")" })];
    const out = buildExport(ps, ts, 5);
    const rows = out.trialsCsv.trim().split("\n");
    expect(rows[0].split(",")).toEqual([...TRIAL_COLUMNS]);
    expect(rows).toHaveLength(1 + 4); // practice excluded
    expect(out.practiceCsv.trim().split("\n")).toHaveLength(2);
    expect(out.participantsCsv.split("\n")[0]).toBe(PARTICIPANT_COLUMNS.join(","));
    for (const col of [...TRIAL_COLUMNS, ...PARTICIPANT_COLUMNS]) expect(col).not.toMatch(/name|email|medical|address/i);
    expect(out.trialsCsv).toContain("'=HYPERLINK");
    const meta = JSON.parse(out.metricsJson);
    expect(meta.metrics.slices[0].label).toContain("PILOT");
    expect(JSON.parse(out.allJson).trials).toHaveLength(5);
    expect(toCsv([{ a: 'x,"y"', b: null }], ["a", "b"])).toBe('a,b\n"x,""y""",\n');
  });
});

describe("corrected pictures carry material changes and cues (live engine, headless)", () => {
  it("a Corrected trial has changed objects or cues on screen; an Uncorrected trial draws the authored picture", async () => {
    const scene = await buildTrafficScene();
    scene.library = { id: "road", standIn: true };
    const sim = new Simulation(scene, scene.labels, manifestById("road"));
    const out = generateSceneQuestions(scene, scene.labels, { sceneId: "road", seed: 1, unit: Math.max(0.2, sim.world.height / 1.7) });
    const q = out.questions.find((x) => x.category === "signal_colour") ?? out.questions[0];
    applyView(sim, q);
    const draws: { overrides: number; tiles: string }[] = [];
    let cond: Condition = "corrected", latest: Report | null = null, lastOverrides = 0;
    const renderer = { setOverrides: (_s: unknown, ov: { palette_overrides?: unknown[] }) => { lastOverrides = ov.palette_overrides?.length ?? 0; },
      render: (_s: unknown, _c: unknown, tiles: { pane: string }[]) => { draws.push({ overrides: lastOverrides, tiles: tiles.map((t) => t.pane).join() }); } };
    const model = { model: "machado", kind: "deutan", severity: 1 } as const;
    const settings = (): Settings => ({ step: "experience", activity: freeExplore(), observerId: "study", uniforms: buildCvdUniforms(model), correct: "whole", path: "v2",
      observer: { kind: "deutan", severity: 1 }, strength: 1, held: cond === "uncorrected", view: "split", split: 0, only: null, colourOf: () => "#777" });
    const engine = createEngine(sim, renderer as never, settings, (r) => { latest = r; }, directRunner());
    let frame = engine.frame(0.05, 900, 506);
    for (let i = 0; i < 400; i++) { applyView(sim, q); frame = engine.frame(0.05, 900, 506); await new Promise((r) => setTimeout(r, 0)); if (latest && !(latest as Report).busy && (latest as Report).reply && i > 70) break; }
    const r = latest as unknown as Report;
    console.log("corrected: reply", !!r?.reply, "changed", r?.changed, "cues", frame.cues.length, "overrides", lastOverrides);
    expect(r.reply).not.toBeNull();
    expect(r.changed + frame.cues.length).toBeGreaterThan(0);
    expect(lastOverrides).toBeGreaterThan(0);
    cond = "uncorrected";
    frame = engine.frame(0.05, 900, 506);
    expect(frame.panes).toHaveLength(1);
    engine.dispose(); sim.dispose();
  }, 120_000);
});

describe("marker spreading", () => {
  it("lifts overlapping markers so none covers another's anchor", async () => {
    const { spreadMarkers, BADGE_PX } = await import("./Stage");
    const ms = spreadMarkers([{ id: "a", x: 100, y: 100, lift: 0 }, { id: "b", x: 105, y: 110, lift: 0 }, { id: "c", x: 102, y: 95, lift: 0 }, { id: "d", x: 400, y: 100, lift: 0 }]);
    expect(ms.map((m) => m.lift > 0)).toEqual([false, true, true, false]);
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++)
      expect(Math.hypot(ms[i].x - ms[j].x, (ms[i].y - ms[i].lift) - (ms[j].y - ms[j].lift))).toBeGreaterThanOrEqual(BADGE_PX - 1);
  });
});
