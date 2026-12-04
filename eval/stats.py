"""Phase 6: aggregation, paired Wilcoxon + Holm, scene-clustered bootstrap (10,000), effect sizes, hypothesis verdicts, metric agreement, threshold sweep."""
import sys, json, glob, pathlib, itertools
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np, pandas as pd, scipy.stats as ss
ROOT = pathlib.Path(__file__).resolve().parents[1]; RES = ROOT / "eval" / "results"; SEED = 20261203; NBOOT = 10000
HEAD = ["robust", "nb_gain", "spearman", "ssim", "scielab", "tier1_changed", "critical_acc", "J", "nat_rate", "sep_m", "cue_assisted", "unresolved", "stress", "ms_ssim", "de00_mean"]
LOWER_BETTER = {"scielab", "tier1_changed", "nat_rate", "unresolved", "stress", "de00_mean", "de00_p95", "oklab_de", "cam16ucs_de", "hue_wasserstein", "share_changed", "confusion_area", "obj_de00_mean", "obj_hue_shift_mean", "tier1_changed_share", "lpips", "obj_pix_de00"}

def load(variant="main"):
    rows = []
    for f in sorted(glob.glob(str(RES / "cells" / "*.json"))):
        shipped = "_shipped-" in f
        if (variant == "shipped") != shipped: continue
        rows += json.loads(pathlib.Path(f).read_text())
    df = pd.DataFrame(rows)
    if df.empty: return df
    df["cell"] = df.scene + "|" + df.kind + df.sev.astype(str) + "|" + df.cam.astype(str)
    return df

def with_c6_mean(df):
    c6 = df[df.cond.str.startswith("C6_random_s")]
    num = c6.select_dtypes("number").columns.difference(["sev", "cam"])
    m = c6.groupby(["cell", "scene", "split", "kind", "sev", "cam", "model"], as_index=False)[list(num)].mean(); m["cond"] = "C6_random_mean"
    return pd.concat([df[~df.cond.str.startswith("C6_random_s")], m], ignore_index=True)

def rank_biserial(d):
    d = d[d != 0]
    if len(d) == 0: return 0.0
    r = ss.rankdata(np.abs(d)); return float((r[d > 0].sum() - r[d < 0].sum()) / r.sum())

def boot_ci(d, scenes, rng):
    us = sorted(set(scenes)); S = len(us); sums = np.array([d[scenes == s].sum() for s in us]); ns = np.array([(scenes == s).sum() for s in us])
    c = rng.multinomial(S, np.ones(S) / S, NBOOT); tot = c @ ns; ok = tot > 0
    m = (c @ sums)[ok] / tot[ok]; return float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5)), S

def compare(df, metric, a, b, model, subset):
    p = df[(df.model == model) & df.cond.isin([a, b])].pivot_table(index=["cell", "scene"], columns="cond", values=metric)
    if a not in p or b not in p: return None
    p = p.dropna(subset=[a, b]); d = (p[a] - p[b]).values; sc = np.array([i[1] for i in p.index])
    if len(d) < 2: return None
    try: pv = ss.wilcoxon(d).pvalue if (d != 0).any() else 1.0
    except ValueError: pv = 1.0
    lo, hi, S = boot_ci(d, sc, np.random.default_rng(SEED))
    return dict(metric=metric, a=a, b=b, model=model, subset=subset, n=len(d), n_scenes=S, mean_a=float(p[a].mean()), mean_b=float(p[b].mean()), diff=float(d.mean()), ci_lo=lo, ci_hi=hi,
                wilcoxon_p=float(pv), rank_biserial=rank_biserial(d), cohen_dz=float(d.mean() / d.std(ddof=1)) if d.std(ddof=1) > 0 else 0.0, ci_note=("indicative only (<5 scene clusters)" if S < 5 else ""))

def holm(ps):
    ps = np.asarray(ps, float); o = np.argsort(ps); m = len(ps); adj = np.empty(m); run = 0.0
    for r, i in enumerate(o): run = max(run, (m - r) * ps[i]); adj[i] = min(1.0, run)
    return adj

def subsets(df):
    pri = df.sev.isin([0.5, 0.7, 1.0]) & (df.sev > 0)
    return {"test": df[(df.split == "test") & pri], "dev": df[(df.split == "dev") & pri], "sanity": df[(df.split == "sanity") & pri], "all": df[pri]}

def all_comparisons(df):
    out = []
    for sname, sub in subsets(df).items():
        for model in ("M2", "M1"):
            for m in HEAD:
                if m not in sub: continue
                for b in ["C0_none", "C1_cues_only", "C2_standard_v2", "C4_daltonise", "C5_unconstrained", "C6_random_mean"]:
                    r = compare(sub, m, "C3_enhanced", b, model, sname)
                    if r: out.append(r)
                r = compare(sub, m, "C2_standard_v2", "C0_none", model, sname)
                if r: out.append(r)
    c = pd.DataFrame(out)
    if c.empty: return c
    c["holm_p"] = np.nan
    for _, g in c.groupby(["subset", "model"]): c.loc[g.index, "holm_p"] = holm(g.wilcoxon_p.values)
    return c

