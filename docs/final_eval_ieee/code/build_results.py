"""Main evaluation -> data/*.csv (RESULTS_MASTER, BASELINE_RESULTS, stats). Reads stored rescored rows (D27 loader) read-only. Frozen design: config/frozen_config.json."""
import json, glob, pathlib, sys, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; D = HERE.parent / "data"; sys.path.insert(0, str(HERE))
import stats_lib as SL
ROWS = {"P": ROOT / "docs/final_eval_v4/data/rescored/v33/rows", "R": ROOT / "docs/final_eval_v4/data/rescored/v32/rows"}
METHODS = {"C0": "identity", "C2": "standard", "C3": "enhanced", "KUHN08": "kuhn08", "MO10": "mo10", "DALT_ER": "error_shift", "B1": "b1", "B6": "b6", "B3": "b3_single_draw", "X1": "x1_legacy"}
ORDER = ["identity", "random", "kuhn08", "mo10", "error_shift", "standard", "enhanced", "b1", "b6"]
def load(fam):
    rows = []
    for f in sorted(glob.glob(str(ROWS[fam] / "*.json"))): rows += json.load(open(f))
    df = pd.DataFrame([r for r in rows if "error" not in r]); df = df[~df.cond.str.startswith("_")]
    df["family"] = fam; df["stratum"] = np.where(df.kind == "tritan", "TRI", "PD")
    df["method"] = df.cond.map(METHODS); df.loc[df.cond.str.startswith("C6s"), "method"] = "random"
    return df
def derive(df):
    df = df.copy()
    for nm in ("R", "min", "mean"):
        cols = [f"{nm}_S_BRE", f"{nm}_S_VIE"]
        if all(c in df for c in cols): df[f"{nm}_HO"] = df[cols].mean(axis=1, skipna=False)
    df["tier1_any"] = (df.tier1_changed > 0).astype(float); df["viol_any"] = ((df.viol_nat + df.viol_cap + df.viol_nan) > 0).astype(float)
    key = ["family", "scene", "cam", "kind", "sev"]; idn = df[df.method == "identity"].set_index(key)
    for m in ("R_HO", "R_S_BRE", "R_M2", "R_M1", "mean_HO", "mean_S_BRE", "mean_M2"):
        if m in df: df["gain_" + m] = df[m].values - idn[m].reindex(pd.MultiIndex.from_frame(df[key])).values
    return df
def cellframe(fam):
    df = derive(load(fam)); num = [c for c in df.columns if df[c].dtype.kind in "fi" and c not in ("cam", "sev")]
    rnd = df[df.method == "random"].groupby(["family", "scene", "cam", "kind", "sev", "stratum"], as_index=False)[num].mean(); rnd["method"] = "random"; rnd["cond"] = "C6mean"
    c = pd.concat([df[df.method != "random"], rnd], ignore_index=True); c = c[c.method.notna() & (c.n_pairs > 0)]
    return c
PD_METRICS = ["R_HO", "gain_R_HO", "min_HO", "mean_HO", "gain_mean_HO", "R_M1", "R_S_BRE", "R_S_VIE", "R_M2", "R_M3", "kendall_sub", "spearman_sub", "F", "de_orig_all", "tier1_share", "tier1_any", "viol_nat", "viol_any", "solve_s", "assisted_rate", "unresolved_rate"]
TRI_METRICS = ["R_S_BRE", "gain_R_S_BRE", "R_M2", "gain_R_M2", "min_S_BRE", "mean_S_BRE", "gain_mean_S_BRE", "R_M1", "R_M3", "kendall_sub", "spearman_sub", "F", "de_orig_all", "tier1_share", "tier1_any", "viol_nat", "viol_any", "solve_s", "assisted_rate", "unresolved_rate"]
def scene_table(c, strat, sev=None, metrics=None, methods=ORDER + ["b3_single_draw", "x1_legacy"]):
    """per-scene means over cells -> DataFrame index (method, scene) columns metrics"""
    x = c[(c.stratum == strat) & c.method.isin(methods)]
    if sev is not None: x = x[np.isclose(x.sev, sev)]
    metrics = [m for m in (metrics or (PD_METRICS if strat == "PD" else TRI_METRICS)) if m in x]
    return x.groupby(["method", "scene"])[metrics].mean(), x.groupby(["method", "scene"]).size().rename("n_cells")
def summarise(c, fam, strat, sev=None):
    st, nc = scene_table(c, strat, sev); out = []
    for (m, metric), v in st.stack().groupby(level=[0, 2]):
        v = v.values; lo, hi = SL.boot_ci(v)
        out.append(dict(family=fam, stratum=strat, severity="all" if sev is None else sev, method=m, metric=metric, n_scenes=len(v), n_cells=int(nc.loc[m].sum()), mean=v.mean(), sd=v.std(ddof=1) if len(v) > 1 else np.nan, median=np.median(v), ci_lo=lo, ci_hi=hi))
    return out
