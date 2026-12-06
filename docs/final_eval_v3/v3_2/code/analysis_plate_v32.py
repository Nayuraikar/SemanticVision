"""R5.2 analysis of the model-observer plate test (PREREG_V3_2 7.2). usage: analysis_plate_v32.py LABEL tag[,tag]"""
import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib32 import *
label, tags = sys.argv[1], sys.argv[2].split(","); STATUS = {"conf32": "CONFIRMATORY-V3.2 (pre-registered full-Lab variant) / EXPLORATORY-V3.2 (_lc variant)", "expl": "EXPLORATORY-V3.2", "pool": "EXPLORATORY-V3.2"}[label]
raw = load(tags); rows = []
for st, kinds in (("PD", ["protan", "deutan"]), ("TRI", ["tritan"])):
    d = raw[raw.kind.isin(kinds)]
    for var in ("", "_lc"):
        sim = "plate_BRE" + var; cols = [sim] + (["plate_VIE" + var] if st == "PD" else []); d = d.assign(held=d[cols].mean(axis=1), norm=d["plate_norm" + var])
        W = {m: cellvals(d, c, ("held", "norm")) for m, c in METHODS.items() if not (m == "err_shift" and st != "PD")}; idx = None
        for t in W.values(): idx = t.index if idx is None else idx.intersection(t.index)
        idx = idx[np.all([W[m].loc[idx].notna().all(1).values for m in W], 0)]; B = Boot(idx.get_level_values("scene"))
        for m, t in W.items(): lo, hi = ci(B.mean(t.loc[idx, "held"].values)); rows.append(dict(stratum=st, variant="full-Lab (pre-registered)" if var == "" else "luminance-controlled (EXPLORATORY)", method=m, n=len(idx), pass_rate_CVD=t.loc[idx, "held"].mean(), lo=lo, hi=hi, pass_rate_normal=t.loc[idx, "norm"].mean()))
        for a, b in (("B1", "identity"), ("B1", "random"), ("B1", "Enhanced")):
            dv = (W[a].loc[idx, "held"] - W[b].loc[idx, "held"]).values; lo, hi = ci(B.mean(dv)); rows.append(dict(stratum=st, variant=("full-Lab" if var == "" else "lc"), method=f"{a}-{b}", n=len(idx), pass_rate_CVD=dv.mean(), lo=lo, hi=hi))
r = pd.DataFrame(rows); r["label"] = STATUS; r.to_csv(D32 / "data" / label / "R5_plate.csv", index=False); print(r.round(3).to_string(index=False))
for (st, v), g in r[r.method == "identity"].groupby(["stratum", "variant"]): x = g.iloc[0]; print(f"SENSITIVITY {st} {v}: normal {x.pass_rate_normal:.2f} (>=0.95 {x.pass_rate_normal >= .95}), CVD-on-original {x.pass_rate_CVD:.2f} (<= half of normal {x.pass_rate_CVD <= .5 * x.pass_rate_normal}) -> test {'informative' if x.pass_rate_normal >= .95 and x.pass_rate_CVD <= .5 * x.pass_rate_normal else 'UNINFORMATIVE'}")
