// View renderer: one scene state, A original | B CVD(original) | C CVD(corrected), laid out as tiles.
// Per frame: original colours -> RT_orig (A,B), overrides -> RT_corr (C), composite each tile via the CVD shader.
import * as THREE from "three";
import { svMeshes, originalColors, setAlbedo, setEmissive, type Overrides, type SVMesh } from "../../adapters/threejs";
import { FRAG, VERT } from "./shaders";
import { Cinematic } from "./sim/cinematic";
import { isSafetyLamp } from "./sim/scope";
import { buildCvdUniforms, IDENTITY_CVD, type CvdUniforms, type ObserverLike } from "./cvd";
import { isVisible, type Pane, type Rect, type Tile } from "./sim/view/layout";

type Mode = "orig" | "corr";
type Rgb = [number, number, number];
interface Corrected { albedo: Rgb; emissive: Rgb | null; base: number[]; lamp: boolean }
const GAP_COLOUR = 0x07080c;
const SAME_EMISSION = 1e-3; // linear RGB; snapshots round to 6 decimals

export interface Levels { ids: Uint16Array; width: number; height: number; before: Float32Array; after: Float32Array }

/** Display-only extras: neither reaches the scene render targets. */
export interface PanelFx {
  overlay: THREE.Scene | null; cinematic: boolean;
  /** comparison switch: view C temporarily shows the uncorrected colours (the same image as B) */
  uncorrected?: boolean;
}

/** C (as seen) and D (plain) draw the corrected render; the comparison switch gives both the original image */
export const paneUsesCorrected = (pane: Pane, uncorrected: boolean) => (pane === "C" || pane === "D") && !uncorrected;

