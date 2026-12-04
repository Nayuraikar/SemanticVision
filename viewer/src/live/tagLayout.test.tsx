// @vitest-environment jsdom
// Layout only: on Road, Industrial, Railway and Hospital, no two tags overlap and none leaves its panel.
// Names of the objects come from the loader's name tier (no CLIP here), so the tags differ from the app's; the layout rules do not.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildCvdUniforms } from "../cvd";
import { roleOf } from "../explore/context";
import { freeExplore } from "../library/common";
import { manifestById } from "../library";
import { buildTrafficScene } from "../library/traffic";
import { loadGLB } from "../uploadScene/GLBLoader";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import { CHIP_H, CUEBAR_H, GUIDE_H, placeCues, tagHeight } from "./cues";
import { createEngine, type Report, type Settings } from "./engine";
import type { Frame } from "./Overlay";
import { directRunner } from "./jobs";
import { Simulation } from "./simulation";
import { boxTagWidth, layoutBoxTags, paneAvoid } from "./tagLayout";
import { fitText, textWidth } from "./textWidth";

type R = { x: number; y: number; w: number; h: number };
const hit = (a: R, b: R) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
const within = (a: R, o: R) => a.x >= o.x - 0.5 && a.y >= o.y - 0.5 && a.x + a.w <= o.x + o.w + 0.5 && a.y + a.h <= o.y + o.h + 0.5;

/** what the dev window gives the stage: 1440 x 900 minus the 370 px side panel and margins, and a narrower window */
const SIZES = [{ name: "default 1060x640", w: 1060, h: 640 }, { name: "narrow 760x560", w: 760, h: 560 }];

async function scene(id: string): Promise<UploadedScene | null> {
  if (id === "road") { const s = await buildTrafficScene(); s.library = { id: "road", standIn: true }; return s; }
  const file = path.resolve(__dirname, "../../public/scenes", `${id}.glb`);
  if (!existsSync(file)) return null;
  const s = await loadGLB(new File([readFileSync(file)], `${id}.glb`));
  s.library = { id, standIn: false };
  return s;
}

/** the frame after the first correction, at each size */
async function frames(id: string): Promise<Record<string, Frame> | null> {
  const loaded = await scene(id);
  if (!loaded) return null;
  const labels: Labels = Object.fromEntries(Object.entries(loaded.labels).map(([k, l]) => [k, { ...l, role: l.role ?? roleOf(l.class) }]));
  const sim = new Simulation(loaded, labels, manifestById(id));
  let latest: Report | null = null;
  const renderer = { setOverrides: () => {}, render: () => {} };
  const model = { model: "machado", kind: "deutan", severity: 1 } as const;
  const settings = (): Settings => ({ step: "experience", activity: freeExplore(), observerId: "t", uniforms: buildCvdUniforms(model), correct: "whole", path: "v2",
    observer: { kind: "deutan", severity: 1 }, strength: 1, held: false, view: "three", split: 0.5, only: null, colourOf: () => "#8b8fb0" });
  const engine = createEngine(sim, renderer as never, settings, (r) => { latest = r; }, directRunner());
  const out: Record<string, Frame> = {};
  const t0 = Date.now();
  for (let i = 0; i < 400; i++) {
    engine.frame(0.05, SIZES[0].w, SIZES[0].h);
    if (process.env.SV_TRACE) console.log(id, i, Date.now() - t0, 'ms', JSON.stringify({ busy: (latest as Report | null)?.busy, reply: !!(latest as Report | null)?.reply, pairs: !!(latest as Report | null)?.pairs }));
    await new Promise((r) => setTimeout(r, 0));
    const r = latest as Report | null;
    if (r && r.reply && r.pairs && i >= 3) break;
  }
  for (const s of SIZES) out[s.name] = engine.frame(0.05, s.w, s.h);
  engine.dispose(); sim.dispose();
  return out;
}

