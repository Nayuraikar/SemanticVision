// #/study: the participant flow. Introduction -> consent -> anonymous details -> practice -> main blocks -> completion.
// Primary conditions are Uncorrected (authored colours) and Corrected (the existing v2 correction + cues), both drawn
// natively: a participant with CVD is never given a simulated view.
import { useEffect, useMemo, useRef, useState } from "react";
import { go } from "../appState";
import { manifestById } from "../library";
import { Simulation } from "../live/simulation";
import { buildBank, generateSceneQuestions, registryOf, validateQuestion, type RegObject } from "./bank";
import { planSession, conditionsFor, type Plan, type PlannedTrial } from "./schedule";
import { Stage, type Stimulus } from "./Stage";
import { loadStudyScene } from "./sceneCache";
import { createStore, CODE_RE, newCode } from "./store";
import { makeTrial, TRIAL_LIMIT_S } from "./trial";
import { STUDY_SCENES, type Bank, type CvdCategory, type Group, type Participant, type StudyScene } from "./types";
import "./study.css";

const store = createStore();
const CATEGORIES: { v: CvdCategory; label: string }[] = [
  { v: "protan", label: "Protan (red-weak / red-blind)" }, { v: "deutan", label: "Deutan (green-weak / green-blind)" },
  { v: "tritan", label: "Tritan (blue-weak / blue-blind)" }, { v: "unknown", label: "Unknown / prefer not to disclose" }];
const ALL_FOUR = "Road, Industrial, Railway and Supermarket";
const newSeed = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0];

type Phase = "intro" | "consent" | "details" | "prepare" | "practice-intro" | "practice" | "practice-review" | "main" | "done" | "stopped";
interface Setup { code: string; group: Group; category: CvdCategory; pilot: boolean; ethics: boolean; simulatedArm: boolean; kind: "protan" | "deutan" | "tritan" | ""; severity: number }

export const labelOfReg = (r: Pick<RegObject, "noun" | "lamp"> | undefined) => (r ? `${r.noun}${r.lamp !== "none" ? ` (${r.lamp})` : ""}` : "?");

let bankCache: { bank: Bank; units: Map<StudyScene, number> } | null = null;
async function prepareBank(onStatus: (s: string) => void, seed: number) {
  if (bankCache) return bankCache;
  const parts: ReturnType<typeof generateSceneQuestions>[] = [], missing: StudyScene[] = [], units = new Map<StudyScene, number>();
  for (const id of STUDY_SCENES) {
    try {
      onStatus(`Loading ${id}…`);
      const { scene, labels } = await loadStudyScene(id, (s) => onStatus(`Loading ${id}: ${s.name}…`));
      const tmp = new Simulation(scene, labels, manifestById(id));
      const unit = Math.max(0.2, tmp.world.height / 1.7);
      tmp.dispose();
      units.set(id, unit);
      onStatus(`Building questions for ${id}…`);
      parts.push(generateSceneQuestions(scene, labels, { sceneId: id, seed, unit }));
    } catch (e) { missing.push(id); onStatus(`${id} unavailable: ${e instanceof Error ? e.message : e}`); }
  }
  bankCache = { bank: buildBank(parts, missing, seed), units };
  return bankCache;
}

function Card({ children, title }: { children: React.ReactNode; title: string }) {
  return <div className="sv-page st-page"><div className="sv-panel sv-glass st-card"><h2 className="sv-title">{title}</h2>{children}</div></div>;
}
const Nav = () => <p className="st-nav"><a href="#/study/results">Results dashboard (local data)</a></p>;

