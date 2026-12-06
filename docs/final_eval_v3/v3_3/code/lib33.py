"""V3.3 analysis library (PREREG_V3_3). Scene-cluster bootstrap with NaN-aware means; same resample (seed 31337, 10000) for everything."""
import sys, glob, json, pathlib, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; D33 = HERE.parent
sys.path.insert(0, str(HERE.parents[1] / "v3_2" / "code")); import lib32 as L
from lib32 import hv, dominated, rcc, ci
KEY = ["scene", "cam", "kind", "sev"]; NB, SEED = 10000, 31337
RAND = L.RAND; PUBLISHED = ["Kuhn08", "M&O10", "Standard", "Enhanced"]
METHODS = {**L.METHODS, "B1_wrong": ["B1_wrong_observer"]}
LAMK = ["0", "0.25", "0.5", "1", "2", "4", "8", "16"]; LAMV = {"0": 0.0, "0.25": 6.53294, "0.5": 13.06588, "1": 26.13176, "2": 52.26353, "4": 104.52706, "8": 209.05412, "16": 418.10824}
SWEEP = {f"lam{k}": ["B1" if k == "1" else f"B1_lam{k}"] for k in LAMK}
SIMS = ["M1", "M2", "M3", "S_BRE", "S_VIE", "S_MAC"]
AMAP = {"M1": "B1", "M2": "B1_AM2", "M3": "B1_AM3", "S_BRE": "B1_AS_BRE", "S_VIE": "B1_AS_VIE", "S_MAC": "B1_AS_MAC"}
def load(tags, rowdir=None):
    r = []
    for t in tags:
        for f in sorted(glob.glob(str((rowdir or D33 / "data" / "rows") / f"{t}__*.json"))): r += json.load(open(f))
    d = pd.DataFrame(r)
    if "error" in d: d = d[d["error"].isna()]
    dis = d[d.cond == "_DISAGREE"].copy(); d = d[(d.cond != "_DISAGREE") & (d.n_pairs > 0)].copy()
    dis = dis.merge(d[KEY].drop_duplicates(), on=KEY)
    return d, dis
class Boot:
    """scene-cluster bootstrap; NaN-aware means"""
    def __init__(s, scenes, nb=NB, seed=SEED):
        s.g, s.u = pd.factorize(np.asarray(scenes)); s.k = len(s.u); s.idx = np.random.default_rng(seed).integers(0, s.k, (nb, s.k))
    def mean(s, v):
        v = np.asarray(v, float); w = ~np.isnan(v); sm = np.bincount(s.g, np.where(w, v, 0), s.k); c = np.bincount(s.g, w.astype(float), s.k)
        return sm[s.idx].sum(1) / np.maximum(c[s.idx].sum(1), 1e-12)
def regimes(kind_group):
    return ["in", "HO"] if kind_group == "PD" else ["in", "HO_BRE", "HO_M2"]
def sepcols(d, group, regime, m):
    """m in R/min/mean -> column per regime"""
    p = {"R": "R_", "min": "min_", "mean": "mean_"}[m]
    if regime == "in": return d[p + "M1"]
    if regime == "HO": return (d[p + "S_BRE"] + d[p + "S_VIE"]) / 2
    if regime == "HO_BRE": return d[p + "S_BRE"]
    return d[p + "M2"]
def prep(d, group, regime):
    kinds = ["protan", "deutan"] if group == "PD" else ["tritan"]; d = d[d.kind.isin(kinds)].copy()
    d["R"], d["mn"], d["me"] = [sepcols(d, group, regime, m) for m in ("R", "min", "mean")]
    sepc = d.R if regime in ("in", "HO") and group == "PD" or regime == "in" else np.minimum(d.R_S_BRE, d.R_M2)
    d["comp"] = ((sepc >= 0.5) & (d.tier1_changed == 0) & (d.viol_nat == 0) & (d.kendall_sub >= 0.5) & (d.F >= 0.95)).astype(float)
    d["kend"], d["ssim"], d["dE"], d["t1"] = d.kendall_sub, d.F, d.de_orig_all, d.tier1_changed
    return d
def table(d, conds_map, cols):
    """dict method -> DataFrame (cells x cols) aligned on the union of cells; NaN where a method has no row"""
    idx = d.groupby(KEY).size().index; out = {}
    for m, cs in conds_map.items():
        x = d[d.cond.isin(cs)].groupby(KEY)[list(cols)].mean(); out[m] = x.reindex(idx)
    return idx, out
