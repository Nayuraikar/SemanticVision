// Which loading step is running. Only the file read reports a fraction; parsing does not, so its bar is indeterminate.
import type { LoadStage } from "./GLBLoader";

const TEXT = { reading: "Reading the file", parsing: "Parsing the model", preparing: "Preparing meshes and labels" };

export function LoadProgress({ stage }: { stage: LoadStage }) {
  const text = TEXT[stage.name];
  return (
    <div className="sv-progress sv-appear" aria-live="polite">
      <span>{text}{stage.fraction != null ? ` ${Math.round(100 * stage.fraction)}%` : "…"}</span>
      <progress aria-label={text} max={1} {...(stage.fraction != null ? { value: stage.fraction } : {})} />
    </div>
  );
}
