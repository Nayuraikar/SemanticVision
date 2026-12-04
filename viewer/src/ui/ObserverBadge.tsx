// The active observer, always in the top bar. Click to change it.
import { useEffect, useState } from "react";
import { go, useOptionalAppState } from "../appState";
import { fetchObservers, fetchProfiles } from "../screens";

async function describe(id: string): Promise<string> {
  const [presets, profiles] = await Promise.all([fetchObservers().catch(() => []), fetchProfiles().catch(() => [])]);
  const o = presets.find((p) => p.id === id) ?? profiles.find((p) => p.observer_id === id);
  return o ? ` · ${o.kind} ${o.severity.toFixed(2)}` : "";
}

export function ObserverBadge() {
  const state = useOptionalAppState(), observerId = state?.observerId ?? null;
  const [detail, setDetail] = useState({ id: "", text: "" });
  useEffect(() => {
    if (!observerId) return;
    let live = true;
    describe(observerId).then((text) => { if (live) setDetail({ id: observerId, text }); }).catch(() => {});
    return () => { live = false; };
  }, [observerId]);
  if (!state) return null;
  return (
    <button className="sv-pill" data-testid="active-observer" title="Change observer" onClick={() => go("#/observer")}>
      {observerId ? `Observer ${observerId}${detail.id === observerId ? detail.text : ""}` : "No observer"}
    </button>
  );
}
