// One flat colour per class for the detected-objects view. The legend and click-to-edit always name the class, so
// nothing depends on telling two of these apart.
export const UNKNOWN_COLOUR = "#7d7d7d";
const PALETTE = ["#0072b2", "#e69f00", "#56b4e9", "#f0e442", "#cc79a7", "#009e73", "#d55e00", "#ffffff", "#332288",
  "#88ccee", "#ddcc77", "#aa4499", "#117733", "#882255", "#999933", "#44aa99", "#661100", "#6699cc"];

export const isUnclassified = (cls: string) => cls === "object" || cls === "unknown";

/** by class name order, so a scene's colours do not depend on mesh order */
export function classColours(classes: readonly string[]): Map<string, string> {
  const known = [...new Set(classes)].filter((c) => !isUnclassified(c)).sort();
  return new Map([...known.map((c, i) => [c, PALETTE[i % PALETTE.length]] as const),
    ...classes.filter(isUnclassified).map((c) => [c, UNKNOWN_COLOUR] as const)]);
}
