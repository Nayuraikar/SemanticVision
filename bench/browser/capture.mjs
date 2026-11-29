// With a 5th argument "closeup" it instead drives the lamp close-up: one page and one backend, switching through the
// comma-separated observers, at each comma-separated step, over every close-up target.
// Real-browser audit of the traffic scene: drives the running viewer in a separate headless Chrome (throwaway profile
// under bench/logs, never the user's browser), pauses at a fixed sim step, and saves screenshots plus the last
// /correct request and response the viewer actually exchanged. No dependencies (Node >= 22 WebSocket + CDP).
//   node bench/browser/capture.mjs <observer_id> <backend_port> <out_dir> [step]
// The page always calls localhost:8000; requests are rerouted to <backend_port>.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [observerArg = "tr-0-001", port = "8011", outArg = "bench/logs/audit/run", stepArg = "384", mode = ""] = process.argv.slice(2);
const observer = observerArg.split(",")[0], step0 = stepArg.split(",")[0];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.resolve(root, outArg);
fs.mkdirSync(path.join(root, "bench/logs/audit"), { recursive: true });
const profile = fs.mkdtempSync(path.join(root, "bench/logs/audit/profile-")); // fresh per run; nothing is deleted
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const VIEW = { width: 1600, height: 900 };
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, `--window-size=${VIEW.width},${VIEW.height}`,
  "--no-first-run", "--no-default-browser-check", "--disable-crash-reporter", "--disable-breakpad", "--disable-sync",
  "--disable-background-networking", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist",
  "--force-color-profile=srgb", "about:blank",
], { stdio: "ignore" });

