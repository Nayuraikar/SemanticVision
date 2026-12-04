// Scoring against a hand-labelled labels.json, and the CSV report.
import { ROLES, type Role } from "../explore/context";
import { CLASSES, PROMPTS, UNKNOWN } from "./classes";
import type { LabelProposal } from "./CropLabeller";
import { truthFromName } from "./truthMap";

export const CAVEAT = "one scene, simulation only, not general accuracy";
export interface Truth { class: string; role: Role }

const EXPECTED = 'expected an object keyed by mesh id, or the generator\'s list of {"junk_name": "<mesh id>", "true_name": "...", "is_mesh": true}';

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
/** the type and key names only: values never appear in a message */
const describe = (v: unknown) => {
  if (Array.isArray(v)) return "a list";
  if (isObject(v)) return `an object with keys [${Object.keys(v).join(", ")}]`;
  return v === null ? "null" : `a ${typeof v}`;
};

/** the generator's list -> the keyed form, mesh entries only */
function fromList(list: unknown[]): Record<string, unknown> {
  const out = new Map<string, unknown>();
  list.forEach((e, i) => {
    if (!isObject(e) || typeof e.junk_name !== "string" || typeof e.true_name !== "string" || typeof e.is_mesh !== "boolean") {
      throw new Error(`labels.json: found a list whose entry ${i} is ${describe(e)}; ${EXPECTED}`);
    }
    if (!e.is_mesh) return;
    if (out.has(e.junk_name)) throw new Error(`labels.json: found a list that repeats a junk_name at entry ${i}; ${EXPECTED}, each id once`);
    out.set(e.junk_name, { name: e.true_name });
  });
  return Object.fromEntries(out);
}

/**
 * Two formats, normalised to {"<mesh id>": truth}:
 * - keyed: {"<mesh id>": "lamp" | {"class": "lamp", "role"?: "..."} | {"name": "<true node name>", ...}}; a missing
 *   role follows the prompt file's map.
 * - the generator's list: [{"junk_name": "<mesh id>", "true_name": "...", "is_mesh": true, ...}]; entries that are not
 *   meshes are dropped.
 * A true name ("name" or "true_name") is mapped by truthMap alone (other fields are ignored); the truth is null
 * ("no truth") when no rule matches.
 */
export function parseTruth(text: string): Record<string, Truth | null> {
  let raw: unknown = JSON.parse(text);
  if (Array.isArray(raw)) raw = fromList(raw);
  if (!isObject(raw)) throw new Error(`labels.json: found ${describe(raw)}; ${EXPECTED}`);
  const out: Record<string, Truth | null> = {};
  for (const [id, v] of Object.entries(raw)) {
    const o = (typeof v === "string" ? { class: v } : v ?? {}) as { name?: unknown; class?: unknown; role?: unknown };
    if (typeof o.name === "string") { out[id] = truthFromName(o.name); continue; }
    if (typeof o.class !== "string" || !CLASSES.includes(o.class)) {
      const found = isObject(v) ? describe(v) : typeof v === "string" ? "an unlisted class string" : describe(v);
      throw new Error(`labels.json "${id}": found ${found}; class must be one of ${CLASSES.join(", ")} (or give a "name")`);
    }
    const role = o.role ?? PROMPTS.roles[o.class];
    if (!ROLES.includes(role as Role)) throw new Error(`labels.json "${id}": role must be one of ${ROLES.join(", ")}`);
    out[id] = { class: o.class, role: role as Role };
  }
  if (!Object.keys(out).length) throw new Error(`labels.json has no labels; ${EXPECTED}`);
  return out;
}

export interface Row extends LabelProposal { truth: Truth | null }
export interface ClassResult { class: string; n: number; correct: number }
export interface Report {
  /** labelled meshes found in the scene: the denominator of every rate */
  n: number;
  classAccuracy: number;
  roleAccuracy: number;
  /** fraction of scored meshes predicted "unknown" */
  unknownRate: number;
  perClass: ClassResult[];
  bySource: { name: number; clip: number };
  unlabelledMeshes: number;
  /** meshes with an entry whose true name matches no rule: excluded from every rate */
  noTruth: number;
  missingIds: string[];
  runtimeS: number;
  rows: Row[];
}

export function score(proposals: LabelProposal[], truth: Record<string, Truth | null>, runtimeS: number): Report {
  const rows: Row[] = proposals.map((p) => ({ ...p, truth: Object.hasOwn(truth, p.id) ? truth[p.id] : null }));
  const scored = rows.filter((r): r is Row & { truth: Truth } => !!r.truth);
  if (!scored.length) throw new Error("no id in labels.json matches a scene mesh that has a truth (ids differ, or no name matches a rule)");
  const rate = (test: (r: Row & { truth: Truth }) => boolean) => scored.filter(test).length / scored.length;
  const ids = new Set(proposals.map((p) => p.id));
  const noTruth = proposals.filter((p) => Object.hasOwn(truth, p.id) && !truth[p.id]).length;
  return {
    n: scored.length,
    classAccuracy: rate((r) => r.class === r.truth.class),
    roleAccuracy: rate((r) => r.role === r.truth.role),
    unknownRate: rate((r) => r.class === UNKNOWN),
    perClass: CLASSES.flatMap((c) => {
      const of = scored.filter((r) => r.truth.class === c);
      return of.length ? [{ class: c, n: of.length, correct: of.filter((r) => r.class === c).length }] : [];
    }),
    bySource: { name: scored.filter((r) => r.source === "name").length, clip: scored.filter((r) => r.source === "clip").length },
    unlabelledMeshes: rows.length - scored.length - noTruth,
    noTruth,
    missingIds: Object.keys(truth).filter((id) => !ids.has(id)),
    runtimeS,
    rows,
  };
}

const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // mesh names come from the file
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const line = (...v: unknown[]) => v.map(cell).join(",");
const f = (x: number) => x.toFixed(4);

export function toCSV(r: Report, scene: string): string {
  return [
    `# ${line(CAVEAT)}`,
    line("metric", "value"),
    line("scene", scene), line("model", PROMPTS.model), line("prompts_version", PROMPTS.version),
    line("min_confidence", PROMPTS.min_confidence),
    line("scored_meshes", r.n), line("unlabelled_meshes", r.unlabelledMeshes), line("excluded_no_truth", r.noTruth), line("labels_without_mesh", r.missingIds.length),
    line("class_accuracy", f(r.classAccuracy)), line("role_accuracy", f(r.roleAccuracy)), line("unknown_rate", f(r.unknownRate)),
    line("from_name", r.bySource.name), line("from_clip", r.bySource.clip), line("runtime_s", r.runtimeS.toFixed(2)),
    "",
    line("class", "n", "correct", "accuracy"),
    ...r.perClass.map((c) => line(c.class, c.n, c.correct, f(c.correct / c.n))),
    "",
    line("id", "truth_class", "predicted_class", "truth_role", "predicted_role", "state", "source", "via", "confidence", "top3"),
    ...r.rows.map((x) => line(x.id, x.truth?.class, x.class, x.truth?.role, x.role, x.state, x.source, x.via,
      x.confidence === null ? null : f(x.confidence), x.top.map((t) => `${t.class}:${f(t.score)}`).join(";"))),
  ].join("\n") + "\n";
}
