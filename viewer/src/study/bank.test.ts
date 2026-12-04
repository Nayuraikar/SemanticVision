import { describe, expect, it } from "vitest";
import { Simulation } from "../live/simulation";
import { manifestById } from "../library";
import { buildTrafficScene } from "../library/traffic";
import { buildBank, generateSceneQuestions, registryOf, validateQuestion, MIN_OPTIONS } from "./bank";
import { planSession, conditionsFor } from "./schedule";
import type { StudyScene } from "./types";

async function road() {
  const scene = await buildTrafficScene();
  scene.library = { id: "road", standIn: true };
  const sim = new Simulation(scene, scene.labels, manifestById("road"));
  const unit = Math.max(0.2, sim.world.height / 1.7);
  sim.dispose();
  return { scene, unit, out: generateSceneQuestions(scene, scene.labels, { sceneId: "road", seed: 1, unit }) };
}

describe("question bank from the road registry", () => {
  it("derives only real objects, keeps answers inside the options, is deterministic", async () => {
    const { scene, unit, out } = await road();
    const reg = new Map(registryOf(scene, scene.labels).map((r) => [r.id, r]));
    console.log("road questions", out.questions.length, JSON.stringify(Object.fromEntries(
      [...new Set(out.questions.map((q) => q.category))].map((c) => [c, out.questions.filter((q) => q.category === c).length]))),
      "shortages", JSON.stringify(out.shortages));
    expect(out.questions.length).toBeGreaterThan(0);
    for (const q of out.questions) {
      expect(validateQuestion(q, reg)).toBe("");
      expect(q.optionIds).toContain(q.correctAnswer);
      expect(q.optionIds.length).toBeGreaterThanOrEqual(q.category === "distinguish_pair" ? 2 : MIN_OPTIONS);
      expect(new Set(q.optionIds).size).toBe(q.optionIds.length);
      expect(q.conditions.length).toBeGreaterThan(0);
    }
    expect(new Set(out.questions.map((q) => q.targetId)).size).toBe(out.questions.length); // one question per target
    const again = generateSceneQuestions(scene, scene.labels, { sceneId: "road", seed: 1, unit });
    expect(again.questions.map((q) => q.id)).toEqual(out.questions.map((q) => q.id));
  }, 120_000);
});
