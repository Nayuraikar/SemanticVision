// One /correct request with a deadline: the signal is aborted and the promise rejects after TIMEOUT_MS, even if the
// transport ignores the signal. abort() cancels it early (observer change, leaving the scene).
export const TIMEOUT_MS = 30_000;

export class RequestTimeout extends Error {
  constructor(ms: number) { super(`no reply within ${ms / 1000} s`); this.name = "RequestTimeout"; }
}

export function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms = TIMEOUT_MS) {
  const ctl = new AbortController();
  let cancel!: (reason: Error) => void;
  const cancelled = new Promise<never>((_, no) => { cancel = no; });
  const stop = (reason: Error) => { ctl.abort(reason); cancel(reason); };
  const timer = setTimeout(() => stop(new RequestTimeout(ms)), ms);
  return {
    promise: Promise.race([run(ctl.signal), cancelled]).finally(() => clearTimeout(timer)),
    abort: () => { clearTimeout(timer); stop(new Error("request cancelled")); },
  };
}
