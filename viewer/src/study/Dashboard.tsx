// #/study/results: local data only. Empty until real participants have been run; nothing here is sample data.
import { useState } from "react";
import { buildExport, download } from "./export";
import { computeMetrics, type Acc, type Num, type Slice } from "./stats";
import { createStore } from "./store";
import "./study.css";

const store = createStore();
const f = (v: number | null, d = 1) => (v === null ? "—" : v.toFixed(d));
const A = ({ a }: { a: Acc }) => <>{a.pct === null ? "no valid responses" : `${f(a.pct)}% (${a.correct}/${a.valid})`}{a.ci ? ` CI ${f(a.ci[0], 0)}–${f(a.ci[1], 0)}` : ""}{a.missing ? ` · missing ${a.missing}` : ""}{a.skipped ? ` · skipped ${a.skipped}, strict ${f(a.pctStrict)}%` : ""}</>;
const N = ({ n }: { n: Num }) => <>{n.n ? `${f(n.mean)} (median ${f(n.median)}, n=${n.n})` : "no data"}</>;

function Cells({ title, cells }: { title: string; cells: { key: string; acc: Acc }[] }) {
  return <><h4>{title}</h4>{cells.length ? <table><tbody>{cells.map((c) => <tr key={c.key}><th scope="row">{c.key}</th><td><A a={c.acc} /></td></tr>)}</tbody></table> : <p>no data</p>}</>;
}

function SliceView({ s }: { s: Slice }) {
  const imp = s.simulated ? s.improvementSim : s.improvement;
  const [from, to] = s.simulated ? ["sim_uncorrected", "sim_corrected"] : ["uncorrected", "corrected"];
  const matrix = s.confusion.slice(0, 12);
  return (
    <section className="sv-panel sv-glass st-card" data-testid="slice" data-pilot={s.pilot}>
      <h3 className={s.pilot ? "pilot" : ""}>{s.label}{s.pilot ? " — pilot data, not a formal result" : ""}</h3>
      <p>Participants {s.participants} (completed {s.completedParticipants}) · recorded trials {s.trials}</p>
      <p><b>Overall accuracy:</b> <A a={s.overall} />{s.chance !== null ? ` · chance ≈ ${f(s.chance, 0)}%` : ""} · error rate {f(s.errorRatePct)}%</p>
      <p><b>Critical-object accuracy:</b> <A a={s.critical} /> · non-critical: <A a={s.nonCritical} /></p>
      <Cells title="By condition" cells={s.byCondition} />
      <Cells title="By environment" cells={s.byScene} />
      {s.group === "cvd" && <Cells title="By self-reported CVD category (never pooled without these rows)" cells={s.byCvdCategory} />}
      <Cells title="By task category" cells={s.byCategory} />
      <Cells title="By difficulty" cells={s.byDifficulty} />
      <h4>{to} vs {from}</h4>
      <p data-testid="paired">Paired participants: {imp.nPaired}. {imp.meanDiff !== null ? `Mean difference ${f(imp.meanDiff)} percentage points` : ""}
        {imp.ci ? ` (95% CI ${f(imp.ci[0])} to ${f(imp.ci[1])})` : ""}{imp.p !== null ? `, p = ${imp.p.toFixed(4)}` : ""}. {imp.note}</p>
      <h4>Response time (ms)</h4>
      <p>All: <N n={s.responseMs.all} /> · correct: <N n={s.responseMs.correct} /> · incorrect: <N n={s.responseMs.incorrect} /></p>
      {s.responseMs.byCondition.map((c) => <p key={c.key}>{c.key}: <N n={c.ms} /></p>)}
      <h4>Confidence (1–5)</h4>
      <p>All: <N n={s.confidence.all} /> · missing {s.confidence.missing}</p>
      {s.confidence.byCondition.map((c) => <p key={c.key}>{c.key}: <N n={c.c} /></p>)}
      <h4>Confusion matrix (errors only: what it was → what was chosen)</h4>
      {matrix.length ? <table><thead><tr><th>truth</th><th>chosen</th><th>count</th></tr></thead><tbody>
        {matrix.map((c) => <tr key={c.truth + c.chosen}><td>{c.truth}</td><td>{c.chosen}</td><td>{c.count}</td></tr>)}</tbody></table> : <p>no errors recorded</p>}
      <h4>Corrected-trial stimulus check</h4>
      <p>{s.corrected.trials} corrected trials; {s.corrected.withVisibleChange} showed a changed object or cue; {s.corrected.notReady} not ready (excluded as invalid).</p>
    </section>
  );
}

export function StudyDashboard() {
  const [rev, setRev] = useState(0);
  const data = store.all();
  void rev;
  const m = computeMetrics(data.participants, data.trials);
  const at = () => Date.now();
  const out = () => buildExport(data.participants, data.trials, at());
  return (
    <div className="sv-page st-dash" data-testid="study-dashboard">
      <h2 className="sv-title">Study results (this device only)</h2>
      <p className="st-note">Data never leaves this browser unless you export it. Self-reported CVD categories are not clinically verified. Pilot data is labelled and is not a formal result. The 90% figure is a research target, not a finding.</p>
      <p><b>Participants:</b> {m.totalParticipants} · <b>Completed trials:</b> {m.totalTrials} · <a href="#/study">back to study</a></p>
      <p>
        <button className="sv-pill" disabled={!m.totalParticipants} onClick={() => { const o = out(); download("participants.csv", o.participantsCsv, "text/csv"); download("trials.csv", o.trialsCsv, "text/csv"); download("practice_trials.csv", o.practiceCsv, "text/csv"); }}>Export CSV</button>{" "}
        <button className="sv-pill" disabled={!m.totalParticipants} onClick={() => { const o = out(); download("metrics.json", o.metricsJson, "application/json"); download("study_data.json", o.allJson, "application/json"); }}>Export JSON</button>{" "}
        <button className="sv-pill" disabled={!m.totalParticipants} onClick={() => { if (confirm("Delete ALL locally stored study data? This cannot be undone.")) { store.deleteAll(); setRev((n) => n + 1); } }}>Delete all local data</button>
      </p>
      {!m.slices.length && <p data-testid="empty">No participant data stored on this device yet.</p>}
      {m.slices.map((s) => <SliceView key={s.label} s={s} />)}
    </div>
  );
}
