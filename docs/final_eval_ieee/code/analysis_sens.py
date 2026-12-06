"""Sensitivity / robustness tables from stored rescored rows (family P = v3.3 g28-g33; unit = scene). Writes data/sens_*.csv."""
import sys, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; D = HERE.parent / "data"; sys.path.insert(0, str(HERE))
import build_results as B, stats_lib as SL
ORDER = B.ORDER
cf = B.cellframe("P")
def agg_scene(x, cols, by):
    st = x.groupby(by + ["scene"])[cols].mean(); out = []
    for key, g in st.groupby(level=list(range(len(by)))):
        key = key if isinstance(key, tuple) else (key,)
        for c in cols:
            v = g[c].dropna().values
            if not len(v): continue
            lo, hi = SL.boot_ci(v); out.append(dict(zip(by, key), metric=c, n_scenes=len(v), mean=v.mean(), sd=v.std(ddof=1) if len(v) > 1 else np.nan, median=np.median(v), ci_lo=lo, ci_hi=hi))
    return pd.DataFrame(out)
# 2 simulator sensitivity
sims = ["R_M1", "R_M2", "R_M3", "R_S_BRE", "R_S_VIE", "R_S_MAC"]
x = cf[cf.method.isin(ORDER)]; agg_scene(x, sims, ["stratum", "method"]).to_csv(D / "sens_simulator.csv", index=False)
# 3 scoring threshold T (M2 simulator, rows R_M2_T*)
th = [c for c in cf.columns if c.startswith("R_M2_T")]; t = agg_scene(x, th, ["stratum", "method"]); t["T"] = t.metric.str.extract(r"T(\d+)").astype(int); t.to_csv(D / "sens_threshold.csv", index=False)
# 4 correction budget: B1 displacement-cost sweep and optimiser-observer variants (v3.3 rows)
df = B.derive(B.load("P")); df = df[(df.n_pairs > 0)]
var = df[df.cond.str.startswith("B1")].copy(); var["variant"] = var.cond
mets = ["R_HO", "R_S_BRE", "R_M2", "R_M1", "kendall_sub", "F", "de_orig_all", "tier1_any", "viol_any"]
mets = [m for m in mets if m in var]
agg_scene(var, mets, ["stratum", "variant"]).to_csv(D / "sens_b1_variants_v33.csv", index=False)
# 5 scene size / complexity bins (cell-level terciles over all P cells with pairs; scene = unit)
idn = cf[cf.method == "identity"][["scene", "cam", "kind", "sev", "n_vis", "n_pairs"]].drop_duplicates() if "n_vis" in cf else None
c2 = cf.merge(idn.rename(columns={"n_vis": "nv", "n_pairs": "npairs"}), on=["scene", "cam", "kind", "sev"], how="left", suffixes=("", "_i")) if idn is not None else cf
for col, nm in (("nv", "n_objects"), ("npairs", "n_pairs")):
    q = c2[col].quantile([1 / 3, 2 / 3]).values; c2[nm + "_bin"] = pd.cut(c2[col], [-1, q[0], q[1], 1e9], labels=[f"low(<= {q[0]:.0f})", f"mid(<= {q[1]:.0f})", f"high(> {q[1]:.0f})"])
    y = c2[c2.method.isin(ORDER) & (c2.stratum == "PD")]; agg_scene(y, ["gain_R_HO", "kendall_sub"], ["method", nm + "_bin"]).to_csv(D / f"sens_{nm}.csv", index=False)
# 6 camera
y = cf[cf.method.isin(ORDER) & (cf.stratum == "PD")].copy(); y["cam"] = y["cam"].astype(int); agg_scene(y, ["gain_R_HO"], ["method", "cam"]).to_csv(D / "sens_camera.csv", index=False)
# 7 per-scene (theme) table + leave-one-scene-out contrast
theme = {"g28": "traffic", "g29": "rail_yard", "g30": "ward", "g31": "warehouse", "g32": "kitchen", "g33": "parking"}
st, nc = B.scene_table(cf, "PD", None, ["R_HO", "kendall_sub", "F", "de_orig_all"]); ps = st.reset_index(); ps["theme"] = ps.scene.map(theme); ps = ps.merge(nc.reset_index(), on=["method", "scene"]); ps.to_csv(D / "sens_per_scene_PD.csv", index=False)
st2, _ = B.scene_table(cf, "TRI", None, ["R_S_BRE", "R_M2", "kendall_sub", "F", "de_orig_all"]); p2 = st2.reset_index(); p2["theme"] = p2.scene.map(theme); p2.to_csv(D / "sens_per_scene_TRI.csv", index=False)
loso = []
for strat, metric in (("PD", "R_HO"), ("TRI", "R_S_BRE")):
    s_, _ = B.scene_table(cf, strat, None, [metric])
    for a, b in (("b1", "enhanced"), ("b6", "enhanced"), ("b1", "kuhn08"), ("b1", "mo10"), ("b6", "b1")):
        va, vb = s_.loc[a][metric], s_.loc[b][metric]; sc = va.index.intersection(vb.index)
        for out in [None] + list(sc):
            keep = [s for s in sc if s != out]; d = (va.loc[keep] - vb.loc[keep]).values; loso.append(dict(stratum=strat, metric=metric, a=a, b=b, left_out=out or "none", n=len(keep), diff=d.mean(), min_scene_diff=d.min(), max_scene_diff=d.max()))
pd.DataFrame(loso).to_csv(D / "sens_loso.csv", index=False)
print("done", len(c2))
