"""Phase 7 statistics (pre-reg section 9). Scene-clustered bootstrap (10,000, seed 20261203), paired Wilcoxon + Holm, Friedman + Nemenyi (scipy studentized range), rank-biserial r and Cohen's d with CIs,
mixed model (statsmodels, scene random intercept), power / MDE, win/tie/loss per scene, Pareto hypervolume + dominance, metric agreement. Inputs are cell-level DataFrames (one row per cell x condition)."""
import numpy as np, pandas as pd, scipy.stats as ss
SEED, NB = 20261203, 10000
def paired(df, a, b, metric, key=("scene", "cam", "kind", "sev")):
    """aligned per-cell values of metric for conditions a and b (rows where both exist and are finite)"""
    x = df[df.cond == a].set_index(list(key))[metric]; y = df[df.cond == b].set_index(list(key))[metric]
    j = pd.concat([x.rename("a"), y.rename("b")], axis=1, join="inner").dropna(); j["scene"] = j.index.get_level_values("scene").values; j = j.reset_index(drop=True); j["d"] = j.a - j.b; return j
def boot_ci(j, col="d", nb=NB, seed=SEED, stat=np.mean):
    """scene-clustered bootstrap of the cell-weighted mean of col; returns (mean, lo, hi, n_scenes)"""
    g = j.groupby("scene")[col].agg(["sum", "count"]); S = len(g)
    if S == 0: return (np.nan, np.nan, np.nan, 0)
    rng = np.random.default_rng(seed); idx = rng.integers(0, S, (nb, S)); s = g["sum"].values[idx].sum(1); c = g["count"].values[idx].sum(1); m = s / np.maximum(c, 1)
    return (float(j[col].mean()), float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5)), S)
def wilcoxon(j):
    d = j.d.values; d = d[np.abs(d) > 1e-12]
    if len(d) < 1: return 1.0, 0.0
    if len(d) < 2: return 1.0, float(np.sign(d.sum()))
    try: p = float(ss.wilcoxon(d).pvalue)
    except ValueError: p = 1.0
    rk = ss.rankdata(np.abs(d)); r = float((rk[d > 0].sum() - rk[d < 0].sum()) / rk.sum()); return p, r     # rank-biserial r
def cohen_d(j):
    d = j.d.values; sd = d.std(ddof=1) if len(d) > 1 else np.nan; return float(d.mean() / sd) if sd and sd > 0 else (0.0 if len(d) and np.allclose(d, 0) else np.nan)
def d_ci(j, nb=2000, seed=SEED):
    """scene-clustered bootstrap CI of Cohen's d and rank-biserial r"""
    scenes = j.scene.unique(); rng = np.random.default_rng(seed); ds, rs = [], []
    by = {s: j[j.scene == s] for s in scenes}
    for _ in range(nb):
        pick = rng.choice(scenes, len(scenes)); jj = pd.concat([by[s] for s in pick]); ds.append(cohen_d(jj)); rs.append(wilcoxon(jj)[1])
    f = lambda v: (float(np.nanpercentile(v, 2.5)), float(np.nanpercentile(v, 97.5))); return f(ds), f(rs)
def holm(ps):
    ps = np.asarray(ps, float); o = np.argsort(ps); m = len(ps); adj = np.empty(m); run = 0.0
    for r, i in enumerate(o): run = max(run, (m - r) * ps[i]); adj[i] = min(1.0, run)
    return adj
