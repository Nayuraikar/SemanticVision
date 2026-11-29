// Stage 3 behaviour in the running app: runs across close/reopen, status outside the panel, keyboard isolation,
// remembered choices. Uses real key and mouse events.
import { sleep, Q, BTN, OPEN, PLAYBTN, RUN, PANEL } from "./cdp.mjs";

const KEYS = [[" ", "Space", 32, " "], ["ArrowRight", "ArrowRight", 39], ["ArrowLeft", "ArrowLeft", 37], ["2", "Digit2", 50, "2"],
  ["3", "Digit3", 51, "3"], ["0", "Digit0", 48, "0"], ["d", "KeyD", 68, "d"], ["i", "KeyI", 73, "i"], ["g", "KeyG", 71, "g"], ["?", "Slash", 191, "?"]];

export default async function (b, { check, num }) {
  /** WCAG contrast of an element's text against its own background (which must be opaque to be judged) */
  const contrast = (css) => b.js(`(() => { const s = getComputedStyle(document.querySelector(${JSON.stringify(css)})); const rgb = (c) => c.match(/[\\d.]+/g).map(Number);
    const lum = (c) => { const [r, g, bl] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
    const bg = rgb(s.backgroundColor); if (bg.length > 3 && bg[3] < 0.99) return 0; const a = lum(rgb(s.color)), z = lum(bg); return Math.round(10 * (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05)) / 10; })()`);
  const screen = () => b.js(`({ step: [...document.querySelectorAll('#sv-pagp dt')].find((d) => d.textContent === 'Playback')?.nextElementSibling.textContent ?? "",
    play: ${PLAYBTN}?.textContent, mode: document.querySelector('[role="radiogroup"][aria-label="view mode"] [aria-checked="true"]')?.textContent,
    scrub: document.querySelector('input[aria-label="scrub"]')?.value, panel: document.querySelector('#sv-pagp')?.dataset.open,
    sides: ['sv-inspector','sv-diagnostics'].map((i) => document.getElementById(i)?.dataset.open).join(), help: !!document.querySelector('.sv-help') && getComputedStyle(document.querySelector('.sv-help')).visibility !== 'hidden' })`);
  const pill = () => b.js(`(() => { const e = document.querySelector('[aria-label="PAGP status"]'); if (!e) return null; const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { text: e.textContent, outside: !e.closest('#sv-pagp'), visible: !!top && (top === e || e.contains(top)) }; })()`);
  const badge = () => b.js(`document.querySelector('button[aria-controls="sv-pagp"]').textContent`);
  const cards = () => b.js(`document.querySelectorAll('#sv-pagp .pg-run').length`);
  const close = () => b.click(BTN("Close", "#sv-pagp header"));
  const ready = () => b.until(`!!${RUN} && !${RUN}.disabled`, 60000);
  const part = (t) => `[...document.querySelectorAll('#sv-pagp .pg-part')].find((d) => d.firstElementChild.textContent === ${JSON.stringify(t)})`;
  const recSelect = (l) => `document.querySelector('#sv-pagp select[aria-label=${JSON.stringify(l)}]')`;
  /** A reopened panel is mounted anew. The recorded sections come from a static file; the backend checkboxes only after
   *  the service has answered /status, which is often later. Wait for both before using either. */
  const panelLoaded = () => b.until(`!!document.querySelector('#sv-pagp .pg-part') && document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input').length === 5`);

  // ---- keyboard isolation ----
  await b.click(PLAYBTN); await sleep(300); await b.click(OPEN); await panelLoaded(); await sleep(2000);
  const targets = [["a panel button", `${BTN("Wider panel")}`], ["a backend checkbox", `document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[1]`], ["a section summary", `${part("Architecture")}.firstElementChild`], ["a record selector", recSelect("backend")]];
  for (const [name, el] of targets) {
    await b.js(`${el}.focus()`); const before = await screen();
    for (const [k, c, v, t] of KEYS) if (!(name === "a section summary" && k === " ") && !(name === "a panel button" && k === " ") && !(name === "a record selector" && /^[a-z0-9? ]$/.test(k))) await b.key(k, c, v, t);
    await sleep(500); const after = await screen();
    check(`keys on ${name} do not touch the simulation`, JSON.stringify(before) === JSON.stringify(after), JSON.stringify(before) === JSON.stringify(after) ? after.step : `${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  }
  await b.click(`document.querySelector('#sv-pagp section[aria-label="viewer state"] h3')`);
  let before = await screen(); await b.key("ArrowRight", "ArrowRight", 39); await b.key(" ", "Space", 32, " "); await sleep(500);
  check("keys after clicking plain panel text stay in the panel", JSON.stringify(before) === JSON.stringify(await screen()), await b.js(`document.activeElement?.id || document.activeElement?.tagName`));
  const boxState = () => b.js(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[1].checked`);
  await b.js(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[1].focus()`); const box0 = await boxState(); await b.key(" ", "Space", 32, " ");
  check("Space still ticks a panel checkbox", (await boxState()) !== box0); await b.key(" ", "Space", 32, " ");
  await b.js(`${BTN("Wider panel")}.focus()`); await b.key("Escape", "Escape", 27);
  check("Escape in the panel closes it", (await screen()).panel === "false");
  await b.click(OPEN); await sleep(1500); await b.js(`${BTN("Wider panel")}.focus()`); await b.key("p", "KeyP", 80, "p");
  check("P in the panel closes it", (await screen()).panel === "false");
  await b.js(`document.activeElement.blur()`); const s0 = await b.js(`document.querySelector('input[aria-label="scrub"]').value`); await b.key("ArrowRight", "ArrowRight", 39); await sleep(600);
  check("outside the panel the shortcuts still work", (await b.js(`document.querySelector('input[aria-label="scrub"]').value`)) !== s0);

  // ---- remembered choices ----
  await b.click(OPEN); await panelLoaded();
  await b.click(BTN("Wider panel")); await b.click(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[2]`);
  await b.click(`${part("Backend comparison")}.firstElementChild`); await b.click(`${part("GPU and hybrid analysis")}.firstElementChild`);
  await b.setSelect(recSelect("backend"), "neon"); await b.setSelect(recSelect("workload"), "fog_all");
  const choices = () => b.js(`({ width: Math.round(document.querySelector('#sv-pagp').getBoundingClientRect().width), boxes: [...document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')].map((i) => i.checked),
    open: [...document.querySelectorAll('#sv-pagp .pg-part[open] > summary')].map((s) => s.textContent), backend: ${recSelect("backend")}.value, workload: ${recSelect("workload")}.value })`);
  await sleep(500); const chosen = await choices();
  await close(); await sleep(800); await b.click(OPEN); await panelLoaded(); await sleep(600);
  const again = await choices();
  check("width, run backends, open sections and record choices survive reopening", JSON.stringify(chosen) === JSON.stringify(again) && again.width === 900 && again.open.length === 2 && again.backend === "neon", JSON.stringify(again));
  await b.setSelect(Q('select[aria-label="scene"]'), "toy"); await sleep(2500); await b.setSelect(Q('select[aria-label="scene"]'), "traffic"); await sleep(2500);
  check("they also survive a scene change", JSON.stringify(await choices()) === JSON.stringify(chosen));
  await b.click(BTN("Wider panel")); await b.click(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[2]`);
  await b.click(`${part("Backend comparison")}.firstElementChild`); await b.click(`${part("GPU and hybrid analysis")}.firstElementChild`);

  // ---- a long run, closed and reopened while in progress ----
  await b.click(`[...document.querySelectorAll('[role="radio"]')].find((x) => x.textContent.trim() === "night")`); await sleep(4000);
  await b.click(BTN("Live", ".sv-dock")); await sleep(2000);
  await ready(); let n = b.requests("/run").length; const c0 = await cards();
  await b.click(RUN); await sleep(1500);
  let p = await pill();
  check("while running, 'Paused by PAGP' shows on the screen outside the panel", p && p.outside && p.visible && /^Paused by PAGP · (capturing the frame|measuring frame F\d+) · \d+ s$/.test(p.text), p?.text);
  const pillRatio = await contrast('[aria-label="PAGP status"]');
  check("the status text is readable (contrast at least 4.5:1)", pillRatio >= 4.5, `${pillRatio}:1`);
  check("playback row says paused by PAGP", /paused by PAGP$/.test((await screen()).step), (await screen()).step);
  await close(); await sleep(700); p = await pill();
  check("with the panel closed the status stays visible", p && p.visible, p?.text); await b.shot("s3-running-closed");
  await b.click(OPEN); await b.until(`!!${RUN}`); // the button, too, is rendered only after /status has answered
  const mid = await b.js(PANEL);
  check("reopened mid-run: the button shows the run and is disabled", mid.disabled === true && mid.button === "Run in progress…", mid.button);
  await b.click(RUN); await sleep(500);
  check("clicking again starts no second run and shows no error", b.requests("/run").length === n + 1 && !(await b.js(PANEL)).alert);
  await close();
  await b.until(`!document.querySelector('[aria-label="PAGP status"]')`, 150000); await sleep(800);
  check("a run ending with the panel closed leaves a mark on the PAGP button", /^PAGP(done|failed)$/.test(await badge()), await badge()); await b.shot("s3-done-badge");
  const badgeRatio = await contrast("span.pg-badge");
  check("the mark is readable (contrast at least 4.5:1)", badgeRatio >= 4.5, `${badgeRatio}:1`);
  const y0 = await b.js(`document.querySelector('input[aria-label="scrub"]').value`); await sleep(1500);
  check("the simulation resumes after the run", (await b.js(`document.querySelector('input[aria-label="scrub"]').value`)) !== y0);
  await b.click(OPEN); await b.until(`!!document.querySelector('#sv-pagp .pg-run')`); await sleep(500);
  check("opening shows the stored result and clears the mark", (await badge()) === "PAGP" && (await cards()) >= 1 && /Frame F\d+/.test((await b.js(PANEL)).card), (await b.js(PANEL)).card.split("\n")[0]);

  // closed immediately, before the frame is captured
  await ready(); n = b.requests("/run").length; await b.js(`${RUN}.click(); ${BTN("Close", "#sv-pagp header")}.click()`);
  await sleep(1000); await b.until(`!document.querySelector('[aria-label="PAGP status"]')`, 150000);
  check("closing before the frame is captured still completes the run", b.requests("/run").length === n + 1 && (await badge()) === "PAGPdone", await badge());

  // leaving the simulation screen in mid-run and coming back
  await b.click(OPEN); await ready(); n = b.requests("/run").length; await b.click(RUN);
  for (let i = 0; i < 80 && b.requests("/run").length === n; i++) await sleep(100);
  await b.js(`location.hash = "#/scenes"`); await sleep(1200); await b.js(`location.hash = "#/sim/traffic"`);
  await b.until(`!!${OPEN}`); await sleep(1000);
  const still = await pill();
  const correctedDuring = b.requests("/correct").filter((r) => { const run = b.requests("/run")[n]; return r.start > run.start && (!run.end || r.start < run.end); }).length;
  check("after leaving and returning, the run is still shown and corrections stay held", (!!still || !!b.requests("/run")[n].end) && correctedDuring === 0, still?.text ?? "already ended");
  await b.until(`!document.querySelector('[aria-label="PAGP status"]')`, 150000); await sleep(2000);
  await b.js(`if (document.querySelector('#sv-pagp').dataset.open !== "true") ${OPEN}.click()`); await b.until(`!!document.querySelector('#sv-pagp .pg-run')`);
  check("its result is stored", /Frame F\d+/.test((await b.js(PANEL)).card) && b.requests("/run").length === n + 1);
  const heavy = b.requests("/run").concat(b.requests("/describe")), solves = b.requests("/correct");
  const overlaps = heavy.flatMap((h) => solves.filter((c) => h.start < (c.end ?? 1e12) && c.start < (h.end ?? 1e12))).length;
  check("no correction request overlapped PAGP work", overlaps === 0, `${solves.length} corrections, ${heavy.length} PAGP requests, ${overlaps} overlaps`);
}