export function StudyApp() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [setup, setSetup] = useState<Setup>({ code: newCode(), group: "cvd", category: "unknown", pilot: true, ethics: false, simulatedArm: false, kind: "", severity: 1 });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [bank, setBank] = useState<Bank | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [practiceLog, setPracticeLog] = useState<{ q: PlannedTrial; answer: string | null }[]>([]);

  const kind = (setup.kind || (setup.category !== "unknown" ? setup.category : "")) as Participant["correctionKind"] | "";
  const codeOk = CODE_RE.test(setup.code);
  const formalOk = setup.pilot || setup.ethics;
  const canStart = codeOk && !!kind && formalOk;

  const begin = async () => {
    setError("");
    if (!canStart || !kind) return;
    setPhase("prepare");
    try {
      const seed = newSeed();
      const { bank: b } = await prepareBank(setStatus, 1);
      setBank(b);
      const loaded = STUDY_SCENES.filter((s) => b.questions.some((q) => q.sceneId === s));
      if (!loaded.length) throw new Error(`No scene supplied any question. ${b.shortages.map((s) => `${s.sceneId}: ${s.reason}`).join("; ")}`);
      const conditions = conditionsFor(setup.group, setup.group === "normal" && setup.simulatedArm);
      const index = store.indexFor(setup.group, setup.pilot);
      const p = planSession({ bank: b, conditions, participantIndex: index, seed, loaded });
      const rec: Participant = { code: setup.code, group: setup.group, category: setup.group === "cvd" ? setup.category : "unknown", consent: true,
        simulatedArm: setup.group === "normal" && setup.simulatedArm, correctionKind: kind, correctionSeverity: setup.severity,
        conditionOrder: [...new Set(p.main.map((t) => t.condition))], pilot: setup.pilot, startedAt: Date.now(), completedAt: null, bankHash: b.hash, seed };
      store.addParticipant(rec);
      setParticipant(rec); setPlan(p);
      setPhase(p.practice.length ? "practice-intro" : "main");
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); setPhase("details"); }
  };

  const stop = () => { setPhase("stopped"); };
  const finish = () => { if (participant) store.complete(participant.code, Date.now()); setPhase("done"); };

  if (phase === "intro") return (
    <Card title="Colour and 3D scene understanding study">
      <p>This study measures whether a colour-correction aid helps people identify meaningful objects (signals, hazards, instructions) in four 3D scenes: {ALL_FOUR}.</p>
      <p>You will see a scene and answer short questions by choosing a numbered marker. It takes about 20–30 minutes. <b>Participation is voluntary and you can stop at any time.</b></p>
      <p className="st-note">This is a research prototype. Nothing here is a diagnosis or a clinical colour-vision test.</p>
      <button className="sv-pill" onClick={() => setPhase("consent")}>Continue</button><Nav />
    </Card>);

  if (phase === "consent") return (
    <Card title="Consent">
      <ul>
        <li>I take part voluntarily and may stop at any time without giving a reason.</li>
        <li>Only an anonymous code, my group, an optional self-reported colour-vision category, my answers, confidence ratings and response times are stored.</li>
        <li>No name, email address, medical record or other identifying information is collected.</li>
        <li>Data stays on this device unless the researcher exports it. It can be deleted from the results page.</li>
        <li>My self-reported category is not clinically verified.</li>
      </ul>
      <label className="st-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I have read this and agree to take part.</label>
      <p><button className="sv-pill" disabled={!consent} onClick={() => setPhase("details")}>Continue</button></p>
    </Card>);

  if (phase === "details") return (
    <Card title="About you (optional details)">
      <p className="st-note">Do not enter your name. The code below is generated for you; use it to refer to your data.</p>
      <label className="st-row">Anonymous participant code <input value={setup.code} maxLength={16} aria-invalid={!codeOk} onChange={(e) => setSetup({ ...setup, code: e.target.value.trim() })} /></label>
      {!codeOk && <p className="lv-flag">Use 3–16 letters, digits or dashes. No names.</p>}
      <fieldset className="st-row"><legend>Participant group</legend>
        {([["cvd", "CVD (colour vision deficiency)"], ["normal", "Normal colour vision"]] as const).map(([v, l]) => (
          <label key={v}><input type="radio" name="group" checked={setup.group === v} onChange={() => setSetup({ ...setup, group: v, simulatedArm: v === "cvd" ? false : setup.simulatedArm })} /> {l}</label>))}
      </fieldset>
      {setup.group === "cvd" && <label className="st-row">Colour-vision category (self-reported, optional)
        <select value={setup.category} onChange={(e) => setSetup({ ...setup, category: e.target.value as CvdCategory })}>
          {CATEGORIES.map((c) => <option key={c.v} value={c.v}>{c.label}</option>)}</select></label>}
      <details className="st-researcher"><summary>Researcher settings</summary>
        <label className="st-row">Correction profile (what the Corrected condition is computed for)
          <select value={kind} onChange={(e) => setSetup({ ...setup, kind: e.target.value as Setup["kind"] })}>
            <option value="">choose…</option><option value="protan">protan</option><option value="deutan">deutan</option><option value="tritan">tritan</option></select></label>
        <label className="st-row">Severity (0–1) <input type="number" min={0} max={1} step={0.1} value={setup.severity}
          onChange={(e) => setSetup({ ...setup, severity: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })} /></label>
        <label className="st-check"><input type="checkbox" checked={setup.pilot} onChange={(e) => setSetup({ ...setup, pilot: e.target.checked })} /> Pilot run (results labelled PILOT)</label>
        {!setup.pilot && <label className="st-check"><input type="checkbox" checked={setup.ethics} onChange={(e) => setSetup({ ...setup, ethics: e.target.checked })} /> Institutional ethics approval and consent process are in place for this formal run</label>}
        {setup.group === "normal" && <label className="st-check"><input type="checkbox" checked={setup.simulatedArm} onChange={(e) => setSetup({ ...setup, simulatedArm: e.target.checked })} /> Add the simulated-CVD conditions (controls only; analysed separately)</label>}
      </details>
      {!kind && <p className="lv-flag">Choose a correction profile under Researcher settings (needed when the category is unknown).</p>}
      {error && <p className="lv-flag" role="alert">{error}</p>}
      <p><button className="sv-pill" disabled={!canStart} onClick={begin}>Start</button></p>
    </Card>);

  if (phase === "prepare") return <Card title="Preparing"><p role="status">{status || "Preparing scenes…"}</p></Card>;

  if (phase === "practice-intro" && plan) return (
    <Card title="Practice">
      <p>First, {plan.practice.length} practice question(s). They are not part of the results. You will see the correct answers after the practice block.</p>
      <p>Each question shows the scene with numbered markers. Click the marker (or the object) that answers the question, then rate how confident you are (1 = guess, 5 = certain). You have {TRIAL_LIMIT_S} s per question; you can also press “I can’t tell”.</p>
      <button className="sv-pill" onClick={() => setPhase("practice")}>Start practice</button>
    </Card>);

  if (phase === "practice-review" && plan) return (
    <Card title="Practice answers">
      <ul>{practiceLog.map(({ q, answer }) => <li key={q.question.id}>{q.question.prompt} — you chose {answer ? `marker ${q.optionOrder.indexOf(answer) + 1}` : "no answer"}; correct was marker {q.optionOrder.indexOf(q.question.correctAnswer) + 1}.</li>)}</ul>
      <p>From now on answers are not shown. {plan.main.length} questions follow.</p>
      <button className="sv-pill" onClick={() => setPhase("main")}>Start the study</button>
    </Card>);

  if ((phase === "practice" || phase === "main") && plan && participant) {
    const items = phase === "practice" ? plan.practice : plan.main;
    return <Runner key={phase} items={items} practice={phase === "practice"} participant={participant} total={plan.main.length}
      onStop={stop} onPracticeLog={setPracticeLog}
      onDone={() => (phase === "practice" ? setPhase("practice-review") : finish())} />;
  }

  if (phase === "done") return (
    <Card title="Thank you">
      <p>You have finished. Your responses were stored on this device under code <b>{participant?.code}</b>. No correct answers are shown.</p>
      <p><a href="#/study/results">Results (researcher)</a> · <button className="sv-pill" onClick={() => { go("#/study"); location.reload(); }}>New participant</button></p>
    </Card>);

  if (phase === "stopped") return (
    <Card title="Stopped">
      <p>You stopped the session. Responses so far are kept under code <b>{participant?.code}</b> and marked as incomplete. You may delete them now.</p>
      <p><button className="sv-pill" onClick={() => { if (participant) store.deleteParticipant(participant.code); location.reload(); }}>Delete my responses</button>{" "}
        <button className="sv-pill" onClick={() => location.reload()}>Keep and exit</button></p>
    </Card>);
  return null;
}

