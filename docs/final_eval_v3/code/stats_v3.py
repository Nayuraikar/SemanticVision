"""Statistics for v3 as pre-registered (PREREG_V3.md section 7): cluster bootstrap over scenes (10000, rng 31337), paired Wilcoxon, Holm, Cliff's delta (paired), Cohen's d_z."""
import numpy as np, pandas as pd, scipy.stats as ss
RNG_SEED, NBOOT = 31337, 10000
def holm(p):
    p = np.asarray(p, float); o = np.argsort(p); m = len(p); adj = np.empty(m); run = 0.0
    for r, i in enumerate(o): run = max(run, (m - r) * p[i]); adj[i] = min(1.0, run)
    return adj
def cliff_paired(a, b):
    d = np.asarray(a) - np.asarray(b); n = len(d); return float(((d > 0).sum() - (d < 0).sum()) / n) if n else np.nan
def dz(d): d = np.asarray(d, float); return float(d.mean() / d.std(ddof=1)) if len(d) > 1 and d.std(ddof=1) > 0 else (0.0 if len(d) and d.mean() == 0 else np.nan)
def cluster_ci(d, groups, nboot=NBOOT, seed=RNG_SEED):
    d = np.asarray(d, float); g = pd.factorize(np.asarray(groups))[0]; k = g.max() + 1; s = np.bincount(g, d, k); c = np.bincount(g, None, k).astype(float)
    rng = np.random.default_rng(seed); idx = rng.integers(0, k, (nboot, k)); m = s[idx].sum(1) / c[idx].sum(1)
    return float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5))
def boot_ci(d, nboot=NBOOT, seed=RNG_SEED):
    d = np.asarray(d, float); rng = np.random.default_rng(seed); m = d[rng.integers(0, len(d), (nboot, len(d)))].mean(1); return float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5))
def wilcoxon(d, alternative="two-sided", shift=0.0):
    d = np.asarray(d, float) + shift; nz = d[d != 0]
    if len(nz) == 0: return 1.0, 0
    try: return float(ss.wilcoxon(nz, alternative=alternative).pvalue), int(len(d) - len(nz))
    except ValueError: return 1.0, int(len(d) - len(nz))
def paired_test(a, b, keys, groups, alternative="two-sided", null=0.0):
    """a, b arrays aligned; d = a - b. non-inferiority: null = -margin with alternative 'greater'."""
    a, b = np.asarray(a, float), np.asarray(b, float); ok = ~(np.isnan(a) | np.isnan(b)); a, b, groups = a[ok], b[ok], np.asarray(groups)[ok]; d = a - b
    if len(d) == 0: return dict(n=0)
    lo, hi = cluster_ci(d, groups) if len(set(groups)) > 1 else boot_ci(d)
    p, nzero = wilcoxon(d, alternative, shift=-null); sc = pd.Series(d).groupby(groups).mean(); sign = float(np.sign(d.mean()))
    agree = int((np.sign(sc) == sign).sum())
    return dict(n=len(d), n_scenes=len(sc), mean_a=float(a.mean()), mean_b=float(b.mean()), diff=float(d.mean()), ci_lo=lo, ci_hi=hi, p=p, n_zero=nzero, cliff=cliff_paired(a, b), dz=dz(d), scenes_agree=agree)
def bench_ci_pair(a, b, alternative="two-sided"):
    a, b = np.asarray(a, float), np.asarray(b, float); d = a - b; lo, hi = boot_ci(d); p, nz = wilcoxon(d, alternative)
    return dict(n=len(d), mean_a=float(a.mean()), mean_b=float(b.mean()), diff=float(d.mean()), ci_lo=lo, ci_hi=hi, p=p, n_zero=nz, cliff=cliff_paired(a, b), dz=dz(d))
def latex_table(df, caption, label, cols, fmt=None, status=""):
    fmt = fmt or {}; head = " & ".join(c.replace("_", r"\_") for c in cols)
    lines = [r"\begin{table}[t]\centering\small", rf"\caption{{{status} {caption}}}\label{{{label}}}", r"\begin{tabular}{" + "l" * len(cols) + "}", r"\toprule", head + r" \\", r"\midrule"]
    for _, r in df.iterrows():
        cells = []
        for c in cols:
            v = r[c]; f = fmt.get(c)
            cells.append(str(v).replace("_", r"\_") if isinstance(v, str) else (f.format(v) if f and pd.notna(v) else ("" if pd.isna(v) else (f"{v:.3g}" if isinstance(v, (float, np.floating)) else str(v)))))
        lines.append(" & ".join(cells) + r" \\")
    lines += [r"\bottomrule", r"\end{tabular}", r"\end{table}"]; return "\n".join(lines) + "\n"
