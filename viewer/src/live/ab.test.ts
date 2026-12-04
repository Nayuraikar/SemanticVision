// @vitest-environment jsdom
// Phase C: the OLD path (server reply, dark floor, viewer lamp step) against the NEW palette corrector on the road,
// airport, supermarket and industrial stand-ins, protan 1.0, judged by the same Machado simulation and key pairs.
// Needs the correction server: SV_AB=1 npx vitest run src/live/ab.test.ts
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { postCorrect } from "../../../adapters/threejs";
import type { Snapshot } from "../../../adapters/threejs/protocol.gen";
import { cvdShares } from "../activities/priority";
import { allObjects, correctRequest } from "../activities/sceneSetup";
import { buildCvdUniforms } from "../cvd";
import { darkFloor } from "../explore/darkFloor";
import { manifestById } from "../library";
import { discover } from "../library/match";
import { defaultMode } from "./correctionMode";
import { deltaE } from "./colour";
import { priorityInputs } from "./inputs";
import { evaluatePairs, type Evaluation } from "./keyPairs";
import { correctSnapshot, paletteObjects, shownColours } from "./paletteApply";
import { choosePath, type PathTotals } from "./pathChoice";
import { inView, separateLamps } from "./pairs";
import { rankLive, tagsFor } from "./priority";
import { advanceTo, simulateStandIn } from "./standins.testutil";

const API = "http://localhost:8000";
const SCENES = ["road", "airport", "supermarket", "industrial"];
const TIMES = [2, 6, 10];
const SETTLE_ASKS = 10;

/** the server closes an idle keep-alive connection while the test is busy: one retry on a fresh one */
const again = <T,>(call: () => Promise<T>) => call().catch(() => call());

const line = (name: string, e: Evaluation) => `${name} | ${e.counts.colour} | ${e.counts.cue} | ${e.counts.unresolved} | ${e.key.length}`
  + ` | ${e.counts.alreadyClear} | ${e.worsened} | ${e.changed} | ${e.shift.mean.toFixed(2)} / ${e.shift.max.toFixed(2)}`
  + ` | lamps ${e.lamps.filter((l) => l.outcome === "colour").length} of ${e.lamps.length}`;

it.skipIf(!process.env.SV_AB)("A/B on the four stand-ins", async () => {
  const profiles = (await (await again(() => fetch(`${API}/profiles`))).json()) as { observer_id: string; model: string; kind: string; severity: number }[];
  const profile = profiles.find((p) => p.model === "machado" && p.kind === "protan" && p.severity === 1)!;
  const observer = { kind: "protan" as const, severity: 1 }, uniforms = buildCvdUniforms(profile);
  const out = ["view | by colour | by cue | still failing | key pairs | already clear | clear pairs worsened | objects changed | shift mean / max | lamp pairs by colour"];
  const totals: Record<"old" | "new", PathTotals> = { old: { colour: 0, worsened: 0, shiftSum: 0, changed: 0 }, new: { colour: 0, worsened: 0, shiftSum: 0, changed: 0 } };
  const detail: string[] = [];
  for (const id of SCENES) {
    const sim = await simulateStandIn(id), manifest = manifestById(id)!;
    const activity = discover(manifest.activities, [...sim.scene.meshes.keys()].map((m) => sim.desc(m)), sim.world.hasFloor).offered[0];
    for (const t of TIMES) {
      advanceTo(sim, t);
      const risk = cvdShares(allObjects(sim.scene, sim.labels, sim.camera, profile.observer_id), uniforms);
      const ranked = rankLive(priorityInputs(sim, risk), activity);
      const priority = new Map(ranked.map((p) => [p.id, p.priority]));
      const mode = defaultMode(observer.severity, sim.scene.meshes.size);
      const { sent } = correctRequest(sim.scene, sim.labels, sim.camera, profile.observer_id, tagsFor(ranked), `ab-${id}-${t}-${Math.random()}`, mode);
      const of = (i: string) => priority.get(i) ?? 0;
      const view = paletteObjects(sent as Snapshot, of).filter((o) => o.area > 0);
      expect(view.length).toBe(inView(sent as Snapshot).length);

      // the old path as the live screen settles it: asked again, same session, while the reply is still slew limited
      let reply = await again(() => postCorrect(API, sent)), asks = 1;
      while (reply.diagnostics?.slew_clamped && asks < SETTLE_ASKS) { reply = await again(() => postCorrect(API, sent)); asks++; }
      detail.push(`   old: ${asks} request(s), ${reply.diagnostics?.slew_clamped ? "still slew limited" : "settled"}`);
      const old = separateLamps(sent as Snapshot, darkFloor(sent, reply).overrides, uniforms).overrides;
      const started = performance.now();
      const fresh = correctSnapshot(sent as Snapshot, observer, of);
      const ms = performance.now() - started;
      for (const [name, ov] of [["old", old], ["new", fresh.overrides]] as const) {
        const e = evaluatePairs(view, shownColours(sent as Snapshot, ov), observer);
        const sum = totals[name];
        sum.colour += e.counts.colour; sum.worsened += e.worsened; sum.shiftSum += e.shift.mean * e.changed; sum.changed += e.changed;
        out.push(line(`${id} t=${t} ${activity.id} ${mode} ${name}`, e));
        detail.push(`-- ${id} t=${t} ${name}: ` + e.key.map((k) => `${k.a}/${k.b} ${k.before.toFixed(1)}->${k.after.toFixed(1)} (${k.target.toFixed(0)}) ${k.outcome}`).join(" ; "));
      }
      detail.push(`   new: ${fresh.solved.colours.length} palette colours, ${fresh.dropped} dropped, status ${fresh.solved.status}, guard halved ${fresh.guard.halved} removed ${fresh.guard.removed}, `
        + `palette shift mean ${fresh.solved.shift.mean.toFixed(2)} max ${fresh.solved.shift.max.toFixed(2)}, ${ms.toFixed(0)} ms (node)`);
      // the realised materials give the solved colours
      for (const [oid, c] of fresh.colours) expect(deltaE(c, shownColours(sent as Snapshot, fresh.overrides).get(oid)!)).toBeLessThan(0.05);
    }
    sim.dispose();
  }
  const choice = choosePath(totals.old, totals.new);
  for (const name of ["old", "new"] as const) {
    const s = totals[name];
    out.push(`TOTAL ${name}: key pairs by colour ${s.colour}; clear pairs worsened ${s.worsened}; mean shift of changed objects ${(s.changed ? s.shiftSum / s.changed : 0).toFixed(2)} (${s.changed} changed)`);
  }
  out.push(`DEFAULT (C2): ${choice.path} — ${choice.why}`);
  const dir = path.resolve("../extras/results/priority_correction");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "ab.txt"), [...out, "", ...detail, ""].join("\n"));
  process.stdout.write(out.join("\n") + "\n" + detail.filter((d) => d.startsWith("   ")).join("\n") + "\n");
}, 600_000);
