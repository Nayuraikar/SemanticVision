// @vitest-environment jsdom
// docs/PRIORITY.md: the formula, lamp states, floors, tags, and the headless activity-overlap test (A5).
import { describe, expect, it } from "vitest";
import { cvdShares } from "../activities/priority";
import { allObjects } from "../activities/sceneSetup";
import { buildCvdUniforms } from "../cvd";
import { manifestById } from "../library";
import { discover } from "../library/match";
import { priorityInputs } from "./inputs";
import { FLOORS, lampHealth, priorityOf, rankLive, relevance, safetyFloor, tagsFor, type PriorityInput } from "./priority";
import { advanceTo, hasStandIn, simulateStandIn } from "./standins.testutil";
import { nounOf } from "./state";

const industrial = manifestById("industrial")!;
const act = (id: string, scene = industrial) => scene.activities.find((a) => a.id === id)!;
const base: PriorityInput = { id: "a", desc: { words: "machine lamp", role: "status_indicator" }, distance: 5, screen: 0.1, moving: false,
  trend: "still", ttc: null, changeAge: null, health: "normal", redLit: false, risk: null };

describe("formula", () => {
  it("is neutral at 0.5 for unknown T, S, V and clamps to [0,1]", () => {
    const p = priorityOf(base, act("monitor"));
    expect(p.factors).toEqual({ a: 1, t: 0.5, s: 0.5, v: 0.5, f: 0 });
    expect(p.priority).toBeCloseTo(0.75 * 0.875 * 0.875, 12);
    const top = priorityOf({ ...base, moving: true, trend: "approaching", ttc: 0, changeAge: 0, risk: 9 }, act("monitor"));
    expect(top.priority).toBeCloseTo(1, 12);
  });
  it("grades activity relevance 1.0 / 0.6 / 0.05; Free explore 0.5 for anything with a role", () => {
    const valve = { words: "valve handle", role: "interactive" as const }, wall = { words: "wall", role: "neutral" as const };
    expect([relevance(act("operate"), valve), relevance(act("monitor"), valve), relevance(act("monitor"), wall)]).toEqual([1, 0.6, 0.05]);
    expect([relevance(act("free_explore"), valve), relevance(act("free_explore"), wall)]).toEqual([0.5, 0.05]);
    expect(relevance(act("operate"), { words: "valve indicator light", role: "status_indicator" })).toBeLessThan(1);
  });
  it("takes lamp states from evidence, not colour alone", () => {
    expect(lampHealth("checkout beacon", "default", "red")).toBe("normal");
    expect(lampHealth("sig e red traffic signal", "red", "red")).toBe("normal");
    expect(lampHealth("annunciator panel lamp", "default", "red")).toBe("critical");
    expect(lampHealth("works lamp warning lamp", "default", "amber")).toBe("warning");
    expect(lampHealth("annunciator panel red lamp", "default", "off")).toBe("off");
    expect(lampHealth("checkout beacon", "fault", "green")).toBe("critical");
    expect(lampHealth("checkout beacon", "default", "green", "warning")).toBe("warning");
  });
  it("has floors 0.8 / 0.6 that CVD risk cannot lower, and none for a stationary mover", () => {
    const critical = { ...base, health: "critical" as const };
    expect(priorityOf({ ...critical, risk: 0 }, act("operate")).priority).toBe(FLOORS.critical);
    expect(priorityOf({ ...critical, risk: 1 }, act("operate")).safety).toBe(FLOORS.critical);
    expect(safetyFloor({ ...base, health: "warning" }).value).toBe(0.6);
    const hazard = { ...base, desc: { words: "cone", role: "hazard" as const }, health: null };
    expect([safetyFloor(hazard).value, safetyFloor({ ...hazard, redLit: true }).value]).toEqual([0, 0.6]);
    const near = { ...base, moving: true, trend: "approaching" as const, ttc: 3.9 };
    expect([safetyFloor(near).value, safetyFloor({ ...near, ttc: 4 }).value, safetyFloor({ ...near, moving: false }).value]).toEqual([0.6, 0, 0]);
  });
  it("breaks ties by distance, then screen size, then V, then id", () => {
    const objects = [{ ...base, id: "d_id_b" }, { ...base, id: "c_id_a" }, { ...base, id: "b_big", screen: 0.4 }, { ...base, id: "a_near", distance: 1 }];
    expect(rankLive(objects, act("monitor")).map((p) => p.id)).toEqual(["a_near", "b_big", "c_id_a", "d_id_b"]);
  });
  it("tags only the 12 displayed rows, by one rule for every activity", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...base, id: `l${String(i).padStart(2, "0")}` }));
    for (const a of ["monitor", "free_explore"]) {
      const ranked = rankLive(many, act(a)), tags = tagsFor(ranked);
      expect(tags.map((t) => t.id)).toEqual(ranked.slice(0, 12).map((p) => p.id));
      expect(tags.every((t) => t.tag === "signal")).toBe(true);
    }
    const decor = { ...base, desc: { words: "pack cereal", role: "structure_decor" as const }, health: null };
    const shop = act("shop", manifestById("supermarket")!);
    expect(tagsFor(rankLive([decor], shop))).toEqual([{ id: "a", tag: "info" }]);
    expect(tagsFor(rankLive([decor], act("free_explore")))).toEqual([]);
  });
});

