// Validator, LLM fallback (fetch mocked), priority, applicability fallback and the CLIP cache.
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import { fakeIndexedDB } from "../explore/fakeIndexedDB";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { applicability, select } from "./applicability";
import { cachedAnalyse } from "./analysisCache";
import { FREE_EXPLORE, LIBRARY, MAX_ACTIVITIES, combine, type Activity } from "./library";
import { MAX_AI, MAX_NAMES, llmInput, suggestActivities, validate } from "./llm";
import { match, parseKey, summary } from "./score";
import { activityTags, observeMotion, rankObjects, type ObjectContext } from "./priority";

beforeEach(() => { vi.stubGlobal("indexedDB", fakeIndexedDB()); });
afterEach(() => { vi.unstubAllGlobals(); });

const lib = (id: string) => LIBRARY.find((a) => a.id === id)!;
const reply = (activities: unknown[]) => JSON.stringify({ scene_type: "station", activities });
const good = reply([{ name: "Catch a train", description: "d", weights: { wayfinding: 1 } }]);
const server = (...contents: string[]) => {
  let i = 0;
  return vi.fn(async () => new Response(JSON.stringify({ message: { content: contents[Math.min(i++, contents.length - 1)] } })));
};
const input = { classes: { sign: 2 }, roles: { wayfinding: 2 }, names: ["sign"] };

describe("validator", () => {
  it("rejects bad JSON and replies of the wrong shape", () => {
    for (const bad of ["", "not json", "[]", "{}", '{"scene_type":"x","activities":{}}', reply([])]) {
      expect(() => validate(bad)).toThrow();
    }
  });
  it("drops unknown roles, and an activity that has no known role left", () => {
    const got = validate(reply([
      { name: "a", weights: { dragon: 1, neutral: 1, agent: 0.4 } },
      { name: "b", weights: { dragon: 1 } },
    ]));
    expect(got.activities.map((a) => a.name)).toEqual(["a"]);
    expect(Object.keys(got.activities[0].weights)).not.toContain("dragon");
    expect(got.activities[0]).toMatchObject({ source: "ai", weights: { agent: 0.4, hazard: 0 } });
    expect(() => validate(reply([{ name: "b", weights: { dragon: 1 } }]))).toThrow(/no usable/);
  });
  it("clamps weights to 0..1 and ignores non-numbers", () => {
    const [a] = validate(reply([{ name: "a", weights: { agent: 7, hazard: -2, wayfinding: "1", interactive: 0.5 } }])).activities;
    expect(a.weights).toMatchObject({ agent: 1, hazard: 0, wayfinding: 0, interactive: 0.5 });
  });
  it("caps AI activities and the total on offer", () => {
    const many = validate(reply(Array.from({ length: 9 }, (_, i) => ({ name: `n${i}`, weights: { agent: 1 } })))).activities;
    expect(many).toHaveLength(MAX_AI);
    for (const n of [0, 2, 5]) {
      const all = combine(LIBRARY.slice(0, n), many);
      expect(all.length).toBeLessThanOrEqual(MAX_ACTIVITIES);
      expect(all[all.length - 1]).toBe(FREE_EXPLORE);
      expect(all.some((a) => a.source === "ai")).toBe(true);
    }
    expect(combine(LIBRARY, [])).toEqual([...LIBRARY, FREE_EXPLORE]);
  });
  it("sends at most 40 distinct names", () => {
    const labels: Labels = Object.fromEntries(Array.from({ length: 300 }, (_, i) =>
      [`thing${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}_${i}`, { class: "object", state: "default", task_tags: [] }]));
    const got = llmInput(labels);
    expect(got.names).toHaveLength(MAX_NAMES);
    expect(new Set(got.names).size).toBe(MAX_NAMES);
    expect(got.classes).toEqual({ object: 300 });
  });
});

