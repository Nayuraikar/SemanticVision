"""V4 analysis library (PREREG_V4). Composite pass per cell, worst-case across held-out simulators."""
import sys, glob, json, pathlib, warnings, numpy as np, pandas as pd
warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent; D4 = HERE.parent; ROOT = HERE.parents[2]
KEY = ["scene", "cam", "kind", "sev"]
RAND = [f"C6s{31001 + i}" for i in range(3)]   # V4: 3 seeds
METHODS = {"identity": ["C0"], "random": RAND, "hue_rot": ["X1"], "Kuhn08": ["KUHN08"], "M&O10": ["MO10"], "err_shift": ["DALT_ER"], "Enhanced": ["C3"], "Standard": ["C2"],
           "B1": ["B1"], "B3": ["B3"], "B6": ["B6"], "B1_wrong": ["B1_wrong_observer"]}
def load_rows(tags_dirs):
    r = []
    for tag, rd in tags_dirs:
        for f in sorted(glob.glob(str(pathlib.Path(rd) / f"{tag}__*.json"))): r += json.load(open(f))
    d = pd.DataFrame(r)
    if "error" in d: d = d[d["error"].isna()]
    d = d[d.cond != "_DISAGREE"]
    return d
V32 = ROOT / "docs/final_eval_v3/v3_2/data/rows"; V33 = ROOT / "docs/final_eval_v3/v3_3/data/rows"
# held-out simulators per kind group
HO = {"PD": ["S_BRE", "S_VIE"], "TRI": ["S_BRE", "M2"]}
def group(kind): return "TRI" if kind == "tritan" else "PD"
def per_sim_threshold(d, sims, theta):
    """for each cell (KEY) and simulator: Rrand (mean of 10 seeds) -> required R = Rrand + theta*(1-Rrand)"""
    rr = d[d.cond.isin(RAND)].groupby(KEY)[[f"R_{s}" for s in sims]].mean()
    return rr
def cell_table(d, theta, kth, sth, sims_by_group=HO, n_pairs_min=1):
    """returns long DataFrame: KEY + method + sim-level pass columns. Rows per method/cond (random: per seed)."""
    out = []
    for g, sims in sims_by_group.items():
        dd = d[d.kind.map(group) == g].copy()
        if not len(dd): continue
        rr = per_sim_threshold(dd, sims, theta); dd = dd.join(rr.add_prefix("Rr_"), on=KEY)
        for s in sims:
            req = dd[f"Rr_R_{s}"] + theta * (1 - dd[f"Rr_R_{s}"]); dd[f"sep_{s}"] = (dd[f"R_{s}"] >= req - 1e-12).astype(float)
            dd[f"rcc_{s}"] = (dd[f"R_{s}"] - dd[f"Rr_R_{s}"]) / (1 - dd[f"Rr_R_{s}"]).where(dd[f"Rr_R_{s}"] < 1)
        other = ((dd.tier1_changed == 0) & (dd.viol_nat == 0) & (dd.kendall_sub >= kth) & (dd.F >= sth)).astype(float)
        for s in sims: dd[f"pass_{s}"] = dd[f"sep_{s}"] * other
        dd["pass_worst"] = dd[[f"pass_{s}" for s in sims]].min(axis=1)
        dd["rcc_mean"] = dd[[f"rcc_{s}" for s in sims]].mean(axis=1)
        dd["pass_ens"] = ((dd[[f"R_{s}" for s in sims]].mean(axis=1) >= dd[[f"Rr_R_{s}" for s in sims]].mean(axis=1) + theta * (1 - dd[[f"Rr_R_{s}" for s in sims]].mean(axis=1))) * other).astype(float)
        dd["grp"] = g; out.append(dd)
    return pd.concat(out)
def method_cells(t, col="pass_worst"):
    """cell x method table of `col`; random averaged over seeds"""
    m = {k: t[t.cond.isin(v)].groupby(KEY + ["grp"])[col].mean() for k, v in METHODS.items()}
    return pd.DataFrame(m)
