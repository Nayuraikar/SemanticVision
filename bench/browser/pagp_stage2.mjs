// Stage 2 behaviour in the running app. Needs a current service on <pagp-port> and the fault service on 8012 with its
// mode file at <outdir>/fault_mode:
//   .venv/bin/python -m bench.browser.pagp_fault_service <outdir>/fault_mode 8012
//   node bench/browser/pagp_stage_check.mjs 2 <outdir> [pagp-port]
import { sleep, CORS, Q, BTN, OPEN, PLAYBTN, RUN, PANEL } from "./cdp.mjs";
import fs from "node:fs";

export default async function (b, { check, port, out }) {
  const mode = (m) => fs.writeFileSync(`${out}/fault_mode`, m);
  mode("none");
  const rows = () => b.js(`[...document.querySelectorAll('#sv-pagp .pg-run')][0] && [...document.querySelectorAll('#sv-pagp .pg-run')[0].querySelectorAll('tbody tr')].map((t) => ({ name: t.cells[0].childNodes[1].textContent, ran: t.querySelector('.pg-ran').textContent, time: t.cells[1].textContent, correct: t.cells[3].textContent, failed: t.dataset.failed, colour: getComputedStyle(t.cells[3]).backgroundColor }))`);
  const first = () => b.js(`document.querySelector('#sv-pagp .pg-run')?.innerText ?? ""`);
  const topId = () => b.js(`document.querySelector('#sv-pagp .pg-run')?.getAttribute("aria-label") ?? ""`);
  const ready = () => b.until(`!!${RUN} && !${RUN}.disabled`, 60000);
  const newResult = async (prev) => b.until(`(document.querySelector('#sv-pagp .pg-run')?.getAttribute("aria-label") ?? "") !== ${JSON.stringify(prev)} && !!${RUN} && ${RUN}.textContent === "Run on current frame"`, 150000);
  const run = async () => { await ready(); const prev = await topId(), n = b.requests("/run").length; await b.click(RUN); await newResult(prev); await sleep(500); return b.requests("/run")[n]; };
  await b.click(PLAYBTN); await sleep(300); await b.click(OPEN); await b.until(`!!document.querySelector('#sv-pagp [data-testid="live-E"]')`);

  // ---- what actually ran, real service ----
  let rq = await run(), reply = await b.responseBody(rq), table = await rows();
  const by = Object.fromEntries(reply.results.map((x) => [x.backend, x]));
  const ran = Object.fromEntries(table.map((t) => [t.name, t.ran]));
  check("all five backends pass, each with its timed output verified", reply.results.length === 5 && reply.results.every((x) => x.ok && x.timed_output_verified));
  check("OpenMP shows the threads it used", ran["OpenMP"] === `${by.omp.threads_used} threads`, ran["OpenMP"]);
  check("Metal shows its GPU candidates and CPU redo count", ran["Metal GPU"].startsWith(`GPU: ${reply.B} candidates`) && ran["Metal GPU"].replace(/,/g, "").includes(`${by.metal.fallback_pairs} pairs redone`), ran["Metal GPU"]);
  check("Hybrid shows the real CPU/GPU split and threads", by.hybrid.cpu_candidates + by.hybrid.gpu_candidates === reply.B && ran["Hybrid CPU + GPU"].startsWith(`CPU: ${by.hybrid.cpu_candidates} candidates, ${by.hybrid.threads_used} thread`) && ran["Hybrid CPU + GPU"].includes(`GPU: ${by.hybrid.gpu_candidates} candidates`), ran["Hybrid CPU + GPU"]);
  await b.shot("s2-ran-as");
  await b.setSelect(Q('select[aria-label="scene"]'), "toy"); await sleep(3000);
  await b.click(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[1]`);
  rq = await run(); reply = await b.responseBody(rq); table = await rows();
  const hy = reply.results.find((x) => x.backend === "hybrid");
  const hyText = table.find((t) => t.name === "Hybrid CPU + GPU").ran;
  check("tiny frame: a serial CPU part is shown as serial, not as 10 threads", hy.threads_used === 1 ? /1 of 10 threads \(ran serially/.test(hyText) : hyText.includes(`${hy.threads_used} threads`), hyText);
  check("an unselected backend is listed as not selected", /Not selected: ARM NEON/.test(await first()) && !table.some((t) => t.name === "ARM NEON"));
  await b.click(`document.querySelectorAll('#sv-pagp section[aria-label="run PAGP"] input')[1]`);
  await b.setSelect(Q('select[aria-label="scene"]'), "traffic"); await sleep(3500);

  // ---- real faults, from here against the fault service ----
  b.setPort(8012);
  mode("timed"); await run(); table = await rows();
  const t = Object.fromEntries(table.map((r) => [r.name, r]));
  check("corrupted timed output is rejected", /timed output differs/.test(t["ARM NEON"].correct) && t["ARM NEON"].time === "no timing", t["ARM NEON"].correct);
  check("unstable repeats are rejected", /not stable \(2 differing\)/.test(t["OpenMP"].correct) && t["OpenMP"].time === "no timing", t["OpenMP"].correct);
  check("a crashed timed run is shown with its reason", /injected crash of the timed process/.test(t["Metal GPU"].correct), t["Metal GPU"].correct);
  check("every failed row is highlighted, passing rows are not", table.every((r) => (r.failed === "true") === /FAILED/.test(r.correct)) && table.filter((r) => r.failed === "true").every((r) => r.colour === "rgb(253, 234, 234)") && table.filter((r) => r.failed === "false").every((r) => r.colour !== "rgb(253, 234, 234)"));
  check("the run says how many backends failed", /3 of 5 backends failed/.test(await first()));
  await b.js(`document.querySelector('#sv-pagp .pg-run').scrollIntoView()`); await sleep(300); await b.shot("s2-failures");
  mode("gate"); await run(); table = await rows();
  const metal = table.find((r) => r.name === "Metal GPU");
  check("a wrong result fails the correctness check and is not timed", /failed the correctness check: not timed/.test(metal.correct) && metal.time === "no timing" && metal.failed === "true", metal.correct);
  // failure while the panel is closed
  mode("reference"); await ready(); const prev = await topId(); await b.click(RUN);
  const n0 = b.requests("/run").length; for (let i = 0; i < 60 && b.requests("/run").length === n0 && !(await b.js(`false`)); i++) await sleep(100);
  await sleep(800); await b.click(BTN("Close", "#sv-pagp header")); await sleep(5000); await b.js(`${OPEN}.click()`); await b.until(`!!document.querySelector('#sv-pagp .pg-run')`);
  await sleep(1500);
  let card = await first();
  check("a run that failed while the panel was closed is still shown", (await topId()) !== prev && /Run failed: the sequential reference run failed/.test(card), card.split("\n").find((l) => l.startsWith("Run failed")));
  check("a reference failure is readable and does not disconnect the service", !/Failed to fetch/.test(card) && !/service unavailable/i.test(await b.js(`document.querySelector('#sv-pagp').innerText`)));
  mode("crash"); await run(); card = await first();
  check("an unexpected service error arrives as readable text", /Run failed: PAGP service error: ZeroDivisionError: injected unexpected error/.test(card), card.split("\n").find((l) => l.startsWith("Run failed")));
  mode("none");
  b.intercept.set("/run", (id) => b.send("Fetch.failRequest", { requestId: id, errorReason: "ConnectionRefused" }));
  await run(); card = await first(); b.intercept.delete("/run");
  check("a refused connection is explained, not 'Failed to fetch'", /Run failed: no answer from the PAGP service at http:\/\/localhost:8010/.test(card) && !/Failed to fetch/.test(card), card.split("\n").find((l) => l.startsWith("Run failed")));
  check("failed runs stay in the session history", (await b.js(`document.querySelectorAll('#sv-pagp .pg-run[data-failed="true"]').length`)) >= 4);
  b.setPort(port);
}
