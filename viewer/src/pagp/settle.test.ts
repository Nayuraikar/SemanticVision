// The release rule of the solver gate: a delayed, timed-out or lost PAGP request keeps corrections held until there is
// evidence that the PAGP work has ended. The service is a stand-in whose replies the test controls.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SolverGate } from "./gate";
import { LIMITS, Unreachable, pagpHold, settledPost } from "./settle";

const BASE = "http://svc";
const saved = { ...LIMITS };
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (b: unknown, status = 200) => ({ ok: status < 400, status, json: async () => b }) as Response;

let state: "idle" | "busy" | "dead" | "other";
let posts: { init: RequestInit; reply(b: unknown, status?: number): void; drop(): void }[];

beforeEach(() => {
  Object.assign(LIMITS, { pollMs: 5, activityMs: 50 });
  state = "idle"; posts = []; pagpHold.reset();
  vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith("/activity")) {
      if (state === "dead") return Promise.reject(new TypeError("refused"));
      return Promise.resolve(state === "other" ? json({ detail: "not found" }, 404) : json({ service: "pagp-live", busy: state === "busy" }));
    }
    return new Promise<Response>((resolve, reject) => posts.push({
      init: init!, reply: (b, status) => resolve(json(b, status)), drop: () => reject(new TypeError("connection reset")),
    }));
  }));
});
afterEach(() => { pagpHold.reset(); Object.assign(LIMITS, saved); vi.unstubAllGlobals(); });

/** one gated request; `settled` is what it ended with, once it has */
function start(slowMs = 20) {
  const gate = new SolverGate(), out = { gate, settled: null as null | { value?: unknown; error?: Error } };
  gate.exclusive(() => settledPost(BASE, "/run", {}, slowMs))
    .then((value) => { out.settled = { value }; }, (error) => { out.settled = { error }; });
  return out;
}
const held = (j: ReturnType<typeof start>) => { expect(j.settled).toBeNull(); expect(j.gate.holding).toBe(true); };
const sent = () => vi.waitFor(() => expect(posts.length).toBe(1));
const done = (j: ReturnType<typeof start>) => vi.waitFor(() => { expect(j.settled).not.toBeNull(); expect(j.gate.holding).toBe(false); });