def compare(df, pairs, metric, label="", with_ci_d=False):
    """pairs: list of (a, b). Returns DataFrame with mean diff, bootstrap CI, Wilcoxon p, Holm-adjusted p (over this list), r, d, win/tie/loss per scene"""
    rows = []
    for a, b in pairs:
        j = paired(df, a, b, metric)
        if len(j) == 0: rows.append(dict(a=a, b=b, metric=metric, n=0)); continue
        m, lo, hi, S = boot_ci(j); p, r = wilcoxon(j); sc = j.groupby("scene").d.mean()
        row = dict(a=a, b=b, metric=metric, n=len(j), n_scenes=S, diff=m, ci_lo=lo, ci_hi=hi, p=p, r_rb=r, d=cohen_d(j), win=int((sc > 0.01).sum()), tie=int((sc.abs() <= 0.01).sum()), loss=int((sc < -0.01).sum()), indicative_only=S < 5)
        if with_ci_d: (row["d_lo"], row["d_hi"]), (row["r_lo"], row["r_hi"]) = d_ci(j)
        rows.append(row)
    o = pd.DataFrame(rows)
    if "p" in o: o["p_holm"] = np.nan; ok = o.p.notna(); o.loc[ok, "p_holm"] = holm(o.p[ok].values)
    o["family"] = label; return o
def friedman_nemenyi(M):
    """M: DataFrame scenes x conditions (per-scene means, complete rows). returns (friedman stat, p, mean ranks Series, nemenyi p matrix DataFrame)"""
    M = M.dropna(); N, k = M.shape
    if N < 3 or k < 3: return np.nan, np.nan, None, None
    st, p = ss.friedmanchisquare(*[M[c].values for c in M]); ranks = M.rank(axis=1, ascending=False).mean(); se = np.sqrt(k * (k + 1) / (6 * N))
    P = pd.DataFrame(index=M.columns, columns=M.columns, dtype=float)
    for a in M.columns:
        for b in M.columns: P.loc[a, b] = 1.0 if a == b else float(ss.studentized_range.sf(abs(ranks[a] - ranks[b]) / se * np.sqrt(2), k, np.inf))
    return float(st), float(p), ranks, P
def mixed(df, metric, ref="C0"):
    """scene random intercept: metric ~ C(cond); returns fixed-effect table"""
    import statsmodels.formula.api as smf
    d = df[["scene", "cond", metric]].dropna(); d = d.rename(columns={metric: "y"})
    if d.scene.nunique() < 3: return None
    m = smf.mixedlm(f"y ~ C(cond, Treatment(reference='{ref}'))", d, groups=d["scene"]).fit(reml=True, method="lbfgs"); return pd.DataFrame(dict(coef=m.params, se=m.bse, p=m.pvalues))
def mde(j, power=0.8, alpha=0.05):
    """minimum detectable effect for a paired scene-level difference given the observed scene count and SD (normal approximation)"""
    sc = j.groupby("scene").d.mean(); n = len(sc)
    return float((ss.norm.ppf(1 - alpha / 2) + ss.norm.ppf(power)) * sc.std(ddof=1) / np.sqrt(n)) if n > 2 else np.nan
def hypervolume(points, ref):
    """exact dominated hypervolume (maximisation) of points (m,3) w.r.t. ref (3,), slicing along the first objective"""
    P = np.array([p for p in points if (p > ref).all()]); 
    if not len(P): return 0.0
    P = P[np.argsort(-P[:, 0])]; hv = 0.0
    for i in range(len(P)):
        x0 = P[i, 0]; x1 = P[i + 1, 0] if i + 1 < len(P) else ref[0]; S = P[: i + 1, 1:]; hv += (x0 - x1) * _hv2(S, ref[1:])
    return float(hv)
def _hv2(S, ref):
    S = S[np.argsort(-S[:, 0])]; hv, ymax = 0.0, ref[1]
    for x, y in S:
        if y > ymax: hv += (x - ref[0]) * (y - ymax); ymax = y
    return hv
def dominance(M):
    """M: conditions x objectives (higher better). returns Series: number of other conditions each condition dominates; and dominated-by count"""
    names = M.index; dom = {a: sum((M.loc[a] >= M.loc[b]).all() and (M.loc[a] > M.loc[b]).any() for b in names if b != a) for a in names}
    by = {a: sum((M.loc[b] >= M.loc[a]).all() and (M.loc[b] > M.loc[a]).any() for b in names if b != a) for a in names}; return pd.DataFrame(dict(dominates=dom, dominated_by=by))
def metric_agreement(M):
    """M: conditions x metrics (condition means). Spearman correlation matrix across metrics of the condition rankings"""
    return M.corr(method="spearman")
