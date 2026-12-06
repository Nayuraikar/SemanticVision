// Phase 3E collector: receives JSON rows and PNGs from the in-page harness (viewer/src/live/webglEval.ts) and writes them under
// extras/results/webgl_phase3e/ (rows/<name>.jsonl, png/<name>.png). Local only; accepts nothing but POST /row and POST /png.
//   node scripts/webgl_collect.mjs [port]
import http from "node:http";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "final_eval_v3", "data", "webgl");
mkdirSync(path.join(root, "rows"), { recursive: true }); mkdirSync(path.join(root, "png"), { recursive: true });
const port = Number(process.argv[2] ?? 5199), safe = (s) => String(s).replace(/[^A-Za-z0-9_.-]/g, "_");
let rows = 0, pngs = 0;
http.createServer((req, res) => {
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, GET, OPTIONS" };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); res.end(); return; }
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/count") { res.writeHead(200, { ...cors, "content-type": "application/json" }); res.end(JSON.stringify({ rows, pngs })); return; }
  if (req.method !== "POST" || !["/row", "/png"].includes(url.pathname)) { res.writeHead(404, cors); res.end(); return; }
  const chunks = []; req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const name = safe(url.searchParams.get("name") ?? "x"), body = Buffer.concat(chunks);
    if (url.pathname === "/row") { appendFileSync(path.join(root, "rows", `${name}.jsonl`), body.toString("utf8").replace(/\n/g, " ") + "\n"); rows++; }
    else { writeFileSync(path.join(root, "png", `${name}.png`), body); pngs++; }
    res.writeHead(200, cors); res.end("ok");
  });
}).listen(port, "127.0.0.1", () => console.log(`collector on ${port} -> ${root}`));
