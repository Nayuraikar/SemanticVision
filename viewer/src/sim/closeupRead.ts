// Readout for the close-up card: the pixels actually drawn in views B and C. Per lamp: B against C at one point. Per
// lamp pair: only on face directions visible on BOTH lamps (faces of one box differ more than any correction does).
import * as THREE from "three";
import type { SVMesh } from "../../../adapters/threejs/snapshot";
import type { Overrides, SceneObject } from "../../../adapters/threejs/protocol.gen";
import {
  faceAt, faceLabel, lampInfo, pairType, sameDirection, visibleFaces, visiblePoint,
  type CloseTarget, type LampInfo, type PairType,
} from "./closeup";
import { deltaE8, type Rgb8 } from "./deltaE";
import { projectPoint } from "./view/geometry";
import { isVisible, type Pane, type Tile } from "./view/layout";

type At = Partial<Record<Pane, [number, number]>>;
interface Sample { at: At; B: Rgb8 | null; C: Rgb8 | null }

export interface LampRead extends LampInfo, Sample {
  /** null: hidden from this view, or the pane is not on screen */
  dE: number | null;
  /** the face this lamp's B and C pixels lie on (null: hidden, or not a box) */
  face: string | null;
  /** is that face the one the correction was modelled on (the solved snapshot's normal)? null: unknown */
  modelFace: boolean | null;
  /** the latest correction gives this lamp a colour different from the one that was solved */
  corrected: boolean | null;
}
/** Whose modelled normal the compared face direction is. */
export type ModelMatch = "both" | "a only" | "b only" | "neither" | "unknown";
export interface FaceRead {
  face: string; normal: number[]; model: ModelMatch;
  a: Sample; b: Sample;
  /** dE00 between the two lamps on this face direction, in view B and in view C */
  B: number | null; C: number | null;
}
/** `faces` empty: no face direction is visible on both lamps, so the pair is UNAVAILABLE (never compared across faces). */
export interface PairRead { a: string; b: string; type: PairType; faces: FaceRead[] }
export interface CloseReading { target: string; lamps: LampRead[]; pairs: PairRead[]; hasCorrection: boolean }

export function correctedBy(id: string, solved: readonly SceneObject[], ov: Overrides | null): boolean | null {
  const o = solved.find((x) => x.id === id);
  if (!ov || !o) return null;
  const p = ov.palette_overrides?.find((x) => x.id === id);
  if (!p) return false;
  const differs = (a: number[], b: number[]) => a.some((v, k) => Math.abs(v - b[k]) > 2e-3);
  return differs(p.albedo, o.albedo_rgb) || differs(p.emissive ?? o.emissive_rgb ?? [0, 0, 0], o.emissive_rgb ?? [0, 0, 0]);
}

const modelNormal = (id: string, solved: readonly SceneObject[]) => {
  const n = solved.find((x) => x.id === id)?.normal;
  return n ? new THREE.Vector3(...(n as [number, number, number])).normalize() : null;
};

export function readCloseUp(
  root: THREE.Object3D, target: CloseTarget, meshes: SVMesh[], camera: THREE.PerspectiveCamera, tiles: Tile[],
  pixel: (x: number, y: number) => Rgb8, solved: readonly SceneObject[], ov: Overrides | null,
): CloseReading {
  const panes = tiles.filter((t) => isVisible(t) && t.pane !== "A"); // never samples view A
  const place = (point: THREE.Vector3, t: Tile) => {
    const p = projectPoint(point, camera, t.view);
    return !p || p[0] < t.clip.x || p[0] >= t.clip.x + t.clip.w || p[1] < t.clip.y || p[1] >= t.clip.y + t.clip.h ? null : p;
  };
  const sample = (point: THREE.Vector3 | null): Sample => {
    const out: Sample = { at: {}, B: null, C: null };
    for (const t of panes) {
      const p = point && place(point, t);
      if (!p) continue;
      out.at[t.pane] = [Math.round(p[0]), Math.round(p[1])];
      out[t.pane as "B" | "C"] = pixel(p[0], p[1]);
    }
    return out;
  };
  const de = (x: Rgb8 | null, y: Rgb8 | null) => (x && y ? deltaE8(x, y) : null);

  const read = meshes.map((mesh) => {
    const info = lampInfo(mesh), point = visiblePoint(root, mesh, camera), s = sample(point);
    const normal = point && faceAt(root, mesh, point, camera), model = modelNormal(info.id, solved);
    const lamp: LampRead = {
      ...info, ...s, dE: de(s.B, s.C), face: normal ? faceLabel(normal) : null,
      modelFace: normal && model ? sameDirection(normal, model) : null, corrected: correctedBy(info.id, solved, ov),
    };
    // a face is only usable if its point lies inside every shown B/C tile, so both views are read at the same spot
    const faces = visibleFaces(root, mesh, camera, (p) => panes.every((t) => !!place(p, t)))
      .map((f) => ({ normal: f.normal, ...sample(f.point) }));
    return { lamp, faces, model };
  }).sort((x, y) => x.lamp.id.localeCompare(y.lamp.id));

  const pairs: PairRead[] = [];
  for (let i = 0; i < read.length; i++) for (let j = i + 1; j < read.length; j++) {
    const a = read[i], b = read[j];
    const faces = a.faces.flatMap((fa): FaceRead[] => {
      const fb = b.faces.find((f) => sameDirection(f.normal, fa.normal));
      if (!fb) return [];
      const onA = !!a.model && sameDirection(fa.normal, a.model), onB = !!b.model && sameDirection(fb.normal, b.model);
      const model: ModelMatch = !a.model || !b.model ? "unknown" : onA && onB ? "both" : onA ? "a only" : onB ? "b only" : "neither";
      return [{
        face: faceLabel(fa.normal), normal: fa.normal.toArray(), model,
        a: { at: fa.at, B: fa.B, C: fa.C }, b: { at: fb.at, B: fb.B, C: fb.C }, B: de(fa.B, fb.B), C: de(fa.C, fb.C),
      }];
    }).sort((x, y) => Number(y.model === "both") - Number(x.model === "both")); // the modelled face first
    pairs.push({ a: a.lamp.id, b: b.lamp.id, type: pairType(a.lamp, b.lamp), faces });
  }
  return { target: target.id, lamps: read.map((r) => r.lamp), pairs, hasCorrection: !!ov };
}
