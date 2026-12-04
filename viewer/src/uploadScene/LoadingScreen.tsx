// Loading screen: one row per stage. A bar shows a fraction only where the work reports one; otherwise it is
// indeterminate. Nothing is estimated.
import { StageTimes, type Stage } from "../activities/StageTimes";
import type { Progress } from "./analysis";
import type { LoadStage } from "./GLBLoader";

export type LoadingNow = LoadStage | Progress;
const ROWS: [string, string][] = [
  ["reading", "Reading the file"], ["parsing", "Parsing the model"], ["preparing", "Preparing meshes, textures and labels"],
  ["cache", "Looking for a saved analysis"], ["names", "Reading names"], ["cues", "Grouping identical meshes, cue rules"],
  ["model", "Loading the AI model"], ["classifying", "AI suggestions for unknown groups"],
];
const keyOf = (now: LoadingNow) => ("name" in now ? now.name : now.stage);

function detail(now: LoadingNow): { fraction: number | null; text: string; max: number; value: number } {
  if ("name" in now) {
    const f = now.fraction ?? null;
    return { fraction: f, text: f === null ? "" : `${Math.round(100 * f)}%`, max: 1, value: f ?? 0 };
  }
  if (now.stage === "classifying") return { fraction: now.done / Math.max(1, now.total), text: `${now.done} of ${now.total} groups`, max: now.total, value: now.done };
  if (now.stage === "model" && now.done) return { fraction: now.done, text: `${Math.round(100 * now.done)}% of the current file`, max: now.total, value: now.done };
  return { fraction: null, text: "", max: 1, value: 0 };
}

export function LoadingScreen({ now, stages }: { now: LoadingNow; stages: Stage[] }) {
  const at = ROWS.findIndex(([k]) => k === keyOf(now));
  const d = detail(now), analysing = "stage" in now;
  return (
    <div className="sv-panel sv-glass sv-loading sv-appear" role="status" aria-live="polite"
      {...(analysing ? { "data-testid": "analysis", "data-state": "running" } : {})}>
      <h3>Preparing your scene</h3>
      <ol>
        {ROWS.map(([key, text], i) => (
          <li key={key} data-state={i < at ? "done" : i === at ? "active" : "pending"}>
            <i aria-hidden="true">{i < at ? "✓" : i === at ? <span className="sv-spinner" /> : "·"}</i>
            <span>{text}{i === at && d.text ? `: ${d.text}` : ""}</span>
            {i === at && <progress aria-label={analysing ? "scene analysis" : text} max={d.max}
              {...(d.fraction !== null ? { value: d.value } : {})} />}
          </li>
        ))}
      </ol>
      <StageTimes stages={stages} />
    </div>
  );
}
