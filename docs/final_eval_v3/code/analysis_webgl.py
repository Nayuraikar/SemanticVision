"""CONFIRMATORY Phase E / A2 / V5 analysis. matrix rows (run*.jsonl): V5 rendered-vs-predicted (Pearson r, MAD solver_R_all vs rend_R_all), between-repeat SD, B1 vs Enhanced vs Standard rendered R_all (paired over cells, mean over repeats),
INTEGRITY_DE false refusals in B1 cells (Wilson CI); tamper rows (stress_t1.jsonl): catch rate by mode (Wilson CI). usage: analysis_webgl.py"""
import sys, json, glob, pathlib, numpy as np, pandas as pd
D = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import stats_v3 as ST
pd.set_option("display.width", 250)
def wilson(k, n, z=1.96):
    if n == 0: return (np.nan, np.nan)
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return (c - h, c + h)
rows = []
for f in sorted(glob.glob(str(D / "data/webgl/rows/run*.jsonl"))):
    for ln in open(f):
        if ln.strip():
            r = json.loads(ln); r["rep"] = pathlib.Path(f).stem; rows.append(r)
m = pd.DataFrame(rows); m = m[m.variant.isin(["standard", "enhanced", "b1"])]; K = ["scene", "kind", "severity"]
print("matrix rows:", len(m), "| reps:", sorted(m.rep.unique()), "| cells:", m.groupby(K).ngroups, "| rows per cell x variant min/max:", m.groupby(K + ["variant"]).size().min(), m.groupby(K + ["variant"]).size().max())
print("unsettled rows:", int((~m.settled.astype(bool)).sum()))
for v, g in m.groupby("variant"):
    ok = g.dropna(subset=["solver_R_all", "rend_R_all"]); r = np.corrcoef(ok.solver_R_all, ok.rend_R_all)[0, 1] if ok.solver_R_all.std() > 0 and ok.rend_R_all.std() > 0 else np.nan
    print(f"V5 {v:9s} n={len(ok)} mean solver R_all {ok.solver_R_all.mean():.3f} rendered {ok.rend_R_all.mean():.3f} | Pearson r {r:.3f} | MAD {np.abs(ok.solver_R_all - ok.rend_R_all).mean():.3f}")
sd = m.groupby(K + ["variant"]).rend_R_all.std().groupby("variant").mean(); print("mean between-repeat SD of rendered R_all per cell:", sd.round(4).to_dict())
c = m.groupby(K + ["variant"]).rend_R_all.mean().unstack(); c = c.dropna(subset=[x for x in ("b1", "enhanced") if x in c])
print("\ncells with all variants:", len(c)); out = []
for a, b in (("b1", "enhanced"), ("b1", "standard")):
    if a in c and b in c:
        k = list(c.index); r = ST.paired_test(c[a].values, c[b].values, k, [t[0] for t in k], "greater"); r.update(a=a, b=b); out.append(r)
if out: print(pd.DataFrame(out)[["a", "b", "n", "mean_a", "mean_b", "diff", "ci_lo", "ci_hi", "p", "cliff", "scenes_agree"]].round(4).to_string())
b1 = m[m.variant == "b1"]
n = len(b1); k = int(((b1.rejections.fillna(0) > 0) | b1.b1_rejected.fillna(False).astype(bool)).sum()); lo, hi = wilson(k, n); act = b1[b1.overridden.fillna(0) > 0]; k2 = int(((act.rejections.fillna(0) > 0) | act.b1_rejected.fillna(False).astype(bool)).sum()); lo2, hi2 = wilson(k2, len(act))
print(f"\nINTEGRITY_DE false refusals (unmodified B1, no fault injected): refused {k}/{n} cell-repeats Wilson95 [{lo:.3f},{hi:.3f}]; among cell-repeats where B1 actually overrode objects {k2}/{len(act)} [{lo2:.3f},{hi2:.3f}]; legacy harness predictor integrity_over>0 in {int((b1.integrity_over > 0).sum())}/{n} (engine acted on none of them if refused=0)")
tf = sorted(glob.glob(str(D / "data/webgl/rows/stress.jsonl")))
if tf:
    t = pd.DataFrame([json.loads(l) for f in tf for l in open(f) if l.strip()]); t = t[t.test == "tamper"] if "test" in t else t
    t = t[t.get("phase", "").astype(str).ne("first_readback")] if "phase" in t else t
    print("\ntamper rows:", len(t), "| rows with no victim (B1 overrode nothing, not a trial):", int((t["count"] == 0).sum())); t = t[t["count"] > 0]; print(t[[c for c in ("scene", "kind", "severity", "mode", "count", "rejections", "victims_still_drawn", "restored", "phase") if c in t]].head(8).to_string())
    for mode, g in t.groupby("mode"):
        caught = int((g.rejections > 0).sum()); n = len(g); lo, hi = wilson(caught, n); tot = int(g["count"].sum()); still = int(g.victims_still_drawn.sum()); lo2, hi2 = wilson(tot - still, tot)
        print(f"A2 mode {mode:9s}: cells caught (>=1 rejection) {caught}/{n} Wilson95 [{lo:.3f},{hi:.3f}] | victims no longer drawn after watch {tot-still}/{tot} Wilson95 [{lo2:.3f},{hi2:.3f}]")
