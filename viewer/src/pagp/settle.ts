// When may the solver gate be released after a PAGP request? Only on evidence that the PAGP work has ended:
//   1. the service replied: it replies only after the request's job has returned; or
//   2. the service itself reports that no PAGP work is running (GET /activity).
// Elapsed time and a failed connection are NOT evidence. Work requests are therefore never aborted: a slow one is only
// reported. If no evidence can be had (service hung or gone), corrections stay held until the service reports idle, or
// until the user explicitly resumes them (pagpHold.resume). That override gives up the guarantee, and says so.

/** the service did not answer at all (as opposed to answering with an error) */
export class Unreachable extends Error {}

/** "slow" limits only change what is shown; nothing is aborted or released when they pass. Mutable for tests. */
export const LIMITS = { describeSlowMs: 15000, runSlowMs: 180000, pollMs: 1000, activityMs: 5000 };

export async function readReply<T>(r: Response, path: string): Promise<T> {
  if (!r.ok) {
    let detail: unknown = "";
    try { detail = (await r.json()).detail; } catch { /* no body */ }
    const text = typeof detail === "string" ? detail : detail ? JSON.stringify(detail).slice(0, 300) : "";
    throw new Error(text || `the PAGP service answered ${path} with HTTP ${r.status} and no explanation`);
  }
  return (await r.json()) as T;
}

// ---- what is shown while corrections wait for PAGP ----
let notice: string | null = null;
let abandon: (() => void) | null = null;
/** the user overrode a hold: start nothing new until the service reports idle */
let distrusted = false;
const listeners = new Set<() => void>();
const show = (text: string | null) => { if (text !== notice) { notice = text; listeners.forEach((f) => f()); } };

export const pagpHold = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  /** why corrections are being held longer than usual, or null */
  get: () => notice,
  /** the user's override: let corrections go on although PAGP is not confirmed stopped */
  resume() { if (notice) abandon?.(); },
  /** tests only */
  reset() { abandon = null; distrusted = false; show(null); },
};

/** anything but "idle" and "busy" is no evidence either way; the three kinds differ only in what can be said */
type Activity = "idle" | "busy" | "timeout" | "no-connection" | "unrecognised";

/** only a well-formed "not busy" from the PAGP service counts as idle */
async function activity(base: string): Promise<Activity> {
  let r: Response;
  const signal = AbortSignal.timeout(LIMITS.activityMs);
  try {
    r = await fetch(`${base}/activity`, { signal });
  } catch {
    return signal.aborted ? "timeout" : "no-connection";
  }
  try {
    const body = r.ok ? await r.json() : null;
    if (body?.service !== "pagp-live") return "unrecognised";
    return body.busy === false ? "idle" : "busy";
  } catch {
    return signal.aborted ? "timeout" : "unrecognised";
  }
}

/** why the check before sending got no usable answer */
const unanswered = (base: string, why: "timeout" | "no-connection" | "unrecognised") => ({
  "timeout": `the PAGP service at ${base} did not answer the activity check within ${LIMITS.activityMs / 1000} s; it may be running and still working`,
  "no-connection": `the connection to the PAGP service at ${base} was refused or failed (a browser does not say which); it may not be running`,
  "unrecognised": `what answers at ${base} gave a reply that is not a PAGP activity reply`,
})[why];

/** Send one /describe or /run. Resolves or rejects only when the gate holding it may be released (see above).
 *  Call it inside SolverGate.exclusive, one at a time. */
export async function settledPost<T>(base: string, path: string, body: unknown, slowMs: number): Promise<T> {
  // asked first: without a usable answer nothing is sent, and this request holds nothing
  const before = await activity(base);
  if (before !== "idle" && before !== "busy") {
    throw new Unreachable(`${unanswered(base, before)} (${path}). Nothing was sent`);
  }
  if (before === "busy" && distrusted) throw new Error(`PAGP was not started: the service still reports work running`);
  distrusted = false;

  /** the caller has been answered, normally or by an override: from then on nothing more may be sent or shown */
  let over = false;
  const stopIfOver = () => { if (over) throw new Error("PAGP request abandoned"); };
  let slow: ReturnType<typeof setTimeout> | undefined;
  const say = (text: string) => { if (!over) show(text); };

  /** wait for `times` idle answers in a row, one poll apart. Returns only if the request was not abandoned meanwhile:
   *  abandoning throws, so no caller can mistake it for "idle" and carry on. */
  const untilIdle = async (times: number) => {
    for (let idle = 0; ;) {
      stopIfOver();
      idle = (await activity(base)) === "idle" ? idle + 1 : 0;
      stopIfOver();
      if (idle >= times) return;
      await new Promise((r) => setTimeout(r, LIMITS.pollMs));
    }
  };

  const work = async (): Promise<T> => {
    if (before === "busy") {
      say("the PAGP service is still running earlier work");
      await untilIdle(1);
      show(null);
    }
    stopIfOver(); // the last check before sending; nothing is awaited between it and the request
    slow = setTimeout(() => say(`PAGP has not replied to ${path} after ${slowMs / 1000} s and may still be working`), slowMs);
    let r: Response;
    try {
      r = await fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    } catch {
      clearTimeout(slow);
      say(`the connection to PAGP failed during ${path}: its work is not confirmed stopped. Restart the PAGP service if it has ended`);
      await untilIdle(2); // twice: the request may only just be arriving
      throw new Unreachable(`no answer from the PAGP service at ${base} (${path}): the connection failed before a reply. The service has since reported that no PAGP work is running; there is no result`);
    }
    if (r.status === 409) { // our request did nothing, but someone else's is running
      say("the PAGP service is busy with another request");
      await untilIdle(1);
    }
    return readReply<T>(r, path);
  };

  const overridden = new Promise<never>((_, reject) => {
    abandon = () => {
      over = true; // at once, not when the caller gets to run: an answer already on its way must find it set
      distrusted = true;
      reject(new Error(`corrections were resumed by the user while PAGP (${path}) was not confirmed stopped; no result`));
    };
  });
  try {
    return await Promise.race([work(), overridden]);
  } finally {
    over = true;
    clearTimeout(slow);
    abandon = null;
    show(null);
  }
}
