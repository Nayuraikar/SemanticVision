// Phase 3E: in-page harness for the REAL WebGL viewer (not used by the app; imported by hand in the Browser pane: `await import("/src/live/webglEval.ts")`).
// It only OBSERVES the live engine (window.__engine / __sim / __panels, available with ?dev=1) and the readback the engine already does, except for the
// explicit fault injection (`tamper`), which changes what the GPU draws for chosen objects to test the integrity guard. Results go to the collector
// (scripts/webgl_collect.mjs) as JSON lines / PNGs under extras/results/webgl_phase3e/. Nothing here changes a corrector, a protection or a threshold.
import type { CvdKind } from "../cvd";
import { deltaE, type Rgb } from "./colour";
import { objectScores, triple, type EvalObject, type M3Params } from "./b1Metrics";
import { predictedAfter, INTEGRITY_DE, INTEGRITY_MIN_PX } from "./b1Protection";
import { layeredContrast, ssim8, toSrgb8 } from "./imageMetrics";
import { pairsFromIds } from "./paletteCorrectorB1";
import { isTier1, naturalnessOf, type ObjectEnh } from "./paletteCorrectorEnhanced";
import { maskMedians } from "./rendered";
import m3json from "./fixtures/b1/primitives.json";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const W = window as Any;
const M3 = (m3json as Any).m3 as Record<CvdKind, M3Params>;
const COLLECT = "http://localhost:5199";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const VARIANTS = ["standard", "enhanced", "b1"] as const;
export type Variant = (typeof VARIANTS)[number];

interface Stash { lv: Any; names: string[]; check: { objects: Any[]; shown: Map<string, Rgb> } | null; ms: number; wall: number; simT: number; n: number }
let stash: Stash | null = null, readbacks = 0;
const matSeen = { orig: new Map<string, number[]>(), corr: new Map<string, number[]>() };
/** per overridden object over the first readbacks after a new solve: first and max dE00 between the render and its prediction (before the guard can have acted on a later one) */
const track = { on: false, left: 0, byId: new Map<string, { first: number; max: number; px: number; reads: number; cls: string }>() };
export const startTrack = (readbacks = 8) => { track.on = true; track.left = readbacks; track.byId = new Map(); return readbacks; };
const tamper = { map: new Map<string, string>(), applied: 0, persistent: true };

/** wrap readLevels (keep the engine's own readback and the lastCheck it belongs to) and show (record the material colours of each pass; inject faults) */
export function install() {
  const p = W.__panels, e = W.__engine, sim = W.__sim;
  if (!p || !e || !sim) throw new Error("no __panels/__engine/__sim: open the app with ?dev=1 and start the experience");
  if (p.__p3e) return "already installed";
  p.__p3e = true;
  const readLevels = p.readLevels.bind(p);
  p.readLevels = (scene: Any, camera: Any, pick: Any[]) => {
    const t0 = performance.now(), lv = readLevels(scene, camera, pick), ms = performance.now() - t0;
    if (lv) {
      stash = { lv, names: pick.map((m: Any) => m.userData.sv.id), check: e.lastCheck, ms, wall: performance.now(), simT: sim.time, n: ++readbacks };
      if (track.on && track.left > 0 && stash.check) {
        const names = stash.names, md = maskMedians(lv.ids, lv.width, lv.height, names, lv.before, lv.after);
        for (const o of stash.check.objects as Any[]) {
          const sh = stash.check.shown.get(o.id), m = md.get(o.id);
          if (!sh || !m || m.pixels < 4 || sh.every((v: number, i: number) => Math.abs(v - o.rgb[i]) < 1e-6)) continue;
          const de = deltaE(m.after, predictedAfter(m.before, o.rgb, sh as Rgb)), cur = track.byId.get(o.id), mesh = sim.scene.meshes.get(o.id);
          track.byId.set(o.id, { first: cur?.first ?? de, max: Math.max(cur?.max ?? 0, de), px: Math.max(cur?.px ?? 0, m.pixels), reads: (cur?.reads ?? 0) + 1, cls: mesh ? matClass(mesh) : "?" });
        }
        track.left--;
      }
    }
    return lv;
  };
  const show = p.show.bind(p);
  p.show = (scene: Any, mode: string) => {
    show(scene, mode);
    const into = mode === "corr" ? matSeen.corr : matSeen.orig;
    for (const [id, m] of sim.scene.meshes as Map<string, Any>) {
      if (mode === "corr" && tamper.map.has(id) && m.userData.svHasOv) {
        const other = sim.scene.meshes.get(tamper.map.get(id)!);
        if (other?.material?.color && m.material?.color) { const c = other.userData.svOrig?.albedo ?? other.material.color.toArray(); m.material.color.setRGB(c[0], c[1], c[2]); tamper.applied++; }
      }
      const mat = [m.material].flat()[0] as Any;
      into.set(id, [...(mat?.color?.toArray?.() ?? [NaN, NaN, NaN]), ...(mat?.emissive?.toArray?.() ?? [0, 0, 0]), mat?.emissiveIntensity ?? 1]);
    }
  };
  return "installed";
}
export const stashInfo = () => (stash ? { w: stash.lv.width, h: stash.lv.height, n: stash.n, ms: stash.ms, ids: stash.names.length } : null);
export const setTamper = (pairs: [string, string][]) => { tamper.map = new Map(pairs); tamper.applied = 0; return tamper.map.size; };

