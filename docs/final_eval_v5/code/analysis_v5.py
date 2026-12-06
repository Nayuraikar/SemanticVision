"""PREREG_V5 analysis. usage: analysis_v5.py [tag=conf5] [tritag=tri5] -> data/analysis/*.csv, verdicts.json, tables/*.md, figures/*.{pdf,png}. Simulated observers only, not human."""
import sys, json, glob, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; D5 = ROOT / "docs/final_eval_v5"
sys.path.insert(0, str(ROOT / "docs/final_eval_v4/code")); import lib4
from lib4 import KEY, METHODS, HO, cell_table, method_cells, load_rows
import statsmodels.formula.api as smf
from scipy import stats as sps
TH, K, S = 0.5, 0.56, 0.96; DSUP, DNI, TIE = 0.05, 0.15, 0.05            # PREREG_V4 values, copied unchanged
PRIMARY_A = "B6"; COMPARATORS = ["Enhanced", "Kuhn08", "M&O10", "random", "identity"]
PD_COMBOS = {(k, s) for k in ("protan", "deutan") for s in (0.4, 1.0)}
def cr_test(dv, groups, margin):
    dv = np.asarray(dv, float); groups = np.asarray(groups)
    if pd.Series(groups).nunique() < 2: return dict(diff=float(np.mean(dv)), se=np.nan, G=1, n_cells=len(dv), p_one_sided=1.0, ci95_lo=np.nan, ci95_hi=np.nan, ci90_lo=np.nan, ci90_hi=np.nan, mm_lo=np.nan, mm_hi=np.nan)
    df = pd.DataFrame(dict(d=dv, g=groups)); m = smf.ols("d ~ 1", df).fit(cov_type="cluster", cov_kwds={"groups": pd.factorize(df.g)[0], "use_correction": True}, use_t=True)
    est, se = float(m.params["Intercept"]), float(m.bse["Intercept"]); G = df.g.nunique(); tt = (est - margin) / se if se > 0 else (np.inf if est > margin else -np.inf)
    p = float(1 - sps.t.cdf(tt, G - 1)) if np.isfinite(tt) else (0.0 if tt > 0 else 1.0); q95, q90 = sps.t.ppf(0.975, G - 1), sps.t.ppf(0.95, G - 1)
    r = dict(diff=est, se=se, G=G, n_cells=len(df), p_one_sided=p, ci95_lo=est - q95 * se, ci95_hi=est + q95 * se, ci90_lo=est - q90 * se, ci90_hi=est + q90 * se)
    try: mm = smf.mixedlm("d ~ 1", df, groups=df.g).fit(reml=True); c = mm.conf_int().loc["Intercept"]; r.update(mm_lo=float(c[0]), mm_hi=float(c[1]))
    except Exception: r.update(mm_lo=np.nan, mm_hi=np.nan)
    return r
def holm(ps):
    ps = np.asarray(ps, float); o = np.argsort(ps); n = len(ps); adj = np.empty(n); run = 0.0
    for r, i in enumerate(o): run = max(run, (n - r) * ps[i]); adj[i] = min(run, 1.0)
    return adj
def label(r, sup_ok):
    if r["G"] < 2: return "NOT ESTIMABLE (1 scene)"
    if sup_ok: return "SUPERIOR"
    if r["ci90_lo"] >= -TIE and r["ci90_hi"] <= TIE: return "TIE"
    return "inconclusive"
def loso(dv, groups, margin):
    dv = pd.Series(np.asarray(dv, float)); g = np.asarray(groups); out = []
    for s in sorted(set(g)):
        k = g != s; r = cr_test(dv[k].values, g[k], margin) if len(set(g[k])) > 1 else dict(diff=float(dv[k].mean()), ci95_lo=np.nan, ci95_hi=np.nan, p_one_sided=np.nan)
        out.append(dict(left_out=s, diff=r["diff"], ci95_lo=r["ci95_lo"], ci95_hi=r["ci95_hi"], p_one_sided=r["p_one_sided"]))
    return pd.DataFrame(out)
def complete_scenes(tag, rows_dir, combos, scenes_order):
    """scene complete iff a row file exists for every (kind, sev) combo, with no error rows and rows for cams 0,1,2 (cams with no row => incomplete). Returns (included, excluded{scene: reason})."""
    inc, exc = [], {}
    for sc in scenes_order:
        why = []
        for kind, sev in sorted(combos):
            f = pathlib.Path(rows_dir) / f"{tag}__{sc}_{kind}{sev:g}.json"
            if not f.exists(): why.append(f"{kind}{sev:g}: no rows"); continue
            r = json.load(open(f)); errs = [x for x in r if x.get("error")]; cams = {x.get("cam") for x in r}
            if errs: why.append(f"{kind}{sev:g}: {len(errs)} error rows"); 
            if cams < {0, 1, 2}: why.append(f"{kind}{sev:g}: cams {sorted(c for c in cams if c is not None)}")
        (exc.__setitem__(sc, "; ".join(why)) if why else inc.append(sc))
    return inc, exc
