// Browser check of the PAGP study page in headless Chrome against a running viewer.
// node bench/browser/pagp_shots.mjs <outdir> [base-url]   -> screenshots + report.json; exits 1 on errors or overflow
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [out, base = "http://localhost:5173"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(out, "chrome-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check",
  "--disable-crash-reporter", "--disable-breakpad", "--disable-sync", "--disable-background-networking",
  "--force-color-profile=srgb", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const TABS = ["overview", "compare", "performance", "workloads", "gpu", "correctness", "architecture"];

async function main() {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await sleep(100);
  const debug = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const target = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waiting = new Map(), errors = [], requests = [];
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  ws.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type))
      errors.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    // the project ships no favicon: that 404 is not a page error
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !m.params.entry.url?.endsWith("/favicon.ico")) errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
    if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
  });
  const js = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expression);
    return r.result.value; };
  const until = async (expr, ms = 20000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(150)) if (await js(expr)) return; throw new Error(`timeout: ${expr}`); };
  const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const shot = async (name, full = true) => {
    // the app scrolls inside .sv-main, so a full-page shot needs a viewport as tall as its content
    const view = await js(`({ w: innerWidth, h: innerHeight, content: document.querySelector(".sv-main").scrollHeight })`);
    if (full) { await size(view.w, Math.min(view.content, 12000)); await sleep(500); }
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, "base64"));
    if (full) await size(view.w, view.h);
  };
  const select = (label, value) => js(`(() => { const i = document.querySelector('select[aria-label=${JSON.stringify(label)}]');
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event("change", { bubbles: true })); return i.value; })()`);
  const text = (selector) => js(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ""`);
  const open = async (tab) => { await js(`location.hash = "#/pagp/${tab}"`); await until(`!!document.querySelector('[data-testid="pagp-tab-${tab}"]')`); await sleep(600); };

  await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable"); await send("Network.enable");
  await size(1280, 900);
  await send("Page.navigate", { url: `${base}/#/pagp` });
  await until(`!!document.querySelector('[data-testid="pagp-tab-overview"]')`);
  const report = { base, tabs: {}, demo: {} };
  for (const [width, height, tag] of [[1280, 900, "wide"], [390, 844, "narrow"]]) {
    await size(width, height);
    for (const tab of TABS) {
      await open(tab);
      await shot(`${tag}-${tab}`);
      report.tabs[`${tag}-${tab}`] = await js(`({ pageOverflow: Math.max(document.documentElement.scrollWidth - innerWidth, document.querySelector(".sv-main").scrollWidth - document.querySelector(".sv-main").clientWidth),
        charts: document.querySelectorAll("svg.pg-svg").length, tables: document.querySelectorAll("table").length,
        badText: (document.querySelector(".pagp").innerText.replace(/undefined-behaviour|Refusal of NaN/g, "").match(/\\b(NaN|undefined|Infinity|null)\\b/g) ?? []) })`);
    }
  }
  // demonstration workflow on the real exported data
  await size(1280, 900);
  await open("compare");
  const panel = 'section[aria-label="selected backend against sequential"]';
  for (const [workload, backend] of [["night_all", "metal"], ["toy_b6", "metal"], ["fog_all", "omp"], ["night_all", "hybrid"], ["night_all", "neon"], ["night_all", "seq"]]) {
    await select("workload", workload); await select("backend", backend); await sleep(300);
    report.demo[`${workload}:${backend}`] = await text(panel);
  }
  await select("workload", "night_all"); await select("backend", "metal"); await sleep(300);
  await shot("wide-compare-viewport", false);
  const sessions = await js(`[...document.querySelector('select[aria-label="benchmark session"]').options].map((o) => o.value)`);
  report.sessions = {};
  for (const s of sessions) {
    await select("benchmark session", s); await sleep(300);
    for (const tab of TABS) { await open(tab); report.sessions[`${s}:${tab}`] = await js(`(document.querySelector(".pagp").innerText.replace(/undefined-behaviour|Refusal of NaN/g, "").match(/\\b(NaN|undefined|Infinity|null)\\b/g) ?? []).length`); }
  }
  await select("benchmark session", sessions[0]); await open("compare"); await shot("wide-cpu-session-compare");
  // hover readout on the first chart row, and keyboard focus reaching it
  await select("benchmark session", sessions.at(-1)); await open("compare");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await js(`document.querySelector("g.pg-row").focus()`); await sleep(300);
  report.readout = { focus: await text(".pg-readout") };
  await js(`document.activeElement.blur()`);
  const at = await js(`(() => { const g = document.querySelectorAll("g.pg-row")[1]; g.scrollIntoView({ block: "center" });
    const r = g.getBoundingClientRect(); return { x: r.x + 40, y: r.y + r.height / 2 }; })()`);
  await sleep(200); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y }); await sleep(300);
  report.readout.hover = await text(".pg-readout");
  await shot("wide-hover", false);
  if (!report.readout.focus.includes("Sequential C++") || !report.readout.hover.includes("ARM NEON")) errors.push("chart readout did not follow focus/hover");
  // entry point from the welcome page
  await js(`localStorage.removeItem("sv.observer"); location.hash = "#/welcome"`);
  await until(`[...document.querySelectorAll("button")].some((b) => b.textContent === "PAGP performance study")`);
  await sleep(700); await shot("wide-welcome", false);
  await js(`[...document.querySelectorAll("button")].find((b) => b.textContent === "PAGP performance study").click()`);
  await until(`!!document.querySelector('[data-testid="pagp-tab-overview"]')`);
  report.backendRequests = requests.filter((u) => u.includes(":8000"));
  report.errors = errors;
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1));
  const overflow = Object.entries(report.tabs).filter(([, v]) => v.pageOverflow > 0 || v.badText.length);
  const bad = Object.values(report.sessions).some((n) => n > 0);
  console.log(JSON.stringify({ errors, overflowOrBadText: overflow, badSessionText: bad, backendRequests: report.backendRequests.length }, null, 1));
  return errors.length || overflow.length || bad ? 1 : 0;
}

main().then((code) => { chrome.kill(); process.exit(code); }, (e) => { console.error(e); chrome.kill(); process.exit(1); });