export class ThreePanels {
  readonly renderer: THREE.WebGLRenderer;
  private rtOrig: THREE.WebGLRenderTarget;
  private rtCorr: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private qScene = new THREE.Scene();
  private qCam = new THREE.Camera();
  private pal = new Map<string, Corrected>();
  /** Non-colour cues are white outlines/wireframes/labels in the 3D scene: opt-in, they hide the colours being compared. */
  showCues = false;
  cvd: CvdUniforms = IDENTITY_CVD;
  private post: Cinematic | null = null;
  private w = 1;
  private h = 1;
  private ratio = 1;
  private clearWas = new THREE.Color();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.autoClear = true;
    this.renderer.info.autoReset = false; // several passes per frame: report whole-frame counts
    const mk = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true, samples: 2 });
    this.rtOrig = mk(); this.rtCorr = mk();
    for (const rt of [this.rtOrig, this.rtCorr]) rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        uTex: { value: null }, uMode: { value: 0 }, uKind: { value: 0 }, uSeverity: { value: 0 }, uBlend: { value: 0 },
        uM: { value: new THREE.Matrix3() }, uP1: { value: new THREE.Matrix3() }, uP2: { value: new THREE.Matrix3() },
        uRGB2LMS: { value: new THREE.Matrix3() }, uLMS2RGB: { value: new THREE.Matrix3() },
        uNsep: { value: new THREE.Vector3() }, uSign1: { value: 1 }, uSim: { value: 0 },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.qScene.add(this.quad);
    this.setObserver(null);
  }

  /** Canvas size in CSS px; the caller passes a pixel ratio already capped for the WebGL budget. */
  resize(w: number, h: number, ratio: number) {
    this.w = w; this.h = h; this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.post?.dispose(); this.post = null; // rebuilt at the new size on the next cinematic frame
  }

  setObserver(o: ObserverLike | null) {
    this.cvd = o ? buildCvdUniforms(o) : IDENTITY_CVD;
    const u = this.mat.uniforms, c = this.cvd;
    u.uMode.value = c.mode; u.uKind.value = c.kind; u.uSeverity.value = c.severity; u.uBlend.value = c.blend;
    (u.uM.value as THREE.Matrix3).set(...(c.M as Nine));
    (u.uP1.value as THREE.Matrix3).set(...(c.p1 as Nine));
    (u.uP2.value as THREE.Matrix3).set(...(c.p2 as Nine));
    (u.uRGB2LMS.value as THREE.Matrix3).set(...(c.rgb2lms as Nine));
    (u.uLMS2RGB.value as THREE.Matrix3).set(...(c.lms2rgb as Nine));
    (u.uNsep.value as THREE.Vector3).fromArray(c.nsep);
    u.uSign1.value = c.sign1;
  }

  /** New overrides from the server: build cue children once (applyOverrides), then only toggle per frame.
   *  `sent`: objects of the snapshot that was solved, i.e. the emission each corrected emission belongs to. */
  setOverrides(
    scene: THREE.Scene, ov: Overrides, apply: (s: THREE.Object3D, o: Overrides) => void,
    sent?: readonly { id: string; emissive_rgb?: number[]; class?: string; task_tags?: string[] }[],
  ) {
    apply(scene, ov);
    const solved = new Map((sent ?? []).map((o) => [o.id, o.emissive_rgb ?? [0, 0, 0]]));
    const lamps = new Set((sent ?? []).filter((o) => isSafetyLamp({ class: o.class ?? "", task_tags: o.task_tags }))
      .map((o) => o.id));
    const now = new Map((svMeshes(scene) as SVMesh[]).map((m) => [m.userData.sv.id as string, originalColors(m).emissive]));
    this.pal = new Map((ov.palette_overrides ?? []).map((p) => [p.id, {
      albedo: p.albedo as Rgb, emissive: (p.emissive ?? null) as Rgb | null,
      base: solved.get(p.id) ?? now.get(p.id) ?? [0, 0, 0], lamp: lamps.has(p.id),
    }]));
    this.show(scene, "orig");
  }

  /** Cheap colour/cue-visibility switch between authored and corrected state. */
  show(scene: THREE.Object3D, mode: Mode) {
    for (const m of svMeshes(scene) as SVMesh[]) {
      const orig = originalColors(m);
      const c0 = mode === "corr" ? this.pal.get(m.userData.sv.id as string) : undefined;
      // a corrected emission only holds while the lamp still emits what was solved for (signals change between solves);
      // a safety lamp that changed state drops its albedo too, so no ungated combination is ever drawn for it
      const same = !!c0 && c0.base.every((v, k) => Math.abs(v - orig.emissive[k]) <= SAME_EMISSION);
      const a = c0 && (same || !c0.lamp) ? c0.albedo : orig.albedo;
      const e = c0?.emissive && same ? c0.emissive : orig.emissive;
      setAlbedo(m, a);
      setEmissive(m, e);
      for (const c of m.children) if (c.userData.svCue) c.visible = mode === "corr" && !!this.showCues;
    }
  }

  /** `targetW`: width the shared scene image is rendered at (CSS px), the settled tile width. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, tiles: Tile[], targetW: number, fx?: PanelFx) {
    const r = this.renderer;
    r.info.reset();
    const prevTM = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;
    const rw = Math.max(1, Math.round(targetW * this.ratio)), rh = Math.max(1, Math.round(this.h * this.ratio));
    for (const rt of [this.rtOrig, this.rtCorr]) if (rt.width !== rw || rt.height !== rh) rt.setSize(rw, rh);
    const shown = tiles.filter(isVisible);
    this.show(scene, "orig");
    // the comparison switch makes view C sample the original image, so it must be drawn then too
    if (shown.some((t) => !paneUsesCorrected(t.pane, false) || fx?.uncorrected)) { r.setRenderTarget(this.rtOrig); r.clear(); r.render(scene, camera); }
    if (shown.some((t) => paneUsesCorrected(t.pane, false))) {
      this.show(scene, "corr");
      r.setRenderTarget(this.rtCorr); r.clear(); r.render(scene, camera);
      this.show(scene, "orig");
    }
    if (fx?.cinematic) this.post ??= new Cinematic(r, this.w, this.h, this.ratio);
    else if (this.post) { this.post.dispose(); this.post = null; }
    const out = this.post?.input ?? null;
    // viewport units: CSS px on the canvas (three applies the ratio), device px on a render target
    const k = out ? this.ratio : 1;
    const place = (view: Rect, clip: Rect) => {
      const v = [view.x * k, (this.h - view.y - view.h) * k, view.w * k, view.h * k] as const;
      const c = [clip.x * k, (this.h - clip.y - clip.h) * k, clip.w * k, clip.h * k] as const;
      if (out) { out.viewport.set(...v); out.scissor.set(...c); out.scissorTest = true; r.setRenderTarget(out); }
      else { r.setViewport(...v); r.setScissor(...c); }
    };
    if (out) { out.scissorTest = false; }
    r.setRenderTarget(out);
    r.setScissorTest(false);
    // the gaps between panels are not part of any picture: dark, not the scene's sky
    const clear = r.getClearColor(this.clearWas), alpha = r.getClearAlpha();
    r.setClearColor(GAP_COLOUR, 1);
    r.clear();
    r.setClearColor(clear, alpha);
    if (!out) r.setScissorTest(true);
    r.autoClear = false;
    for (const t of shown) {
      place(t.view, t.clip);
      this.mat.uniforms.uTex.value = (paneUsesCorrected(t.pane, !!fx?.uncorrected) ? this.rtCorr : this.rtOrig).texture;
      this.mat.uniforms.uSim.value = t.sim;
      r.render(this.qScene, this.qCam);
      if (fx?.overlay) r.render(fx.overlay, camera);
    }
    r.autoClear = true;
    r.setScissorTest(false);
    if (this.post) {
      this.post.setTiles(shown.length > 1 && shown[0].view.w < this.w * 0.5 ? Math.max(3, shown.length) : 1);
      r.setRenderTarget(null);
      r.setViewport(0, 0, this.w, this.h);
      this.post.render();
    }
    r.toneMapping = prevTM;
  }

  /** docs/CORRECTION_V2.md E: the two renders BEFORE the observer pass, and an id pass of the same size and camera.
   *  Call in the same task as render(). null: no corrected picture was drawn. `pick`: the meshes given an id. */
  readLevels(scene: THREE.Scene, camera: THREE.PerspectiveCamera, pick: readonly THREE.Mesh[]): Levels | null {
    const r = this.renderer, w = this.rtCorr.width, h = this.rtCorr.height;
    if (w < 3 || h < 3 || this.rtOrig.width !== w) return null;
    const read = (rt: THREE.WebGLRenderTarget) => {
      const half = new Uint16Array(w * h * 4), out = new Float32Array(w * h * 4);
      r.readRenderTargetPixels(rt, 0, 0, w, h, half);
      for (let i = 0; i < half.length; i++) out[i] = THREE.DataUtils.fromHalfFloat(half[i]);
      return out;
    };
    const before = read(this.rtOrig), after = read(this.rtCorr);
    const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: true });
    const flat = (id: number, side: THREE.Side) => {
      const m = new THREE.MeshBasicMaterial({ side, toneMapped: false, fog: false });
      m.color.setRGB((id & 255) / 255, ((id >> 8) & 255) / 255, 0, THREE.LinearSRGBColorSpace);
      return m;
    };
    const index = new Map(pick.map((m, k) => [m as THREE.Object3D, k + 1]));
    const swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], hidden: THREE.Object3D[] = [], made: THREE.Material[] = [];
    // everything else still hides what is behind it; sprites, lines and cue children are left out
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !o.userData.svCue) {
        const own = [mesh.material].flat()[0];
        const m = flat(index.get(o) ?? 0, own.side);
        m.visible = own.visible && !(own.transparent && own.opacity < 0.5);
        made.push(m); swapped.push([mesh, mesh.material]); mesh.material = m;
      } else if (o.visible && (o.userData.svCue || (o as THREE.Sprite).isSprite || (o as THREE.Line).isLine || (o as THREE.Points).isPoints)) {
        o.visible = false; hidden.push(o);
      }
    });
    const background = scene.background, clear = r.getClearColor(this.clearWas).clone(), alpha = r.getClearAlpha();
    const bytes = new Uint8Array(w * h * 4);
    try {
      scene.background = null;
      r.setClearColor(0x000000, 1);
      r.setRenderTarget(target); r.clear(); r.render(scene, camera);
      r.readRenderTargetPixels(target, 0, 0, w, h, bytes);
    } finally {
      for (const [mesh, m] of swapped) mesh.material = m;
      for (const o of hidden) o.visible = true;
      scene.background = background;
      r.setClearColor(clear, alpha);
      r.setRenderTarget(null);
      target.dispose();
      for (const m of made) m.dispose();
    }
    const ids = new Uint16Array(w * h);
    for (let i = 0; i < ids.length; i++) ids[i] = bytes[4 * i] | (bytes[4 * i + 1] << 8);
    return { ids, width: w, height: h, before, after };
  }

  /** The drawn sRGB pixel at view CSS position (x, y). Call in the same task as render(), before the frame is shown. */
  readPixel(x: number, y: number): [number, number, number] {
    const gl = this.renderer.getContext(), out = new Uint8Array(4);
    const px = Math.floor(x * this.ratio), py = gl.drawingBufferHeight - 1 - Math.floor(y * this.ratio);
    this.renderer.setRenderTarget(null);
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return [out[0], out[1], out[2]];
  }

  dispose() {
    this.post?.dispose(); this.post = null;
    this.rtOrig.dispose(); this.rtCorr.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); this.renderer.dispose();
  }
}

type Nine = [number, number, number, number, number, number, number, number, number];