/** the problems in one frame, as text; `stats` counts what was shortened, cut with an ellipsis or hidden */
export function problems(f: Frame, stats = { tags: 0, ellipsis: 0, shortened: 0, hidden: 0 }): string[] {
  const bad: string[] = [];
  const pane = f.panes[0], c = f.panes[f.cuePane ?? f.panes.length - 1];
  // box names (panel A): from the same layout the overlay draws
  const laid = layoutBoxTags(f.boxes.map((b) => ({ key: b.id, rect: b.rect, label: b.label, count: b.ids.length })), pane, paneAvoid(pane, f.h, f.panes.length > 1));
  const rects = laid.tags.map((t) => ({ key: t.key, x: t.x, y: t.y, w: t.w, h: 15 }));
  laid.tags.forEach((t, i) => {
    stats.tags++; stats.hidden += 0;
    if (t.cut) stats.ellipsis++;
    if (t.shortened) stats.shortened++;
    if (!within(rects[i], { x: 0, y: 0, w: pane.w, h: pane.h })) bad.push(`box tag ${t.key} leaves panel A`);
    if (t.text && !t.cut && boxTagWidth(t.text) > t.w) bad.push(`box tag ${t.key} text is wider than its tag`);
  });
  stats.hidden += laid.hidden.length; stats.tags += laid.hidden.length;
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (hit(rects[i], rects[j])) bad.push(`box tags ${rects[i].key} and ${rects[j].key} overlap`);
  // cue tags (panel C)
  const th = tagHeight(c.h);
  const chipW = Math.ceil(textWidth(c.name, "600 12px system-ui, sans-serif", 12)) + 20;
  const chip = { x: c.x + (c.w - chipW) / 2, y: c.y + c.h - 8 - CHIP_H, w: chipW, h: CHIP_H };
  const key = { x: 0, y: f.h - GUIDE_H - CUEBAR_H, w: f.w, h: CUEBAR_H }, guide = { x: 0, y: f.h - GUIDE_H, w: f.w, h: GUIDE_H };
  for (const t of f.cues) {
    stats.tags++;
    if ((t.shown ?? t.label).endsWith("…")) stats.ellipsis++;
    if (t.shown) stats.shortened++;
    if (!within(t.tag, c)) bad.push(`cue ${t.id} leaves panel C`);
    if (hit(t.tag, chip)) bad.push(`cue ${t.id} covers the panel name`);
    if (hit(t.tag, key)) bad.push(`cue ${t.id} covers the key box`);
    if (hit(t.tag, guide)) bad.push(`cue ${t.id} covers the controls hint`);
    if (t.tag.h !== th) bad.push(`cue ${t.id} has the wrong height`);
    const need = Math.ceil(textWidth(t.shown ?? t.label, `600 ${Math.round(th * 0.68)}px system-ui, sans-serif`, Math.round(th * 0.68)));
    if (need > t.tag.w) bad.push(`cue ${t.id} text (${need}px) is wider than its tag (${t.tag.w}px)`);
  }
  stats.hidden += f.cuesOmitted;
  for (let i = 0; i < f.cues.length; i++) for (let j = i + 1; j < f.cues.length; j++) if (hit(f.cues[i].tag, f.cues[j].tag)) bad.push(`cues ${f.cues[i].id} and ${f.cues[j].id} overlap`);
  return bad;
}

/** no more than this share of tags may carry an ellipsis (it is for one word wider than the panel, not the norm) */
export const MAX_ELLIPSIS_SHARE = 0.05;

describe("tag layout (unit)", () => {
  const pane = { w: 250, h: 160 };
  const same = { x: 200, y: 80, w: 30, h: 20 };
  it("clamps to the panel and offsets colliding names, shortening before cutting", () => {
    const { tags, hidden } = layoutBoxTags([
      { key: "a", rect: same, label: "traffic signal", count: 1 }, { key: "b", rect: same, label: "vehicle indicator", count: 1 }, { key: "c", rect: same, label: "pedestrian", count: 3 },
    ], pane);
    expect(hidden).toEqual([]);
    expect(tags).toHaveLength(3);
    for (const t of tags) { expect(t.x).toBeGreaterThanOrEqual(0); expect(t.x + t.w).toBeLessThanOrEqual(pane.w); expect(t.y).toBeGreaterThanOrEqual(0); expect(t.y + 15).toBeLessThanOrEqual(pane.h); expect(t.cut).toBe(false); }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(hit({ ...tags[i], h: 15 }, { ...tags[j], h: 15 })).toBe(false);
  });
  it("a crowd gets the short form, then the dot alone, never an ellipsis, and every hidden tag is counted", () => {
    const boxes = Array.from({ length: 40 }, (_, i) => ({ key: `k${i}`, rect: { x: 100 + (i % 3) * 4, y: 60 + (i % 5) * 3, w: 20, h: 14 }, label: "traffic signal", count: 1 }));
    const { tags, hidden } = layoutBoxTags(boxes, pane);
    expect(tags.length + hidden.length).toBe(40);
    expect(tags.some((t) => t.shortened)).toBe(true);
    expect(tags.filter((t) => t.cut)).toHaveLength(0);
    expect(tags.filter((t) => t.leader).length).toBeGreaterThan(0);
    for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) expect(hit({ ...tags[i], h: 15 }, { ...tags[j], h: 15 })).toBe(false);
  });
  it("one word wider than the panel is the one case that gets an ellipsis", () => {
    const t = layoutBoxTags([{ key: "x", rect: same, label: "supercalifragilisticexpialidocious_object", count: 1 }], { w: 90, h: 60 }).tags[0];
    expect(t.w).toBeLessThanOrEqual(90);
    expect(t.cut).toBe(true);
  });
  it("cue tags use the colour name, then the shape alone, instead of an ellipsis", () => {
    const mk = (id: string, x: number, y: number) => ({ id, name: "ORANGE", shape: "triangle" as const, text: "ORANGE agent moving", lamp: false, rect: { x, y, w: 16, h: 16 } });
    const cues = Array.from({ length: 14 }, (_, i) => mk(`c${i}`, 90 + (i % 4) * 6, 70 + (i % 3) * 6));
    const { placed, omitted } = placeCues(cues, { x: 0, y: 0, w: 250, h: 200 }, 16);
    expect(placed.length + omitted).toBe(14);
    expect(placed.some((p) => p.shown)).toBe(true);
    expect(placed.filter((p) => (p.shown ?? p.label).endsWith("…"))).toHaveLength(0);
    for (const p of placed) expect(p.shown ? p.label : "").toBe(p.shown ? "▲ ORANGE agent moving" : "");
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) expect(hit(placed[i].tag, placed[j].tag)).toBe(false);
  });
  it("fitText keeps a fitting text and ends a cut one with an ellipsis", () => {
    const w = (s: string) => s.length * 10;
    expect(fitText("abc", 30, w)).toBe("abc");
    expect(fitText("abcdefgh", 50, w)).toBe("abcd…");
  });
});

