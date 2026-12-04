// v1: the docs/CUE_RULES.md table without rules 1, 5, 6, 9, 11, 12 (docs/LABELLER_V1.md). Numbers are v0's.
import type { Role } from "../../explore/context";
import type { Features } from "../experiment/features";

export const KEPT_RULES = [2, 3, 4, 7, 8, 10, 13] as const;

export function cueRoleV1(f: Features): { rule: number; role: Role } | null {
  const [x, ys, z] = f.size;
  const [a, b, c] = [...f.size].sort((p, q) => p - q);
  const hmin = Math.min(x, z), hmax = Math.max(x, z);
  const upright = ys > hmin && hmin === a;
  const flatness = a / Math.max(b, 1e-9), slender = b / Math.max(c, 1e-9);
  const rules: [number, boolean, Role][] = [
    [2, upright && ys >= 1.7 && ys <= 3.0 && hmax >= 0.6 && hmax <= 2.0 && a <= 0.15 && f.h <= 0.2 && !(f.E > 0.05), "interactive"],
    [3, f.Tanim && f.h <= 0.4 && c >= 0.4, "agent"],
    [4, f.Eanim, "status_indicator"],
    [7, c >= 2.0 && a <= 0.4 && ys >= 1.5, "structure_decor"],
    [8, slender <= 0.15 && c >= 0.5, "structure_decor"],
    [10, upright && flatness <= 0.15 && f.h >= 1.8 && c >= 0.3 && c <= 2.5, "wayfinding"],
    [13, c >= 1.5, "structure_decor"],
  ];
  const hit = rules.find(([, matches]) => matches);
  return hit ? { rule: hit[0], role: hit[2] } : null;
}
