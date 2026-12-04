"""Severity-0 sanity: with a normal observer the corrector should change (almost) nothing. Reports max/mean per-object dE00(A,D) and pixel changed share. Enhanced variant only (no Standard captured at sev 0)."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd
from objects import *; from colours import de00
rows = []
for sc in ("road", "city_street", "test", "industrial", "hospital"):
    for k in ("protan", "deutan", "tritan"):
        for cam in available(sc, k, 0.0, "enhanced"):
            E = Cell(sc, k, 0.0, "enhanced", cam); v = E.vis; med = np.where(np.isnan(E.medD[v]), E.medA[v], E.medD[v]); d = de00(E.medA[v], med)
            px = float((np.abs(E.A - E.D).max(2) > 2 / 255).mean())
            rows.append(dict(scene=sc, kind=k, cam=cam, n_obj=len(v), obj_de_max=float(d.max()), obj_de_mean=float(d.mean()), objs_changed_gt1=int((d > 1).sum()), px_changed=px))
df = pd.DataFrame(rows); df.to_csv(ROOT / "eval/results/sanity_sev0.csv", index=False); print(df.describe().round(3).to_string()); print(df.groupby("kind")[["obj_de_max", "objs_changed_gt1", "px_changed"]].mean().round(3))