describe("the check itself", () => {
  const pane = { x: 0, y: 0, w: 300, h: 200, name: "A" }, c = { x: 310, y: 0, w: 300, h: 200, name: "Corrected (as I see it)" };
  const cue = (id: string, x: number, y: number, w = 100) => ({ id, name: "ORANGE", shape: "triangle", text: "t", lamp: false, label: "▲ ORANGE agent moving", tag: { x, y, w, h: tagHeight(200) } });
  const frame = (cues: ReturnType<typeof cue>[]) => ({ boxes: [], panes: [pane, c], cuePane: 1, cues, cuesOmitted: 0, cueDrops: { offscreen: 0, clipped: 0, nospot: 0 }, w: 620, h: 300, factors: new Map() }) as unknown as Frame;
  it("fails for overlapping tags, a tag outside the panel and text wider than its tag", () => {
    expect(problems(frame([cue("a", 320, 10, 150), cue("b", 400, 12, 150)])).join("|")).toMatch(/cues a and b overlap/);
    expect(problems(frame([cue("a", 580, 10, 150)])).join("|")).toMatch(/leaves panel C/);
    expect(problems(frame([cue("a", 320, 10, 30)])).join("|")).toMatch(/wider than its tag/);
    expect(problems(frame([cue("a", 320, 170, 160)])).join("|")).toMatch(/covers the (key box|panel name|controls hint)/);
    expect(problems(frame([cue("a", 320, 10, 160), cue("b", 320, 40, 160)]))).toEqual([]);
  });
  it("counts ellipses, and the share limit fails when they are the norm", () => {
    const stats = { tags: 0, ellipsis: 0, shortened: 0, hidden: 0 };
    const cut = (id: string, y: number) => ({ ...cue(id, 320, y, 160), shown: "▲ ORANGE agen…" });
    problems(frame([cut("a", 10), cut("b", 40), cue("c", 320, 70, 160)]), stats);
    expect(stats.ellipsis).toBe(2);
    expect(stats.ellipsis / stats.tags).toBeGreaterThan(MAX_ELLIPSIS_SHARE);
  });
});

describe.each(["road", "industrial", "railway", "hospital"])("%s: no two tags overlap and none leaves its panel", (id) => {
  it.each(SIZES.map((s) => s.name))("%s", async (size) => {
    const got = await cached(id);
    if (!got) return; // public/scenes/<id>.glb absent: not checked
    const f = got[size], stats = { tags: 0, ellipsis: 0, shortened: 0, hidden: 0 };
    expect(problems(f, stats)).toEqual([]);
    console.log(`${id} ${size}: ${stats.tags} tags, ${stats.shortened} shortened, ${stats.ellipsis} with an ellipsis, ${stats.hidden} hidden`);
    expect(stats.ellipsis / Math.max(1, stats.tags)).toBeLessThanOrEqual(MAX_ELLIPSIS_SHARE);
  }, 300_000);
});

const memo = new Map<string, Promise<Record<string, Frame> | null>>();
const cached = (id: string) => { if (!memo.has(id)) memo.set(id, frames(id)); return memo.get(id)!; };
