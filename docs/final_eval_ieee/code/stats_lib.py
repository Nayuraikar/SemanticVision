"""Scene-level statistics (frozen: config/frozen_config.json). Unit = scene."""
import itertools, numpy as np
BOOT_SEED, PERM_SEED, NBOOT = 20270601, 20270602, 10000
def boot_ci(x, f=np.mean, n=NBOOT, seed=BOOT_SEED, alpha=0.05):
    x = np.asarray(x, float); x = x[~np.isnan(x)]
    if len(x) < 2: return (np.nan, np.nan)
    rng = np.random.default_rng(seed); idx = rng.integers(0, len(x), (n, len(x))); v = np.array([f(x[i]) for i in idx]) if f is not np.mean else x[idx].mean(1)
    return tuple(np.quantile(v, [alpha / 2, 1 - alpha / 2]))
def boot_ci_pair(num, den, n=NBOOT, seed=BOOT_SEED):
    """ratio-of-means CI for R_cc: num=(R_m - R_r) per scene, den=(1 - R_r) per scene; resample scenes jointly."""
    num, den = np.asarray(num, float), np.asarray(den, float); rng = np.random.default_rng(seed); idx = rng.integers(0, len(num), (n, len(num)))
    v = num[idx].mean(1) / den[idx].mean(1); return tuple(np.quantile(v, [0.025, 0.975]))
def signflip_p(d, seed=PERM_SEED, nmax=20000):
    """exact two-sided sign-flip permutation p for mean(d)=0 (exact enumeration for n<=14, else Monte Carlo)."""
    d = np.asarray(d, float); d = d[~np.isnan(d)]; n = len(d)
    if n < 2 or np.all(d == 0): return np.nan
    obs = abs(d.mean())
    if n <= 14:
        s = np.array(list(itertools.product([-1, 1], repeat=n))); m = np.abs((s * d).mean(1))
        return float((m >= obs - 1e-12).mean())
    rng = np.random.default_rng(seed); s = rng.choice([-1, 1], (nmax, n)); m = np.abs((s * d).mean(1)); return float((np.sum(m >= obs - 1e-12) + 1) / (nmax + 1))
def min_p(n): return 2.0 / 2 ** n if n <= 14 else np.nan
def hedges_dz(d):
    d = np.asarray(d, float); d = d[~np.isnan(d)]; n = len(d)
    if n < 3 or d.std(ddof=1) == 0: return np.nan
    J = 1 - 3 / (4 * (n - 1) - 1); return float(d.mean() / d.std(ddof=1) * J)
def holm(ps):
    ps = np.asarray(ps, float); out = np.full(len(ps), np.nan); ok = np.where(~np.isnan(ps))[0]
    if not len(ok): return out
    o = ok[np.argsort(ps[ok])]; m = len(o); run = 0.0
    for r, i in enumerate(o): run = max(run, (m - r) * ps[i]); out[i] = min(1.0, run)
    return out
def paired(a, b):
    """a,b: per-scene arrays (same scene order). returns dict mean diff, CI, p, dz, k/n."""
    d = np.asarray(a, float) - np.asarray(b, float); ok = ~np.isnan(d); d = d[ok]; lo, hi = boot_ci(d)
    return dict(n=int(len(d)), diff=float(d.mean()) if len(d) else np.nan, ci_lo=lo, ci_hi=hi, p=signflip_p(d), p_min=min_p(len(d)), dz=hedges_dz(d), k_pos=int((d > 0).sum()), k_neg=int((d < 0).sum()))
