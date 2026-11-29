// Keeps PAGP work and the correction solver from ever overlapping. The solver stops at a time budget, so sharing the
// machine with PAGP could change which colours it picks. While a PAGP job runs, the viewer sends no /correct request;
// a job starts only after the request in flight has finished. A job that talks to the service must not end before
// the service's work has (settle.ts). A timed run also pauses the simulation, so it measures
// the frame on screen and the shown correction cannot go stale underneath it.

export class SolverGate {
  private solving = 0;
  private holds = 0;
  private freezes = 0;
  private waiters: (() => void)[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();

  /** tests only: forget requests a finished test left hanging (the app keeps one gate for its whole life) */
  reset() { this.solving = this.holds = this.freezes = 0; this.waiters = []; this.queue = Promise.resolve(); }

  /** true: the frame loop must not send a correction request */
  get holding() { return this.holds > 0; }
  /** true: the frame loop must not advance the simulation */
  get frozen() { return this.freezes > 0; }

  /** Pause the simulation (not the solver) until the returned function is called. */
  pause(): () => void {
    this.freezes++;
    this.emit();
    let done = false;
    return () => { if (!done) { done = true; this.freezes--; this.emit(); } };
  }

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private emit() { for (const f of this.listeners) f(); }

  solveStarted() { this.solving++; }
  solveEnded() {
    this.solving = Math.max(0, this.solving - 1);
    if (!this.solving) for (const f of this.waiters.splice(0)) f();
  }

  private whenSolverIdle(ms: number): Promise<void> {
    if (!this.solving) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const done = () => { clearTimeout(timer); resolve(); };
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter((w) => w !== done);
        reject(new Error("the correction solver did not finish its request; PAGP was not started"));
      }, ms);
      this.waiters.push(done);
    });
  }

  /** Run one PAGP job at a time, alone. */
  exclusive<T>(job: () => Promise<T>, { waitMs = 20000 } = {}): Promise<T> {
    const run = async () => {
      this.holds++;
      this.emit();
      try {
        await this.whenSolverIdle(waitMs);
        return await job();
      } finally {
        this.holds--;
        this.emit();
      }
    };
    const out = this.queue.then(run, run);
    this.queue = out.catch(() => {});
    return out;
  }
}
