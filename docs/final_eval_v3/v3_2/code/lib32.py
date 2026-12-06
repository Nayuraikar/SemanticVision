"""V3.2 analysis library (PREREG_V3_2): cell tables, R_HO, R_cc, composite, scene-cluster bootstrap (same resample for all quantities), Pareto, mixed models."""
import sys, glob, json, pathlib, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; D32 = HERE.parent; sys.path.insert(0, str(HERE.parents[1] / "code")); import stats_v3 as ST
KEY = ["scene", "cam", "kind", "sev"]; NB, SEED = 10000, 31337
RAND = [f"C6s{31001 + i}" for i in range(10)]
METHODS = {"identity": ["C0"], "random": RAND, "hue_rot": ["X1"], "Kuhn08": ["KUHN08"], "M&O10": ["MO10"], "err_shift": ["DALT_ER"], "Enhanced": ["C3"], "Standard": ["C2"], "B1": ["B1"], "B3": ["B3"], "B6": ["B6"]}
def load(tags):
    r = []
    for t in tags:
        for f in sorted(glob.glob(str(D32 / "data" / "rows" / f"{t}__*.json"))): r += json.load(open(f))
    d = pd.DataFrame(r)
    if "error" in d: d = d[d["error"].isna()]
    return d[d.n_pairs > 0].copy()
STRATA = {"PD": (["protan", "deutan"], lambda d: (d.R_S_BRE + d.R_S_VIE) / 2), "TRI_S_BRE": (["tritan"], lambda d: d.R_S_BRE), "TRI_M2": (["tritan"], lambda d: d.R_M2)}
def prep(d, stratum, sepfun=None):
    kinds, f = STRATA[stratum]; d = d[d.kind.isin(kinds)].copy(); d["sep"] = (sepfun or f)(d)
    sepmin = (d.R_S_BRE + d.R_S_VIE) / 2 if stratum == "PD" else np.minimum(d.R_S_BRE, d.R_M2)
    d["comp"] = ((sepmin >= 0.5) & (d.tier1_changed == 0) & (d.viol_nat == 0) & (d.kendall_sub >= 0.5) & (d.F >= 0.95)).astype(float)
    d["kend"] = d.kendall_sub; d["ssim"] = d.F; d["dE"] = d.de_orig_all; d["t1"] = d.tier1_changed
    return d
def cellvals(d, conds, cols=("sep", "kend", "ssim", "dE", "t1", "comp")):
    x = d[d.cond.isin(conds)].groupby(KEY)[list(cols)].mean(); return x
class Boot:
    def __init__(s, scenes, nb=NB, seed=SEED):
        s.g, s.u = pd.factorize(np.asarray(scenes)); s.k = len(s.u); s.idx = np.random.default_rng(seed).integers(0, s.k, (nb, s.k)); s.c = np.bincount(s.g, None, s.k).astype(float)
    def mean(s, v): sm = np.bincount(s.g, np.asarray(v, float), s.k); return sm[s.idx].sum(1) / s.c[s.idx].sum(1)
def ci(a): return float(np.percentile(a, 2.5)), float(np.percentile(a, 97.5))
def rcc(m, r): return (m - r) / (1.0 - r)
def hv(P, ref):
    """2-D hypervolume (maximise both) of points P (n,2) w.r.t. ref"""
    P = P[(P[:, 0] > ref[0]) & (P[:, 1] > ref[1])]
    if not len(P): return 0.0
    P = P[np.argsort(-P[:, 0])]; area, ymax = 0.0, ref[1]
    for x, y in P:
        if y > ymax: area += (x - ref[0]) * (y - ymax); ymax = y
    return float(area)
def dominated(X, Y):
    """X, Y (..., n) per method; returns bool (..., n): dominated by some other method"""
    ge = (X[..., None, :] >= X[..., :, None]) & (Y[..., None, :] >= Y[..., :, None]); gt = (X[..., None, :] > X[..., :, None]) | (Y[..., None, :] > Y[..., :, None])
    return (ge & gt).any(-1)
def loso(dv, groups):
    out = []
    for s in pd.unique(groups):
        m = np.asarray(groups) != s
        if len(set(np.asarray(groups)[m])) < 2: continue
        lo, hi = ST.cluster_ci(dv[m], np.asarray(groups)[m]); out.append(dict(dropped=s, diff=float(dv[m].mean()), lo=lo, hi=hi))
    o = pd.DataFrame(out); sign = np.sign(dv.mean()); surv = bool(len(o) and ((np.sign(o["diff"]) == sign) & ((o.lo > 0) | (o.hi < 0))).all()); return o, surv
def mixed(dv, groups):
    import statsmodels.formula.api as smf, statsmodels.api as sm
    df = pd.DataFrame(dict(d=np.asarray(dv, float), g=np.asarray(groups))); r = {}
    try:
        m = smf.mixedlm("d ~ 1", df, groups=df.g).fit(reml=True); r.update(mm_est=float(m.params["Intercept"]), mm_lo=float(m.conf_int().loc["Intercept", 0]), mm_hi=float(m.conf_int().loc["Intercept", 1]), mm_p=float(m.pvalues["Intercept"]), mm_scene_var=float(m.cov_re.iloc[0, 0]))
    except Exception as e: r.update(mm_est=np.nan, mm_lo=np.nan, mm_hi=np.nan, mm_p=np.nan, mm_err=repr(e)[:80])
    try:
        o = smf.ols("d ~ 1", df).fit(cov_type="cluster", cov_kwds={"groups": pd.factorize(df.g)[0], "use_correction": True}, use_t=True); c = o.conf_int().loc["Intercept"]
        r.update(cr_est=float(o.params["Intercept"]), cr_lo=float(c[0]), cr_hi=float(c[1]), cr_p=float(o.pvalues["Intercept"]))
    except Exception as e: r.update(cr_est=np.nan, cr_lo=np.nan, cr_hi=np.nan, cr_p=np.nan, cr_err=repr(e)[:80])
    return r
