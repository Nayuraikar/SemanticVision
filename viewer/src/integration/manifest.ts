// A scene manifest built from the imported SceneAct predictions. NOT one of the six library environments.
import { FREE_ID, act, freeExplore } from "../library/common";
import { wordsOf } from "../library/match";
import type { ManifestActivity, Matcher, SceneManifest } from "../library/types";
import type { Bundle } from "./artifacts";

export const INTEGRATION_ID = "integration_industrial_cell";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** evidence strings look like "pallet (n25:pallet_01)": the matcher is the whole words of those objects' names */
export function matcherFromEvidence(evidence: readonly string[], b: Bundle): Matcher | null {
  const ids = new Set(evidence.map((e) => /\((n\d+:[^)]*)\)/.exec(e)?.[1]).filter((x): x is string => !!x));
  const words = [...new Set([...ids].flatMap((id) => {
    const o = b.registry.find((r) => r.object_id === id);
    return o ? wordsOf(id.split(":")[1], o.predicted_class).split(" ") : [];
  }))].filter((w) => w.length > 2 && !/^n\d+$/.test(w));
  return words.length ? { keys: new RegExp(`\\b(?:${words.map(esc).join("|")})(?:e?s)?\\b`) } : null;
}

export function integrationManifest(b: Bundle): SceneManifest {
  const accepted = b.activities.filter((a) => a.accepted).slice(0, 6);
  const activities: ManifestActivity[] = accepted.flatMap((a) => {
    const m = matcherFromEvidence(a.evidence, b);
    return m ? [act(a.activity.replace(/\W+/g, "_"), a.activity, "walk", { primary: [m], secondary: [], needs: [{ what: "its SceneAct evidence objects", match: m }],
      objective: `SceneAct evidence: ${a.evidence.join("; ")}` })] : [];
  });
  return { id: INTEGRATION_ID, title: "Integration test asset: test_industrial_cell",
    description: "Exported Kaggle test asset. Not the viewer's Industrial plant. Labels and activities are an offline SceneAct snapshot.",
    standIn: { kind: "none" }, activities: [...activities, freeExplore()] };
}
export { FREE_ID };
