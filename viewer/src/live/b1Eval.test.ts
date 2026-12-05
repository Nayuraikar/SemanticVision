// Phase 3 Stage G (re-run for Phase 3D: b1_app_eval_phase3d.csv; the pre-fix baseline b1_app_eval.csv is not overwritten): initial application-level evaluation of B1 against No correction, Standard and Enhanced. SV_B1EVAL=<dir> runs it and writes
// <dir>/b1_app_eval_phase3d.csv. Road stand-in, SOFTWARE stand-in renderer (standIn.testkit.ts: flat unlit patches, no lighting/shadows/bleed), paused
// traffic (the rendered protection is only reached in a paused view), 3 kinds x severity 0.5/0.7/1.0, one run per cell. Standard and Enhanced
// solve under wall-clock budgets (not bit-reproducible); B1 is deterministic. Metrics: b1Metrics.objectScores (= eval_v2/metrics2.py, checked on
// the parity fixtures) on per-object palette colours, pairs by eval/objects.pairs_near on the stand-in id buffer. No image: SSIM / local contrast
// cannot be measured here. Arms: none, standard, enhanced, b1_solver (B1's palette before the engine's rendered protection), b1_applied (drawn).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CvdKind } from "../cvd";
import type { Rgb } from "./colour";
import { objectScores, triple, type EvalObject, type M3Params } from "./b1Metrics";
import { pairsFromIds } from "./paletteCorrectorB1";
import { isTier1, naturalnessOf, type CorrectionVariant, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { standIn } from "./standIn.testkit";

const OUT = process.env.SV_B1EVAL;
const M3 = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "b1", "primitives.json"), "utf8")).m3 as Record<CvdKind, M3Params>;
const COLS = ["arm", "kind", "severity", "objects", "n_pairs", "R_M1", "R_M2", "R_M3", "R_all", "kendall_sub", "unresolved", "tier1_changed_metric", "viol_cap", "viol_nat", "viol_nan",
  "tier1_material", "tier1_rendered", "tier1_measured", "rollbacks", "hold", "rejections", "restored", "guard_tier1", "guard_integrity", "guard_invalid", "worsened_rendered", "latency_ms", "status", "b1_moved", "b1_pairs_from", "ssim"];

async function cell(kind: CvdKind, severity: number, variant: CorrectionVariant) {
  const t = await standIn({ variant, kind, severity, freeze: true });
  const ok = await t.until(() => t.settled() && (variant !== "b1" || t.engine.b1?.pairsFrom === "ids"), 500);
  await t.step(60);
  const lc = t.engine.lastCheck!, r = t.state.report!, objs = lc.objects as ObjectEnh[], lv = t.state.levels!;
  const idx = new Map(objs.map((o, k) => [o.id, k + 1]));
  const remap = Uint32Array.from(lv.ids, (v) => (v ? idx.get(lv.names[v - 1]) ?? 0 : 0));
  const geo = pairsFromIds(remap, lv.width, lv.height, objs.length);
  const ev: EvalObject[] = objs.map((o) => ({ id: o.id, rgb: o.rgb, tier1: isTier1(o), nat: naturalnessOf(o) }));
  const out = { ok, ev, pairs: geo.pairs, applied: objs.map((o) => lc.shown.get(o.id) ?? o.rgb) as Rgb[], solver: null as Rgb[] | null,
    extra: { tier1_material: r.tier1?.materialChanged.length ?? "", tier1_rendered: r.tier1?.renderedChanged.length ?? "", tier1_measured: r.tier1?.measured ?? "",
      rollbacks: t.engine.rollbacks.length, hold: t.engine.rollbackHold?.phase ?? "none", rejections: t.engine.protection.rejections, restored: t.engine.protection.restored,
      guard_tier1: t.engine.protection.violations.tier1, guard_integrity: t.engine.protection.violations.integrity, guard_invalid: t.engine.protection.violations.invalid, worsened_rendered: r.pairs?.renderedWorst.length ?? "",
      latency_ms: (variant === "b1" ? t.engine.b1?.ms : r.reply?.ms)?.toFixed(1) ?? "", status: r.reply?.status ?? "", b1_moved: t.engine.b1?.colours.size ?? "", b1_pairs_from: t.engine.b1?.pairsFrom ?? "" } };
  if (variant === "b1") out.solver = objs.map((o) => t.engine.b1!.colours.get(o.id) ?? o.rgb);
  t.dispose();
  return out;
}

describe.skipIf(!OUT)("B1 application-level evaluation (SV_B1EVAL)", () => {
  it("writes b1_app_eval_phase3d.csv", async () => {
    const rows: string[] = [COLS.join(",")];
    const fmt = (v: unknown) => (v === undefined || (typeof v === "number" && Number.isNaN(v)) ? "" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(4)) : String(v));
    for (const kind of ["protan", "deutan", "tritan"] as const) for (const severity of [0.5, 0.7, 1.0]) {
      const obs3 = triple({ kind, severity }, M3[kind]);
      for (const variant of ["standard", "enhanced", "b1"] as const) {
        const c = await cell(kind, severity, variant);
        expect(c.ok).toBe(true);
        const arms: [string, Rgb[], Record<string, unknown>][] = variant === "b1" ? [["b1_solver", c.solver!, { latency_ms: c.extra.latency_ms, b1_moved: c.extra.b1_moved, b1_pairs_from: c.extra.b1_pairs_from }], ["b1_applied", c.applied, c.extra]]
          : [[variant, c.applied, c.extra], ...(variant === "standard" ? [["none", c.ev.map((o) => o.rgb), {}] as [string, Rgb[], Record<string, unknown>]] : [])];
        for (const [arm, D, extra] of arms) {
          const s = objectScores(c.ev, D, c.pairs, obs3);
          const row: Record<string, unknown> = { arm, kind, severity, objects: c.ev.length, ...s, tier1_changed_metric: s.tier1_changed, ssim: "n/a (no image)", ...extra };
          rows.push(COLS.map((k) => fmt(row[k])).join(","));
          console.info(`B1EVAL ${arm} ${kind}${severity} R_M2=${fmt(s.R_M2)} R_M3=${fmt(s.R_M3)} R_all=${fmt(s.R_all)} K=${fmt(s.kendall_sub)} unres=${s.unresolved} t1=${s.tier1_changed} rb=${fmt(extra.rollbacks)} rej=${fmt(extra.rejections)} rest=${fmt(extra.restored)} viol=${s.viol_cap}/${s.viol_nat}/${s.viol_nan} hold=${fmt(extra.hold)}`);
        }
      }
    }
    mkdirSync(OUT!, { recursive: true });
    writeFileSync(path.join(OUT!, "b1_app_eval_phase3d.csv"), rows.join("\n") + "\n");
  }, 3_000_000);
});
