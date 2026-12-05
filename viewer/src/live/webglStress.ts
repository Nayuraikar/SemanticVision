// Phase 3E Stage F: stress and regression checks in the REAL WebGL viewer (in-page, imported by hand like webglEval.ts; not part of the app).
// Every function appends one JSON row to the collector (file "stress") with what was observed; none changes a corrector, a protection or a threshold.
// Fault injection (`setTamper`, relabelling) is explicit and logged in the row.
import type { Rgb } from "./colour";
import { capture, currentVariant, freezeTraffic, postRow, setTamper, settle, setVariant, stashInfo, type Variant } from "./webglEval";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const W = window as Any;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (f: () => boolean, ms: number, step = 100) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await sleep(step); } return f(); };

/** the live state in one object */
export function probe() {
  const e = W.__engine, sim = W.__sim, mesh = sim.scene.meshes as Map<string, Any>;
  const overrides: Record<string, number[]> = {};
  const shown = e.lastCheck?.shown as Map<string, Rgb> | undefined, objs = (e.lastCheck?.objects ?? []) as Any[];
  const orig = new Map(objs.map((o) => [o.id, o.rgb as Rgb]));
  if (shown) for (const [id, c] of shown) { const o = orig.get(id); if (o && c.some((v, i) => Math.abs(v - o[i]) > 1e-6)) overrides[id] = c; }
  const t1 = e.tier1;
  return { simT: +sim.time.toFixed(2), n: e.reply?.n ?? 0, busy: e.busy, variant: currentVariant(), overridden: Object.keys(overrides).length, overrides, rollbacks: e.rollbacks.length, hold: e.rollbackHold?.phase ?? "none",
    held: [...(e.rollbackHold?.held?.keys?.() ?? [])], prot: e.protection, t1: t1 ? { material: t1.materialChanged.length, rendered: t1.renderedChanged.length, exact: t1.exact, measured: t1.measured, causes: t1.renderedChanged.map((c: Any) => c.cause) } : null,
    b1: e.b1 ? { moved: e.b1.colours.size, pairsFrom: e.b1.pairsFrom } : null, error: e.error ?? "", meshes: mesh.size, rt: stashInfo() };
}
const sameColours = (a: Record<string, number[]>, b: Record<string, number[]>) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); let diff = 0; for (const k of ks) if (!a[k] || !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 1e-6)) diff++; return diff; };

/** F1/F8: moving traffic (not frozen) for `seconds` of simulation time under one variant; samples every `every` s */
export async function stressMoving(variant: Variant, seconds: number, meta: Record<string, unknown>, every = 3) {
  freezeTraffic(false); setVariant(variant);
  const e = W.__engine, sim = W.__sim, t0 = sim.time, samples: Any[] = [];
  let lastN = e.reply?.n ?? 0, minDt = Infinity; const n0 = lastN;
  while (sim.time - t0 < seconds) {
    await sleep(every * 1000);
    const p = probe(); samples.push({ simT: p.simT, n: p.n, ov: p.overridden, rb: p.rollbacks, hold: p.hold, t1m: p.t1?.material, t1r: p.t1?.rendered, rej: p.prot.rejections, viol: p.prot.violations, err: p.error.slice(0, 80) });
    minDt = Math.min(minDt, p.n - lastN); lastN = p.n;
  }
  const row = { test: "moving", variant, seconds, ...meta, solves: lastN - n0, samples: JSON.stringify(samples), max_t1_material: Math.max(0, ...samples.map((s) => s.t1m ?? 0)), max_t1_rendered: Math.max(0, ...samples.map((s) => s.t1r ?? 0)), final: JSON.stringify({ ...probe(), overrides: undefined }) };
  await postRow("stress", row);
  return row;
}

