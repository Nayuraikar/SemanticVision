// Ground truth from the generator's TRUE node names. Bug fix 2026-12-01, made after seeing scene 04-07 names (those are
// development scenes for the labeller now; docs/SCOPE.md). FROZEN after that fix: do not edit after seeing results.
// Independent of the name tier (names.ts). A name that matches no rule has no truth and is not scored.
import type { Role } from "../explore/context";
import { PROMPTS } from "./classes";

/** a rule must match the END of the name (its head noun): "wall_sign" is a sign, "sign_post" matches nothing */
const end = (words: string) => new RegExp(`(?:^| )(?:${words})(?:s|es)?$`);

/** colour words of the scene 01-07 generator palettes; "light", "dark" and "pale" are not colours */
export const COLOURS = [
  "amber", "black", "blue", "brown", "cream", "cyan", "forest", "green", "grey", "lime", "olive", "orange", "palepink",
  "pink", "purple", "red", "rose", "teal", "violet", "white", "yellow",
];
const COLOUR = COLOURS.join("|");
const COLOUR_ENDS = new RegExp(`^(?:(?:${COLOUR})(?: |$))+|(?:(?:^| )(?:${COLOUR}))+$`, "g");

/** first match wins; tested against the normalised name (see normalise) */
export const RULES: readonly (readonly [RegExp, string])[] = [
  // a traffic signal and its lamps; its pole, arm or base match nothing
  [/(?:^| )(?:traffic ?(?:light|signal)|stop ?light|(?:pedestrian|crossing) (?:light|signal))s?(?: (?:red|amber|yellow|green|walk))?(?: (?:lamp|bulb|light|lens|head|housing|box))?s?$/, "traffic signal"],
  [end("lamp|light|bulb|lantern|beacon|streetlamp|streetlight"), "lamp"],
  [end("sign|sign board|signboard|signage|billboard"), "sign"],
  [end("door|doorway"), "door"],
  [end("button|toggle switch|push switch|knob"), "button"],
  [end("wire|wire harness|cable|cord"), "wire"],
  [end("pipe|pipeline|piping|duct|valve|valve body"), "pipe"],
  [end("gauge|gauge housing|dial"), "gauge"],
  [end("screen|monitor|display|television|tv"), "screen"],
  [end("vehicle|car|truck|bus|van|bicycle|bike|motorcycle|motorbike|scooter|forklift|vehicle body"), "vehicle"],
  [end("person|people|human|pedestrian|worker|vendor|shopper|customer|man|men|woman|women|child|children"), "person"],
  // food nouns only ("orange" is a colour here); a "can" that names another kind of container matches nothing
  [/(?<!(?:trash|garbage|rubbish|waste|watering|spray|paint|oil|gas|fuel|jerry) )(?<![a-z])(?:food|fruit|vegetable|veg|produce|can|packaging|cereal|apple|banana|lemon|mango|tomato|bread|bun|dumpling|noodle|skewer|cake|snack|meat|fish)(?:s|es)?$/, "food"],
  [end("table|chair|bench|stool|shelf|shelves|cabinet|desk|sofa|bed|furniture|bookcase|workbench"), "furniture"],
  // a structural part that names its piece of furniture
  [/(?:^| )(?:table|workbench|sofa|bookcase) (?:top|leg|base|back)s?$/, "furniture"],
  [end("wall|fence"), "wall"],
  [end("floor|ground|pavement|road|sidewalk|street|walkway"), "floor"],
  [end("plant|tree|bush|shrub|flower"), "plant"],
];

/** lower case words separated by single spaces; copy numbers are dropped, then (until nothing changes) single-letter
 * and side suffixes at the end and colour words at either end */
export function normalise(name: string): string {
  let n = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z]+/).filter(Boolean).join(" ");
  for (let last = ""; n !== last;) {
    last = n;
    n = n.replace(/(?: (?:[a-z]|left|right))+$/, "").replace(COLOUR_ENDS, "").trim();
  }
  return n;
}

export function truthFromName(name: string): { class: string; role: Role } | null {
  const n = normalise(name);
  const hit = RULES.find(([re]) => re.test(n));
  return hit ? { class: hit[1], role: PROMPTS.roles[hit[1]] } : null;
}
