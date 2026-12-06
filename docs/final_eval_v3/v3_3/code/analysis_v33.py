"""V3.3 confirmatory analysis (PREREG_V3_3 sections 4-6). usage: analysis_v33.py TAG  -> data/analysis/*.csv, verdicts.json"""
import sys, os, json, itertools, pathlib, numpy as np, pandas as pd
from scipy.stats import rankdata, kendalltau
from lib33 import *
TAG = sys.argv[1] if len(sys.argv) > 1 else "conf33"; OUTD = pathlib.Path(os.environ.get("V33_OUT", D33 / "data" / "analysis")); OUTD.mkdir(parents=True, exist_ok=True)
d0, dis0 = load([TAG]); V = {}
def say(*a): print(*a, flush=True)
def bstat(B, v): m = B.mean(v); return float(np.nanmean(v)), ci(m)
# ---- S_MAC == M1 check (PREREG 3)
import run_v33 as R33
from observers2 import Obs; import sims_v3 as S
rng = np.random.default_rng(31337); col = rng.random((1000, 3)); smac_same = True; chk = []
for k in ("protan", "deutan", "tritan"):
    for s in (0.4, 0.7, 1.0):
        e = float(np.abs(Obs("M1", k, s)(col) - S.SimObs("S_MAC", k, s)(col)).max()); chk.append(dict(kind=k, sev=s, max_abs_diff=e)); smac_same &= e < 1e-6
pd.DataFrame(chk).to_csv(OUTD / "smac_vs_m1.csv", index=False); V["S_MAC_merged_into_M1"] = bool(smac_same); say("S_MAC==M1:", smac_same)
SIMLIST = [s for s in SIMS if not (smac_same and s == "S_MAC")]
def groups():
    for g in ("PD", "TRI"):
        for rg in regimes(g): yield g, rg
