// Execution status on the simulation screen itself, visible with the panel open or closed.
import { useEffect, useState, useSyncExternalStore } from "react";
import { runner } from "./runner";
import { pagpHold } from "./settle";

export function RunStatus() {
  const { active } = useSyncExternalStore(runner.subscribe, runner.get);
  const held = useSyncExternalStore(pagpHold.subscribe, pagpHold.get);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [active]);
  const what = !active ? "" : active.phase === "capturing" ? "capturing the frame" : `measuring frame ${active.frameId}`;
  return (
    <>
      {active && (
        <p className="pg-status" role="status" aria-label="PAGP status">
          <b>Paused by PAGP</b> · {what} · {Math.max(0, Math.floor((now - active.startedAt) / 1000))} s
        </p>
      )}
      {held && (
        <div className="pg-hold" role="alert" aria-label="PAGP hold">
          <p><b>Corrections are waiting for PAGP</b>: {held}.</p>
          <button className="sv-pill" onClick={pagpHold.resume} title="PAGP work may then overlap corrections">
            Resume corrections anyway (PAGP may still be running)</button>
        </div>
      )}
    </>
  );
}