const post = async (kind: "row" | "png", name: string, body: BodyInit, type: string) => {
  const r = await fetch(`${COLLECT}/${kind}?name=${encodeURIComponent(name)}`, { method: "POST", body, headers: { "content-type": type } });
  if (!r.ok) throw new Error(`collector ${r.status}`);
};
export const postRow = (file: string, row: unknown) => post("row", file, JSON.stringify(row), "application/json");
/** linear RGBA float buffer -> PNG (8-bit sRGB), optionally scaled down by `k` */
export async function postPng(name: string, rgba: Float32Array, w: number, h: number, k = 1) {
  const cw = Math.max(1, Math.round(w / k)), ch = Math.max(1, Math.round(h / k)), c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const img = new ImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const sx = Math.min(w - 1, Math.floor(x * k)), sy = Math.min(h - 1, Math.floor(y * k)), s = ((h - 1 - sy) * w + sx) * 4, d = (y * cw + x) * 4;   // readback rows are bottom-up
    img.data[d] = toSrgb8(rgba[s]); img.data[d + 1] = toSrgb8(rgba[s + 1]); img.data[d + 2] = toSrgb8(rgba[s + 2]); img.data[d + 3] = 255;
  }
  c.getContext("2d")!.putImageData(img, 0, 0);
  const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
  await post("png", name, blob, "image/png");
}

