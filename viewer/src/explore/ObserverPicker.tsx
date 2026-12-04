// Observer select, portalled into the top bar (inline when there is no shell).
import { createPortal } from "react-dom";
import { PROFILE_PREFIX } from "../appState";
import type { PresetObs, SavedProfile } from "../screens";
import { useShell } from "../ui/shellContext";

export interface ObserverLists { presets: PresetObs[]; profiles: SavedProfile[] }

export function ObserverPicker({ value, lists, onChange }: { value: string; lists: ObserverLists; onChange(id: string): void }) {
  const { barSlot } = useShell();
  const { presets, profiles } = lists;
  const known = presets.some((o) => o.id === value) || profiles.some((p) => p.observer_id === value);
  const select = (
    <label className="sv-pill"><span>observer</span>
      <select aria-label="observer" value={value} onChange={(e) => { onChange(e.target.value); e.target.blur(); }}>
        {!known && <option value={value}>{value}</option>}
        {(["train", "held-out"] as const).map((g) => (
          <optgroup key={g} label={g}>
            {presets.filter((o) => (o.split === "train") === (g === "train"))
              .map((o) => <option key={o.id} value={o.id}>{`${o.id} ${o.model}/${o.kind} ${o.severity.toFixed(2)}`}</option>)}
          </optgroup>
        ))}
        {profiles.length > 0 && (
          <optgroup label="calibrated profile">
            {profiles.map((p) => (
              <option key={p.id} value={p.observer_id.startsWith(PROFILE_PREFIX) ? p.observer_id : `${PROFILE_PREFIX}${p.id}`}>
                {`${p.observer_id} ${p.kind} ${p.severity.toFixed(2)}`}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  );
  return barSlot ? createPortal(select, barSlot) : <div className="sv-topright">{select}</div>;
}