// ---- A5: headless overlap ------------------------------------------------------------------------------------
const SCENES = ["supermarket", "road", "industrial", "airport"];
const TIMES = [2, 6, 10];
const OBSERVER = { model: "machado", kind: "protan", severity: 1 };
type Row = { id: string; words: string; noun: string; priority: number };
type Check = [activity: string, what: string, test: (top: Row[]) => boolean];
const all3 = (re: RegExp) => (top: Row[]) => top.slice(0, 3).every((r) => re.test(r.words));
const first = (re: RegExp, not?: RegExp) => (top: Row[]) => re.test(top[0].words) && !not?.test(top[0].words);
const CHECKS: Record<string, Check[]> = {
  supermarket: [
    ["checkout", "top 3 are checkout objects", all3(/checkout|lane|beacon|scanner|payment|till/)],
    ["find_product", "top 3 are signs / category bands", all3(/sign|category|aisle/)],
    ["shop", "top 3 are products", all3(/pack|produce|frozen|item|product|cereal|pasta|fruit/)]],
  industrial: [["operate", "first is a control / switch", first(/control|console|switch|button|lever|valve|handle/, /indicator|lamp/)]],
  road: [["drive_car", "first is a signal or car", first(/signal|\bsig\b|\bcar\b|\bveh|vehicle/)],
    ["walk_pavement", "first is a sign or obstacle", first(/sign\b|board|cone|barrier|obstacle|bollard/)]],
  airport: [],
};

describe("headless activity overlap (typed protan 1.0)", () => {
  const observer = buildCvdUniforms(OBSERVER);
  for (const id of SCENES) {
    it.skipIf(!hasStandIn(id))(id, async () => {
      const sim = await simulateStandIn(id);
      const manifest = manifestById(id)!;
      const offered = discover(manifest.activities, [...sim.scene.meshes.keys()].map((m) => sim.desc(m)), sim.world.hasFloor).offered;
      const out: string[] = [`\n######## ${id}`], failures: string[] = [];
      const tagSets = new Set<string>();
      for (const t of TIMES) {
        advanceTo(sim, t);
        const risk = cvdShares(allObjects(sim.scene, sim.labels, sim.camera, "observer"), observer);
        const inputs = priorityInputs(sim, risk);
        const tops = new Map<string, Row[]>();
        const floorBound = new Map<string, string>();
        out.push(`=== ${id} at t = ${t} s`);
        for (const a of offered) {
          const ranked = rankLive(inputs, a);
          // A safety floor (PRIORITY.md) lifts an object to F whatever the activity, so floor-bound rows are the same
          // for every activity by design; activity dependence is asserted on the rows the floor does not bind.
          floorBound.set(a.id, ranked.filter((p) => p.safety > p.product).map((p) => p.id).join());
          for (const p of ranked) if (p.priority < p.safety - 1e-9) failures.push(`${a.id} ${p.id}: P below its floor`);
          const top = ranked.filter((p) => !(p.safety > p.product)).slice(0, 8).map((p) => ({ id: p.id, words: p.desc.words, priority: p.priority,
            noun: nounOf(sim.labels[p.id]) }));
          tops.set(a.id, top);
          tagSets.add(JSON.stringify(tagsFor(ranked)));
          out.push(`-- ${a.id}: ` + top.map((r) => `${r.id} [${r.noun}] ${r.priority.toFixed(3)}`).join(" | "));
        }
        if (new Set([...floorBound.entries()].filter(([a]) => a !== "free_explore").map(([, v]) => v)).size > 1 && id !== "road") {
          failures.push(`t=${t}: floor-bound set differs between activities`);
        }
        let pairs = 0, sum = 0, least = 8;
        out.push(`overlap (shared of 8 / Jaccard)`);
        for (let i = 0; i < offered.length; i++) {
          for (let j = i + 1; j < offered.length; j++) {
            const x = new Set(tops.get(offered[i].id)!.map((r) => r.id));
            const shared = tops.get(offered[j].id)!.filter((r) => x.has(r.id)).length, jaccard = shared / (16 - shared);
            pairs++; sum += jaccard; least = Math.min(least, shared);
            out.push(`   ${offered[i].id} x ${offered[j].id}: ${shared} / ${jaccard.toFixed(2)}`);
          }
        }
        out.push(`${least <= 4 ? "PASS" : "FAIL"} overlap: fewest shared ${least}; mean Jaccard ${(sum / pairs).toFixed(3)}`);
        if (least > 4) failures.push(`t=${t}: every pair shares more than 4 of 8`);
        for (const [activity, what, check] of CHECKS[id]) {
          const top = tops.get(activity);
          const ok = !!top && check(top);
          out.push(`${ok ? "PASS" : "FAIL"} ${activity}: ${what}${top ? "" : " (activity not offered)"}`);
          if (!ok) failures.push(`t=${t} ${activity}: ${what}; got ${top?.slice(0, 3).map((r) => r.id).join(", ")}`);
        }
      }
      process.stdout.write(out.join("\n") + "\n");
      expect(tagSets.size).toBeGreaterThan(1); // switching activity changes the tags sent to the solver
      sim.dispose();
      expect(failures).toEqual([]);
    }, 120_000);
  }
});