describe("LLM fallback", () => {
  it("a server that cannot be reached is not retried", async () => {
    const fetch = vi.fn(async () => { throw new TypeError("Failed to fetch"); });
    expect(await suggestActivities(input, { fetch })).toEqual({ ok: false, error: "Failed to fetch" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("bad JSON is retried once, then falls back to the library", async () => {
    const fetch = server("nonsense");
    const got = await suggestActivities(input, { fetch });
    expect(got).toMatchObject({ ok: false, error: "bad JSON" });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(combine(LIBRARY, got.ok ? got.activities : [])).toEqual([...LIBRARY, FREE_EXPLORE]);
  });
  it("the retry can succeed; the result is cached by GLB hash; failures are not", async () => {
    const failing = server("nonsense");
    await suggestActivities(input, { fetch: failing, hash: "h1" });
    const fetch = server("nonsense", good);
    expect(await suggestActivities(input, { fetch, hash: "h1" })).toMatchObject({ ok: true, cached: false });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(await suggestActivities(input, { fetch, hash: "h1" })).toMatchObject({ ok: true, cached: true });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("an HTTP error falls back", async () => {
    const fetch = vi.fn(async () => new Response("no model", { status: 404 }));
    expect(await suggestActivities(input, { fetch })).toMatchObject({ ok: false, error: "Ollama HTTP 404" });
  });
});

const at = (id: string, role: ObjectContext["role"], distance: number, closing = 0, cvd = 0.5, changeAge = Infinity): ObjectContext =>
  ({ id, role, distance, motion: { closing, changeAge }, cvd });
const order = (objects: ObjectContext[], a: Activity) => rankObjects(objects, a, 2).map((p) => p.id);

describe("estimated priority", () => {
  const objects = [at("lamp", "status_indicator", 4), at("button", "interactive", 4), at("bus", "agent", 4)];
  it("changes with the activity", () => {
    expect(order(objects, lib("read_indicators"))[0]).toBe("lamp");
    expect(order(objects, lib("operate_things"))[0]).toBe("button");
    expect(order(objects, lib("avoid_moving_things"))[0]).toBe("bus");
  });
  it("changes with an AI activity from a mocked LLM the same way", async () => {
    const got = await suggestActivities(input, { fetch: server(reply([{ name: "Press", weights: { interactive: 1 } }])) });
    expect(got.ok && order(objects, got.activities[0])[0]).toBe("button");
  });
  it("is the product of the four factors and the coded-set bonus", () => {
    const [p] = rankObjects([at("x", "agent", 6, 1, 0.25, 3)], lib("avoid_moving_things"), 2);
    expect(p.factors).toEqual({ role: 1, contact: 1 / (1 + 2 / 3), change: 1 + Math.exp(-1), cvd: 0.25, coded: 1 });
    expect(p.priority).toBeCloseTo(1 * p.factors.contact * p.factors.change * 0.25, 12);
  });
  it("an approaching object outranks a parked one at the same distance", () => {
    const pair = [at("a_parked", "agent", 10), at("b_approaching", "agent", 10, 3)];
    for (const a of LIBRARY) expect(order(pair, a)).toEqual(["b_approaching", "a_parked"]);
    // with no CVD risk both are 0, and the other factors still order them
    expect(order(pair.map((o) => ({ ...o, cvd: 0 })), lib("drive_ride"))[0]).toBe("b_approaching");
  });
  it("an approach seen in the animation is what makes the difference, and the pose is restored", () => {
    const root = new THREE.Scene(), model = new THREE.Group();
    root.add(model);
    const mesh = (name: string, x: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()) as SVMesh;
      m.name = name; m.position.set(x, 0, -30); model.add(m);
      return [name, m] as const;
    };
    const meshes = new Map([mesh("parked", -1), mesh("coming", 1)]);
    const clip = new THREE.AnimationClip("drive", 20, [new THREE.VectorKeyframeTrack("coming.position", [0, 20], [1, 0, -30, 1, 0, -2])]);
    const motion = observeMotion(root, { model, clips: [clip], pointers: [], defaults: new Map(), unsupported: 0 },
      meshes, new THREE.Vector3());
    expect(motion.get("parked")!.closing).toBe(0);
    expect(motion.get("coming")!.closing).toBeGreaterThan(1);
    expect(meshes.get("coming")!.position.z).toBe(-30);
    const ranked = order([...meshes.keys()].map((id) => ({ id, role: "agent" as const, distance: 30, motion: motion.get(id)!, cvd: 0.5 })),
      lib("avoid_moving_things"));
    expect(ranked).toEqual(["coming", "parked"]);
  });
  it("tags only objects with a priority, in the three core tags; Free explore tags nothing", () => {
    const ranked = rankObjects([...objects, at("wall", "structure_decor", 1), at("plain", "agent", 1, 0, 0)], lib("move_through"), 2);
    const tags = activityTags(ranked, lib("move_through"));
    expect(Object.fromEntries(tags.map((t) => [t.id, t.tag]))).toEqual({ bus: "hazard", lamp: "signal", button: "info" });
    expect(activityTags(rankObjects(objects, FREE_EXPLORE, 2), FREE_EXPLORE)).toEqual([]);
  });
});

describe("CLIP results", () => {
  const hist = { classes: { sign: 3 }, roles: { wayfinding: 3 } };
  it("offers the activities at or above the mean score", () => {
    const scores = { move_through: 0.9, avoid_moving_things: 0.1, read_indicators: 0.8, operate_things: 0.1, drive_ride: 0.1 };
    expect(select(scores).map((a) => a.id)).toEqual(["move_through", "read_indicators"]);
  });
  it("without CLIP everything is offered, with the reason", async () => {
    const got = await applicability(hist, "h", () => ({ embed: async () => { throw new Error("404"); }, dispose: () => {} }));
    expect(got).toMatchObject({ failure: "404", scores: {} });
    expect(got.offered).toEqual([...LIBRARY]);
  });
  it("applicability is computed once per file", async () => {
    const embed = vi.fn(async (t: string[]) => t.map((_, i) => [i === 1 ? 0 : 1, 0]));
    const make = () => ({ embed, dispose: () => {} });
    const first = await applicability(hist, "h", make), second = await applicability(hist, "h", make);
    expect(second).toEqual(first);
    expect(embed).toHaveBeenCalledTimes(1);
  });
  it("a re-upload reuses the analysis; a failed one is run again", async () => {
    const scene = { hash: "abc", meshes: new Map() } as unknown as UploadedScene;
    const label = { class: "light", state: "default", task_tags: [] };
    const run = vi.fn().mockResolvedValueOnce({ updates: {}, failure: "offline" })
      .mockResolvedValue({ updates: { a: label }, failure: null });
    const go = () => cachedAnalyse(scene, {}, () => {}, run);
    expect((await go()).failure).toBe("offline");
    expect((await go()).cached).toBeUndefined();
    expect(await go()).toEqual({ updates: { a: label }, suggestions: {}, failure: null, cached: true });
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe("activity key scoring", () => {
  const key = parseKey(["a", "b"].map((s) => `## scene_${s}\n| key | roles | name | description |\n|---|---|---|---|\n`
    + "| read_indicators | status_indicator, wayfinding, hazard | Read indicators | |\n"
    + "| specific | interactive, agent, hazard | Sort toys | sort the toys into boxes |\n").join("\n"));
  it("reads one table per scene heading", () => {
    expect(Object.values(key).map((r) => r.length)).toEqual([2, 2]);
  });
  it("matches library by id and AI activities by shared words; unmatched rows score 0", () => {
    const rows = key.scene_a;
    const ai = validate(reply([{ name: "Sort toys into boxes", weights: { interactive: 1 } }, { name: "Zzz", weights: { agent: 1 } }])).activities;
    const got = match([lib("read_indicators"), ...ai], rows);
    expect(got.map((m) => [m.row, m.hit])).toEqual([["read_indicators", 1], ["specific", 1]]);
    expect(summary(got, 6)).toEqual({ matched: 2, agreement_matched: 1, agreement_all: 2 / 6 });
  });
});