// ---------- driving the app (DOM) ----------
const clickBtn = (start: string, within: ParentNode = document) => { const b = [...within.querySelectorAll("button")].find((x) => (x.textContent ?? "").trim().startsWith(start)) as HTMLButtonElement | undefined; b?.click(); return !!b; };
const until = async (f: () => boolean, ms: number, step = 100) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await sleep(step); } return f(); };
/** from the scene library: open `card` (card title text), step through to the Experience with Free explore */
export async function openScene(card: string, variant?: Variant) {
  stash = null; readbacks = 0; matSeen.orig.clear(); matSeen.corr.clear(); tamper.map = new Map();
  if (W.__panels) W.__panels.__p3e = false;
  W.__engine = W.__sim = W.__panels = undefined; W.__live = undefined;
  location.hash = "#/scenes";
  if (!(await until(() => [...document.querySelectorAll("button")].some((b) => (b.textContent ?? "").includes(card)), 20_000))) throw new Error(`no card ${card}`);
  const b = [...document.querySelectorAll("button")].find((x) => (x.textContent ?? "").includes(card)) as HTMLButtonElement;
  b.click();
  // a scene the user supplies (examples/<slug>) first shows its label report with "Open the scene"
  const has = (t: string) => [...document.querySelectorAll("button")].some((x) => (x.textContent ?? "").trim().startsWith(t));
  await until(() => has("Next:") || has("Open the scene"), 600_000, 250);
  if (has("Open the scene")) clickBtn("Open the scene");
  await until(() => has("Next:"), 600_000, 250);
  clickBtn("Next:"); await until(() => [...document.querySelectorAll("button")].some((x) => (x.textContent ?? "").startsWith("Next:")), 120_000, 250);
  clickBtn("Next:"); if (!(await until(() => [...document.querySelectorAll("button")].some((x) => (x.textContent ?? "").trim() === "Free explore"), 120_000, 250))) throw new Error("no Free explore");
  clickBtn("Free explore"); await sleep(500);
  const startBtn = () => [...document.querySelectorAll("button")].find((x) => (x.textContent ?? "").trim().startsWith("Start the experience")) as HTMLButtonElement | undefined;
  if (!startBtn() || startBtn()!.disabled) { clickBtn("Free explore"); await sleep(500); }      // the previous choice can still be selected: the first click would have cleared it
  clickBtn("Start the experience");
  if (!(await until(() => W.__live?.step === "experience" && W.__live.frames > 5 && !!W.__engine && !!W.__panels, 120_000, 200))) throw new Error("experience did not start");
  if (variant) setVariant(variant);
  startTrack(30);
  clickBtn("Split");                       // the engine's readback is the corrected tile: 'Four panels' gives ~300 px wide tiles, Split a ~1200 px one
  install();
  return { standIn: W.__live.standIn, objects: W.__sim.scene.meshes.size };
}
export function setVariant(v: Variant) {
  const radios = [...document.querySelectorAll("input[name=lv-variant]")] as HTMLInputElement[];
  const r = radios[VARIANTS.indexOf(v)];
  if (!r) throw new Error("no variant radio");
  if (!r.checked) r.click();
  return radios.map((x) => x.checked);
}
export const currentVariant = () => { const radios = [...document.querySelectorAll("input[name=lv-variant]")] as HTMLInputElement[]; return VARIANTS[radios.findIndex((x) => x.checked)]; };
export function freezeTraffic(on = true) {
  const d = W.__sim.scene.driver as Any;
  if (!d) return "no driver";
  if (on) { if (!d.__orig) d.__orig = d.update; d.update = () => {}; } else if (d.__orig) { d.update = d.__orig; d.__orig = null; }
  return on ? "frozen" : "running";
}

// ---------- settle + capture ----------
/** wait until the engine has solved for the current variant, not busy, no new reply for `quiet` ms, and a fresh readback of that state exists */
export async function settle(opts: { variant: Variant; maxMs?: number; quietMs?: number; minReplies?: number; n0?: number }) {
  const e = W.__engine, t0 = performance.now(), n0 = opts.n0 ?? e.reply?.n ?? 0, maxMs = opts.maxMs ?? 150_000, quiet = opts.quietMs ?? 5000;
  let lastN = -1, lastChange = performance.now();
  while (performance.now() - t0 < maxMs) {
    const n = e.reply?.n ?? 0;
    if (n !== lastN) { lastN = n; lastChange = performance.now(); }
    const r = e.report ?? null; void r;
    const variantOk = opts.variant === "b1" ? !!e.b1 && e.b1.pairsFrom === "ids" : true;
    const fresh = !!stash && stash.wall > lastChange && !!stash.check;
    if (n >= n0 + (opts.minReplies ?? 1) && !e.busy && variantOk && e.pairs && e.tier1 && fresh && performance.now() - lastChange > quiet && currentVariant() === opts.variant) return { ok: true, ms: performance.now() - t0, replies: n - n0 };
    await sleep(200);
  }
  return { ok: false, ms: performance.now() - t0, replies: (e.reply?.n ?? 0) - n0 };
}
export const frameTimes = async (n = 30) => { const out: number[] = []; let last = performance.now(); for (let i = 0; i < n; i++) { await new Promise((r) => requestAnimationFrame(() => r(0))); const t = performance.now(); out.push(t - last); last = t; } return out; };

