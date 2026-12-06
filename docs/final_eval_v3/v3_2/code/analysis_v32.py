"""V3.2 analyses R1 (metric validity), R2 (Pareto, matched preservation), R3 (cross-simulator), R4 (mixed models, LOSO), R6 (ablation). usage: analysis_v32.py LABEL tag[,tag] -> data/LABEL/*.csv, tables/, figures/"""
import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib32 import *
label, tags = sys.argv[1], sys.argv[2].split(","); STATUS = {"conf32": "CONFIRMATORY-V3.2", "expl": "EXPLORATORY-V3.2", "pool": "EXPLORATORY-V3.2"}[label]
OUTD = D32 / "data" / label; OUTD.mkdir(exist_ok=True); (D32 / "tables").mkdir(exist_ok=True); (D32 / "figures").mkdir(exist_ok=True)
raw = load(tags); pd.set_option("display.width", 250); print(STATUS, "cells (rows with pairs):", raw.groupby(["scene"]).size().to_dict())
def tables(stratum, sepfun=None):
    d = prep(raw, stratum, sepfun); W = {m: cellvals(d, c) for m, c in METHODS.items() if not (m == "err_shift" and stratum != "PD")}
    extra = {k: cellvals(d, [k]) for k in ("B1_wrong_observer", "RS_tm", "B1_no_cboost", "B1_no_displacement_cost", "B1_single_pass", "B1_coarse_grid", "B1_sim_S_BRE", "B1_sim_S_VIE", "B1_sim_S_MAC", "KUHN08_a0.25", "KUHN08_a0.5", "KUHN08_a0.75", "KUHN08_tau0", "KUHN08_tau30", "KUHN08_tau60", "MO10_a0.25", "MO10_a0.5", "MO10_a0.75") if k in set(d.cond)}
    idx = None
    for t in {**W, **extra}.values(): idx = t.index if idx is None else idx.intersection(t.index)
    for t in {**W, **extra}.values():                                   # listwise exclusion of cells with a non-finite primary value (PREREG 10.3; e.g. Kendall undefined)
        idx = idx[t.loc[idx, ["sep", "kend", "ssim", "dE"]].notna().all(1).values]
    return d, {k: v.loc[idx] for k, v in W.items()}, {k: v.loc[idx] for k, v in extra.items()}, idx
