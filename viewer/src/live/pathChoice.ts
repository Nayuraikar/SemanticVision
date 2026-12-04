// docs/CORRECTION.md "Default path (C2)".
/** v2: docs/CORRECTION_V2.md; new: the v1 palette corrector; old: the server reply plus the lamp step */
export type CorrectionPath = "v2" | "new" | "old";
export interface PathTotals { colour: number; worsened: number; shiftSum: number; changed: number }
const mean = (t: PathTotals) => (t.changed ? t.shiftSum / t.changed : 0);

export function choosePath(old: PathTotals, fresh: PathTotals): { path: "old" | "new"; why: string } {
  if ((old.worsened === 0) !== (fresh.worsened === 0)) {
    return { path: fresh.worsened === 0 ? "new" : "old", why: "the other path worsens clear pairs" };
  }
  const both = old.worsened > 0 ? "both paths worsen clear pairs; " : "";
  if (fresh.colour !== old.colour) {
    return { path: fresh.colour > old.colour ? "new" : "old", why: `${both}more key pairs pass by colour` };
  }
  if (Math.abs(mean(fresh) - mean(old)) > 1e-9) {
    return { path: mean(fresh) < mean(old) ? "new" : "old", why: `${both}tied on colour passes, lower mean shift` };
  }
  return { path: "old", why: `${both}tied, the old path is kept` };
}