const r4 = (v: number | undefined) => (v === undefined ? NaN : r4n(v));
const r4n = (v: number) => (Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : v);
const matClass = (m: Any) => { const mat = [m.material].flat()[0] as Any; return mat?.map ? "textured" : mat?.vertexColors ? "vertex" : "plain"; };

/** the numbers of one settled state: solver space and rendered space */
export async function capture(meta: Record<string, unknown>, opts: { png?: string; pngScale?: number; keep?: boolean; file?: string } = {}) {
  if (!stash || !stash.check) throw new Error("no readback yet");
  const e = W.__engine, sim = W.__sim, s = stash, lv = s.lv, objs = s.check!.objects as ObjectEnh[], shown = s.check!.shown;
  const obsCfg = W.__live.observer as { kind: CvdKind; severity: number }, obs3 = triple(obsCfg, M3[obsCfg.kind]);
  const measured = maskMedians(lv.ids, lv.width, lv.height, s.names, lv.before, lv.after);
  const pairs = pairsFromIds(Uint32Array.from(lv.ids), lv.width, lv.height, objs.length).pairs;
  const ev: EvalObject[] = objs.map((o) => ({ id: o.id, rgb: o.rgb, tier1: isTier1(o), nat: naturalnessOf(o) }));
  const solverD = objs.map((o) => (shown.get(o.id) ?? o.rgb) as Rgb);
  const sc = objectScores(ev, solverD, pairs, obs3);
  // rendered space: the object's rendered median (before = authored render, after = corrected render); objects too thin to measure keep their palette colour in both
  const VIS = 30;
  const evR: EvalObject[] = objs.map((o) => { const m = measured.get(o.id); return { id: o.id, rgb: m && m.pixels >= VIS ? m.before : o.rgb, tier1: isTier1(o), nat: naturalnessOf(o) }; });
  const afterR = objs.map((o) => { const m = measured.get(o.id); return (m && m.pixels >= VIS ? m.after : o.rgb) as Rgb; });
  const scR = objectScores(evR, afterR, pairs, obs3), scN = objectScores(evR, evR.map((o) => o.rgb), pairs, obs3);
  // rendered Tier 1 / identity / integrity
  const idx = new Map(objs.map((o, k) => [o.id, k]));
  let t1Strict = 0, t1De = 0, t1N = 0, unexpected = 0, overridden = 0;
  const integ: [string, number, number, string, number][] = [];                       // id, pixels, dE00 predicted-vs-measured, material class, |shown-original|
  const t1Bad: string[] = [];
  for (const o of objs) {
    const m = measured.get(o.id), sh = shown.get(o.id), mesh = sim.scene.meshes.get(o.id);
    const changed = !!sh && sh.some((v, i) => Math.abs(v - o.rgb[i]) > 1e-6);
    if (changed) overridden++;
    if (!m) continue;
    const de = deltaE(m.before, m.after), strict = m.before.some((v, i) => Math.abs(v - m.after[i]) > 1e-6);
    if (isTier1(o)) { if (m.pixels >= INTEGRITY_MIN_PX) { t1N++; if (strict) t1Strict++; if (de > 1) { t1De++; t1Bad.push(o.id); } } }
    if (!changed && de > 1 && m.pixels >= INTEGRITY_MIN_PX) unexpected++;
    if (changed && m.pixels >= 4) integ.push([o.id, m.pixels, r4(deltaE(m.after, predictedAfter(m.before, o.rgb, sh as Rgb))), mesh ? matClass(mesh) : "?", r4(Math.max(...(sh as Rgb).map((v, i) => Math.abs(v - o.rgb[i]))))]);
  }
  // materials: what the corrected pass really put on each Three.js material vs what the engine says is shown; invalid values anywhere in the scene
  let matDiff = 0, matN = 0, invalid = 0, untouchedDiff = 0, presented = 0;
  for (const [id, m] of sim.scene.meshes as Map<string, Any>) {
    const c = matSeen.corr.get(id), o = matSeen.orig.get(id);
    for (const v of [...(c ?? []), ...(o ?? [])]) if (!Number.isFinite(v)) invalid++;
    if (c && c.slice(0, 3).some((v) => v < -1e-6 || v > 1 + 1e-6)) invalid++;
    const sh = shown.get(id), k = idx.get(id);
    if (c && sh && k !== undefined && !(sh as Rgb).every((v, i) => Math.abs(v - objs[k].rgb[i]) < 1e-6)) { presented++; if (matClass(m) === "plain") { matN++; matDiff = Math.max(matDiff, ...c.slice(0, 3).map((v, i) => Math.abs(v - (sh as Rgb)[i]))); } }
    else if (c && o && k !== undefined) untouchedDiff = Math.max(untouchedDiff, ...c.slice(0, 6).map((v, i) => Math.abs(v - o[i])));
  }
  const ft = await frameTimes(20), ssim = ssim8(lv.before, lv.after, lv.width, lv.height), lc = layeredContrast(lv.before, lv.after, lv.width, lv.height);
  const b1 = e.b1, rep = e.reply, t1 = e.tier1, prot = e.protection;
  const causes = (t1?.renderedChanged ?? []).reduce((a: Record<string, number>, c: Any) => ({ ...a, [c.cause]: (a[c.cause] ?? 0) + 1 }), {});
  const row = {
    ...meta, scene_objects: sim.scene.meshes.size, objects: objs.length, n_pairs: pairs.length, size: `${lv.width}x${lv.height}`, readbacks: s.n, sim_t: r4(s.simT),
    // solver space (palette colours) and rendered space (medians of the real id masks)
    solver_R_M1: r4(sc.R_M1), solver_R_M2: r4(sc.R_M2), solver_R_M3: r4(sc.R_M3), solver_R_all: r4(sc.R_all), solver_kendall: r4(sc.kendall_sub), solver_unresolved: sc.unresolved,
    solver_t1_changed: sc.tier1_changed, solver_viol_cap: sc.viol_cap, solver_viol_nat: sc.viol_nat, solver_viol_nan: sc.viol_nan,
    rend_R_M1: r4(scR.R_M1), rend_R_M2: r4(scR.R_M2), rend_R_M3: r4(scR.R_M3), rend_R_all: r4(scR.R_all), rend_kendall: r4(scR.kendall_sub), rend_unresolved: scR.unresolved,
    rend_t1_changed_strict: scR.tier1_changed, rend_viol_cap: scR.viol_cap, rend_viol_nat: scR.viol_nat, rend_viol_nan: scR.viol_nan,
    none_R_all_rendered: r4(scN.R_all), none_unresolved_rendered: scN.unresolved, none_kendall: r4(scN.kendall_sub),
    ssim: r4(ssim), lc_ldr_diff: r4(lc.ldr_diff), lc_ratio: r4(lc.ratio), lc_reversal: r4(lc.reversal),
    // Tier 1, identity, integrity
    t1_measurable: t1N, t1_rendered_strict: t1Strict, t1_rendered_de1: t1De, t1_rendered_bad: t1Bad.join("|"), unexpected_rendered_changes: unexpected,
    audit_material: t1?.materialChanged.length ?? "", audit_rendered: t1?.renderedChanged.length ?? "", audit_causes: JSON.stringify(causes), audit_exact: t1?.exact ?? "", audit_measured: t1?.measured ?? "",
    overridden, presented_plain: matN, mat_vs_shown_max: r4(matDiff), untouched_mat_diff: r4(untouchedDiff), invalid_material_values: invalid,
    override_ids_vs_b1_sym_diff: b1 ? [...b1.colours.keys()].filter((k: string) => !shown.has(k)).length + [...shown.keys()].filter((k) => !b1.colours.has(k) && shown.get(k)!.some((v, i) => Math.abs(v - objs[idx.get(k)!].rgb[i]) > 1e-6)).length : "",
    integrity_n: integ.length, integrity_max: integ.length ? Math.max(...integ.map((x) => x[2])) : 0, integrity_over: integ.filter((x) => x[2] > INTEGRITY_DE && x[1] >= INTEGRITY_MIN_PX).length,
    integrity: JSON.stringify(integ), integ_track: JSON.stringify([...track.byId].map(([id, t]) => [id, r4(t.first), r4(t.max), t.px, t.reads, t.cls])), rollback_ids: [...new Set(e.rollbacks.map((q: Any) => q.pair[0]))].join("|"),
    // protection, solver and timing
    rollbacks: e.rollbacks.length, hold: e.rollbackHold?.phase ?? "none", rejections: prot.rejections, restored: prot.restored, guard_tier1: prot.violations.tier1, guard_integrity: prot.violations.integrity, guard_invalid: prot.violations.invalid,
    worsened_rendered: e.pairs?.renderedWorst.length ?? "", status: rep?.status ?? "", replies: rep?.n ?? "", solve_ms: r4(b1 ? b1.ms : rep?.ms ?? NaN), readback_ms: r4(s.ms), frame_ms_median: r4([...ft].sort((a, b) => a - b)[ft.length >> 1]), frame_ms_max: r4(Math.max(...ft)),
    b1_moved: b1?.colours.size ?? "", b1_rejected: b1?.rejected?.length ?? "", b1_pairs_from: b1?.pairsFrom ?? "", b1_unresolved: b1?.unresolved?.length ?? "", b1_worsened: b1?.worsened?.length ?? "",
    error: e.error ?? "", tamper_applied: tamper.applied,
  };
  if (opts.png) { await postPng(`${opts.png}_before`, lv.before, lv.width, lv.height, opts.pngScale ?? 1); await postPng(`${opts.png}_after`, lv.after, lv.width, lv.height, opts.pngScale ?? 1); }
  if (!opts.keep) await postRow(opts.file ?? "cells", row);
  return row;
}

