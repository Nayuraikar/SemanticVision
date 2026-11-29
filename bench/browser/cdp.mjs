// Minimal headless-Chrome driver for the PAGP browser checks: real mouse and key events, request log, optional
// redirect of the viewer's PAGP service port to a test instance, and interception to inject failures.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const CORS = [{ name: "Access-Control-Allow-Origin", value: "http://localhost:5173" }, { name: "Content-Type", value: "application/json" }];

export async function open(out, { scene = "traffic", observer = "tr-0-001", pagpPort = 8010, width = 1500, height = 900 } = {}) {
  fs.mkdirSync(out, { recursive: true });
  const profile = fs.mkdtempSync(path.join(out, "chrome-"));
  const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0",
    `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "--no-first-run", "--no-default-browser-check", "--disable-crash-reporter",
    "--disable-breakpad", "--disable-sync", "--disable-background-networking", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist",
    "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await sleep(100);
  const debug = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const target = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0, servicePort = pagpPort;
  const waiting = new Map(), errors = [], net = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => { waiting.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  /** url suffix -> handler(requestId, params) for requests a check wants to hold or fail */
  const intercept = new Map();
  /** answer a request meant for :8010 with the test service's real reply (preflights go to :8010, same CORS rules) */
  const forward = async (p) => {
    if (p.request.method === "OPTIONS") return send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 204, responseHeaders: [...CORS, { name: "Access-Control-Allow-Headers", value: "*" }, { name: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" }] });
    const r = await fetch(p.request.url.replace("localhost:8010", `127.0.0.1:${servicePort}`), { method: p.request.method, body: p.request.postData, headers: { "Content-Type": "application/json" } });
    return send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: r.status, responseHeaders: CORS, body: Buffer.from(await r.text()).toString("base64") });
  };
  ws.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
    const p = m.params;
    if (m.method === "Fetch.requestPaused") {
      const url = p.request.url, handler = p.request.method !== "OPTIONS" && [...intercept].find(([s]) => url.endsWith(s))?.[1];
      if (handler) return void handler(p.requestId, p);
      if (servicePort !== 8010 && url.startsWith("http://localhost:8010/")) return void forward(p).catch((e) => errors.push(`forward: ${e}`));
      return void send("Fetch.continueRequest", { requestId: p.requestId }).catch(() => {});
    }
    if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
    if (m.method === "Network.requestWillBeSent" && p.request.method !== "OPTIONS" && /:80\d\d\//.test(p.request.url))
      net.set(p.requestId, { id: p.requestId, url: p.request.url, body: p.request.postData, start: p.timestamp, wall: p.wallTime * 1000, end: null });
    if ((m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") && net.has(p.requestId)) net.get(p.requestId).end = p.timestamp;
  });
  const js = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? e); return r.result.value; };
  const until = async (e, ms = 40000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await js(e)) return true; throw new Error(`timeout: ${e}`); };
  /** a real mouse click at the element's centre; reports whether anything covers it */
  const click = async (expr) => {
    const at = await js(`(() => { const el = ${expr}; if (!el) return null; el.scrollIntoView({ block: "center", inline: "nearest" }); const r = el.getBoundingClientRect(); const x = r.x + Math.min(r.width / 2, 60), y = r.y + r.height / 2; const top = document.elementFromPoint(x, y); return { x, y, hit: !!top && (top === el || el.contains(top) || (!!el.closest("label") && top.closest("label") === el.closest("label"))) }; })()`);
    if (!at) throw new Error(`no element: ${expr}`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
    await sleep(150);
    return at;
  };
  const key = async (k, code, vk, text) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, text }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(150); };
  const setSelect = (expr, value) => js(`(() => { const i = ${expr}; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(i, ${JSON.stringify(value)}); i.dispatchEvent(new Event("change", { bubbles: true })); return i.value; })()`);
  const shot = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, "base64")); };
  const requests = (suffix) => [...net.values()].filter((r) => r.url.endsWith(suffix));
  const responseBody = async (r) => JSON.parse((await send("Network.getResponseBody", { requestId: r.id })).body);
  await send("Page.enable"); await send("Runtime.enable");
  await send("Network.enable", { maxPostDataSize: 4_000_000, maxResourceBufferSize: 50_000_000, maxTotalBufferSize: 200_000_000 });
  await send("Fetch.enable", { patterns: [{ urlPattern: "http://localhost:8010/*" }, { urlPattern: "http://localhost:8000/correct" }] });
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("sv.observer", ${JSON.stringify(observer)});` });
  await send("Page.navigate", { url: `http://localhost:5173/#/sim/${scene}` });
  await until(`!!document.querySelector('input[aria-label="scrub"]') && !document.body.textContent.includes("indexing events")`);
  return { js, until, click, key, setSelect, shot, send, intercept, requests, responseBody, errors, close: () => chrome.kill(), setPort: (p) => { servicePort = p; } };
}

export const Q = (css) => `document.querySelector(${JSON.stringify(css)})`;
export const BTN = (text, scope = "#sv-pagp") => `[...document.querySelectorAll('${scope} button, ${scope} summary')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`;
export const OPEN = Q('button[aria-controls="sv-pagp"]');
export const PLAYBTN = Q('button[title="space"]');
export const RUN = Q("#sv-pagp .pg-run-button");
export const PANEL = `(() => { const q = (s) => document.querySelector(s); const dl = (sec) => Object.fromEntries([...document.querySelectorAll('#sv-pagp section[aria-label="' + sec + '"] dt')].map((d) => [d.textContent, d.nextElementSibling.textContent]));
  const card = q('#sv-pagp .pg-run');
  return { now: dl("viewer state"), work: dl("frame workload"), frame: q('#sv-pagp [data-testid="live-frame"]')?.textContent ?? "", freshness: q('#sv-pagp [data-testid="live-frame"]')?.dataset.freshness ?? "",
    source: q('#sv-pagp [data-testid="workload-source"]')?.textContent ?? "", card: card?.innerText ?? "", relation: card?.dataset.relation ?? "",
    alert: q('#sv-pagp [role="alert"]')?.innerText ?? "", button: q('#sv-pagp .pg-run-button')?.textContent ?? "", disabled: q('#sv-pagp .pg-run-button')?.disabled ?? null }; })()`;