res = {}
for stratum in STRATA:
    d, W, Xt, idx = tables(stratum)
    if len(idx) == 0: print(stratum, "no complete cells"); continue
    B = Boot(idx.get_level_values("scene")); n = len(idx); rnd = W["random"]["sep"].values; mr = B.mean(rnd); mr0 = rnd.mean(); print(f"\n=== {stratum}: complete cells {n}, scenes {B.k}")
    # ---------- R1 table
    rows = []
    for m, t in {**W, **Xt}.items():
        ms = B.mean(t["sep"].values); cc = rcc(ms, mr); dd = ms - mr; comp = B.mean(t["comp"].values)
        rows.append(dict(method=m, n=n, R=t["sep"].mean(), R_rand=mr0, Rcc=rcc(t["sep"].mean(), mr0), Rcc_lo=ci(cc)[0], Rcc_hi=ci(cc)[1], R_minus_rand=t["sep"].mean() - mr0, d_lo=ci(dd)[0], d_hi=ci(dd)[1], composite=t["comp"].mean(), comp_lo=ci(comp)[0], comp_hi=ci(comp)[1],
                         kendall=t["kend"].mean(), ssim=t["ssim"].mean(), dE_orig=t["dE"].mean(), tier1=t["t1"].mean()))
    r1 = pd.DataFrame(rows); r1["label"] = STATUS; r1["stratum"] = stratum; r1.to_csv(OUTD / f"R1_{stratum}.csv", index=False); print(r1.round(3).to_string(index=False))
    # ---------- V2 controls
    def dif(a, b, col="sep"): v = (a[col] - b[col]).values; m = B.mean(v); return v.mean(), *ci(m)
    def dcc(a, b): m = rcc(B.mean(a["sep"].values), mr) - rcc(B.mean(b["sep"].values), mr); return rcc(a["sep"].mean(), mr0) - rcc(b["sep"].mean(), mr0), *ci(m)
    v2 = []
    cc0 = rcc(B.mean(W["identity"]["sep"].values), mr); v2.append(dict(check="V2a identity R_cc<0", est=rcc(W["identity"]["sep"].mean(), mr0), lo=ci(cc0)[0], hi=ci(cc0)[1], passed=bool(ci(cc0)[1] < 0)))
    cb = rcc(B.mean(W["B1"]["sep"].values), mr); v2.append(dict(check="V2b B1 R_cc>0", est=rcc(W["B1"]["sep"].mean(), mr0), lo=ci(cb)[0], hi=ci(cb)[1], passed=bool(ci(cb)[0] > 0)))
    if "B1_wrong_observer" in Xt: e, lo, hi = dif(W["B1"], Xt["B1_wrong_observer"]); v2.append(dict(check="V2c B1 > wrong observer (R)", est=e, lo=lo, hi=hi, passed=bool(lo > 0)))
    e, lo, hi = dif(W["B1"], W["random"], "comp"); rc = W["random"]["comp"].mean(); v2.append(dict(check="V2d composite B1-random>0 and random<=0.05", est=e, lo=lo, hi=hi, passed=bool(lo > 0 and rc <= 0.05), random_comp=rc))
    e, lo, hi = dcc(W["B1"], W["Enhanced"]); v2.append(dict(check="V2e R_cc B1 > Enhanced", est=e, lo=lo, hi=hi, passed=bool(lo > 0)))
    v2 = pd.DataFrame(v2); v2["label"] = STATUS; v2["stratum"] = stratum; v2.to_csv(OUTD / f"R1_V2_{stratum}.csv", index=False); print(v2.round(3).to_string(index=False)); print("METRIC SET PASSES V2:", bool(v2.passed.all()))
    # ---------- R2 Pareto
    ms = list(W); axes = {"kendall": ("kend", 1), "ssim": ("ssim", 1), "negdE": ("dE", -1)}; Y = np.stack([rcc(B.mean(W[m]["sep"].values), mr) for m in ms], 1); Yp = np.array([rcc(W[m]["sep"].mean(), mr0) for m in ms]); par = []
    for an, (c, sg) in axes.items():
        Xb = np.stack([sg * B.mean(W[m][c].values) for m in ms], 1); Xp = np.array([sg * W[m][c].mean() for m in ms]); dp = dominated(Xp[None], Yp[None])[0]; db = dominated(Xb, Y)
        ref = (Xp.min(), Yp.min()); hvp = hv(np.stack([Xp, Yp], 1)[~dp], ref); hvb = np.array([hv(np.stack([Xb[i], Y[i]], 1)[~db[i]], ref) for i in range(0, len(Xb), 5)])
        for i, m in enumerate(ms):
            xl, xh = ci(Xb[:, i]); yl, yh = ci(Y[:, i]); ndom = int(((Xp >= Xp[i]) & (Yp >= Yp[i]) & ((Xp > Xp[i]) | (Yp > Yp[i]))).sum()); pdm = float(db[:, i].mean())
            par.append(dict(axis=an, method=m, x=Xp[i], x_lo=xl, x_hi=xh, y_Rcc=Yp[i], y_lo=yl, y_hi=yh, on_front=not dp[i], n_dominating=ndom, P_dominated=pdm, robustly_dominated=pdm >= .95, robustly_nondominated=pdm <= .05, front_hv=hvp, front_hv_lo=ci(hvb)[0], front_hv_hi=ci(hvb)[1]))
    par = pd.DataFrame(par); par["label"] = STATUS; par["stratum"] = stratum; par.to_csv(OUTD / f"R2_pareto_{stratum}.csv", index=False)
    print(par[par.axis == "kendall"][["method", "x", "y_Rcc", "on_front", "n_dominating", "P_dominated"]].round(3).to_string(index=False)); print(par.groupby("axis").apply(lambda g: list(g[g.on_front].method)).to_string())
    # matched preservation (PD stratum and tritan strata alike)
    sweeps = {"Kuhn08_alpha": [("identity", 0.0), ("KUHN08_a0.25", .25), ("KUHN08_a0.5", .5), ("KUHN08_a0.75", .75), ("KUHN08", 1.0)], "Kuhn08_tau": [("KUHN08_tau0", 0), ("KUHN08", 15), ("KUHN08_tau30", 30), ("KUHN08_tau60", 60)], "M&O10_alpha": [("identity", 0.0), ("MO10_a0.25", .25), ("MO10_a0.5", .5), ("MO10_a0.75", .75), ("MO10", 1.0)]}
    cache = {}
    def tab(cond):
        if cond not in cache: cache[cond] = W["identity"] if cond == "identity" else (W["Kuhn08"] if cond == "KUHN08" else (W["M&O10"] if cond == "MO10" else Xt[cond]))
        return cache[cond]
    mt = []
    for sw, lst in sweeps.items():
        if stratum != "PD" and sw.startswith("M&O") is False and False: pass
        try: T = [tab(c) for c, _ in lst]
        except Exception: continue
        if any(t.isna().any().any() for t in T): continue
        for an, (c, sg) in {"kendall": ("kend", 1), "dE_orig": ("dE", -1)}.items():
            cx = np.stack([sg * B.mean(t[c].values) for t in T], 1); cy = np.stack([rcc(B.mean(t["sep"].values), mr) for t in T], 1); bx = sg * B.mean(W["B1"][c].values); by = rcc(B.mean(W["B1"]["sep"].values), mr)
            def interp(bi, xs, ys, x0): o = np.argsort(xs); return np.interp(x0, xs[o], ys[o], left=np.nan, right=np.nan)
            ip = np.array([interp(i, cx[i], cy[i], bx[i]) for i in range(len(bx))]); pt = interp(0, np.array([sg * t[c].mean() for t in T]), np.array([rcc(t["sep"].mean(), mr0) for t in T]), sg * W["B1"][c].mean())
            dd = by - ip; ok = ~np.isnan(dd); okp = ok.mean()
            mt.append(dict(sweep=sw, axis=an, B1_x=sg * W["B1"][c].mean(), B1_Rcc=rcc(W["B1"]["sep"].mean(), mr0), curve_Rcc_at_B1x=pt, diff=(rcc(W["B1"]["sep"].mean(), mr0) - pt) if not np.isnan(pt) else np.nan, lo=ci(dd[ok])[0] if ok.sum() > 100 else np.nan, hi=ci(dd[ok])[1] if ok.sum() > 100 else np.nan, share_replicates_in_range=okp,
                           supported=bool(ok.sum() > 100 and okp >= .95 and ci(dd[ok])[0] > 0)))
    mt = pd.DataFrame(mt); mt["label"] = STATUS; mt["stratum"] = stratum; mt.to_csv(OUTD / f"R2_matched_{stratum}.csv", index=False); print("matched:\n", mt.round(3).to_string(index=False))
    # ---------- R4 contrasts
    con = []; fam = [("Enhanced", "B1-Enhanced"), ("Standard", "B1-Standard"), ("Kuhn08", "B1-Kuhn08"), ("M&O10", "B1-M&O10"), ("err_shift", "B1-err_shift"), ("random", "B1-random"), ("hue_rot", "B1-hue_rot")]
    grp = np.asarray(idx.get_level_values("scene"))
    for col in ("sep", "kend", "ssim", "comp"):
        rr = []
        for m, nm in fam:
            if m not in W: continue
            dv = (W["B1"][col] - W[m][col]).values; r = dict(contrast=nm, metric=col, n=len(dv), n_scenes=len(set(grp)), diff=dv.mean(), **mixed(dv, grp)); lo, hi = ST.cluster_ci(dv, grp); r.update(boot_lo=lo, boot_hi=hi)
            lo_, sv = loso(dv, grp); r["loso_survives"] = sv; r["loso_min_lo"] = lo_.lo.min() if len(lo_) else np.nan; r["loso_max_hi"] = lo_.hi.max() if len(lo_) else np.nan
            sc = pd.Series(dv).groupby(grp).mean(); r["scene_effects"] = ";".join(f"{k}:{v:.3f}" for k, v in sc.items()); r["scenes_same_sign"] = int((np.sign(sc) == np.sign(dv.mean())).sum()); rr.append(r)
        t = pd.DataFrame(rr); t["mm_p_holm"] = ST.holm(t.mm_p.fillna(1).values); t["supported"] = (t.mm_lo > 0) & (t.cr_lo > 0) & (t.mm_p_holm < .05) & t.loso_survives | (t.mm_hi < 0) & (t.cr_hi < 0) & (t.mm_p_holm < .05) & t.loso_survives; con.append(t)
    con = pd.concat(con); con["label"] = STATUS; con["stratum"] = stratum; con.to_csv(OUTD / f"R4_contrasts_{stratum}.csv", index=False); print(con[["contrast", "metric", "diff", "mm_lo", "mm_hi", "cr_lo", "cr_hi", "mm_p_holm", "loso_survives", "scenes_same_sign", "supported"]].round(3).to_string(index=False))
    # ---------- R6
    ab = []
    for m in ("B1", "B1_no_cboost", "B1_no_displacement_cost", "B1_single_pass", "B1_coarse_grid", "RS_tm", "B3", "B6"):
        t = W[m] if m in W else Xt.get(m)
        if t is None: continue
        r = dict(arm=m, Rcc=rcc(t["sep"].mean(), mr0), kendall=t["kend"].mean(), ssim=t["ssim"].mean(), tier1=t["t1"].mean(), composite=t["comp"].mean())
        for col, nm in (("sep", "Rcc"), ("kend", "kendall"), ("ssim", "ssim"), ("comp", "composite")):
            if m == "B1": continue
            dv = (W["B1"][col] - t[col]).values; bm = B.mean(dv) if col != "sep" else rcc(B.mean(W["B1"]["sep"].values), mr) - rcc(B.mean(t["sep"].values), mr)
            r[f"B1_minus_{nm}"] = (dv.mean() if col != "sep" else rcc(W["B1"]["sep"].mean(), mr0) - rcc(t["sep"].mean(), mr0)); r[f"{nm}_lo"], r[f"{nm}_hi"] = ci(bm)
        ab.append(r)
    ab = pd.DataFrame(ab); ab["label"] = STATUS; ab["stratum"] = stratum; ab.to_csv(OUTD / f"R6_ablation_{stratum}.csv", index=False); print(ab.round(3).to_string(index=False))
    if "RS_tm" in Xt:
        a = ab[ab.arm == "RS_tm"].iloc[0]; print("B1 search beats time-matched random search on R_cc:", bool(a.Rcc_lo > 0), "| composite B1-RS >= 0 (CI lo):", a.composite_lo)
    res[stratum] = dict(r1=r1, par=par, mt=mt, con=con, ab=ab, v2=v2)
