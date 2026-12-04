// Scores three setups against docs/ACTIVITY_KEY.md (the rule is written there): library only, LLM only, combined.
// Inputs are what the browser flow dumped (scripts/guided_check.py). The LLM is asked with the app's own code.
//   cd viewer && node_modules/.bin/vite-node src/activities/score.ts
import { ACTIVITY_ROLES, LIBRARY, combine, type Activity, type ActivityRole } from "./library";
import { suggestActivities, type LlmInput } from "./llm";

export interface KeyRow { key: string; roles: ActivityRole[]; name: string; description: string }

export function parseKey(markdown: string): Record<string, KeyRow[]> {
  const out: Record<string, KeyRow[]> = {};
  let scene = "";
  for (const line of markdown.split("\n")) {
    const head = /^## (scene\S+)/.exec(line);
    if (head) { out[scene = head[1]] = []; continue; }
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (!scene || cells.length !== 4 || cells[0] === "key" || cells[0].startsWith("---")) continue;
    const roles = cells[1].split(",").map((r) => r.trim()) as ActivityRole[];
    if (roles.length !== 3 || roles.some((r) => !ACTIVITY_ROLES.includes(r))) throw new Error(`bad key row: ${line}`);
    const own = LIBRARY.find((a) => a.id === cells[0]);
    out[scene].push({ key: cells[0], roles, name: cells[2], description: cells[3] || own?.description || "" });
  }
  return out;
}

const words = (s: string) => new Set(s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4).map((w) => w.replace(/s$/, "")));

export function topRoles(a: Activity): ActivityRole[] {
  const best = Math.max(...ACTIVITY_ROLES.map((r) => a.weights[r]));
  return ACTIVITY_ROLES.filter((r) => a.weights[r] === best);
}
export const hit = (a: Activity, row: KeyRow) => {
  const top = topRoles(a);
  return top.filter((r) => row.roles.includes(r)).length / top.length;
};

export interface Match { row: string; activity: string; source: Activity["source"]; top: ActivityRole[]; hit: number }

export function match(offered: readonly Activity[], rows: readonly KeyRow[]): Match[] {
  const out: Match[] = [], used = new Set<string>(), done = new Set<Activity>();
  const take = (a: Activity, row: KeyRow) => {
    used.add(row.key); done.add(a);
    out.push({ row: row.key, activity: a.name, source: a.source, top: topRoles(a), hit: hit(a, row) });
  };
  for (const a of offered.filter((x) => x.source === "library")) {
    const row = rows.find((r) => r.key === a.id);
    if (row) take(a, row);
  }
  const pairs = offered.filter((a) => a.source === "ai").flatMap((a, i) => {
    const mine = words(`${a.name} ${a.description}`);
    return rows.map((row, j) => ({ a, row, i, j, n: [...words(`${row.name} ${row.description}`)].filter((w) => mine.has(w)).length }));
  }).filter((p) => p.n > 0).sort((x, y) => y.n - x.n || x.i - y.i || x.j - y.j);
  for (const p of pairs) if (!done.has(p.a) && !used.has(p.row.key)) take(p.a, p.row);
  return out;
}

export function summary(matches: readonly Match[], rows: number) {
  const hits = matches.reduce((s, m) => s + m.hit, 0);
  return { matched: matches.length, agreement_matched: matches.length ? hits / matches.length : null, agreement_all: hits / rows };
}

async function main() {
  const { readFileSync, writeFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const root = join(import.meta.dirname, "../../..");
  const dir = join(root, "extras/results/guided");
  const key = parseKey(readFileSync(join(root, "docs/ACTIVITY_KEY.md"), "utf8"));
  const csv = ["scene,setup,llm,offered,matched,agreement_matched,agreement_all"];
  const detail: Record<string, unknown> = {};
  for (const [scene, rows] of Object.entries(key)) {
    const dump = JSON.parse(readFileSync(join(dir, `${scene}.json`), "utf8")) as { input: LlmInput; offered: string[] };
    const offered = dump.offered.map((id) => LIBRARY.find((a) => a.id === id)!);
    const llm = await suggestActivities(dump.input);
    const ai = llm.ok ? llm.activities : [];
    const status = llm.ok ? "ok" : `failed: ${llm.error}`.replace(/,/g, ";");
    const setups = { library: offered, llm: ai, combined: combine(offered, ai).filter((a) => a.source !== "free") };
    detail[scene] = { llm, setups: {} };
    for (const [name, list] of Object.entries(setups)) {
      const matches = match(list, rows), s = summary(matches, rows.length);
      csv.push([scene, name, status, list.length, s.matched, s.agreement_matched?.toFixed(3) ?? "", s.agreement_all.toFixed(3)].join(","));
      (detail[scene] as { setups: Record<string, unknown> }).setups[name] = matches;
      console.log(csv[csv.length - 1]);
    }
  }
  writeFileSync(join(dir, "activity_score.csv"), `${csv.join("\n")}\n`);
  writeFileSync(join(dir, "activity_score.json"), JSON.stringify(detail, null, 1));
}

// vitest imports the functions; vite-node runs the script
if (!process.env.VITEST) await main();
