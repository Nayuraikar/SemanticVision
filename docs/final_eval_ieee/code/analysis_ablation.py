"""Ablation analysis: per-scene means, differences from the full system, exact sign-flip p, bootstrap CI, relative change. Writes data/ABLATION_RESULTS.csv (+ ablation_contrib.csv)."""
import sys, glob, json, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; D = HERE.parent / "data"; sys.path.insert(0, str(HERE))
import stats_lib as SL
def load(prefix):
    rows = []
    for f in sorted(glob.glob(str(D / f"ablation/{prefix}__*.json"))): rows += json.load(open(f))
    df = pd.DataFrame([r for r in rows if "error" not in r]); err = [r for r in rows if "error" in r]
    df["stratum"] = np.where(df.kind == "tritan", "TRI", "PD"); df = df[df.n_pairs > 0].copy()
    df["R_HO"] = df[["R_S_BRE", "R_S_VIE"]].mean(axis=1, skipna=False) if "R_S_VIE" in df else np.nan
    df["tier1_any"] = (df.tier1_changed > 0).astype(float); df["viol_any"] = ((df.viol_nat + df.viol_cap + df.viol_nan) > 0).astype(float)
    return df, err
METR = {"PD": ["R_HO", "R_M1", "mean_HO", "kendall_sub", "F", "de_orig_all", "tier1_any", "viol_any", "solve_s"], "TRI": ["R_S_BRE", "R_M2", "R_M1", "kendall_sub", "F", "de_orig_all", "tier1_any", "viol_any", "solve_s"]}
out, ctr = [], []
for prefix, ref, fam in (("b1abl", "full", "B1 real-implementation ablation"), ("portabl", "A0_port_full", "Enhanced port ablation (eval-side re-implementation)")):
    if not glob.glob(str(D / f"ablation/{prefix}__*.json")): continue
    df, err = load(prefix)
    if err: print(prefix, "errors:", len(err), err[:2])
    df["mean_HO"] = df[["mean_S_BRE", "mean_S_VIE"]].mean(axis=1, skipna=False) if "mean_S_VIE" in df else np.nan
    df = df.rename(columns={"dt": "solve_s"}) if "dt" in df else df
    for strat in ("PD", "TRI"):
        for sev in ("all", 0.4, 1.0):
            x = df[df.stratum == strat]; x = x if sev == "all" else x[np.isclose(x.sev, sev)]
            if not len(x): continue
            mets = [m for m in METR[strat] if m in x]; st = x.groupby(["cond", "scene"])[mets].mean(); nc = x.groupby("cond").size()
            for metric in mets:
                if ref not in st.index.get_level_values(0): continue
                full = st.loc[ref][metric]; rows = []
                for cond in st.index.get_level_values(0).unique():
                    v = st.loc[cond][metric].reindex(full.index); lo, hi = SL.boot_ci(v.values)
                    r = SL.paired(v.values, full.values) if cond != ref else dict(n=len(v), diff=0.0, ci_lo=0.0, ci_hi=0.0, p=np.nan, p_min=np.nan, dz=np.nan, k_pos=0, k_neg=0)
                    rows.append(dict(family=fam, stratum=strat, severity=sev, metric=metric, variant=cond, ref=ref, n_scenes=int(v.notna().sum()), n_cells=int(nc[cond]), mean=v.mean(), sd=v.std(ddof=1), median=v.median(), ci_lo=lo, ci_hi=hi,
                                     diff_vs_full=r["diff"], diff_ci_lo=r["ci_lo"], diff_ci_hi=r["ci_hi"], rel_change_pct=100 * r["diff"] / full.mean() if abs(full.mean()) > 1e-9 else np.nan, p_exact=r["p"], p_min=r["p_min"], dz=r["dz"], k_scenes_higher=r["k_pos"], k_scenes_lower=r["k_neg"]))
                g = pd.DataFrame(rows); g["holm_p"] = SL.holm(g.p_exact.values); out.append(g)
A = pd.concat(out); A["note"] = np.where(A.variant == A.ref, "reference", np.where(A.holm_p <= 0.05, "difference survives Holm (exploratory)", np.where(A.p_exact <= 0.05, "raw p<=0.05 only; not after Holm", "no evidence of difference at n=6 (power-limited)")))
A.to_csv(D / "ABLATION_RESULTS.csv", index=False); print(A.shape)
sub = A[(A.stratum == "PD") & (A.severity == "all") & (A.metric.isin(["R_HO", "kendall_sub", "F", "tier1_any"]))].pivot_table(index=["family", "variant"], columns="metric", values="diff_vs_full"); print(sub.round(3).to_string())
