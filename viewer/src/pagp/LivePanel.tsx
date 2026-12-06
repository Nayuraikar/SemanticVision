// The PAGP side panel of the simulation screen. Four kinds of information, always labelled:
//   LIVE        the viewer's own state and the frame it sends to the correction solver
//   CALCULATED  the shape of that frame's colour-difference problem (unmodified core code, in the PAGP service)
//   MEASURED    PAGP runs on a copy of a frame, this browser session only
//   RECORDED    the saved benchmark sessions and correctness evidence (historical, never overwritten)
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BACKENDS, backendInfo, fmtInt, fmtMs, fmtX, sci, type BackendId } from "./data";
import type { SolverGate } from "./gate";
import {
  STALE_AFTER_MS, frameContent, frameState, freshness, sameState, seconds, stateText,
  type Freshness, type LiveFrame, type StateKey,
} from "./frames";
import {
  API_VERSION, Unreachable, fetchStatus, postDescribe, sessionRuns,
  type Description, type ObserverInfo, type RunReply, type RunResult, type ServiceStatus, type SessionRun,
} from "./liveClient";
import { useRemembered } from "./memory";
import { Recorded } from "./Recorded";
import { runner } from "./runner";
import "./pagp.css";

export interface ViewerState {
  sceneId: string; sceneTitle: string; playMode: boolean; step: number; playing: boolean;
  environment: string; environmentKind: "environment" | "lighting" | "fixed";
  observerId: string; observer: ObserverInfo | null;
  /** a PAGP run has paused the simulation */
  pausedByPagp: boolean;
}
export type { LiveFrame };
export interface LivePanelProps {
  view: ViewerState; frame: LiveFrame | null; gate: SolverGate;
  /** the owning viewer will pause and hand off its next solver frame when a run starts */
  captureOnStart?: boolean;
  /** calibration summary for "profile:<id>" observers; null for presets */
  profileFor(observerId: string): Promise<unknown>;
}

export const DESCRIBE_EVERY_MS = 1500;
const RETRY_MS = 5000;

const keyOf = (v: ViewerState): StateKey =>
  ({ sceneId: v.sceneId, observerId: v.observerId, environment: v.environment, playMode: v.playMode });
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** a described frame older than this, and no longer equal to the latest one, is shown as old */
export const WORKLOAD_OLD_MS = 3000;

function useNow(everyMs = 250) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(t); }, [everyMs]);
  return now;
}

const Tag = ({ kind, children }: { kind: "live" | "calculated" | "measured" | "recorded"; children: ReactNode }) =>
  <span className={`pg-tag pg-tag-${kind}`}>{children}</span>;
const num = (v: number, digits = 3) => v.toFixed(digits);

function useService() {
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true, timer: ReturnType<typeof setTimeout> | undefined;
    fetchStatus().then((s) => {
      if (s.version !== API_VERSION) throw new Error("the running PAGP service is an older version: stop it and start it again");
      if (live) { setStatus(s); setError(""); }
    })
      .catch((e) => { if (live) { setStatus(null); setError(message(e)); timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS); } });
    return () => { live = false; clearTimeout(timer); };
  }, [attempt]);
  return { status, error, lost: useCallback(() => { setStatus(null); setAttempt((n) => n + 1); }, []) };
}

function frameLine(frame: LiveFrame | null, f: Freshness): string {
  if (f.kind === "none") return "waiting for a frame (frames come from the correction requests)";
  if (f.kind === "other-state") return "waiting for a frame of what is on screen now";
  const id = `${frame!.id} · step ${fmtInt(frame!.step)}`;
  if (f.kind === "held") return `${id} · the frame PAGP paused on`;
  const age = `${seconds(f.ageMs)} old · ${fmtInt(f.lag)} step${f.lag === 1 ? "" : "s"} behind`;
  return f.kind === "stale" ? `STALE ${id} · ${age}. No newer frame: corrections have stopped arriving.` : `${id} · ${age}`;
}

