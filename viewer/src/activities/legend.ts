// What the "detected objects" legend and the role text say about a label.
import { roleOf } from "../explore/context";
import { isAiLabel } from "../labeller/v1/analysis";
import { isUnknown } from "../uploadScene/analysis";
import type { Label } from "../uploadScene/uploadedScene";

const CUE = "cue:";
export const BEHAVIOUR = "role guessed from behaviour";

/** unknown | cue:<role> for a role without a class | the class */
export function legendKey(l: Label): string {
  if (isUnknown(l)) return "unknown";
  return l.source === "cue" && l.class === "object" ? `${CUE}${l.role}` : l.class;
}

export const legendText = (key: string) => key === "unknown" ? "unknown (low priority)"
  : key.startsWith(CUE) ? `${key.slice(CUE.length).replace(/_/g, " ")} (${BEHAVIOUR})` : key;

export function roleText(l: Label): string {
  if (isUnknown(l)) return "unknown";
  const role = (l.role ?? roleOf(l.class)).replace(/_/g, " ");
  return l.source === "cue" ? `${role} (${BEHAVIOUR})` : isAiLabel(l) ? `${role} (AI-suggested, accepted)` : role;
}