/** F3: camera movement: `steps` zooms/orbits; after each, settle and record; overrides must follow the objects (ids stay bound to their materials) */
export async function stressCamera(variant: Variant, meta: Record<string, unknown>, steps: { zoom?: number; yaw?: number; pitch?: number; x?: number; z?: number }[]) {
  freezeTraffic(true); setVariant(variant);
  const sim = W.__sim, out: Any[] = [];
  for (const [i, s] of steps.entries()) {
    const before = sim.camera.position.toArray(), n0 = W.__engine.reply?.n ?? 0;
    if (s.zoom) sim.zoomBy(s.zoom);
    if (s.yaw || s.pitch) sim.look(s.yaw ?? 0, s.pitch ?? 0);
    if (s.x || s.z) { sim.camera.position.x += s.x ?? 0; sim.camera.position.z += s.z ?? 0; }
    await sleep(8000);
    const st = await settle({ variant, n0, minReplies: 0, maxMs: 40_000, quietMs: 3000 });
    const r = await capture({ test: "camera", step: i, move: JSON.stringify(s), variant, ...meta, settled: st.ok }, { file: "stress_cells" });
    out.push({ i, moved: before.some((v: number, k: number) => Math.abs(v - sim.camera.position.toArray()[k]) > 1e-6), solves: (W.__engine.reply?.n ?? 0) - n0, objects: r.objects, t1: r.t1_rendered_de1, material: r.audit_material, rend_R_all: r.rend_R_all, rollbacks: r.rollbacks, rej: r.rejections, unexpected: r.unexpected_rendered_changes });
  }
  await postRow("stress", { test: "camera", variant, ...meta, steps: JSON.stringify(out) });
  return out;
}

/** F7: variant switching in one session; after each switch the override set must be exactly the new variant's own, with nothing left of the previous one */
export async function stressSwitch(sequence: Variant[], meta: Record<string, unknown>) {
  freezeTraffic(true);
  const log: Any[] = [];
  let prev: { variant: Variant; overrides: Record<string, number[]> } | null = null;
  for (const v of sequence) {
    const n0 = W.__engine.reply?.n ?? 0;
    setVariant(v);
    const st = await settle({ variant: v, n0, minReplies: 1, maxMs: 120_000, quietMs: 4000 });
    const p = probe(), b1 = W.__engine.b1, b1ids = b1 ? [...b1.colours.keys()] : [];
    // objects still drawn with the PREVIOUS variant's colour although the new variant did not choose it (stale)
    const sharedWithPrev = prev ? Object.keys(p.overrides).filter((k) => prev!.overrides[k] && prev!.overrides[k].every((c, i) => Math.abs(c - p.overrides[k][i]) < 1e-6)).length : 0;
    log.push({ variant: v, settled: st.ok, overridden: p.overridden, sameAsPrevVariant: sharedWithPrev, prevOverridden: prev ? Object.keys(prev.overrides).length : 0, b1ColoursOutsideB1: v === "b1" ? 0 : (prev?.variant === "b1" ? Object.keys(p.overrides).filter((k) => prev!.overrides[k] && prev!.overrides[k].every((c, i) => Math.abs(c - p.overrides[k][i]) < 1e-6)).length : 0),
      b1OverridesNotInSolve: v === "b1" ? Object.keys(p.overrides).filter((k) => !b1ids.includes(k)).length : "", b1SolveNotDrawn: v === "b1" ? b1ids.filter((k) => !p.overrides[k] && !(b1.colours.get(k) as Rgb).every((c: number, i: number) => Math.abs(c - (W.__engine.lastCheck.objects.find((o: Any) => o.id === k)?.rgb[i] ?? c)) < 1e-6)).length : "",
      rollbacks: p.rollbacks, hold: p.hold, prot: p.prot, t1: p.t1, error: p.error.slice(0, 100) });
    prev = { variant: v, overrides: p.overrides };
  }
  await postRow("stress", { test: "switch", sequence: sequence.join(">"), ...meta, log: JSON.stringify(log) });
  return log;
}

/** F9 (+ Stage D misses): wrong draws on the real GPU for a B1 solve. `mode`: "authored" (the override did not reach the material: drawn with the object's authored colour),
 *  "swap" (drawn with another object's colour). `persist`: keep the fault until the end; else clear it after `clearAfterMs`. Detection is read from the engine's guard. */