# =========================== N1
n1rows, ranks, taus, aucs = [], [], [], []; N1 = {}
MET = ["R", "mn", "me", "rcc", "comp", "kend", "ssim"]
for g, rg in groups():
  for sevset, lab_ in ((None, "all"), (0.4, "0.4"), (0.7, "0.7"), (1.0, "1.0")):
    d = d0 if sevset is None else d0[np.isclose(d0.sev, sevset)]
    p = prep(d, g, rg); idx, T = table(p, METHODS, ["R", "mn", "me", "kend", "ssim", "dE", "t1", "comp"]); B = Boot(idx.get_level_values("scene"))
    mean = {m: {c: B.mean(T[m][c].values) for c in T[m].columns} for m in T}
    # random reference per cell: mean over seeds already in T["random"]["R"]
    rr = mean["random"]["R"]
    for m in T: mean[m]["rcc"] = (mean[m]["R"] - rr) / (1 - rr)
    pe = {m: {c: float(np.nanmean(T[m][c].values)) for c in T[m].columns} for m in T}
    for m in T: pe[m]["rcc"] = (pe[m]["R"] - pe["random"]["R"]) / (1 - pe["random"]["R"])
    for m in T:
        row = dict(stratum=g, regime=rg, sev=lab_, method=m, n_cells=int(T[m]["R"].notna().sum()), n_scenes=int(B.k))
        for c in MET + ["dE", "t1"]:
            lo, hi = ci(mean[m][c]); row[c] = pe[m][c]; row[c + "_lo"] = lo; row[c + "_hi"] = hi
        n1rows.append(row)
    meths = [m for m in T if m != "B1_wrong"]
    for c in MET:
        for sub, lab2 in ((meths, "all11"), (["random"] + PUBLISHED, "random+published")):
            vals = np.array([[pe[m][c]] for m in sub]).ravel(); rk = int((vals > pe["random"][c]).sum() + 1)
            ranks.append(dict(stratum=g, regime=rg, sev=lab_, metric=c, set=lab2, rank_of_random=rk, n=len(sub)))
    # tau between metric rankings, bootstrap 2000 (subset of replicates)
    nbt = 2000; M = np.array([[mean[m][c][:nbt] for m in meths] for c in MET]); P_ = np.array([[pe[m][c] for m in meths] for c in MET])
    for a, b in (itertools.combinations(range(len(MET)), 2) if lab_ == "all" else []):
        t0 = kendalltau(P_[a], P_[b])[0]; tb = np.array([kendalltau(M[a, :, i], M[b, :, i])[0] for i in range(nbt)]); lo, hi = np.nanpercentile(tb, [2.5, 97.5])
        taus.append(dict(stratum=g, regime=rg, sev=lab_, metric_a=MET[a], metric_b=MET[b], tau=float(t0), lo=float(lo), hi=float(hi)))
    # control AUC (matched cells; Rcc AUC == R AUC by monotonicity within a cell)
    def auc(c, ctrl):
        a_, b_ = T["B1"][c].values, T[ctrl][c].values; return np.where(np.isnan(a_ - b_), np.nan, (a_ > b_) + 0.5 * (a_ == b_))
    for c in ["R", "mn", "me", "comp", "kend", "ssim"]:
        for ctrl in ("identity", "random", "B1_wrong"):
            v = auc(c, ctrl); lo, hi = ci(B.mean(v)); aucs.append(dict(stratum=g, regime=rg, sev=lab_, metric=c, control=ctrl, auc=float(np.nanmean(v)), lo=lo, hi=hi))
    if lab_ == "all":
        # N1 criteria
        pubmax = lambda c: np.max([mean[m][c] for m in PUBLISHED], axis=0)
        a = mean["random"]["R"] - pubmax("R"); b = mean["random"]["me"] - pubmax("me"); mn = mean["random"]["mn"] - pubmax("mn")
        comp_rand = pe["random"]["comp"]; comp_pubmin = min(pe[m]["comp"] for m in PUBLISHED)
        au = [x for x in aucs if x["stratum"] == g and x["regime"] == rg and x["sev"] == "all" and x["metric"] == "R" and x["control"] == "identity"][0]
        crit = dict(a_R_random_minus_bestpub=float(np.nanmean(pe["random"]["R"]) - max(pe[m]["R"] for m in PUBLISHED)), a_lo=ci(a)[0], a_hi=ci(a)[1],
                    b_mean_random_minus_bestpub=float(pe["random"]["me"] - max(pe[m]["me"] for m in PUBLISHED)), b_lo=ci(b)[0], b_hi=ci(b)[1],
                    min_random_minus_bestpub=float(pe["random"]["mn"] - max(pe[m]["mn"] for m in PUBLISHED)), min_lo=ci(mn)[0], min_hi=ci(mn)[1],
                    c_comp_random=comp_rand, c_comp_min_published=comp_pubmin, d_auc_identity_R=au["auc"], d_auc_lo=au["lo"])
        crit["a"] = bool(crit["a_lo"] > 0); crit["b"] = bool(crit["b_lo"] > 0); crit["c"] = bool(comp_rand < comp_pubmin); crit["d"] = bool(au["auc"] > 0.9 and au["lo"] > 0.5)
        crit["N1_supported"] = bool(crit["a"] and crit["b"] and crit["c"] and crit["d"]); N1[f"{g}_{rg}"] = crit; say("N1", g, rg, {k: (round(v, 3) if isinstance(v, float) else v) for k, v in crit.items()})
