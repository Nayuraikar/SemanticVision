// A/B/C must not change because of PAGP. In the running app, at one paused step: capture the rendered views and the
// correction (twice, with the panel never opened: the control), then open the panel, run PAGP on that frame, close it
// and capture again.  node bench/browser/pagp_live_check.mjs <outdir> [pagp-port]
import { open, sleep, Q, BTN, OPEN, PLAYBTN, RUN } from "./cdp.mjs";
import fs from "node:fs";
const [out, port = "8010"] = process.argv.slice(2);
const b = await open(out, { pagpPort: Number(port) });

await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("sv.prefs", JSON.stringify({ reduceMotion: true }));
  const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, a) { return g.call(this, k, k.startsWith("webgl") ? { ...a, preserveDrawingBuffer: true } : a); };` });
await b.send("Page.reload"); await sleep(1500);
await b.until(`!!document.querySelector('input[aria-label="scrub"]') && !document.body.textContent.includes("indexing events")`);

const views = () => b.js(`new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.querySelector(".sv-view canvas"); const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; t.getContext("2d").drawImage(c, 0, 0); res(t.toDataURL()); })))`);
const correction = async () => {
  const done = b.requests("/correct").filter((r) => r.end).at(-1), d = await b.responseBody(done), sent = JSON.parse(done.body);
  return { overrides: JSON.stringify([d.palette_overrides, d.cues]), objects: JSON.stringify(sent.objects.map((o) => [o.id, o.albedo_rgb, o.emissive_rgb, o.bbox])) };
};
const capture = async () => ({ pixels: await views(), ...(await correction()) });

await b.click(PLAYBTN); await sleep(300);
await b.js(`(() => { const i = document.querySelector('input[aria-label="scrub"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "150"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await sleep(5000); const before = await capture(); await sleep(2000); const control = await capture();
const pagpBefore = b.requests("/describe").length + b.requests("/run").length + b.requests("/status").length;
await b.click(OPEN); await b.until(`!!${RUN} && !${RUN}.disabled`); await b.click(RUN);
await b.until(`!!document.querySelector('#sv-pagp .pg-run') && ${RUN}.textContent === "Run on current frame"`, 180000);
const result = await b.js(`document.querySelector('#sv-pagp .pg-run').innerText`);
await b.click(BTN("Close", "#sv-pagp header")); await sleep(5000); const after = await capture();

for (const [name, c] of [["abc-before", before], ["abc-after", after]]) fs.writeFileSync(`${out}/${name}.png`, Buffer.from(c.pixels.split(",")[1], "base64"));
const same = (x, y) => ({ pixels: x.pixels === y.pixels, overridesAndCues: x.overrides === y.overrides, snapshotObjects: x.objects === y.objects });
const report = { pagpRequestsWithPanelNeverOpened: pagpBefore, control: same(before, control), afterPagpRun: same(before, after),
  backendsFailed: /backends failed|Run failed/.test(result), imageBytes: before.pixels.length, errors: b.errors };
fs.writeFileSync(`${out}/abc.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
b.close();
process.exit(pagpBefore === 0 && Object.values(report.afterPagpRun).every(Boolean) && !report.backendsFailed && !b.errors.length ? 0 : 1);
