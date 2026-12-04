// Three environments with no model yet. No stand-in and no placeholder content: a card is disabled until
// viewer/public/scenes/<id>.glb exists, and then only that file is loaded.
import { freeExplore } from "./common";
import type { SceneManifest } from "./types";

export const FICTIONAL_NOTE = "Fictional research simulation, not operational or clinical guidance.";

const pending = (id: string, title: string): SceneManifest =>
  ({ id, title, description: FICTIONAL_NOTE, standIn: { kind: "none" }, activities: [freeExplore()] });

export const PENDING: readonly SceneManifest[] = [
  pending("theatre", "Medical Emergency & Operating Theatre"),
  pending("atc", "Air Traffic Control"),
  pending("substation", "Electrical Power Grid"),
];