for nm, rows in (("n1_methods", n1rows), ("n1_ranks", ranks), ("n1_tau", taus), ("n1_auc", aucs)): pd.DataFrame(rows).to_csv(OUTD / f"{nm}.csv", index=False)
V["N1"] = N1
# =========================== N2
N2 = {}; fronts = []; hvrows = []; matched = []; sweeprows = []
AX = {"kend": (1.0, 0.0), "ssim": (1.0, 0.80), "ndE": (-1.0, -30.0)}   # sign, x_ref (x = sign * column); ref R_cc = -4.0
YREF = -4.0
for g, rg in groups():
    if rg == "in": continue
    p = prep(d0, g, rg); allm = {**{k: v for k, v in METHODS.items() if k in ["identity", "random", "hue_rot", "Kuhn08", "M&O10", "err_shift", "Standard", "Enhanced", "B3", "B6"]}, **SWEEP}
    idx, T = table(p, allm, ["R", "kend", "ssim", "dE"]); B = Boot(idx.get_level_values("scene")); names = list(T)
    rr = B.mean(T["random"]["R"].values); rrp = float(np.nanmean(T["random"]["R"].values))
    Y = np.array([(B.mean(T[m]["R"].values) - rr) / (1 - rr) for m in names]); Yp = np.array([(np.nanmean(T[m]["R"].values) - rrp) / (1 - rrp) for m in names])
    sw = [n for n in names if n.startswith("lam")]; pub = PUBLISHED
    for ax, (sg, xref) in AX.items():
        col = "dE" if ax == "ndE" else ax
        Xr = np.array([sg * B.mean(T[m][col].values) for m in names]); Xp = np.array([sg * np.nanmean(T[m][col].values) for m in names])
        for j, m in enumerate(names): sweeprows.append(dict(stratum=g, regime=rg, axis=ax, method=m, x=float(Xp[j]), x_lo=ci(Xr[j])[0], x_hi=ci(Xr[j])[1], rcc=float(Yp[j]), rcc_lo=ci(Y[j])[0], rcc_hi=ci(Y[j])[1]))
        dom_p = dominated(Xp[None], Yp[None])[0]; dom_b = dominated(Xr.T, Y.T)
        for j, m in enumerate(names): fronts.append(dict(stratum=g, regime=rg, axis=ax, method=m, on_front=bool(not dom_p[j]), P_dominated=float(dom_b[:, j].mean())))
        sidx = [names.index(n) for n in sw]; pidx = [names.index(n) for n in pub]
        hs = np.array([hv(np.c_[Xr[sidx, i], Y[sidx, i]], (xref, YREF)) for i in range(NB)]); hp = np.array([hv(np.c_[Xr[pidx, i], Y[pidx, i]], (xref, YREF)) for i in range(NB)])
        hs0 = hv(np.c_[Xp[sidx], Yp[sidx]], (xref, YREF)); hp0 = hv(np.c_[Xp[pidx], Yp[pidx]], (xref, YREF)); dd = hs - hp
        hvrows.append(dict(stratum=g, regime=rg, axis=ax, hv_sweep=hs0, hv_published=hp0, diff=hs0 - hp0, lo=ci(dd)[0], hi=ci(dd)[1], supported=bool(ci(dd)[0] > 0)))
        # matched preservation
        o = np.argsort(Xp[sidx]); 
        for pm in pub:
            j = names.index(pm); inside = bool(Xp[sidx].min() <= Xp[j] <= Xp[sidx].max()); diffs = np.full(NB, np.nan)
            if inside:
                for i in range(NB):
                    xs, ys = Xr[sidx, i], Y[sidx, i]; oo = np.argsort(xs); diffs[i] = np.interp(Xr[j, i], xs[oo], ys[oo], left=np.nan, right=np.nan) - Y[j, i]
                fin = diffs[np.isfinite(diffs)]
                est = float(np.interp(Xp[j], Xp[sidx][o], Yp[sidx][o]) - Yp[j]); lo, hi = ci(fin) if len(fin) > 100 else (np.nan, np.nan); frac = float(len(fin) / NB)
            else: est, lo, hi, frac = np.nan, np.nan, np.nan, 0.0
            matched.append(dict(stratum=g, regime=rg, axis=ax, published=pm, testable=inside, diff=est, lo=lo, hi=hi, frac_finite=frac, supported=bool(inside and lo > 0)))
    k0, k16 = names.index("lam0"), names.index("lam16"); Kd = B.mean(T["lam16"]["kend"].values) - B.mean(T["lam0"]["kend"].values); Rd = Y[k0] - Y[k16]
    crit = dict(kendall_16x_minus_0=float(np.nanmean(T["lam16"]["kend"]) - np.nanmean(T["lam0"]["kend"])), kend_lo=ci(Kd)[0], kend_hi=ci(Kd)[1], rcc_0_minus_16x=float(Yp[k0] - Yp[k16]), rcc_lo=ci(Rd)[0], rcc_hi=ci(Rd)[1])
    crit["i"] = bool(crit["kend_lo"] > 0 and crit["rcc_lo"] > 0); crit["i_note"] = "trade-off" if crit["i"] else ("preservation without measurable separation cost" if crit["kend_lo"] > 0 else "no preservation gain")
    hh = [r for r in hvrows if r["stratum"] == g and r["regime"] == rg]; mm = [r for r in matched if r["stratum"] == g and r["regime"] == rg]
    crit["ii"] = bool(all(r["supported"] for r in hh)); nt = sum(r["testable"] for r in mm); crit["n_testable"] = int(nt); crit["iii"] = bool(nt >= 6 and all(r["supported"] for r in mm if r["testable"]))
    crit["N2_supported"] = bool(crit["i"] and crit["ii"] and crit["iii"]); N2[f"{g}_{rg}"] = crit; say("N2", g, rg, {k: (round(v, 3) if isinstance(v, float) else v) for k, v in crit.items()})