function ViewerNow({ view, frame, fresh }: { view: ViewerState; frame: LiveFrame | null; fresh: Freshness }) {
  // values read from a frame are shown only for a frame of this state, and marked when it is old
  const shown = fresh.kind === "none" || fresh.kind === "other-state" ? null : frame;
  const light = shown?.snapshot.lighting as undefined | { white_point?: number[]; exposure?: number; fog_density?: number | null };
  const old = fresh.kind === "stale" ? "pg-old" : undefined;
  const o = view.observer;
  const playback = view.pausedByPagp && (view.playMode || view.playing) ? "paused by PAGP" : view.playMode ? "" : view.playing ? "playing" : "paused";
  return (
    <section aria-label="viewer state">
      <h3>Now in the viewer <Tag kind="live">live</Tag></h3>
      <dl className="pg-dl">
        <dt>Scene</dt><dd>{view.sceneTitle}</dd>
        <dt>Playback</dt><dd>{view.playMode ? "Play" : "Watch"} · step {fmtInt(view.step)}{playback && ` · ${playback}`}</dd>
        <dt>Observer</dt><dd>{view.observerId || "none"}{o ? ` · ${o.model} ${o.kind} · severity ${num(o.severity, 2)}` : " · not loaded"}</dd>
        <dt>{view.environmentKind === "lighting" ? "Lighting" : "Environment"}</dt>
        <dd>{view.environmentKind === "fixed" ? "fixed in this scene" : view.environment}</dd>
        <dt>Latest frame</dt><dd data-testid="live-frame" data-freshness={fresh.kind} className={old ? "pg-stale-note" : undefined}>{frameLine(frame, fresh)}</dd>
        {shown && (
          <>
            <dt className={old}>White point</dt><dd className={old}>{light?.white_point ? light.white_point.map((v) => num(v)).join(", ") : "D65 default"}</dd>
            <dt className={old}>Exposure · fog</dt><dd className={old}>{light?.exposure === undefined ? "1 (default)" : num(light.exposure, 2)} · {light?.fog_density ? light.fog_density : "none"}</dd>
            <dt className={old}>Objects</dt><dd className={old} data-testid="live-objects">{shown.snapshot.objects?.length ?? 0} in view of {shown.sceneObjects} in the scene</dd>
          </>
        )}
      </dl>
    </section>
  );
}

interface Described { frame: LiveFrame; content: string; value: Description }

function Workload({ view, described, latest, now, error, online }: {
  view: ViewerState; described: Described | null; latest: string | null; now: number; error: string; online: boolean;
}) {
  const d = described && sameState(frameState(described.frame), keyOf(view)) ? described : null;
  const same = !!d && d.content === latest;
  const age = d ? now - d.frame.at : 0;
  const old = !!d && !same && age > WORKLOAD_OLD_MS;
  return (
    <section aria-label="frame workload">
      <h3>Frame workload <Tag kind="calculated">calculated</Tag></h3>
      {!online ? <p className="pg-empty">Needs the PAGP service.</p> : !d ? <p className="pg-empty">{error || "Waiting for a frame of what is on screen now…"}</p> : (
        <>
          <p className={`pg-small ${old ? "pg-stale-note" : ""}`} data-testid="workload-source">
            {old && "OLD · "}From frame <b>{d.frame.id}</b> (step {fmtInt(d.frame.step)}) · {same ? "identical to the latest frame" : `${seconds(age)} old; the latest frame differs`}
          </p>
          <dl className={`pg-dl ${old ? "pg-old" : ""}`}>
            <dt>Colours (E)</dt><dd data-testid="live-E">{fmtInt(d.value.E)}</dd>
            <dt>Colour pairs (P)</dt><dd data-testid="live-P">{fmtInt(d.value.P)}</dd>
            <dt>Observers (M)</dt><dd data-testid="live-M" title={d.value.solver_observers.map((o) => `${o.id} ${o.kind} ${num(o.severity, 2)}`).join("\n")}>
              {d.value.M}{d.value.held_out_substitution ? " training observers (selected one is held out)" : ""}</dd>
            <dt>Per candidate</dt><dd data-testid="live-distances">{d.value.M} × {fmtInt(d.value.P)} = {fmtInt(d.value.distances_per_candidate)} distances</dd>
          </dl>
          {error && <p className="pg-small pg-stale-note">Update failed: {error}</p>}
        </>
      )}
    </section>
  );
}

