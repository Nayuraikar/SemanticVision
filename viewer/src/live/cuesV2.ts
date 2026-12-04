// docs/CORRECTION_V2.md G: shape and text of a non-colour cue, from role and state, never from colour alone.
export type Shape = "check" | "triangle" | "exclamation" | "dash" | "ring" | "square";
export const GLYPH: Record<Shape, string> = { check: "✓", triangle: "▲", exclamation: "!", dash: "–", ring: "○", square: "□" };
export interface CueSpec { shape: Shape; text: string; /** the text without the colour name */ meaning: string }

const LAMP_SHAPE: Record<string, Shape> = { go: "check", on: "check", normal: "check", caution: "triangle", warning: "triangle",
  stop: "exclamation", critical: "exclamation", off: "dash" };
const ROLE_SHAPE: Record<string, Shape> = { hazard: "triangle", agent: "triangle", status_indicator: "ring",
  interactive: "ring", wayfinding: "square", surface_path: "square" };

export function cueSpec(o: { lamp: boolean; role: string; state: string }, colourName: string): CueSpec {
  if (o.lamp) {
    const meaning = o.state.toUpperCase();
    return { shape: LAMP_SHAPE[o.state] ?? "dash", text: meaning, meaning };
  }
  const meaning = `${o.role.replace("_", " ")}${o.state === "default" ? "" : ` ${o.state}`}`;
  return { shape: ROLE_SHAPE[o.role] ?? "dash", text: `${colourName} ${meaning}`, meaning };
}
export const distinctCues = (a: CueSpec, b: CueSpec) => a.shape !== b.shape || a.meaning !== b.meaning;