for nm, rows in (("n2_points", sweeprows), ("n2_front", fronts), ("n2_hv", hvrows), ("n2_matched", matched)): pd.DataFrame(rows).to_csv(OUTD / f"{nm}.csv", index=False)
V["N2"] = N2
# =========================== N3
Arows = []; N3 = {}; ratio_rows = []
kinds = ["protan", "deutan", "tritan"]; sevs = [0.4, 0.7, 1.0]
def simsK(k): return [s for s in SIMLIST if not (s == "S_VIE" and k == "tritan")]
# all cells aligned on common idx
cellkey = d0.groupby(KEY).size().index; Bc = Boot(cellkey.get_level_values("scene"))
rv = {}  # (kind,sev,A,B) -> (Rm_boot, Rm_pe)  R_cc boot / pe
store = {}
for k in kinds:
    for sv in sevs:
        dd = d0[(d0.kind == k) & np.isclose(d0.sev, sv)]
        if not len(dd): continue
        idx = dd.groupby(KEY).size().index; B = Boot(idx.get_level_values("scene")); store[(k, sv)] = (idx, B)
        rnd = dd[dd.cond.isin(RAND)].groupby(KEY).mean(numeric_only=True).reindex(idx)
        for b in simsK(k):
            rrb = B.mean(rnd[f"R_{b}"].values); rrp = float(np.nanmean(rnd[f"R_{b}"].values))
            for a in simsK(k):
                x = dd[dd.cond == AMAP[a]].groupby(KEY)[f"R_{b}"].mean().reindex(idx); m_ = B.mean(x.values); pe_ = float(np.nanmean(x.values))
                rv[(k, sv, a, b)] = ((m_ - rrb) / (1 - rrb), (pe_ - rrp) / (1 - rrp))
for (k, sv, a, b), (bt, pe_) in rv.items(): Arows.append(dict(kind=k, sev=sv, optimised_under=a, scored_under=b, rcc=pe_, lo=ci(bt)[0], hi=ci(bt)[1]))
pd.DataFrame(Arows).to_csv(OUTD / "n3_matrix.csv", index=False)
# disagreement (per cell means; same scene resample: scene order asserted equal)
us = [B.u.tolist() for (_, B) in store.values()]; assert all(u == us[0] for u in us), "scene order differs"
def dcol(a, b): return f"dis_{min(a, b)}_{max(a, b)}"
pts = []   # (kind, sev, A, B, drop_boot, drop_pe, dis_boot, dis_pe, ratio_boot_parts)
for (k, sv), (idx, B) in store.items():
    dd = dis0[(dis0.kind == k) & np.isclose(dis0.sev, sv)].set_index(KEY).reindex(idx)
    for b in simsK(k):
        for a in simsK(k):
            if a == b: continue
            x = dd[dcol(a, b)].values; (rb, rp), (ra, rap) = rv[(k, sv, b, b)], rv[(k, sv, a, b)]
            pts.append(dict(kind=k, sev=sv, A=a, B=b, drop_b=rb - ra, drop_p=rp - rap, dis_b=B.mean(x), dis_p=float(np.nanmean(x)), diag_b=rb, off_b=ra, diag_p=rp, off_p=rap))
pdf = pd.DataFrame([{k: v for k, v in r.items() if not k.endswith("_b")} for r in pts]); pdf.to_csv(OUTD / "n3_points.csv", index=False)
COMMON = [s_ for s_ in ["M1", "M2", "M3", "S_BRE", "S_MAC"] if s_ in SIMLIST]
def sel(f): return [i for i, r in enumerate(pts) if f(r)]
def stackb(ix, key): return np.array([pts[i][key] for i in ix])
def ratio_sum(ix):   # sum off / sum diag over the points, per replicate
    return stackb(ix, "off_b").sum(0) / stackb(ix, "diag_b").sum(0)
