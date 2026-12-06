"""Fix the Task A merge threshold TAU on v3_2 ORIGINAL (normal-vision) renders only (old data, never v4), ids flipped (D27 loader). Rule (fixed before any v4 scene): TAU = largest grid value whose mean normal-vision ARI >= 0.98 x the grid maximum."""
import sys, glob, pathlib, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import tasks_v4 as T
from PIL import Image
R = T.ROOT / "docs/final_eval_v3/v3_2/data/captures"; fs = sorted(glob.glob(str(R / "g2*/deutan1.0/enhanced/cam*/A.png")))[::3][:12]; print(len(fs), "views")
res = {}
for f in fs:
    d = pathlib.Path(f).parent; im = np.asarray(Image.open(f), float)[..., :3] / 255; lin = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4); ids = np.load(d / "ids.npy")[::-1].copy()
    for tau in (2, 4, 6, 8, 10, 12, 15, 20): res.setdefault(tau, []).append(T.task_a(lin, ids, None, tau=tau)["ari"])
m = {t: float(np.mean(v)) for t, v in res.items()}; mx = max(m.values()); tau = max(t for t, v in m.items() if v >= 0.98 * mx)
for t, v in m.items(): print(t, round(v, 4))
print("TAU =", tau)
