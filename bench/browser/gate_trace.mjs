// node diag.mjs <observer> <port> <outdir> <steps,> [targets: all|none]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [observer, port, out, stepArg, targetsArg = "all"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(out, "chrome-"));
const VIEW = { width: 1600, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, `--window-size=${VIEW.width},${VIEW.height}`,
  "--no-first-run", "--no-default-browser-check", "--disable-crash-reporter", "--disable-breakpad", "--disable-sync",
  "--disable-background-networking", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist",
  "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });

// three.js announces every renderer to __THREE_DEVTOOLS__; wrap render() to read the materials actually used per pass
const HOOK = `
localStorage.setItem("sv.observer", ${JSON.stringify(observer)});
window.__sv = { seq: 0, passes: {}, tiles: {} };
window.__THREE_DEVTOOLS__ = new EventTarget();
window.__THREE_DEVTOOLS__.addEventListener("observe", (ev) => {
  const r = ev.detail; if (!r || !r.isWebGLRenderer) return;
  const draw = r.render;
  r.render = (scene, camera) => {
    const q = scene.children.length === 1 && scene.children[0].material?.uniforms?.uSim ? scene.children[0].material.uniforms : null;
    if (q) window.__sv.tiles[q.uSim.value + ":" + q.uTex.value.uuid.slice(0, 8)] = { seq: ++window.__sv.seq, tex: q.uTex.value.uuid, uSim: q.uSim.value,
      uMode: q.uMode.value, uKind: q.uKind.value, uSeverity: q.uSeverity.value, uM: [...q.uM.value.elements] };
    else if (r.getRenderTarget()) {
      const mats = {};
      scene.traverse((o) => { const id = o.userData?.sv?.id; if (id && o.material?.emissive) mats[id] = {
        mesh: o.uuid, material: o.material.uuid, color: o.material.color.toArray(), emissive: o.material.emissive.toArray(),
        emissiveIntensity: o.material.emissiveIntensity }; });
      if (Object.keys(mats).length) {
        const rt = r.getRenderTarget();
        window.__sv.passes[rt.texture.uuid] = { seq: ++window.__sv.seq, mats };
        (window.__sv.rt ??= {})[rt.texture.uuid] = { r, rt, scene, camera };
      }
    }
    return draw.call(r, scene, camera);
  };
});`;

async function main() {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await sleep(100);
  const debug = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const target = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waiting = new Map(), errors = globalThis.__errs = [], exchanges = [];
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const forward = async (p) => {
    const cors = [["Access-Control-Allow-Origin", "http://localhost:5173"], ["Access-Control-Allow-Headers", "*"], ["Access-Control-Allow-Methods", "GET,POST,OPTIONS"]];
    let status = 204, text = "";
    if (p.request.method !== "OPTIONS") {
      const r = await fetch(p.request.url.replace("localhost:8000", `127.0.0.1:${port}`), { method: p.request.method, body: p.request.postData, headers: { "Content-Type": "application/json" } });
      status = r.status; text = await r.text();
      if (p.request.method === "POST" && p.request.url.endsWith("/correct") && r.ok) exchanges.push({ snapshot: JSON.parse(p.request.postData), overrides: JSON.parse(text) });
    }
    await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: status, body: Buffer.from(text).toString("base64"),
      responseHeaders: [...cors, ["Content-Type", "application/json"]].map(([name, value]) => ({ name, value })) });
  };
  ws.addEventListener("message", async ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result); }
    if (m.method === "Fetch.requestPaused") forward(m.params).catch((e) => errors.push(String(e)));
    else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  });
  const js = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expression);
    return r.result.value; };
  const until = async (expr, ms = 40000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(200)) if (await js(expr)) return; throw new Error(`timeout: ${expr}`); };
  const shot = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, "base64")); };
  const click = (text) => js(`[...document.querySelectorAll("button")].find((b) => b.textContent.trim() === ${JSON.stringify(text)})?.click()`);
  const setValue = (selector, value, proto, event) => js(`(() => { const i = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(${proto}.prototype, "value").set.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true })); })()`);
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "http://localhost:8000/*" }] });
  await send("Emulation.setDeviceMetricsOverride", { ...VIEW, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: HOOK });
  await send("Page.navigate", { url: "http://localhost:5173/#/sim/traffic" });
  await until(`!!document.querySelector('input[aria-label="scrub"]') && !document.body.textContent.includes("indexing events")`);
  await click("Pause"); await sleep(500);
  const runs = [];
  for (const step of stepArg.split(",")) {
    await setValue('input[aria-label="scrub"]', step, "HTMLInputElement", "input");
    await sleep(6000);
    await shot(`${observer}_${step}_overview`);
    const run = { step: Number(step), exchange: exchanges.at(-1), passes: await js("window.__sv.passes"), tiles: await js("window.__sv.tiles"), views: [] };
    run.view = await js(`(() => { const r = document.querySelector(".sv-view canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    if (targetsArg !== "none") {
      await click("Lamp close-up");
      await until(`!!document.querySelector('select[aria-label="close-up target"] option')`, 10000);
      const targets = await js(`[...document.querySelectorAll('select[aria-label="close-up target"] option')].map((o) => o.value)`);
      for (const t of targets) {
        if (targetsArg !== "all" && !targetsArg.split(",").includes(t)) continue;
        await setValue('select[aria-label="close-up target"]', t, "HTMLSelectElement", "change");
        await sleep(1800);
        const name = `${observer}_${step}_${t.replace(":", "-")}`;
        await shot(name);
        // the card scrolls: a second shot with the pair table in view, exactly as a user would scroll to it
        await js(`(() => { const c = document.querySelector(".sv-closeup"), t = c?.querySelector('table[aria-label="lamp pairs"]');
          if (t) c.scrollTop = t.offsetTop - c.querySelector("header").offsetHeight / 2; })()`);
        await sleep(300);
        await shot(`${name}_pairs`);
        await js(`document.querySelector(".sv-closeup").scrollTop = 0`);
        const raw =await js(`document.querySelector(".sv-closeup")?.getAttribute("data-reading") || ""`);
        const reading = raw ? JSON.parse(raw) : null;
        // the linear colours each scene pass drew BEFORE the vision simulation, at each lamp's view-B sample point
        const preSim = await js(`(() => {
          const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, s = h >> 15 ? -1 : 1;
            return s * (e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15)); };
          const c = document.querySelector(".sv-view canvas"), third = c.clientWidth / 3, out = {};
          for (const l of ${JSON.stringify(reading?.lamps ?? [])}) {
            if (!l.at.B) continue;
            out[l.id] = {};
            for (const [uuid, { r, rt }] of Object.entries(window.__sv.rt)) {
              const x = Math.floor((l.at.B[0] - third) * rt.width / third), y = rt.height - 1 - Math.floor(l.at.B[1] * rt.height / c.clientHeight);
              const buf = new Uint16Array(4);
              r.readRenderTargetPixels(rt, x, y, 1, 1, buf);
              out[l.id][uuid] = [half(buf[0]), half(buf[1]), half(buf[2])];
            }
          }
          return out; })()`);
        // diagnostic only: which box face each close-up sample point lies on, and the pre-simulation colour of EVERY
        // visible face of every lamp in both passes. Also what the renderer is actually configured to do.
        const faces = await js(`(async () => {
          const THREE = await import("/node_modules/.vite/deps/three.js");
          const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, s = h >> 15 ? -1 : 1;
            return s * (e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15)); };
          const lamps = ${JSON.stringify(reading?.lamps ?? [])}, c = document.querySelector(".sv-view canvas");
          const third = c.clientWidth / 3, passes = Object.entries(window.__sv.rt), { r, scene, camera } = passes[0][1];
          const meshes = {}, solid = [];
          scene.traverseVisible((o) => { if (o.isMesh && !o.userData.svCue) { solid.push(o); if (o.userData.sv) meshes[o.userData.sv.id] = o; } });
          const ray = new THREE.Raycaster();
          const cast = (x, y) => { ray.setFromCamera(new THREE.Vector2(x, y), camera); return ray.intersectObjects(solid, false)[0]; };
          const normalOf = (hit) => hit.face.normal.clone().applyQuaternion(hit.object.getWorldQuaternion(new THREE.Quaternion())).toArray().map((v) => +v.toFixed(4));
          const read = (nx, ny) => Object.fromEntries(passes.map(([uuid, p]) => { const b = new Uint16Array(4);
            r.readRenderTargetPixels(p.rt, Math.floor((nx + 1) / 2 * p.rt.width), Math.floor((ny + 1) / 2 * p.rt.height), 1, 1, b);
            return [uuid, [half(b[0]), half(b[1]), half(b[2])]]; }));
          const out = {};
          for (const l of lamps) {
            const m = meshes[l.id]; if (!m) continue;
            const e = out[l.id] = { sample: null, faces: [] };
            if (l.at.B) { const hit = cast((l.at.B[0] - third) / third * 2 - 1, 1 - l.at.B[1] / c.clientHeight * 2);
              if (hit?.object === m) e.sample = normalOf(hit); }
            m.geometry.computeBoundingBox();
            const bb = m.geometry.boundingBox, mid = bb.getCenter(new THREE.Vector3()), ext = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
            for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
              const u = (axis + 1) % 3, v = (axis + 2) % 3;
              for (const [du, dv] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.7, 0.7], [-0.7, -0.7]]) {
                const p = mid.toArray(); p[axis] += sign * ext.getComponent(axis) * 0.999; p[u] += du * ext.getComponent(u); p[v] += dv * ext.getComponent(v);
                const q = new THREE.Vector3(...p).applyMatrix4(m.matrixWorld).project(camera);
                if (Math.abs(q.x) >= 1 || Math.abs(q.y) >= 1) continue;
                const hit = cast(q.x, q.y); if (hit?.object !== m) continue;
                const n = new THREE.Vector3().setComponent(axis, sign).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion())).toArray().map((x) => +x.toFixed(4));
                if (normalOf(hit).some((x, k) => Math.abs(x - n[k]) > 0.05)) continue;
                const view = camera.getWorldPosition(new THREE.Vector3()).sub(hit.point).normalize().toArray();
                e.faces.push({ normal: n, view, px: read(q.x, q.y) });
                break;
              }
            }
          }
          const lights = []; let casters = 0;
          scene.traverse((o) => { if (o.isLight) lights.push([o.type, o.intensity, o.color.toArray(), o.castShadow]); if (o.isMesh && (o.castShadow || o.receiveShadow)) casters++; });
          const first = Object.values(meshes)[0]?.material;
          return { lamps: out, renderer: { toneMapping: r.toneMapping, exposure: r.toneMappingExposure, outputColorSpace: r.outputColorSpace,
            shadowMap: r.shadowMap.enabled, shadowMeshes: casters, lights, material: first && [first.type, first.roughness, first.metalness, !!first.envMap], fog: !!scene.fog } };
        })()`);
        run.views.push({ target: t, shot: name, reading, preSim, faces });
      }
      await click("Back to overview"); await sleep(500);
    }
    runs.push(run);
  }
  fs.writeFileSync(path.join(out, `${observer}.json`), JSON.stringify({ observer, runs, errors }));
  console.log(JSON.stringify({ observer, runs: runs.map((r) => [r.step, r.exchange?.overrides.diagnostics.fallback_flags, Object.keys(r.passes).length, r.views.length]), errors: errors.slice(0, 3) }));
  ws.close();
}
main().catch((e) => { console.error(e.message, globalThis.__errs?.slice(0, 4)); process.exitCode = 1; }).finally(() => chrome.kill());
