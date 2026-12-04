// The everyday name and cue symbol of a linear RGB colour.
import { srgbEncode, clamp01 } from "./colour";

export function colourName(c: readonly number[]): string {
  const [r, g, b] = c.map((v) => srgbEncode(clamp01(v)));
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (max < 0.18) return "BLACK";
  if (d / max < 0.22) return max > 0.8 ? "WHITE" : "GREY";
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  if (h < 18 || h >= 340) return "RED";
  if (h < 48) return max < 0.55 ? "BROWN" : h < 35 ? "ORANGE" : "AMBER";
  if (h < 68) return "YELLOW";
  if (h < 170) return "GREEN";
  if (h < 200) return "CYAN";
  if (h < 255) return "BLUE";
  return h < 300 ? "PURPLE" : "PINK";
}

export const SYMBOL: Readonly<Record<string, string>> = {
  RED: "■", ORANGE: "◆", AMBER: "◈", BROWN: "⬟", YELLOW: "▲", GREEN: "●", CYAN: "⬢", BLUE: "★", PURPLE: "✚", PINK: "♥",
  GREY: "○", WHITE: "□", BLACK: "✖",
};
