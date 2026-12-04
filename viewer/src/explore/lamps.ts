// Lamp state from what the lamp emits right now (authored or animated, never the correction).
import { originalColors, type SVMesh } from "../../../adapters/threejs/snapshot";

export type LampState = "red" | "amber" | "green" | "off" | "default";
const OFF = 0.05;        // linear emission; same cut as core's "lit"
const SATURATED = 0.7;   // below this a lit lamp is white-ish and has no colour state

/** linear RGB. Lit colours that are not red, amber or green are "default". */
export function lampStateFrom([r, g, b]: readonly number[]): LampState {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (max <= OFF) return "off";
  if (d / max < SATURATED) return "default";
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  // hue in linear RGB: orange sits much nearer red than in sRGB
  return h < 10 || h >= 345 ? "red" : h < 65 ? "amber" : h >= 80 && h < 180 ? "green" : "default";
}

export function updateLampStates(meshes: Iterable<SVMesh>): void {
  for (const m of meshes) {
    const sv = m.userData.sv as { cls: string; state: string; tags: string[] };
    if ((sv.cls === "light" || sv.cls === "indicator") && sv.tags.includes("signal")) {
      sv.state = lampStateFrom(originalColors(m).emissive);
    }
  }
}
