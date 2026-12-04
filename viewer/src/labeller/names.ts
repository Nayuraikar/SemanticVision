// Name tier: a mesh name that contains a vocabulary word of a generic class. Fixed before any evaluation.
const VOCAB: Record<string, string[]> = {
  "traffic signal": ["trafficlight", "trafficsignal", "stoplight", "signal"],
  lamp: ["lamp", "light", "bulb", "lantern", "beacon", "led"],
  sign: ["sign", "signage", "signboard", "billboard"],
  door: ["door", "doorway", "gate", "hatch"],
  button: ["button", "switch", "knob"],
  wire: ["wire", "wiring", "cable", "cord"],
  pipe: ["pipe", "piping", "pipeline", "tube", "duct"],
  gauge: ["gauge", "dial", "meter"],
  screen: ["screen", "monitor", "display", "television", "tv"],
  vehicle: ["vehicle", "car", "truck", "bus", "van", "bike", "bicycle", "motorcycle", "scooter", "forklift"],
  person: ["person", "people", "human", "pedestrian", "worker", "man", "woman"],
  food: ["food", "fruit", "vegetable", "apple", "banana", "bread", "noodle", "snack", "meat", "fish"],
  furniture: ["furniture", "table", "chair", "bench", "stool", "shelf", "cabinet", "desk", "sofa", "bed"],
  wall: ["wall", "fence", "partition"],
  floor: ["floor", "ground", "pavement", "road", "sidewalk"],
  plant: ["plant", "tree", "bush", "shrub", "flower", "leaf"],
};
const CLASS_OF = new Map(Object.entries(VOCAB).flatMap(([c, words]) => words.map((w) => [w, c] as const)));
const lookup = (w: string) => CLASS_OF.get(w) ?? (w.endsWith("s") ? CLASS_OF.get(w.slice(0, -1)) : undefined);

/** The class named by `name`, or null. The last matching word wins (the head noun: "floor_lamp" is a lamp). */
export function classFromName(name: string): string | null {
  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const has = (...list: string[]) => words.some((w) => list.includes(w) || list.includes(w.replace(/s$/, "")));
  if (has("traffic", "pedestrian", "crossing") && has("light", "lamp", "signal")) return "traffic signal";
  for (let i = words.length - 1; i >= 0; i--) {
    const c = lookup(words[i]);
    if (c) return c;
  }
  return null;
}