def ratio_sum_p(ix): return sum(pts[i]["off_p"] for i in ix) / sum(pts[i]["diag_p"] for i in ix)
for nm, setS in (("common", COMMON), ("common_noM2", [x for x in COMMON if x != "M2"]), ("all_available", None)):
    ok = (lambda r, ss=setS: True) if setS is None else (lambda r, ss=setS: r["A"] in ss and r["B"] in ss)
    pdx = sel(lambda r: r["kind"] != "tritan" and ok(r)); trx = sel(lambda r: r["kind"] == "tritan" and ok(r))
    rp, rt = ratio_sum(pdx), ratio_sum(trx); diff = rp - rt
    dpd, dtr = stackb(pdx, "dis_b").mean(0), stackb(trx, "dis_b").mean(0)
    # H3b Spearman on all points of this set
    ix = sel(ok); Dr = stackb(ix, "drop_b").T; Ds = stackb(ix, "dis_b").T; rk = lambda a: rankdata(a, axis=1)
    ra_, rb_ = rk(Dr), rk(Ds); ra_ -= ra_.mean(1, keepdims=True); rb_ -= rb_.mean(1, keepdims=True); rho = (ra_ * rb_).sum(1) / np.sqrt((ra_ ** 2).sum(1) * (rb_ ** 2).sum(1))
    from scipy.stats import spearmanr
    rho0 = float(spearmanr([pts[i]["drop_p"] for i in ix], [pts[i]["dis_p"] for i in ix])[0])
    # H3c residual: pooled OLS drop ~ dis, mean tritan residual
    X_, Y_ = Ds.T, Dr.T; xm, ym = X_.mean(0), Y_.mean(0); slope = ((X_ - xm) * (Y_ - ym)).sum(0) / ((X_ - xm) ** 2).sum(0); icpt = ym - slope * xm
    tri_mask = np.array([pts[i]["kind"] == "tritan" for i in ix])[:, None]; res = Y_ - (icpt + slope * X_); res_tri = np.where(tri_mask, res, np.nan); tres = np.nanmean(res_tri, 0)
    _x = np.array([pts[i]["dis_p"] for i in ix]); _y = np.array([pts[i]["drop_p"] for i in ix]); _b = np.polyfit(_x, _y, 1); _resp = (_y - np.polyval(_b, _x))[[pts[i]["kind"] == "tritan" for i in ix]]
    c = dict(pd_ratio=float(ratio_sum_p(pdx)), tritan_ratio=float(ratio_sum_p(trx)), ratio_diff_PD_minus_tritan=float(ratio_sum_p(pdx) - ratio_sum_p(trx)), ratio_diff_lo=ci(diff)[0], ratio_diff_hi=ci(diff)[1],
             dis_pd=float(np.mean([pts[i]["dis_p"] for i in pdx])), dis_tritan=float(np.mean([pts[i]["dis_p"] for i in trx])), dis_diff_tri_minus_pd=float(np.mean([pts[i]["dis_p"] for i in trx]) - np.mean([pts[i]["dis_p"] for i in pdx])), dis_diff_lo=ci(dtr - dpd)[0], dis_diff_hi=ci(dtr - dpd)[1],
             spearman=rho0, spearman_lo=ci(rho)[0], spearman_hi=ci(rho)[1], n_points=len(ix), tritan_resid=float(np.mean(_resp)), tritan_resid_boot_lo=ci(tres)[0], tritan_resid_boot_hi=ci(tres)[1])
    c["H3a"] = bool(c["ratio_diff_lo"] > 0); c["H3b"] = bool(c["spearman_lo"] > 0); c["H3c_1"] = bool(c["dis_diff_lo"] > 0); c["H3c_2"] = bool(c["tritan_resid_boot_lo"] <= 0 <= c["tritan_resid_boot_hi"])
    c["tritan_explanation"] = "supported" if (c["H3a"] and c["H3b"] and c["H3c_1"] and c["H3c_2"]) else ("partly" if (c["H3a"] and c["H3b"]) else "not supported"); c["N3_supported"] = bool(c["H3a"] and c["H3b"])
    N3[nm] = c; say("N3", nm, {k: (round(v, 3) if isinstance(v, float) else v) for k, v in c.items()})
# per kind / severity off-diagonal ratio table (all available sims)
for (k, sv) in store:
    for nm, ss in (("common", COMMON), ("all_available", None)):
        ix = sel(lambda r: r["kind"] == k and r["sev"] == sv and (ss is None or (r["A"] in ss and r["B"] in ss)))
        if ix: rb = ratio_sum(ix); ratio_rows.append(dict(kind=k, sev=sv, set=nm, ratio=float(ratio_sum_p(ix)), lo=ci(rb)[0], hi=ci(rb)[1], diag_rcc=float(np.mean([pts[i]["diag_p"] for i in ix])), off_rcc=float(np.mean([pts[i]["off_p"] for i in ix]))))
pd.DataFrame(ratio_rows).to_csv(OUTD / "n3_ratios.csv", index=False); V["N3"] = N3
V["n_cells"] = int(len(cellkey)); V["scenes"] = sorted(set(cellkey.get_level_values("scene")))
json.dump(V, open(OUTD / "verdicts.json", "w"), indent=1, default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o))
say("done", V["scenes"], V["n_cells"])
