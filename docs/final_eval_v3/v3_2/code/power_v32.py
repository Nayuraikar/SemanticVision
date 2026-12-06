"""R5.3: power calculation for the pilot protocol from MEASURED model-observer effect sizes (CONFIRMATORY-V3.2 data g22-g27, protan+deutan). No participants are simulated.
Paired d_z of cell-level differences B1 - comparator on R_HO and Kendall; cluster-bootstrap CI of d_z; planning values = lower CI bound and a 50% shrink (model-observer effects are not human effects)."""
import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib32 import *
from statsmodels.stats.power import TTestPower
d = prep(load(["conf32"]), "PD"); W = {m: cellvals(d, c) for m, c in METHODS.items()}; idx = None
for t in W.values(): idx = t.index if idx is None else idx.intersection(t.index)
idx = idx[np.all([W[m].loc[idx, ["sep", "kend"]].notna().all(1).values for m in W], 0)]; g = idx.get_level_values("scene"); out = []; rng = np.random.default_rng(31337); pw = TTestPower()
for comp in ("Enhanced", "Standard", "Kuhn08"):
    for col in ("sep", "kend"):
        v = (W["B1"].loc[idx, col] - W[comp].loc[idx, col]).values; dz_ = ST.dz(v); u = pd.unique(g); bs = []
        for _ in range(2000):
            pick = rng.choice(u, len(u)); vv = np.concatenate([v[np.asarray(g) == s] for s in pick]); bs.append(ST.dz(vv))
        lo, hi = np.nanpercentile(bs, [2.5, 97.5])
        for lab, e in (("measured", abs(dz_)), ("CI-lower", min(abs(lo), abs(hi)) if lo * hi > 0 else 0.0), ("50% shrink of measured", 0.5 * abs(dz_)), ("fixed 0.3", 0.3), ("fixed 0.5", 0.5)):
            n = int(np.ceil(pw.solve_power(effect_size=e, alpha=0.05, power=0.8, alternative="two-sided"))) if e > 0.05 else np.nan; out.append(dict(contrast=f"B1-{comp}", metric=col, dz=dz_, dz_lo=lo, dz_hi=hi, planning=lab, effect=e, n_participants_80=n, n_90=int(np.ceil(pw.solve_power(effect_size=e, alpha=0.05, power=0.9))) if e > 0.05 else np.nan))
r = pd.DataFrame(out); r.to_csv(D32 / "data" / "R5_power.csv", index=False); print(r.round(3).to_string(index=False)); print("cells", len(idx), "scenes", len(set(g)))