/** one cell: switch to `variant` (fresh solve state), wait until settled, capture */
export async function runCell(variant: Variant, meta: Record<string, unknown>, opts: { png?: string; pngScale?: number; keep?: boolean; file?: string; maxMs?: number; quietMs?: number } = {}) {
  const e = W.__engine, n0 = e.reply?.n ?? 0, was = currentVariant();
  if (was !== variant) startTrack(30);
  setVariant(variant);
  const st = await settle({ variant, n0, minReplies: was === variant ? 0 : 1, maxMs: opts.maxMs, quietMs: opts.quietMs });
  const row = await capture({ ...meta, variant, settled: st.ok, settle_ms: Math.round(st.ms), settle_replies: st.replies }, opts);
  return row;
}

/** rendering context of a scene, once per scene */
export function context(meta: Record<string, unknown>) {
  const p = W.__panels, r = p.renderer, sim = W.__sim, lights: Any[] = [];
  sim.scene.root.traverse?.((o: Any) => { if (o.isLight) lights.push({ type: o.type, intensity: o.intensity, castShadow: !!o.castShadow, color: o.color?.getHexString?.() }); });
  const root = sim.scene.root ?? sim.scene;
  const bg = root.background;
  return { ...meta, tone_mapping: r.toneMapping, exposure: r.toneMappingExposure, output_colour_space: r.outputColorSpace, shadow_map: r.shadowMap.enabled, shadow_type: r.shadowMap.type, pixel_ratio: r.getPixelRatio(), antialias: r.getContextAttributes?.().antialias,
    renderer: (() => { const g = r.getContext(); const x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?"; })(),
    background: bg ? (bg.isColor ? `#${bg.getHexString()}` : bg.isTexture ? "texture" : String(bg)) : null, environment: root.environment ? "yes" : null, lights, fov: sim.camera.fov, aspect: sim.camera.aspect,
    camera: sim.camera.position.toArray(), quaternion: sim.camera.quaternion.toArray(), live: { path: W.__live.path, mode: W.__live.mode, observer: W.__live.observer, strength: W.__live.strength }, meshes: sim.scene.meshes.size, rt: stash ? `${stash.lv.width}x${stash.lv.height}` : null };
}

// ---------- observers and the matrix ----------
/** a typed profile ({kind, severity, k 1}) through the profile service the observer screen uses; returns its observer id ("profile:<id>") */
export async function makeProfile(kind: CvdKind, severity: number) {
  const r = await fetch("http://localhost:8000/profiles/manual", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, severity, k: 1 }) });
  if (!r.ok) throw new Error(`profile service ${r.status}`);
  return `profile:${(await r.json()).id}`;
}
/** choose a saved profile on the observer screen (the app's own path), return to the library */
export async function setObserverProfile(observerId: string) {
  location.hash = "#/observer";
  const id = observerId.replace(/^profile:/, "");
  if (!(await until(() => [...document.querySelectorAll("button")].some((b) => (b.textContent ?? "").startsWith(`profile ${id}`)), 30_000))) throw new Error(`profile ${id} not listed`);
  ([...document.querySelectorAll("button")].find((b) => (b.textContent ?? "").startsWith(`profile ${id}`)) as HTMLButtonElement).click();
  await sleep(600);
  return localStorage.getItem("sv.observer");
}
export interface CellSpec { card: string; scene: string; split: string; profile: string; kind: string; severity: number; variant: Variant; png?: string }
/** runs the cells in order (one fresh scene opening per cell), progress in window.__jobs.matrix; `window.__jobs.cancel = true` stops it */
export async function runMatrix(specs: CellSpec[], file = "cells", opts: { settleMs?: number; quietMs?: number } = {}) {
  let observer = "", sceneSeen = new Set<string>();
  const jobs = (W.__jobs ??= {}), log: string[] = [];
  for (let i = 0; i < specs.length; i++) {
    const c = specs[i];
    if (jobs.cancel) break;
    jobs.matrix = { state: "running", i, n: specs.length, at: `${c.scene} ${c.kind}${c.severity} ${c.variant}`, log: log.slice(-6) };
    try {
      if (observer !== c.profile) { await setObserverProfile(c.profile); observer = c.profile; }
      await openScene(c.card, c.variant);
      freezeTraffic(true);
      const key = `${c.scene}|${c.profile}`;
      if (!sceneSeen.has(key)) { sceneSeen.add(key); await sleep(1500); }
      const row = await runCell(c.variant, { scene: c.scene, split: c.split, kind: c.kind, severity: c.severity, observer: c.profile }, { file, png: c.png, pngScale: 2, maxMs: opts.settleMs ?? 120_000, quietMs: opts.quietMs ?? 5000 });
      log.push(`${c.scene} ${c.kind}${c.severity} ${c.variant} ok settled=${(row as Any).settled} Rall=${(row as Any).rend_R_all} t1=${(row as Any).t1_rendered_de1}`);
    } catch (e) {
      log.push(`${c.scene} ${c.kind}${c.severity} ${c.variant} ERROR ${String(e)}`);
      await postRow(`${file}_errors`, { ...c, error: String(e) });
    }
  }
  jobs.matrix = { state: "done", n: specs.length, log: log.slice(-12), errors: log.filter((l) => l.includes("ERROR")).length };
  return jobs.matrix;
}