def ablation_table(df):
    sub = df[df.sev.isin([0.5, 0.7]) & df.cond.str.startswith("A")]; out = []
    if sub.empty: return pd.DataFrame()
    for sname, s in {"dev+sanity+test": sub}.items():
        for c in sorted(set(sub.cond) - {"A0_port_full"}):
            for m in ("J", "robust", "ssim", "spearman", "tier1_changed", "nat_rate"):
                r = compare(s, m, "A0_port_full", c, "M2", sname)
                if r: out.append(r)
    t = pd.DataFrame(out)
    if not t.empty:
        t["holm_p"] = np.nan
        for m, g in t.groupby("metric"): t.loc[g.index, "holm_p"] = holm(g.wilcoxon_p.values)
    return t

def verdicts(df, comp, abl):
    V = []; f = lambda c, **k: c[np.logical_and.reduce([(c[x] == y) for x, y in k.items()])] if len(c) else c
    def row(m, a, b, model, subset):
        r = f(comp, metric=m, a=a, b=b, model=model, subset=subset); return None if r.empty else r.iloc[0]
    def sig(r): return r is not None and r.holm_p < 0.05 and r.ci_lo > 0 and r.diff > 0
    test = subsets(df)["test"]; c3 = test[(test.cond == "C3_enhanced") & (test.model == "M2")]
    # H1
    r2, r1 = row("robust", "C3_enhanced", "C2_standard_v2", "M2", "test"), row("robust", "C3_enhanced", "C1_cues_only", "M2", "test")
    n = r2.n if r2 is not None else 0
    v = "inconclusive" if n < 10 else "held" if sig(r2) and sig(r1) else "partly" if (sig(r2) or sig(r1)) else "failed"
    V.append(("H1", v, f"robust rate (both models) C3 vs C2: diff={r2["diff"]:.3f} CI[{r2.ci_lo:.3f},{r2.ci_hi:.3f}] holm_p={r2.holm_p:.3g} n={r2.n}; C3 vs C1: diff={r1["diff"]:.3f} CI[{r1.ci_lo:.3f},{r1.ci_hi:.3f}] holm_p={r1.holm_p:.3g}" if r2 is not None and r1 is not None else "no data"))
    # H2
    t1 = c3.tier1_changed.dropna(); z = (t1 == 0).mean() if len(t1) else np.nan
    v = "inconclusive" if len(t1) < 10 else "held" if z == 1 else "partly" if z >= 0.9 else "failed"
    V.append(("H2", v, f"Tier-1 objects changed (dE00>1): cells with count 0 = {z:.1%} of {len(t1)}; mean count {t1.mean():.2f}, max {t1.max():.0f}" if len(t1) else "no data"))
    # H3
    ss_ = c3.ssim.dropna(); nr = c3.nat_rate.dropna(); r = row("ssim", "C3_enhanced", "C2_standard_v2", "M2", "test")
    if len(ss_):
        conds = [ss_.mean() >= 0.90, np.percentile(ss_, 5) >= 0.85, nr.mean() <= 0.05, (r is None) or (r["diff"] >= -0.05)]
        v = "held" if all(conds) else "partly" if sum(conds) >= 2 else "failed"
        V.append(("H3", v if len(ss_) >= 10 else "inconclusive", f"SSIM mean {ss_.mean():.3f} (>=0.90 {conds[0]}), p5 {np.percentile(ss_,5):.3f} (>=0.85 {conds[1]}), naturalness violation rate {nr.mean():.3f} (<=0.05 {conds[2]}), C3-C2 SSIM {r["diff"] if r is not None else float('nan'):.3f} (>=-0.05 {conds[3]})"))
    # H4
    a = row("sep_m", "C3_enhanced", "C0_none", "M2", "test"); b2 = row("sep_m", "C3_enhanced", "C2_standard_v2", "M2", "test"); b1 = row("sep_m", "C3_enhanced", "C2_standard_v2", "M1", "test")
    if a is not None:
        same = (b2 is not None and b1 is not None and np.sign(b2["diff"]) == np.sign(b1["diff"]))
        v = "inconclusive" if a.n < 10 else "held" if (sig(a) and same) else "partly" if (a["diff"] > 0 and (sig(a) or same)) else "failed"
        V.append(("H4", v, f"M2 separated-rate C3-C0 diff={a["diff"]:.3f} CI[{a.ci_lo:.3f},{a.ci_hi:.3f}] holm_p={a.holm_p:.3g}; C3-C2 sign M2 {np.sign(b2["diff"]) if b2 is not None else 'na'} vs M1 {np.sign(b1["diff"]) if b1 is not None else 'na'}; population: see results/population.csv"))
    # H5
    g = {}
    for s in ("dev", "test"):
        r = row("robust", "C3_enhanced", "C0_none", "M2", s); g[s] = r
    if g["dev"] is not None and g["test"] is not None:
        t_, d_ = g["test"], g["dev"]; v = "held" if (t_.ci_lo > 0 and t_["diff"] >= 0.5 * d_["diff"]) else "partly" if t_["diff"] > 0 else "failed"
        V.append(("H5", v if t_.n >= 10 else "inconclusive", f"robust-rate gain C3-C0 dev {d_["diff"]:.3f} (n={d_.n}) vs test {t_["diff"]:.3f} CI[{t_.ci_lo:.3f},{t_.ci_hi:.3f}] (n={t_.n}); gap {d_["diff"] - t_["diff"]:.3f}"))
    # H6
    r0, r2 = row("critical_acc", "C3_enhanced", "C0_none", "M2", "test"), row("critical_acc", "C3_enhanced", "C2_standard_v2", "M2", "test")
    if r0 is not None and r2 is not None:
        v = "held" if sig(r0) and sig(r2) else "partly" if (r0["diff"] > 0 or r2["diff"] > 0) and (sig(r0) or sig(r2)) else "failed"
        V.append(("H6", v if r0.n >= 10 else "inconclusive", f"critical-state accuracy C3-C0 {r0["diff"]:.3f} CI[{r0.ci_lo:.3f},{r0.ci_hi:.3f}] holm_p={r0.holm_p:.3g} (n={r0.n}); C3-C2 {r2["diff"]:.3f} CI[{r2.ci_lo:.3f},{r2.ci_hi:.3f}] holm_p={r2.holm_p:.3g}"))
    else: V.append(("H6", "inconclusive", "task not defined in enough cells"))
    # H7
    if abl is not None and not abl.empty:
        j = abl[abl.metric == "J"]; res = [(r.b, r.diff, r.ci_lo, r.holm_p) for r in j.itertuples()]
        ok = [x for x in res if x[1] > 0 and x[2] > 0 and x[3] < 0.05]
        v = "held" if len(ok) == len(res) else "partly" if ok else "failed"
        V.append(("H7", v, "; ".join(f"{b}: J(full)-J(abl)={d:+.4f} CI_lo={lo:+.4f} holm_p={p:.3g}" for b, d, lo, p in res) + "  (ablations are eval-side reimplementations: approximation)"))
    else: V.append(("H7", "inconclusive", "ablations not run"))
    # H8
    r = row("spearman", "C3_enhanced", "C2_standard_v2", "M2", "test")
    if r is not None: V.append(("H8", "inconclusive" if r.n < 10 else "held" if sig(r) else "failed", f"Spearman(A,C) C3-C2 diff={r["diff"]:.4f} (C3 {r.mean_a:.3f} vs C2 {r.mean_b:.3f}) CI[{r.ci_lo:.4f},{r.ci_hi:.4f}] holm_p={r.holm_p:.3g} n={r.n}"))
    return pd.DataFrame(V, columns=["hypothesis", "verdict", "evidence"])

