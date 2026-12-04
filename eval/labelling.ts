// Labelling check: the repo's name tier (viewer/src/labeller/names.ts classFromName, read-only import) vs authored labels (source file|authored) as ground truth.
// Agreement = name-tier output equals the authored class or noun (case-insensitive). Vocabularies differ, so this is a PROXY. CLIP not evaluated (unverified).
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { classFromName } from "../viewer/src/labeller/names";
const root = new URL("./data/", import.meta.url).pathname, out: Record<string, unknown> = {};
const norm = (s: string) => s.toLowerCase().replace(/[_-]/g, " ").replace(/(es|s)$/, "").trim();
for (const scene of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
  let meta: any = null;
  for (const obs of readdirSync(root + scene)) { const f = `${root}${scene}/${obs}/enhanced/cam0/meta.json`; if (existsSync(f)) { meta = JSON.parse(readFileSync(f, "utf8")); break; } }
  if (!meta) continue;
  const L = Object.entries(meta.labels as Record<string, any>).filter(([, v]) => v.source === "file" || v.source === "authored");
  let fired = 0, agree = 0;
  for (const [id, v] of L) { const c = classFromName(id); if (c) { fired++; if ([v.class, v.noun].some((x) => x && norm(String(x)) === norm(c))) agree++; } }
  out[scene] = { authored: L.length, total_meshes: Object.keys(meta.labels).length, name_tier_fired: fired, coverage: L.length ? fired / L.length : null, agree_when_fired: fired ? agree / fired : null, agree_of_authored: L.length ? agree / L.length : null,
    sources: Object.values(meta.labels as Record<string, any>).reduce((a: any, v: any) => (a[v.source] = (a[v.source] || 0) + 1, a), {}) };
}
writeFileSync(new URL("./results/labelling.json", import.meta.url).pathname, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