const observerText = (o: ObserverInfo) => `${o.id} ${o.model} ${o.kind} ${num(o.severity, 3)}${o.k === undefined ? "" : ` (k ${num(o.k)}, s_L ${num(o.s_L!)}, s_C ${num(o.s_C!)})`}`;

/** Does a past result describe the frame on screen? Only an identical, current frame counts. */
export function resultRelation(run: SessionRun, view: ViewerState, latest: string | null): "matches" | "earlier-frame" | "other-state" {
  if (!sameState(run.key, keyOf(view))) return "other-state";
  return latest !== null && run.content === latest ? "matches" : "earlier-frame";
}
const RELATION = {
  "matches": "same frame as on screen",
  "earlier-frame": "earlier frame, not what is on screen",
  "other-state": "other scene, observer, lighting or mode",
};

/** how the backend actually ran, from what the timed process reported */
export function ranAs(x: RunResult): string {
  if (!x.ok || x.threads_used === null) return `asked: ${x.setting}`;   // nothing trustworthy about how it ran
  const threads = (n: number, asked: number | null) =>
    asked !== null && n !== asked ? `${n} of ${asked} threads (ran serially: small input)` : `${n} thread${n === 1 ? "" : "s"}`;
  const redone = x.fallback_pairs === null ? "" : ` · ${fmtInt(x.fallback_pairs)} pairs redone on the CPU`;
  if (x.backend === "metal") return `GPU: ${x.gpu_candidates} candidates${redone}`;
  if (x.backend === "hybrid") {
    const cpu = x.cpu_candidates ? `CPU: ${x.cpu_candidates} candidates, ${threads(x.threads_used, x.threads_requested)}` : "CPU: nothing";
    return `${cpu} · GPU: ${x.gpu_candidates} candidates${redone}`;
  }
  return threads(x.threads_used, x.threads_requested);
}

function correctnessCell(x: RunResult): string {
  if (!x.ok) return `FAILED: ${x.error ?? "no reason reported"}`;
  const c = x.correctness!;
  return c.standard === "tolerance" ? `within tolerance, max ${sci(c.max_diff_seq_de00)}` : x.backend === "seq" ? "reference, matches Python" : "bit-identical";
}

