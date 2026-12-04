// Shared matcher helpers for the manifests.
import type { ActivityRole } from "../activities/library";
import type { ManifestActivity, Matcher, Need } from "./types";
import type { ControlMode } from "../live/controls";

/** whole words only ("car" is not "carousel"), plural allowed */
export const keys = (words: string, roles?: ActivityRole[]): Matcher => ({ keys: new RegExp(`\\b(?:${words})(?:e?s)?\\b`), roles });
export const need = (what: string, match: Matcher): Need => ({ what, match });

export const act = (id: string, label: string, control: ControlMode, a: Omit<ManifestActivity, "id" | "label" | "control">): ManifestActivity =>
  ({ id, label, control, ...a });

export const FREE_ID = "free_explore";
export const freeExplore = (): ManifestActivity => act(FREE_ID, "Free explore", "walk", {
  primary: [], secondary: [], needs: [], objective: "Look around. No task: every object with a role counts the same.",
});

export const LAMPS = keys("signal|light|lamp|beacon|indicator|annunciator");
export const SIGNS = keys("sign|signboard|signage|board|arrow|wayfinding|placard");
export const VEHICLES = keys("car|vehicle|bus|truck|van|train|autorickshaw|rickshaw|cyclist|bike|taxi|gurney|forklift");
export const PEOPLE = keys("pedestrian|ped|person|people|worker|shopper|bystander|passenger");
