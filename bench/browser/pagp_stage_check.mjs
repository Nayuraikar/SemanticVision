// Behaviour checks of the PAGP panel in the RUNNING app (viewer :5173, correction server :8000, PAGP service).
// node bench/browser/pagp_stage_check.mjs <stage 1|2|3> <outdir> [pagp-port]     exits 1 if any check fails
// Stage 2 also needs the fault service (see pagp_stage2.mjs). Needs Google Chrome and Node 22 or later.
import { open, sleep, CORS, Q, BTN, OPEN, PLAYBTN, RUN, PANEL } from "./cdp.mjs";
import fs from "node:fs";
const [stage, out, port = "8010"] = process.argv.slice(2);
const checks = [];
const check = (name, ok, evidence = "") => { checks.push({ name, ok: !!ok, evidence }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${evidence ? `  [${evidence}]` : ""}`); };
const num = (s) => Number(String(s).replace(/,/g, ""));

const STAGES = {
  async 1(b) {
    await b.click(OPEN); await b.until(`!!document.querySelector('#sv-pagp [data-testid="live-E"]')`);
    // playing: ages and lags are shown, nothing old is called fresh; loop restarts are crossed
    const samples = [];
    for (let i = 0; i < 60; i++) { samples.push(await b.js(PANEL)); await sleep(100); }
    const fresh = samples.filter((s) => s.freshness === "fresh");
    check("playing: frames show ID, step, age and lag", fresh.length > 40 && fresh.every((s) => /^F\d+ · step [\d,]+ · \d+\.\d s old · \d+ steps? behind$/.test(s.frame)), fresh.at(-1)?.frame);
    check("playing: no frame older than 1.0 s is called fresh", fresh.every((s) => num(s.frame.match(/([\d.]+) s old/)[1]) <= 1.05));
    check("workload always names its source frame", samples.every((s) => !s.source || /From frame F\d+ \(step [\d,]+\)/.test(s.source)), samples.at(-1).source);
    check("workload never quotes a past run", samples.every((s) => !/regenerated|last run/i.test(JSON.stringify(s.work))));
    const total = await b.js(`Number(document.querySelector('input[aria-label="scrub"]').max)`);
    await b.js(`(() => { const i = document.querySelector('input[aria-label="scrub"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, String(${total - 90})); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await sleep(300);
    if ((await b.js(`${PLAYBTN}.textContent`)) === "Play") await b.click(PLAYBTN);
    await b.click(BTN("Live", ".sv-dock"));
    const wrap = []; for (let i = 0; i < 60; i++) { wrap.push(await b.js(PANEL)); await sleep(80); }
    const wrapBad = wrap.filter((s) => s.freshness === "fresh" && (num(s.frame.match(/step ([\d,]+)/)[1]) - num(s.now.Playback.match(/step ([\d,]+)/)[1]) > 12));
    const steps = wrap.map((s) => num(s.now.Playback.match(/step ([\d,]+)/)[1]));
    check("loop restart: a frame from before the jump is never shown as current", steps.some((v, i) => i && v < steps[i - 1] - 500) && wrapBad.length === 0, `wrapped: ${steps[0]} … ${Math.max(...steps)} … ${steps.at(-1)}; bad samples ${wrapBad.length}`);
    // hung solver
    const held = []; b.intercept.set("/correct", (id) => held.push(id)); await sleep(2600);
    const hung = await b.js(PANEL);
    check("hung solver: frame is marked STALE with age and lag", hung.freshness === "stale" && /^STALE F\d+ .* s old · [\d,]+ steps behind/.test(hung.frame), hung.frame);
    check("hung solver: Run is disabled and frame values are dimmed", hung.disabled === true && await b.js(`[...document.querySelectorAll('#sv-pagp section[aria-label="viewer state"] dd.pg-old')].length >= 3`));
    await sleep(2000); const hung2 = await b.js(PANEL);
    check("hung solver: workload marked OLD once its frame differs and is >3 s old", /^OLD · /.test(hung2.source) || /identical/.test(hung2.source), hung2.source);
    await b.shot("s1-stale");
    b.intercept.delete("/correct"); for (const id of held) await b.send("Fetch.continueRequest", { requestId: id }).catch(() => {});
    await b.until(`document.querySelector('#sv-pagp [data-testid="live-frame"]').dataset.freshness === "fresh"`, 15000);
    check("solver recovers: frame is fresh again", true);
    // reopen
    const before = num((await b.js(PANEL)).frame.match(/F(\d+)/)[1]);
    await b.click(BTN("Close", "#sv-pagp header")); await sleep(4000);
    await b.js(`window.__paints = []; new MutationObserver(() => { const e = document.querySelector('#sv-pagp [data-testid="live-frame"]'); if (e) window.__paints.push(e.dataset.freshness + "|" + e.textContent); }).observe(document.querySelector('#sv-pagp'), { childList: true, subtree: true, characterData: true })`);
    await b.js(`${OPEN}.click()`); await sleep(1500);
    const paints = await b.js("window.__paints");
    const oldPainted = paints.filter((p) => { const m = p.match(/F(\d+)/); return m && num(m[1]) <= before; });
    check("reopen: nothing from before closing is painted", paints.length > 0 && oldPainted.length === 0, paints[0]);
    // run on a paused frame -> matches; resume -> earlier frame; paused label; unique IDs and full record
    if ((await b.js(`${PLAYBTN}.textContent`)) === "Pause") await b.click(PLAYBTN);
    await sleep(2500);
    const runOnce = async () => { await b.until(`!${RUN}.disabled`); const n = b.requests("/run").length; await b.click(RUN); await sleep(60); const during = await b.js(PANEL);
      await b.until(`${RUN}.textContent === "Run on current frame" && !!document.querySelector('#sv-pagp .pg-run')`, 150000); await sleep(600);
      const rq = b.requests("/run")[n]; return { during, rq, sent: JSON.parse(rq.body), reply: await b.responseBody(rq), after: await b.js(PANEL) }; };
    const a = await runOnce();
    const solved = b.requests("/correct").filter((r) => r.start < a.rq.start).some((r) => JSON.stringify(JSON.parse(r.body)) === JSON.stringify(a.sent.snapshot));
    check("run measured exactly a frame the solver had received", solved);
    check("paused scene: the new result says it matches the screen", a.after.relation === "matches" && /same frame as on screen/i.test(a.after.card), a.after.relation);
    const detail = await b.js(`document.querySelector('#sv-pagp .pg-run details').textContent`);
    check("run record keeps ID, frame, scene, observer config, dimensions, E and fingerprint",
      ["Run ID", "Frame", "Scene", "Observer", "Computed for", "Dimensions", "Input SHA-256", a.reply.workload_sha256, `E ${a.reply.E}`, `P ${a.reply.P}`, `B ${a.reply.B}`, a.reply.observer.id].every((t) => detail.includes(t)) && /severity|machado|brettel|vienot/.test(detail));
    // "Live" loops; plain Play after a seek stops at the end of the timeline
    await b.click(BTN("Live", ".sv-dock")); await sleep(3000);
    const moved = await b.js(PANEL);
    check("playback moved: the result is marked as an earlier frame", moved.relation === "earlier-frame" && /earlier frame, not what is on screen/i.test(moved.card), `${moved.relation}; result P ${a.reply.P}, latest workload P ${moved.work["Colour pairs (P)"]}`);
    check("scene is playing before the second run", /· playing$/.test((await b.js(PANEL)).now.Playback), (await b.js(PANEL)).now.Playback);
    const c = await runOnce();
    check("run during playback: playback says paused by PAGP while measuring", /paused by PAGP/.test(c.during.now.Playback), c.during.now.Playback);
    await b.click(`[...document.querySelectorAll('.sv-topleft button, .sv-topleft [role="radio"]')].find((x) => x.textContent.trim() === "Play")`); await sleep(4000);
    check("Watch -> Play: the result is not shown as current", (await b.js(PANEL)).relation === "other-state", (await b.js(PANEL)).relation);
    await b.click(`[...document.querySelectorAll('.sv-topleft button, .sv-topleft [role="radio"]')].find((x) => x.textContent.trim() === "Watch")`); await sleep(2000);
    const ids = await b.js(`[...document.querySelectorAll('#sv-pagp .pg-run')].map((c) => c.getAttribute("aria-label"))`);
    check("every run has a unique ID and its own frame", ids.length >= 2 && new Set(ids).size === ids.length && a.after.card.split("\n")[0] !== c.after.card.split("\n")[0], ids.join(", "));
    await b.shot("s1-after-runs");
  },
};

const b = await open(out, { pagpPort: Number(port), observer: Number(stage) === 3 ? "he-0-003" : "tr-0-001" });
try {
  const mod = Number(stage) === 1 ? STAGES[1] : (await import(`./pagp_stage${stage}.mjs`)).default;
  await mod(b, { check, num, checks, port: Number(port), out });
} catch (e) { check("script completed", false, String(e).slice(0, 300)); await b.shot("failure").catch(() => {}); }
check("no page errors", b.errors.length === 0, b.errors.slice(0, 2).join(" "));
fs.writeFileSync(`${out}/stage${stage}.json`, JSON.stringify(checks, null, 1));
console.log(`${checks.filter((c) => c.ok).length}/${checks.length} checks passed`);
b.close(); process.exit(checks.every((c) => c.ok) ? 0 : 1);
