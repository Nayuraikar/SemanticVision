"""PREREG_V3_3_EXT 3: visible objects and real confusable pairs of the pilot view (metrics2.View.conf_pairs, movable pairs, M1/M2/M3 at deutan 1.0)."""
import sys, pathlib, numpy as np
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import run_v3 as V; import cells, metrics2 as M, run_eval as RE
ROOT = HERE.parents[2]; cells.ROOTS.insert(0, ROOT / "docs/final_eval_v3/v3_3_ext/data/captures")
kind, sev = sys.argv[1], float(sys.argv[2]); cam = int(sys.argv[3]); var = sys.argv[4] if len(sys.argv) > 4 else "enhanced"
c = cells.load("vcity", kind, sev, var, cam); v = M.View(c); obs3 = RE.tri(kind, sev); P, typ, simA = v.conf_pairs(obs3)
mv = ~(v.tier1[P[:, 0]] & v.tier1[P[:, 1]]) if len(P) else np.zeros(0, bool)
print(f"objects in scene {len(c.names)}, visible (>= {30} eroded px) {len(v.vis)}, near pairs {len(v.pairs)}, confusable pairs {len(P)}, movable confusable pairs {int(mv.sum())}, tier1 objects {int(v.tier1.sum())}")