# ---------- R3 cross-simulator matrix
SIMCOL = {"M1": "R_M1", "M2": "R_M2", "M3": "R_M3", "S_BRE": "R_S_BRE", "S_VIE": "R_S_VIE", "S_MAC": "R_S_MAC"}; OPT = {"M1": "B1", "S_BRE": "B1_sim_S_BRE", "S_VIE": "B1_sim_S_VIE", "S_MAC": "B1_sim_S_MAC"}; DIAG = {("M1", "M1"), ("M1", "S_MAC"), ("S_MAC", "S_MAC"), ("S_MAC", "M1"), ("S_BRE", "S_BRE"), ("S_VIE", "S_VIE")}
mx = []
for kinds, nm in ((["protan", "deutan"], "PD"), (["tritan"], "TRI")):
    d = raw[raw.kind.isin(kinds)]
    for a, ca in OPT.items():
        for b, cb_ in SIMCOL.items():
            if nm == "TRI" and "S_VIE" in (a, b): continue
            dd = d.copy(); dd["sep"] = dd[cb_]; A = cellvals(dd, [ca], ("sep",)); Rr = cellvals(dd, RAND, ("sep",)); i2 = A.index.intersection(Rr.index); A, Rr = A.loc[i2], Rr.loc[i2]; B = Boot(i2.get_level_values("scene"))
            mx.append(dict(stratum=nm, optimised_under=a, scored_under=b, R=A.sep.mean(), R_rand=Rr.sep.mean(), Rcc=rcc(A.sep.mean(), Rr.sep.mean()), diag=(a, b) in DIAG, n=len(i2)))