export async function stressTamper(meta: Record<string, unknown>, o: { mode: "authored" | "swap"; count: number; persist: boolean; clearAfterMs?: number; watchMs?: number }) {
  freezeTraffic(true); setVariant("b1");
  const st0 = await settle({ variant: "b1", minReplies: 0, maxMs: 60_000, quietMs: 3000 });
  const e = W.__engine, before = probe(), candidate = Object.keys(before.overrides);
  const objs = e.lastCheck.objects as Any[], pick = candidate.slice(0, o.count);
  const pairs: [string, string][] = pick.map((id, k) => [id, o.mode === "authored" ? id : (objs.find((x) => x.id !== id && !candidate.includes(x.id) && x.id !== pick[(k + 1) % pick.length])?.id ?? id)]);
  const n0 = stashInfo()?.n ?? 0;
  setTamper(pairs);
  await until(() => (stashInfo()?.n ?? 0) > n0, 10_000);
  const first = await capture({ test: "tamper", phase: "first_readback", ...meta, mode: o.mode, count: pick.length, persist: o.persist }, { file: "stress_cells" });
  const trace: Any[] = [];
  const t0 = performance.now();
  let cleared = false, refusedAt = -1;
  while (performance.now() - t0 < (o.watchMs ?? 20_000)) {
    await sleep(500);
    if (!o.persist && !cleared && performance.now() - t0 > (o.clearAfterMs ?? 3000)) { setTamper([]); cleared = true; }
    const p = probe(); trace.push({ t: Math.round(performance.now() - t0), ov: p.overridden, rb: p.rollbacks, hold: p.hold, rej: p.prot.rejections, integ: p.prot.violations.integrity, restored: p.prot.restored });
    if (refusedAt < 0 && p.prot.rejections > 0) refusedAt = trace.length;
  }
  const after = probe();
  const row = { test: "tamper", ...meta, mode: o.mode, persist: o.persist, count: pick.length, victims: pick.join("|"), first_integrity: first.integrity, first_over_6: first.integrity_over, candidate: candidate.length,
    overridden_after: after.overridden, victims_still_drawn: pick.filter((id) => after.overrides[id]).length, rejections: after.prot.rejections, restored: after.prot.restored, guard: JSON.stringify(after.prot.violations), phase: after.prot.phase, rollbacks: after.rollbacks, trace: JSON.stringify(trace.filter((_, i) => i % 4 === 0)), settled_before: st0.ok };
  await postRow("stress", row);
  setTamper([]);
  return row;
}

/** F9b: after a refusal, force another solve (two objects of a key pair get the same meaning) and check that no rejected colour returns */
export async function stressResolveAfterRefusal(meta: Record<string, unknown>) {
  const e = W.__engine, sim = W.__sim, p0 = probe();
  if (p0.prot.phase !== "rejected") return { skipped: `phase ${p0.prot.phase}` };
  const rejectedIds = p0.held, kp = e.pairs?.key?.[0], n0 = e.reply?.n ?? 0;
  if (!kp) return { skipped: "no key pair" };
  sim.labels[kp.a] = { ...sim.labels[kp.a], role: sim.labels[kp.b]?.role ?? "agent", state: sim.labels[kp.b]?.state };
  const solved = await until(() => (e.reply?.n ?? 0) > n0, 30_000);
  await sleep(6000);
  const p = probe();
  const row = { test: "resolve_after_refusal", ...meta, rejected: rejectedIds.length, resolved: solved, solves: p.n - n0, returned: rejectedIds.filter((id: string) => p.overrides[id]).length, overridden_now: p.overridden, phase: p.prot.phase, rollbacks_before: p0.rollbacks, rollbacks_after: p.rollbacks };
  await postRow("stress", row);
  return row;
}

/** F10: a corrected object turns Tier 1 in the labels (real GPU draw of its B1 colour continues until the guard restores it) */
export async function stressTier1(meta: Record<string, unknown>) {
  freezeTraffic(true); setVariant("b1");
  await settle({ variant: "b1", minReplies: 0, maxMs: 60_000, quietMs: 3000 });
  const e = W.__engine, sim = W.__sim, p0 = probe(), ids = Object.keys(p0.overrides), id = ids.find((k) => sim.labels[k]);
  if (!id) return { skipped: "no corrected labelled object" };
  sim.labels[id] = { ...sim.labels[id], noun: "fire extinguisher" };
  await until(() => e.protection.violations.tier1 > 0, 20_000);
  await sleep(1500);
  const mid = probe();
  await sleep(8000);
  const end = probe();
  const row = { test: "tier1_injection", ...meta, victim: id, guard_tier1: end.prot.violations.tier1, drawn_after_detection: !!mid.overrides[id], drawn_end: !!end.overrides[id], others_before: ids.length - 1, others_end: Object.keys(end.overrides).filter((k) => k !== id).length, hold_mid: mid.hold, hold_end: end.hold, audit_material_end: end.t1?.material, rejections: end.prot.rejections, rollbacks: end.rollbacks };
  await postRow("stress", row);
  return row;
}