def md_table(df, floatfmt=3):
    df = df.reset_index(); cols = [str(c) for c in df.columns]; f = lambda v: f"{v:.{floatfmt}f}" if isinstance(v, (float, np.floating)) else str(v)
    return "\n".join(["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)] + ["| " + " | ".join(f(v) for v in r) + " |" for r in df.values.tolist()]) + "\n"
def contrast(W, a, b, margin=DSUP, mask=None):
    dv = W[a] - W[b]; ok = dv.notna() if mask is None else (dv.notna() & mask); g = dv.index.get_level_values("scene")
    return dv[ok], g[ok]
def main(tag="conf5", tritag="tri5"):
    A_ = D5 / "data/analysis"; A_.mkdir(parents=True, exist_ok=True); (D5 / "tables").mkdir(exist_ok=True); (D5 / "figures").mkdir(exist_ok=True); rd = D5 / "data/rows"; order = [f"s{i:02d}" for i in range(1, 9)]
    inc, exc = complete_scenes(tag, rd, PD_COMBOS, order); V = dict(included_scenes=inc, excluded_scenes=exc, thresholds=dict(R_cc=TH, kendall=K, ssim=S, delta_sup=DSUP, delta_ni=DNI, tie=TIE))
    print("included", inc, "excluded", exc)
    if not inc: json.dump(V, open(A_ / "verdicts.json", "w"), indent=1); print("no complete scene"); return V
    raw = load_rows([(tag, rd)]); orig = raw[raw.cond == "_ORIG"]; d = raw[(raw.cond != "_ORIG") & raw.scene.isin(inc)].copy()
    V["cells_total"] = int(d.groupby(KEY).ngroups); dp = d[d.n_pairs > 0]; V["cells_with_pairs"] = int(dp.groupby(KEY).ngroups)
    low = d[d.cond == "C0"].groupby(KEY).n_pairs.first().reset_index(); low["low_info"] = low.n_pairs < 20; low.to_csv(A_ / "pairs_per_view.csv", index=False); V["views_low_info"] = int(low.low_info.sum()); V["views"] = len(low)
    t = cell_table(dp, TH, K, S, sims_by_group={"PD": HO["PD"]}); W = method_cells(t, "pass_worst"); WE = method_cells(t, "pass_ens"); sc = lambda x: x.index.get_level_values("scene")
    V["cells_in_primary"] = int(len(W)); rows = []
    for b in COMPARATORS:
        dv, g = contrast(W, PRIMARY_A, b); rows.append(dict(family="primary", a=PRIMARY_A, b=b, mean_a=float(W[PRIMARY_A][dv.index].mean()), mean_b=float(W[b][dv.index].mean()), **cr_test(dv, g, DSUP)))
    P = pd.DataFrame(rows); P["p_holm"] = holm(P.p_one_sided.values); P["reject"] = P.p_holm < 0.05; P["verdict"] = [label(r, r.reject) for _, r in P.iterrows()]
    V["primary_claim_supported"] = bool(P.reject.all()); V["primary_all_methods_zero"] = bool((W.fillna(0) == 0).all().all()); P.to_csv(A_ / "primary.csv", index=False); print(P.round(3).to_string(index=False))
    L = []
    for b in COMPARATORS:
        dv, g = contrast(W, PRIMARY_A, b); x = loso(dv, g, DSUP); x.insert(0, "b", b); L.append(x)
    pd.concat(L).to_csv(A_ / "primary_loso.csv", index=False)
    sec = []
    for a in ("B1", "B3"):
        for b in COMPARATORS:
            dv, g = contrast(W, a, b); r = cr_test(dv, g, DSUP); sec.append(dict(family="secondary_B1B3_vs_primary_comparators(unadjusted)", a=a, b=b, mean_a=float(W[a][dv.index].mean()), mean_b=float(W[b][dv.index].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
    for b in ("Standard", "err_shift", "hue_rot", "B1_wrong"):
        dv, g = contrast(W, "B6", b); r = cr_test(dv, g, DSUP); sec.append(dict(family="secondary_B6(unadjusted)", a="B6", b=b, mean_a=float(W["B6"][dv.index].mean()), mean_b=float(W[b][dv.index].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
    for b in COMPARATORS:
        dv, g = contrast(WE, "B6", b); r = cr_test(dv, g, DSUP); sec.append(dict(family="B6_ensemble_variant", a="B6", b=b, mean_a=float(WE["B6"][dv.index].mean()), mean_b=float(WE[b][dv.index].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
    for sev in (0.4, 1.0):
        for b in COMPARATORS:
            m = pd.Series(W.index.get_level_values("sev") == sev, index=W.index); dv, g = contrast(W, "B6", b, mask=m); r = cr_test(dv, g, DSUP); sec.append(dict(family=f"B6_sev{sev:g}(unadjusted)", a="B6", b=b, mean_a=float(W["B6"][dv.index].mean()), mean_b=float(W[b][dv.index].mean()), **r, verdict=label(r, r["ci95_lo"] > DSUP)))
    dv, g = contrast(W, "B1", "B6"); r = cr_test(dv, g, DSUP); r2 = cr_test(-dv, g, DSUP); r["noninferior(ci95_lo>-0.15)"] = bool(r["ci95_lo"] > -DNI); b1s, b6s = bool(r["ci95_lo"] > DSUP), bool(r2["ci95_lo"] > DSUP)
    sec.append(dict(family="B1_vs_B6", a="B1", b="B6", mean_a=float(W["B1"][dv.index].mean()), mean_b=float(W["B6"][dv.index].mean()), **r, verdict="B1 superior" if b1s else "B6 superior" if b6s else "TIE" if (r["ci90_lo"] >= -TIE and r["ci90_hi"] <= TIE) else "inconclusive"))
    S2 = pd.DataFrame(sec); S2.to_csv(A_ / "secondary.csv", index=False)
    ps = W.groupby(sc(W)).mean(); ps.to_csv(A_ / "per_scene_worstcase_pass.csv"); psev = W.groupby([W.index.get_level_values("sev")]).mean(); psev.to_csv(A_ / "per_severity_worstcase_pass.csv")
    mt = pd.DataFrame({"worst_case_pass": W.mean(), "ensemble_pass": WE.mean()}); t["kend"], t["ssim"] = t.kendall_sub, t.F
    for nm, col in (("rcc_mean", "rcc_mean"), ("kendall", "kend"), ("ssim", "ssim"), ("tier1_changed", "tier1_changed")): mt[nm] = {k: t[t.cond.isin(v)][col].mean() for k, v in METHODS.items()}
    mt.to_csv(A_ / "methods_summary.csv")
    # component pass rates (why composite fails): fraction of rows meeting each criterion, per method
    cp = {}
    for k, cs in METHODS.items():
        x = t[t.cond.isin(cs)]; cp[k] = dict(sep_worst=float(np.minimum(x.sep_S_BRE, x.sep_S_VIE).mean()), tier1_ok=float((x.tier1_changed == 0).mean()), nat_ok=float((x.viol_nat == 0).mean()), kendall_ok=float((x.kendall_sub >= K).mean()), ssim_ok=float((x.F >= S).mean()))
    pd.DataFrame(cp).T.to_csv(A_ / "component_pass_rates.csv")
    tk = {}
    for m, cs in METHODS.items():
        x = d[d.cond.isin(cs)].groupby(KEY)[[c for c in d.columns if c.startswith(("tA_", "tB_"))]].mean(); x["A_psep_worst"] = x[["tA_psep_S_BRE", "tA_psep_S_VIE"]].min(axis=1); x["B_worst"] = x[["tB_acc_S_BRE", "tB_acc_S_VIE"]].min(axis=1); tk[m] = x
    TK = pd.DataFrame({m: dict(A_psep=x.A_psep_worst.mean(), B_acc=x.B_worst.mean(), n_cells=len(x)) for m, x in tk.items()}).T; oo = orig[orig.scene.isin(inc)].groupby(KEY)[["tA_psep", "tB_acc"]].mean(); TK.loc["original (normal vision)"] = dict(A_psep=oo.tA_psep.mean(), B_acc=oo.tB_acc.mean(), n_cells=len(oo)); TK.to_csv(A_ / "tasks_summary.csv")
    # tritan exploratory, S_BRE only
    TRI = None
    tri_files = glob.glob(str(rd / f"{tritag}__*.json"))
    if tri_files:
        tinc, texc = complete_scenes(tritag, rd, {("tritan", 1.0)}, order); V["tritan_included"] = tinc; V["tritan_excluded"] = texc
        td = load_rows([(tritag, rd)]); td = td[(td.cond != "_ORIG") & td.scene.isin(tinc) & (td.n_pairs > 0)]
        if len(td):
            tt = cell_table(td, TH, K, S, sims_by_group={"TRI": ["S_BRE"]}); TW = method_cells(tt, "pass_S_BRE"); rr = []
            for b in COMPARATORS:
                dv, g = contrast(TW, "B6", b); rr.append(dict(a="B6", b=b, mean_a=float(TW["B6"][dv.index].mean()), mean_b=float(TW[b][dv.index].mean()), **cr_test(dv, g, DSUP)))
            TRI = pd.DataFrame(rr); TRI.to_csv(A_ / "tritan_exploratory_B6_contrasts.csv", index=False)
            tm = pd.DataFrame({"pass_S_BRE": TW.mean(), "rcc_S_BRE": {k: tt[tt.cond.isin(v)]["rcc_S_BRE"].mean() for k, v in METHODS.items()}}); tm.to_csv(A_ / "tritan_exploratory_methods.csv")
    json.dump(V, open(A_ / "verdicts.json", "w"), indent=1, default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o))
    tab = D5 / "tables"
    (tab / "primary.md").write_text(md_table(P.set_index(P.a + " vs " + P.b)[["mean_a", "mean_b", "diff", "ci95_lo", "ci95_hi", "p_holm", "verdict"]])); (tab / "methods.md").write_text(md_table(mt)); (tab / "per_scene.md").write_text(md_table(ps))
    (tab / "secondary.md").write_text(md_table(S2.set_index(S2.family + ": " + S2.a + " vs " + S2.b)[["mean_a", "mean_b", "diff", "ci95_lo", "ci95_hi", "verdict"]])); (tab / "tasks.md").write_text(md_table(TK))
    (tab / "component_pass.md").write_text(md_table(pd.DataFrame(cp).T)); (tab / "loso.md").write_text(md_table(pd.concat(L).set_index("b")))
    if TRI is not None: (tab / "tritan.md").write_text(md_table(TRI.set_index(TRI.a + " vs " + TRI.b)[["mean_a", "mean_b", "diff", "ci95_lo", "ci95_hi"]]))
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    OI = ["#E69F00", "#56B4E9", "#009E73", "#0072B2", "#D55E00", "#CC79A7", "#000000"]
    fig, ax = plt.subplots(figsize=(6.4, 3.6)); x = np.arange(len(P)); ax.errorbar(x, P["diff"], yerr=[(P["diff"] - P.ci95_lo).fillna(0), (P.ci95_hi - P["diff"]).fillna(0)], fmt="o", c=OI[3], capsize=3); ax.axhline(DSUP, c=OI[4], ls="--", label="margin 0.05"); ax.axhline(0, c="k", lw=.5)
    ax.set_xticks(x); ax.set_xticklabels(["B6\nvs " + b for b in P.b], fontsize=7); ax.set_ylabel("paired diff, worst-case composite pass"); ax.set_title(f"PRIMARY (95% scene-cluster CI, G={len(inc)} scenes)", fontsize=9); ax.legend(fontsize=7); fig.tight_layout(); [fig.savefig(D5 / "figures" / f"fig_primary.{e}", dpi=200) for e in ("pdf", "png")]; plt.close(fig)
    fig, ax = plt.subplots(figsize=(7, 3.6)); ms = ["B6", "B1", "B3"] + COMPARATORS; w = 0.8 / len(ms)
    for i, m in enumerate(ms): ax.bar(np.arange(len(ps)) + i * w, ps[m].values, w, label=m, color=(OI + ["#999999"] * 3)[i % 10])
    ax.set_xticks(np.arange(len(ps)) + 0.4); ax.set_xticklabels(ps.index); ax.set_ylabel("worst-case composite pass rate"); ax.set_title("Per scene", fontsize=9); ax.legend(fontsize=6, ncol=4); fig.tight_layout(); [fig.savefig(D5 / "figures" / f"fig_per_scene.{e}", dpi=200) for e in ("pdf", "png")]; plt.close(fig)
    LL = pd.concat(L); fig, ax = plt.subplots(figsize=(6.4, 3.6))
    for i, b in enumerate(COMPARATORS): y = LL[LL.b == b]; ax.plot(np.arange(len(y)), y["diff"], "o-", c=OI[i], label=b)
    ax.axhline(DSUP, c="k", ls="--", lw=.8); ax.set_xticks(np.arange(len(inc))); ax.set_xticklabels(["-" + s for s in inc], fontsize=7); ax.set_ylabel("B6 minus comparator (left-one-scene-out)"); ax.legend(fontsize=6); ax.set_title("Leave-one-scene-out", fontsize=9); fig.tight_layout(); [fig.savefig(D5 / "figures" / f"fig_loso.{e}", dpi=200) for e in ("pdf", "png")]
    print("done"); return V
if __name__ == "__main__": main(*(sys.argv[1:3]))
