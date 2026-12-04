// Selected activity -> the viewer's own priority engine (live/priority.rankLive, docs/PRIORITY.md), fed with imported objects.
import { roleOf } from "../explore/context";
import { rankLive, type Health, type PriorityInput, type Ranked } from "../live/priority";
import { wordsOf } from "../library/match";
import type { ManifestActivity } from "../library/types";
import type { Bundle } from "./artifacts";

const HEALTH: Record<string, Health> = { critical: "critical", warning: "warning", normal: "normal", off: "off" };

export function inputsFromBundle(b: Bundle): PriorityInput[] {
  const state = new Map(b.priority.rows.map((r) => [r.object_id, r.safety_state]));
  return b.registry.filter((o) => !o.is_structure).map((o) => ({
    id: o.object_id, desc: { words: wordsOf(o.object_id.split(":")[1], o.predicted_class), role: roleOf(o.predicted_class) },
    distance: 0, screen: 0, moving: false, trend: "still" as const, ttc: null, changeAge: null,
    health: HEALTH[state.get(o.object_id) ?? "normal"] ?? "normal", redLit: false, risk: null,
  }));
}

export const rankForActivity = (b: Bundle, a: ManifestActivity): Ranked[] => rankLive(inputsFromBundle(b), a);
