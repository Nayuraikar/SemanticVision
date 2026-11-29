// Close-up card: pick a safety-lamp group, flip view C between uncorrected and corrected, read the drawn pixels.
import type { CloseTarget } from "../closeup";
import type { CloseReading, ModelMatch } from "../closeupRead";
import type { Rgb8 } from "../deltaE";
import { Switch } from "../../ui/Switch";

const GROUPS: [CloseTarget["kind"], string][] = [
  ["signal", "Traffic signals"], ["vehicle", "Vehicle brake lights and indicators"], ["warning", "Hazard and warning lamps"],
];
const MODEL: Record<ModelMatch, string> = {
  both: "yes", neither: "no", "a only": "no: first lamp only", "b only": "no: second lamp only", unknown: "unknown",
};
const fmt = (v: number | null) => (v === null ? "–" : v.toFixed(1));
const change = (b: number | null, c: number | null) =>
  b === null || c === null ? "" : Math.abs(c - b) < 0.5 ? "no change" : c > b ? "▲ easier to tell apart" : "▼ harder to tell apart";

function Chip({ rgb }: { rgb: Rgb8 | null }) {
  if (!rgb) return <span className="sv-note">hidden</span>;
  return (
    <span className="sv-pixel">
      <i style={{ background: `rgb(${rgb.join(",")})` }} aria-hidden="true" />{rgb.join(", ")}
    </span>
  );
}

export function CloseUp({ targets, selected, onSelect, uncorrected, onUncorrected, reading, onClose }: {
  targets: CloseTarget[]; selected: string; onSelect(id: string): void;
  uncorrected: boolean; onUncorrected(v: boolean): void; reading: CloseReading | null; onClose(): void;
}) {
  const current = targets.find((t) => t.id === selected);
  const data = reading?.target === selected ? reading : null;
  return (
    <section className="sv-glass sv-closeup" aria-label="lamp close-up" data-reading={data ? JSON.stringify(data) : ""}>
      <header>
        <label className="sv-pill"><span>close-up</span>
          <select aria-label="close-up target" value={selected} onChange={(e) => onSelect(e.target.value)}>
            {!current && <option value={selected}>not in the scene now</option>}
            {GROUPS.map(([kind, label]) => (
              <optgroup key={kind} label={label}>
                {targets.filter((t) => t.kind === kind).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <Switch label="show uncorrected in C" checked={uncorrected} onChange={onUncorrected} />
        <button className="sv-pill" onClick={onClose}>Back to overview</button>
      </header>
      {!current && <p className="sv-note">This target is not in the scene at this time.</p>}
      {current && !data && <p className="sv-note">Reading screen pixels…</p>}
      {data && !data.hasCorrection && <p className="sv-note">Waiting for the correction: C is still uncorrected.</p>}
      {data && (
        <>
          <table className="sv-table" aria-label="lamp pixels">
            <thead><tr><th>lamp</th><th>now</th><th>face read</th><th>B pixel</th><th>C pixel</th><th>ΔE00 B→C</th></tr></thead>
            <tbody>
              {data.lamps.map((l) => (
                <tr key={l.id}>
                  <td>{l.id}</td><td>{l.lit ? "lit" : "off"}{l.corrected === false ? " · not corrected" : ""}</td>
                  <td>{l.face ?? "–"}{l.modelFace === null ? "" : l.modelFace ? " · model face" : " · not model face"}</td>
                  <td><Chip rgb={l.B} /></td><td><Chip rgb={l.C} /></td><td>{fmt(l.dE)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.pairs.length > 0 && (
            <table className="sv-table" aria-label="lamp pairs">
              <thead>
                <tr><th>pair</th><th>kind</th><th>same face</th><th>correction's model face?</th><th>ΔE00 in B</th><th>ΔE00 in C</th><th /></tr>
              </thead>
              <tbody>
                {data.pairs.flatMap((p) => {
                  const name = <><td>{`${p.a} / ${p.b}`}</td><td>{p.type}</td></>;
                  if (!p.faces.length) {
                    return [<tr key={`${p.a}|${p.b}`}>{name}<td colSpan={5}>unavailable: no face direction is visible on both lamps</td></tr>];
                  }
                  const noModel = p.faces.every((f) => f.model !== "both");
                  return p.faces.map((f) => (
                    <tr key={`${p.a}|${p.b}|${f.face}`}>
                      {name}<td>{f.face}</td>
                      <td>{MODEL[f.model]}{noModel ? " (model face unavailable)" : ""}</td>
                      <td>{fmt(f.B)}</td><td>{fmt(f.C)}</td><td>{change(f.B, f.C)}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          )}
        </>
      )}
      <p className="sv-note">
        Magnified view of the correction solved for the overview camera. Values are read from the drawn pixels (one point
        per lamp face). Two lamps are compared only on the same face direction; faces can differ from one another. The
        model face is the one the correction was calculated for. Lamps look easier to tell apart here than at overview size.
      </p>
    </section>
  );
}