mx = pd.DataFrame(mx); mx["label"] = STATUS; mx.to_csv(OUTD / "R3_matrix.csv", index=False); print("\nR3 matrix (R_cc):"); print(mx.pivot_table(index=["stratum", "optimised_under"], columns="scored_under", values="Rcc").round(3).to_string())
tr = []
for kinds, nm in ((["protan", "deutan"], "PD"), (["tritan"], "TRI")):
    d = raw[raw.kind.isin(kinds)]; cells_ = {}; idx = None
    for a_, ca in OPT.items():
        for b_, cb_ in SIMCOL.items():
            if nm == "TRI" and "S_VIE" in (a_, b_): continue
            dd = d.assign(sep=d[cb_]); A = cellvals(dd, [ca], ("sep",)).sep; Rr = cellvals(dd, RAND, ("sep",)).sep; cells_[(a_, b_)] = (A, Rr); i2 = A.index.intersection(Rr.index); idx = i2 if idx is None else idx.intersection(i2)
    B = Boot(idx.get_level_values("scene")); on_ = [k for k in cells_ if k in DIAG]; off_ = [k for k in cells_ if k not in DIAG]
    def mrcc(ks): return np.mean([rcc(B.mean(cells_[k][0].loc[idx].values), B.mean(cells_[k][1].loc[idx].values)) for k in ks], 0)
    on, off = mrcc(on_), mrcc(off_); rt = off / on; pt = float(np.mean([rcc(cells_[k][0].loc[idx].mean(), cells_[k][1].loc[idx].mean()) for k in off_]) / np.mean([rcc(cells_[k][0].loc[idx].mean(), cells_[k][1].loc[idx].mean()) for k in on_]))
    lo, hi = ci(rt); tr.append(dict(stratum=nm, diag_Rcc=float(np.mean([rcc(cells_[k][0].loc[idx].mean(), cells_[k][1].loc[idx].mean()) for k in on_])), offdiag_Rcc=float(np.mean([rcc(cells_[k][0].loc[idx].mean(), cells_[k][1].loc[idx].mean()) for k in off_])), transfer_ratio=pt, ratio_lo=lo, ratio_hi=hi, transfer_holds=bool(pt >= .8 and lo >= .6), n=len(idx)))
print(pd.DataFrame(tr).round(3).to_string(index=False)); pd.DataFrame(tr).to_csv(OUTD / "R3_transfer.csv", index=False)
pd.to_pickle(res, OUTD / "res.pkl")