function Runner(p: { items: PlannedTrial[]; practice: boolean; participant: Participant; total: number; onStop(): void; onDone(): void; onPracticeLog(l: { q: PlannedTrial; answer: string | null }[]): void }) {
  const { items, participant } = p;
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"preparing" | "answering" | "confidence">("preparing");
  const [picked, setPicked] = useState<{ id: string; mode: "scene" | "list" } | null>(null);
  const [failure, setFailure] = useState("");
  const reg = useRef<Map<string, RegObject>>(new Map());
  const stim = useRef<Stimulus | null>(null), shown = useRef<number | null>(null), answeredAt = useRef<number | null>(null);
  const log = useRef<{ q: PlannedTrial; answer: string | null }[]>([]);
  const cur = items[i];
  const correction = useMemo(() => ({ kind: participant.correctionKind, severity: participant.correctionSeverity }), [participant]);

  useEffect(() => { if (!items.length) p.onDone(); }, [items.length]);

  const record = (answer: string | null, confidence: number | null, reason = "") => {
    const t = makeTrial(cur, participant, { answer, confidence, inputMode: picked?.mode ?? null, shownAtMs: shown.current, answeredAtMs: answeredAt.current,
      stimulus: stim.current, labelOf: (id) => labelOfReg(reg.current.get(id)), invalidReason: reason, now: Date.now() });
    store.addTrial(t);
    if (p.practice) log.current.push({ q: cur, answer });
    setPicked(null); stim.current = null; shown.current = null; answeredAt.current = null;
    if (i + 1 >= items.length) { if (p.practice) p.onPracticeLog(log.current); p.onDone(); } else { setI(i + 1); setPhase("preparing"); }
  };

  // time limit
  useEffect(() => {
    if (phase !== "answering") return;
    const t = setTimeout(() => record(null, null, ""), TRIAL_LIMIT_S * 1000);
    return () => clearTimeout(t);
  }, [phase, i]);

  if (!cur) return null;
  const q = cur.question;
  const order = cur.optionOrder;
  const choose = (id: string, mode: "scene" | "list") => { if (phase !== "answering") return; answeredAt.current = performance.now(); setPicked({ id, mode }); setPhase("confidence"); };

  return (
    <div className="st-run" data-testid="study-run" data-phase={phase} data-practice={p.practice}>
      <div className="st-top">
        <span>{p.practice ? "Practice" : "Question"} {i + 1} of {items.length}</span>
        <button className="sv-pill" onClick={p.onStop}>Stop session</button>
      </div>
      <Stage sceneId={q.sceneId} question={q} condition={cur.condition} group={participant.group} correction={correction} optionOrder={order}
        markersOn={phase === "answering"} onPick={(id) => choose(id, "scene")} onFailure={setFailure}
        onScene={(sim) => { reg.current = new Map(registryOf(sim.scene, sim.labels).map((r) => [r.id, r])); }}
        onReady={(s) => {
          if (shown.current !== null || phase !== "preparing") return;
          const bad = validateQuestion(q, reg.current);
          stim.current = s;
          if (bad) { record(null, null, bad); return; }
          shown.current = performance.now(); setPhase("answering");
        }} />
      <div className="st-panel" aria-live="polite">
        {failure && <p className="lv-flag" role="alert">{failure}</p>}
        {phase === "preparing" && !failure && <p role="status">Preparing the view…</p>}
        {phase === "answering" && <>
          <p className="st-prompt" data-testid="prompt">{q.prompt}</p>
          <div className="st-options" role="group" aria-label="Answer options">
            {order.map((id, k) => <button key={id} className="sv-pill" data-testid="option" onClick={() => choose(id, "list")}>Marker {k + 1}</button>)}
            <button className="sv-pill" data-testid="skip" onClick={() => { answeredAt.current = null; record(null, null); }}>I can’t tell</button>
          </div>
        </>}
        {phase === "confidence" && picked && <>
          <p className="st-prompt">You chose marker {order.indexOf(picked.id) + 1}. How confident are you?</p>
          <div className="st-options" role="group" aria-label="Confidence 1 to 5">
            {[1, 2, 3, 4, 5].map((c) => <button key={c} className="sv-pill" data-testid="confidence" onClick={() => record(picked.id, c)}>{c}{c === 1 ? " (guess)" : c === 5 ? " (certain)" : ""}</button>)}
          </div>
        </>}
      </div>
    </div>
  );
}