describe("releasing the solver gate after a PAGP request", () => {
  it("never aborts the request; past the limit it only reports, and the late reply completes it", async () => {
    const j = start();
    await sent(); state = "busy";
    expect(posts[0].init.signal).toBeUndefined();
    await pause(80);
    held(j);
    expect(pagpHold.get()).toMatch(/has not replied to \/run after 0\.02 s and may still be working/);
    posts[0].reply({ B: 1 });
    await done(j);
    expect(j.settled).toEqual({ value: { B: 1 } });
    expect(pagpHold.get()).toBeNull();
  });

  it("releases at once on an error reply: the job has returned", async () => {
    const j = start();
    await sent(); posts[0].reply({ detail: "PAGP service error: boom" }, 500);
    await done(j);
    expect(j.settled!.error!.message).toBe("PAGP service error: boom");
  });

  it("stays held after a lost connection while the service still reports work, then releases", async () => {
    const j = start();
    await sent(); state = "busy"; posts[0].drop();
    await pause(60);
    held(j);
    expect(pagpHold.get()).toMatch(/not confirmed stopped/);
    state = "idle";
    await done(j);
    expect(j.settled!.error).toBeInstanceOf(Unreachable);
    expect(j.settled!.error!.message).toMatch(/^no answer from the PAGP service .* since reported that no PAGP work is running/);
  });

  it("stays held while the service is gone or something else answers, until a service reports idle", async () => {
    const j = start();
    await sent(); state = "dead"; posts[0].drop();
    await pause(60);
    held(j);
    state = "other";
    await pause(30);
    held(j);
    state = "idle";                                   // restarted
    await done(j);
  });

  it("sends nothing and holds nothing when the service is not there", async () => {
    state = "dead";
    const j = start();
    await done(j);
    expect(posts).toEqual([]);
    expect(j.settled!.error!.message).toMatch(/Nothing was sent/);
  });

  it("waits for work that is already running before sending", async () => {
    state = "busy";
    const j = start();
    await pause(40);
    held(j);
    expect(posts).toEqual([]);
    state = "idle";
    await sent(); posts[0].reply({});
    await done(j);
  });

  it("on 409 stays held until the other request's work has ended", async () => {
    const j = start();
    await sent(); state = "busy"; posts[0].reply({ detail: "PAGP is busy with another request" }, 409);
    await pause(60);
    held(j);
    state = "idle";
    await done(j);
    expect(j.settled!.error!.message).toBe("PAGP is busy with another request");
  });

  // an override must end the abandoned request: whatever it was waiting for, nothing is sent afterwards
  it.each([1, 20])("override during the wait before sending: the request is never sent (poll %i ms)", async (pollMs) => {
    LIMITS.pollMs = pollMs;
    state = "busy";
    const j = start();
    await vi.waitFor(() => expect(pagpHold.get()).toMatch(/still running earlier work/));
    pagpHold.resume();
    await done(j);
    expect(j.settled!.error!.message).toMatch(/resumed by the user/);
    await pause(60);
    expect(posts).toEqual([]);                        // still busy
    state = "idle";
    await pause(60);
    expect(posts).toEqual([]);                        // nor once the other work has ended
  });

  it("override as the service turns idle, in the same instant: still never sent", async () => {
    let answer!: (r: Response) => void, asked = 0;
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      urls.push(url);
      if (!url.endsWith("/activity")) return new Promise<Response>(() => {});
      return ++asked === 1 ? Promise.resolve(json({ service: "pagp-live", busy: true }))
        : new Promise<Response>((r) => { answer = r; });
    }));
    const j = start();
    await vi.waitFor(() => expect(asked).toBe(2));
    answer(json({ service: "pagp-live", busy: false }));   // the idle answer is on its way ...
    pagpHold.resume();                                     // ... when the user overrides
    await done(j);
    await pause(60);
    expect(urls.filter((u) => !u.endsWith("/activity"))).toEqual([]);
  });

  it.each([["409", "idle"], ["409", "busy"], ["lost connection", "idle"], ["lost connection", "busy"]] as const)(
    "override during the %s wait: releases, and sends nothing more (service then %s)", async (kind, later) => {
      const j = start();
      await sent(); state = "busy";
      if (kind === "409") posts[0].reply({ detail: "PAGP is busy with another request" }, 409);
      else posts[0].drop();
      await vi.waitFor(() => expect(pagpHold.get()).toMatch(kind === "409" ? /busy with another request/ : /not confirmed stopped/));
      held(j);
      pagpHold.resume();
      await done(j);
      expect(j.settled!.error!.message).toMatch(/resumed by the user/);
      state = later;
      await pause(60);
      expect(posts.length).toBe(1);
      expect(pagpHold.get()).toBeNull();
    });

  it.each([
    ["timeout", /did not answer the activity check within 0\.05 s.*may be running and still working.*Nothing was sent/],
    ["network", /connection to the PAGP service .* was refused or failed.*Nothing was sent/],
    ["other", /not a PAGP activity reply.*Nothing was sent/],
  ])("says why nothing was sent: %s", async (how, message) => {
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (how === "network") return Promise.reject(new TypeError("Failed to fetch"));
      if (how === "other") return Promise.resolve(json({ detail: "not found" }, 404));
      return new Promise<Response>((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)));
    }));
    const j = start();
    await done(j);
    expect(j.settled!.error).toBeInstanceOf(Unreachable);
    expect(j.settled!.error!.message).toMatch(message);
    if (how === "timeout") expect(j.settled!.error!.message).not.toMatch(/refused|not running/);
  });

  it("cannot deadlock: the user may override, and PAGP then stays off until the service is idle", async () => {
    pagpHold.resume();                                // no hold: nothing to override
    const j = start();
    await sent(); state = "dead"; posts[0].drop();
    await vi.waitFor(() => expect(pagpHold.get()).not.toBeNull());
    pagpHold.resume();
    await done(j);
    expect(j.settled!.error!.message).toMatch(/resumed by the user .* not confirmed stopped/);
    state = "busy";
    const next = start();
    await done(next);
    expect(next.settled!.error!.message).toMatch(/not started: the service still reports work/);
    expect(posts.length).toBe(1);
    state = "idle";
    const after = start();
    await vi.waitFor(() => expect(posts.length).toBe(2));
    posts[1].reply({});
    await done(after);
  });
});