function Results({ run, r }: { run: SessionRun; r: RunReply }) {
  const failed = r.results.filter((x) => !x.ok).length;
  const skipped = BACKENDS.filter((b) => !r.results.some((x) => x.backend === b.id));
  return (
    <>
      {failed > 0 && <p className="pg-fail" role="status">{failed} of {r.results.length} backends failed</p>}
      <div className="pg-scroll"><table className="pg-table" aria-label={`results of run ${run.id}`}>
        <thead><tr><th>backend · how it ran</th><th>median</th><th>vs seq</th><th>correctness</th></tr></thead>
        <tbody>{r.results.map((x) => (
          <tr key={x.backend} data-failed={!x.ok}>
            <td><i className="pg-key" style={{ background: backendInfo(x.backend).color }} />{backendInfo(x.backend).label}<small className="pg-ran">{ranAs(x)}</small></td>
            <td title={x.ok ? `P95 ${fmtMs(x.p95_ms)}, ${x.samples} calls` : undefined}>{x.ok ? fmtMs(x.median_ms) : "no timing"}</td>
            <td>{x.ok ? fmtX(x.speedup) : "–"}</td>
            <td>{correctnessCell(x)}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {skipped.length > 0 && <p className="pg-small">Not selected: {skipped.map((b) => b.label).join(", ")}</p>}
    </>
  );
}

function RunCard({ run, view, latest }: { run: SessionRun; view: ViewerState; latest: string | null }) {
  const r = run.reply, relation = resultRelation(run, view, latest);
  return (
    <article className="pg-run" data-current={!!r && relation === "matches"} data-relation={relation} data-failed={!r || r.results.some((x) => !x.ok)} aria-label={`PAGP run ${run.id}`}>
      <p><b>{run.frameId ? `Frame ${run.frameId}` : "No frame captured"}</b>{run.step !== null && ` · step ${fmtInt(run.step)}`} {r && <span className="pg-relation">{RELATION[relation]}</span>}<br />
        <span className="pg-small">{run.sceneTitle} · {run.key.observerId}{r && ` · ${fmtInt(r.B)} × ${r.M} × ${fmtInt(r.P)} = ${fmtInt(r.distances)} distances · ${r.E} colours`}</span></p>
      {!r && <p className="pg-fail" role="alert">Run failed: {run.error}</p>}
      {r && <Results run={run} r={r} />}
      <details className="pg-details">
        <summary>Run details</summary>
        <dl className="pg-dl">
          <dt>Run ID</dt><dd>{run.id}</dd>
          <dt>{r ? "Measured" : "Failed"}</dt><dd>{r ? r.measured_at : run.endedAt}</dd>
          <dt>Frame</dt><dd>{run.frameId ? `${run.frameId}${r ? ` (solver frame no. ${r.frame})` : ""}, step ${run.step}` : "none"}</dd>
          <dt>Scene</dt><dd>{run.sceneTitle} · {run.key.environment} · {run.key.playMode ? "Play" : "Watch"}</dd>
          {r ? (
            <>
              <dt>Observer</dt><dd>{observerText(r.observer)}</dd>
              <dt>Computed for</dt><dd>{r.solver_observers.map((o) => <div key={o.id}>{observerText(o)}</div>)}</dd>
              <dt>Dimensions</dt><dd>B {r.B} · M {r.M} · P {r.P} · E {r.E} · {fmtInt(r.distances)} distances</dd>
              <dt>Input SHA-256</dt><dd><code>{r.workload_sha256}</code></dd>
              <dt>Settings asked</dt><dd>{r.results.map((x) => <div key={x.backend}>{x.backend}: {x.setting}</div>)}</dd>
              <dt>Timed output</dt><dd>reported only when identical to the checked output with stable repeats</dd>
              <dt>Conditions</dt><dd>{r.conditions.power.includes("AC Power") ? "AC power" : r.conditions.power.includes("Battery") ? "battery" : "power unknown"}, Low Power Mode {r.conditions.low_power_mode === "1" ? "ON" : r.conditions.low_power_mode === "0" ? "off" : "unknown"}; one round while the 3D view drew: a spot check, not a benchmark</dd>
              <dt>Candidates</dt><dd>regenerated by the deterministic search; not the live solver’s batches</dd>
            </>
          ) : <><dt>Observer</dt><dd>{run.key.observerId}</dd></>}
        </dl>
      </details>
    </article>
  );
}

export function LivePanel({ view, frame, gate, profileFor, captureOnStart = false }: LivePanelProps) {
  const { status, error: serviceError, lost } = useService();
  const runs = useSyncExternalStore(sessionRuns.subscribe, sessionRuns.get);
  const [described, setDescribed] = useState<Described | null>(null);
  const [describeError, setDescribeError] = useState("");
  const [wanted, setWanted] = useRemembered<BackendId[]>("run-backends", BACKENDS.map((b) => b.id));
  const running = useSyncExternalStore(runner.subscribe, runner.get).active !== null;
  const [wide, setWide] = useRemembered("wide", false);
  const [earlier, setEarlier] = useRemembered("earlier-open", false);
  const root = useRef<HTMLDivElement>(null);
  // clicks on plain panel text keep keyboard focus in the panel, so the keys never reach the simulation
  useEffect(() => { const panel = root.current?.closest("aside"); if (panel) panel.tabIndex = -1; }, []);
  useEffect(() => { runner.panel(true); return () => runner.panel(false); }, []);
  const frameRef = useRef(frame), viewRef = useRef(view), alive = useRef(true);
  frameRef.current = frame; viewRef.current = view;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const now = useNow();
  const fresh = freshness(frame, keyOf(view), view.step, now, view.pausedByPagp);
  /** content of the frame that is current right now; null while there is none or it is stale */
  const latest = useMemo(() => (frame ? frameContent(frame) : null), [frame]);
  const current = fresh.kind === "fresh" || fresh.kind === "held" ? latest : null;

  // keep the calculated workload in step with the frame: only changed content, at most one request at a time, and
  // sooner when the scene, observer or lighting changed. The gate keeps it from overlapping a solve.
  const describing = useRef({ busy: false, at: 0, key: "", content: "" });
  useEffect(() => {
    const s = describing.current;
    if (!status || !frame || s.busy || running || !sameState(frameState(frame), keyOf(viewRef.current)) || Date.now() - frame.at > STALE_AFTER_MS) return;
    const key = stateText(frameState(frame));
    if (key === s.key && Date.now() - s.at < DESCRIBE_EVERY_MS) return;
    const text = frameContent(frame);
    if (text === s.content) return;
    s.busy = true;
    gate.exclusive(async () => postDescribe(frame.snapshot, await profileFor(frame.snapshot.observer_id)))
      .then((value) => {
        s.content = text;
        if (alive.current) { setDescribed({ frame, content: text, value }); setDescribeError(""); }
      })
      .catch((e) => {
        if (!alive.current) return;
        setDescribeError(message(e));
        if (e instanceof Unreachable) lost(); // the service stopped answering
      })
      .finally(() => { s.busy = false; s.at = Date.now(); s.key = key; });
  }, [frame, status, running, gate, profileFor, lost]);

  const run = () => void runner.start({
    asked: { key: keyOf(view), sceneTitle: view.sceneTitle }, backends: wanted, profileFor,
    onError: (e) => { if (e instanceof Unreachable) lost(); },
  });

  const ready = !!status && status.available.length > 0 && (captureOnStart || fresh.kind === "fresh");
  return (
    <div className="pg-embed" data-wide={wide} ref={root}>
      <button className="pg-filter" aria-pressed={wide} onClick={() => setWide(!wide)}>Wider panel</button>
      <ViewerNow view={view} frame={frame} fresh={fresh} />
      <Workload view={view} described={described} latest={current} now={now} error={describeError} online={!!status} />

      <section aria-label="run PAGP">
        <h3>PAGP execution <Tag kind="measured">measured</Tag></h3>
        {!status ? (
          <div role="status">
            <p className="pg-empty">PAGP service unavailable{serviceError ? `: ${serviceError}` : ""}. Start it from the repository root:</p>
            <pre>.venv/bin/python -m bench.pagp_live</pre>
          </div>
        ) : (
          <>
            {status.build_error && <p className="pg-callout pg-callout-warn">Native kernel not built: {status.build_error}</p>}
            <fieldset className="pg-toggles" disabled={running}>
              <legend>Backends</legend>
              {BACKENDS.map((b) => {
                const there = status.available.includes(b.id);
                return (
                  <label key={b.id} title={there ? status.settings[b.id] : "not in this build"}>
                    <input type="checkbox" disabled={b.id === "seq" || !there} checked={there && (b.id === "seq" || wanted.includes(b.id))}
                      onChange={(e) => setWanted(e.target.checked ? [...wanted, b.id] : wanted.filter((x) => x !== b.id))} />
                    <i style={{ background: b.color }} />{b.label}{there ? "" : " (unavailable)"}
                  </label>
                );
              })}
            </fieldset>
            <p className="pg-small">All backends supported by this native build are listed above and selected by default. OpenMP is the SMP CPU backend; Rayon is not implemented here.</p>
            <button className="sv-btn sv-btn-primary pg-run-button" disabled={!ready || running} onClick={run} title="Pauses the simulation while it runs">
              {running ? "Run in progress…" : "Run on current frame"}
            </button>
          </>
        )}
        {runs.length === 0 ? <p className="pg-empty">No PAGP run yet.</p> : (
          <>
            <h4>Latest run <small>(past, not live)</small></h4>
            <RunCard run={runs[0]} view={view} latest={current} />
            {runs.length > 1 && (
              <details className="pg-details" open={earlier}><summary onClick={(e) => { e.preventDefault(); setEarlier(!earlier); }}>Earlier results ({runs.length - 1})</summary>
                {runs.slice(1).map((r) => <RunCard key={r.id} run={r} view={view} latest={current} />)}</details>
            )}
          </>
        )}
      </section>

      <Recorded />
    </div>
  );
}
