// Time spent per loading and analysis stage. The last entry runs until finish().
import { useCallback, useEffect, useRef, useState } from "react";

export interface Stage { name: string; ms: number; running: boolean }

export function useStageTimes() {
  const list = useRef<{ name: string; from: number; ms: number | null }[]>([]);
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick((v) => v + 1), []);
  const close = (now: number) => {
    const last = list.current[list.current.length - 1];
    if (last && last.ms === null) last.ms = now - last.from;
  };
  const mark = useCallback((name: string) => {
    if (list.current[list.current.length - 1]?.name === name && list.current[list.current.length - 1].ms === null) return;
    const now = performance.now();
    close(now);
    list.current = [...list.current, { name, from: now, ms: null }];
    redraw();
  }, [redraw]);
  const finish = useCallback(() => { close(performance.now()); redraw(); }, [redraw]);
  const reset = useCallback(() => { list.current = []; redraw(); }, [redraw]);
  const running = list.current.some((s) => s.ms === null);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(redraw, 500);
    return () => clearInterval(id);
  }, [running, redraw]);
  const stages: Stage[] = list.current.map((s) => ({ name: s.name, ms: s.ms ?? performance.now() - s.from, running: s.ms === null }));
  return { stages, mark, finish, reset };
}

export function StageTimes({ stages }: { stages: Stage[] }) {
  if (!stages.length) return null;
  const total = stages.reduce((s, x) => s + x.ms, 0);
  return (
    <p className="sv-stages" data-testid="stage-times">
      {stages.map((s, i) => <span key={i} className="sv-tag" data-running={s.running}>
        {`${s.name} ${(s.ms / 1000).toFixed(2)} s${s.running ? "…" : ""}`}</span>)}
      <b>{` total ${(total / 1000).toFixed(2)} s`}</b>
    </p>
  );
}