def agreement(df):
    d = with_c6_mean(df); d = d[(d.model == "M2") & (d.sev > 0) & ~d.cond.str.startswith("A") & ~d.cond.isin(["C6_random_mean"])]
    cols = [c for c in HEAD + ["ms_ssim", "psnr", "oklab_de", "cam16ucs_de", "grad_corr", "hue_wasserstein", "kendall", "confusion_area", "distinguishable_colours", "expected_disc", "mi_class_colour"] if c in d]
    M = d.groupby("cond")[cols].mean(numeric_only=True).dropna(axis=1, how="any")
    for c in M: M[c] = -M[c] if c in LOWER_BETTER else M[c]
    return M.corr(method="spearman"), M

def threshold_sweep(df):
    d = with_c6_mean(df); d = d[(d.model == "M2") & (d.sev > 0) & ~d.cond.str.startswith("A")]; out = []
    for t in range(6, 21, 2):
        for m in ("robust", "sep_m"):
            col = f"{m}_T{t}"
            if col in d: g = d.groupby("cond")[col].mean(); out.append(dict(T=t, metric=m, **g.to_dict()))
    t = pd.DataFrame(out)
    if t.empty: return t
    conds = [c for c in t.columns if c.startswith("C")]
    t["order"] = t.apply(lambda r: " > ".join(sorted(conds, key=lambda c: -r[c])), axis=1); return t

if __name__ == "__main__":
    RES.mkdir(exist_ok=True); (RES / "tables").mkdir(exist_ok=True)
    df = load(); df.to_csv(RES / "cells_all.csv", index=False); d = with_c6_mean(df)
    d.groupby(["split", "model", "cond"]).mean(numeric_only=True).to_csv(RES / "condition_means.csv")
    comp = all_comparisons(d); comp.to_csv(RES / "comparisons_all.csv", index=False)
    abl = ablation_table(d); abl.to_csv(RES / "ablations.csv", index=False)
    V = verdicts(d, comp, abl); V.to_csv(RES / "verdicts.csv", index=False); print(V.to_string())
    A, M = agreement(df); A.to_csv(RES / "metric_agreement.csv"); M.to_csv(RES / "condition_ranking_metrics.csv")
    threshold_sweep(df).to_csv(RES / "threshold_sweep.csv", index=False)