CONTR = [("b1", "enhanced"), ("b1", "standard"), ("b1", "kuhn08"), ("b1", "mo10"), ("b1", "error_shift"), ("b1", "random"), ("b1", "identity"), ("b6", "enhanced"), ("b6", "standard"), ("b6", "kuhn08"), ("b6", "mo10"), ("b6", "error_shift"), ("b6", "random"), ("b6", "identity"), ("b6", "b1"), ("enhanced", "standard"), ("enhanced", "identity"), ("standard", "identity"), ("random", "identity")]
def contrasts(c, fam, strat, sev=None, metrics=None):
    st, _ = scene_table(c, strat, sev); out = []
    mets = metrics or (["R_HO", "mean_HO", "kendall_sub", "F", "de_orig_all", "tier1_any"] if strat == "PD" else ["R_S_BRE", "R_M2", "kendall_sub", "F", "de_orig_all", "tier1_any"])
    for metric in mets:
        if metric not in st: continue
        for a, b in CONTR:
            try: va, vb = st.loc[a][metric], st.loc[b][metric]
            except KeyError: continue
            sc = va.index.intersection(vb.index); r = SL.paired(va.loc[sc].values, vb.loc[sc].values); out.append(dict(family=fam, stratum=strat, severity="all" if sev is None else sev, metric=metric, a=a, b=b, **r))
    df = pd.DataFrame(out)
    if len(df):
        df["holm_p_within_metric"] = np.nan
        for metric, g in df.groupby("metric"): df.loc[g.index, "holm_p_within_metric"] = SL.holm(g.p.values)
        df["note"] = np.where(df.p_min > 0.05, "n too small: significance unattainable", np.where(df.holm_p_within_metric > 0.05, "not significant after Holm", "significant after Holm (exploratory unless the prespecified contrast)"))
    return df
def rcc(c, strat, metric, sev=None):
    st, _ = scene_table(c, strat, sev, [metric]); r = st.loc["random"][metric]; out = []
    for m in ORDER:
        if m not in st.index.get_level_values(0): continue
        v = st.loc[m][metric].reindex(r.index); num = (v - r).values; den = (1 - r).values; lo, hi = SL.boot_ci_pair(num, den)
        out.append(dict(stratum=strat, severity="all" if sev is None else sev, method=m, metric=metric, R_cc=num.mean() / den.mean(), ci_lo=lo, ci_hi=hi))
    return pd.DataFrame(out)
if __name__ == "__main__":
    cf = {f: cellframe(f) for f in ROWS}
    summ, con, rc, ncell = [], [], [], []
    for fam, c in cf.items():
        for strat in ("PD", "TRI"):
            for sev in (None, 0.4, 0.7, 1.0):
                if fam == "R" and sev == 0.7: continue
                if len(c[(c.stratum == strat)]) == 0: continue
                summ += summarise(c, fam, strat, sev); con.append(contrasts(c, fam, strat, sev))
            rc.append(rcc(c, strat, "R_HO" if strat == "PD" else "R_S_BRE").assign(family=fam))
            if strat == "TRI": rc.append(rcc(c, strat, "R_M2").assign(family=fam))
        ncell.append(c[c.method == "identity"].groupby(["family", "scene", "stratum", "kind", "sev"]).size().rename("n_cells").reset_index())
    S = pd.DataFrame(summ); S["source"] = "rendered-pixel object medians (rescored D27 loader), simulated observers"
    S.to_csv(D / "RESULTS_MASTER_P_R.csv", index=False); pd.concat(con).to_csv(D / "contrasts_scene_level.csv", index=False); pd.concat(rc).to_csv(D / "rcc.csv", index=False); pd.concat(ncell).to_csv(D / "cells_per_scene.csv", index=False)
    # pooled replication (EXPLORATORY): v3.3 + v3.2, shared sev 0.4/1.0, shared methods
    allc = pd.concat([cf["P"], cf["R"]]); allc = allc[np.isclose(allc.sev, 0.4) | np.isclose(allc.sev, 1.0)].assign(family="PR_pooled")
    pooled = pd.concat([contrasts(allc, "PR_pooled", s, None) for s in ("PD", "TRI")]); pooled.to_csv(D / "contrasts_pooled_exploratory.csv", index=False)
    print(S.shape, pooled.shape); print(S[(S.family == "P") & (S.stratum == "PD") & (S.severity == "all") & (S.metric.isin(["R_HO", "kendall_sub", "F", "de_orig_all"]))].pivot(index="method", columns="metric", values="mean").round(3))