async function main() {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const debug = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const target = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waiting = new Map(), errors = [], exchanges = [];
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  /** answer the page's localhost:8000 request with the chosen backend's reply */
  const forward = async (p) => {
    const cors = [["Access-Control-Allow-Origin", "http://localhost:5173"], ["Access-Control-Allow-Headers", "*"],
      ["Access-Control-Allow-Methods", "GET,POST,OPTIONS"]];
    let status = 204, text = "";
    if (p.request.method !== "OPTIONS") {
      const sent = Date.now();
      const r = await fetch(p.request.url.replace("localhost:8000", `127.0.0.1:${port}`), {
        method: p.request.method, body: p.request.postData, headers: { "Content-Type": "application/json" },
      });
      status = r.status; text = await r.text();
      if (p.request.method === "POST" && p.request.url.endsWith("/correct") && r.ok) {
        exchanges.push({ ms: Date.now() - sent, snapshot: JSON.parse(p.request.postData), overrides: JSON.parse(text) });
      }
    }
    await send("Fetch.fulfillRequest", {
      requestId: p.requestId, responseCode: status, body: Buffer.from(text).toString("base64"),
      responseHeaders: [...cors, ["Content-Type", "application/json"]].map(([name, value]) => ({ name, value })),
    });
  };
  ws.addEventListener("message", async ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      return m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result);
    }
    const p = m.params;
    if (m.method === "Fetch.requestPaused") {
      forward(p).catch((e) => errors.push(String(e)));
    } else if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
    else if (m.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" "));
  });
  const js = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expression);
    return r.result.value;
  };
  const until = async (expr, ms = 30000) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(200)) if (await js(expr)) return;
    throw new Error(`timeout: ${expr}`);
  };
  const shot = async (name) => {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, "base64"));
  };
  const click = (text) => js(`[...document.querySelectorAll("button")].find((b) => b.textContent.trim() === ${JSON.stringify(text)})?.click()`);

  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "http://localhost:8000/*" }] });
  await send("Emulation.setDeviceMetricsOverride", { ...VIEW, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("sv.observer", ${JSON.stringify(observer)})` });
  await send("Page.navigate", { url: "http://localhost:5173/#/sim/traffic" });
  await until(`!!document.querySelector('input[aria-label="scrub"]') && !document.body.textContent.includes("indexing events")`);
  await click("Pause");
  await sleep(500);
  const setValue = (selector, value, proto, event) => js(`(() => { const i = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(${proto}.prototype, "value").set.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true })); })()`);
  const seek = (s) => setValue('input[aria-label="scrub"]', s, "HTMLInputElement", "input");
  await seek(step0);
  await sleep(6000);
  if (mode === "closeup") {
    const cardData = () => js(`document.querySelector(".sv-closeup")?.getAttribute("data-reading") || ""`);
    const boxes = () => JSON.stringify(exchanges.at(-1)?.snapshot.objects.map((o) => [o.id, o.bbox]));
    const runs = [];
    for (const [n, obs] of observerArg.split(",").entries()) {
      if (n) { await setValue('select[aria-label="observer"]', obs, "HTMLSelectElement", "change"); }
      for (const step of stepArg.split(",")) {
        await seek(step);
        await sleep(6000);
        const overviewBoxes = boxes();
        await shot(`${n}_${obs}_${step}_overview`);
        await click("Lamp close-up");
        await until(`!!document.querySelector('select[aria-label="close-up target"] option')`, 10000);
        const targets = await js(`[...document.querySelectorAll('select[aria-label="close-up target"] option')].map((o) => o.value)`);
        const views = [];
        for (const target of targets) {
          await setValue('select[aria-label="close-up target"]', target, "HTMLSelectElement", "change");
          await sleep(1800);
          const raw = await cardData(), name = `${n}_${obs}_${step}_${target.replace(":", "-")}`;
          await shot(name);
          views.push({ target, shot: name, reading: raw ? JSON.parse(raw) : null });
        }
        // comparison switch: C must become the same image as B, and back
        await setValue('select[aria-label="close-up target"]', targets[0], "HTMLSelectElement", "change");
        const toggle = `[...document.querySelectorAll(".sv-closeup [role=switch], .sv-closeup input[type=checkbox]")][0].click()`;
        await sleep(1200);
        await js(toggle); await sleep(1000); await shot(`${n}_${obs}_${step}_uncorrected`);
        await js(toggle); await sleep(1000);
        const sameSolveCamera = boxes() === overviewBoxes; // close-up must not change what the solver is sent
        await click("Back to overview");
        await sleep(500);
        const sent = exchanges.at(-1);
        runs.push({ observer: obs, step: Number(step), shownObserver: await js(`document.querySelector('select[aria-label="observer"]').value`),
          sentObserver: sent?.snapshot.observer_id, sameSolveCamera, views });
      }
    }
    const view = await js(`(() => { const r = document.querySelector(".sv-view canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    fs.writeFileSync(path.join(out, "closeup.json"), JSON.stringify({ backend: port, view, runs, errors, ms: exchanges.map((e) => e.ms) }));
    console.log(JSON.stringify({ runs: runs.map((r) => [r.observer, r.step, r.views.length, r.sameSolveCamera, r.sentObserver]), errors: errors.slice(0, 3) }));
    ws.close();
    return;
  }
  await shot("split_default");                                    // as a user sees it, decorations included
  for (const label of ["dust particles", "waypoints"]) {           // decorations are drawn AFTER the simulation: off to measure
    await js(`(() => { const el = [...document.querySelectorAll('[role="switch"], input[type="checkbox"]')].find((x) =>
      (x.getAttribute("aria-label") ?? x.closest("label")?.textContent ?? x.textContent ?? "").includes(${JSON.stringify(label)}));
      if (el && (el.checked ?? el.getAttribute("aria-checked") === "true")) el.click(); })()`);
  }
  await sleep(3000);
  const hide = `.sv-view ~ *, .sv-chips, .sv-hovercard, header, .sv-topbar { visibility: hidden !important; }`;
  await js(`(() => { const s = document.createElement("style"); s.id = "audit-hide"; s.textContent = ${JSON.stringify(hide)}; document.head.append(s); })()`);
  await sleep(800);
  await shot("split_clean");
  const view = await js(`(() => { const r = document.querySelector(".sv-view canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  const gpu = await js(`(() => { const g = document.createElement("canvas").getContext("webgl2"); const e = g?.getExtension("WEBGL_debug_renderer_info"); return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : null; })()`);
  const last = exchanges.at(-1) ?? null;
  // wipe: same camera, full width; divider fully to one side shows that pane over the whole view
  await js(`document.querySelector('[role="radio"][title^="Wipe"]').click()`);
  await sleep(1500);
  for (const [name, key] of [["wipe_allB", "ArrowRight"], ["wipe_allC", "ArrowLeft"]]) {
    // one key per tick: the slider steps from its last rendered value
    await js(`(async () => { for (let i = 0; i < 60; i++) {
      document.querySelector(".sv-divider").dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, bubbles: true }));
      await new Promise((r) => setTimeout(r, 25)); } })()`);
    await sleep(1500);
    const at = await js(`document.querySelector(".sv-divider").getAttribute("aria-valuenow")`);
    if (at !== (key === "ArrowRight" ? "100" : "0")) errors.push(`divider at ${at}% after ${key}`);
    await shot(name);
  }
  const wipeLast = exchanges.at(-1) ?? null;
  const status = await js(`document.querySelector(".sv-alert")?.textContent ?? ""`);
  fs.writeFileSync(path.join(out, "capture.json"), JSON.stringify({
    observer, backend: port, step: Number(stepArg), view, gpu, status, errors, requests: exchanges.length,
    ms: exchanges.map((e) => Math.round(e.ms)), split: last, wipe: wipeLast,
  }));
  console.log(JSON.stringify({ observer, port, gpu, view, requests: exchanges.length, errors: errors.slice(0, 3), status }));
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => chrome.kill());
