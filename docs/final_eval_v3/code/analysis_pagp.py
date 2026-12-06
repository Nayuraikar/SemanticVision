"""CONFIRMATORY-V3.1 PAGP analysis: p50/p95/p99, bootstrap 95% CI of the median, speedup/efficiency vs seq and vs omp1 with CI, strong scaling, throttling flag, roofline-style throughput. usage: analysis_pagp.py"""
import glob, json, pathlib, numpy as np, pandas as pd
D = pathlib.Path(__file__).resolve().parents[1]; rng = np.random.default_rng(31337)
def ci(x, f=np.median, B=2000):
    x = np.asarray(x); b = [f(rng.choice(x, len(x))) for _ in range(B)]; return np.percentile(b, [2.5, 97.5])
def ratio_ci(a, b, B=2000):
    a, b = np.asarray(a), np.asarray(b); r = [np.median(rng.choice(a, len(a))) / np.median(rng.choice(b, len(b))) for _ in range(B)]; return np.percentile(r, [2.5, 97.5])
def cpu():
    s = pd.read_csv(D / "data/pagp_cpu_v3/samples.csv"); env = json.load(open(D / "data/pagp_cpu_v3/env.json")); sm = pd.read_csv(D / "data/pagp_cpu_v3/summary.csv"); rows = []
    for (w, c), g in s.groupby(["workload", "config"], sort=False):
        us = g.ns.values / 1e3; lo, hi = ci(us); base = s[(s.workload == w) & (s.config == "seq")].ns.values; o1 = s[(s.workload == w) & (s.config == "omp1-static")].ns.values
        t = int(sm[(sm.workload == w) & (sm.config == c)].threads_used.iloc[0]); sp = np.median(base) / np.median(g.ns.values); l, h = ratio_ci(base, g.ns.values)
        sp1 = (np.median(o1) / np.median(g.ns.values)) if len(o1) else np.nan
        rows.append(dict(workload=w, size=g["size"].iloc[0], config=c, threads=t, n=len(us), p50_us=np.median(us), p50_lo=lo, p50_hi=hi, p95_us=np.percentile(us, 95), p99_us=np.percentile(us, 99),
                         speedup_vs_seq=sp, sp_lo=l, sp_hi=h, speedup_vs_omp1=sp1, eff_vs_omp1=(sp1 / t if c.startswith("omp") and t > 1 and o1.size else np.nan)))
    r = pd.DataFrame(r if False else rows); r = r.merge(sm[["workload", "config", "B", "E", "M", "P", "distances"]], on=["workload", "config"]); r.to_csv(D / "data/pagp_cpu_v3_analysis.csv", index=False)
    r["us_per_distance_ns"] = r.p50_us * 1e3 / r.distances; r.to_csv(D / "data/pagp_cpu_v3_analysis.csv", index=False)
    print("min samples per config:", r.n.min(), "| configs under 30:", int((r.n < 30).sum()))
    pd.set_option("display.width", 250)
    for w in ["night_all", "day_all", "syn_large", "night_b27", "day_b6"]:
        x = r[(r.workload == w)]; print("\n", w, "(distances %d)" % x.distances.iloc[0]); print(x[["config", "threads", "n", "p50_us", "p50_lo", "p50_hi", "p95_us", "p99_us", "speedup_vs_seq", "sp_lo", "sp_hi", "eff_vs_omp1"]].round(3).to_string(index=False))
    th = str(env.get("before", {}).get("thermal")) + " || " + str(env.get("after", {}).get("thermal")); print("\nthermal before||after:", th, "| loadavg before/after:", env["before"]["loadavg"], env["after"]["loadavg"])
    st = r[r.config.str.match(r"omp\d+-static")]; print("\nstrong scaling (efficiency vs omp1) large workloads:"); print(st[st["size"] == "large"].pivot(index="workload", columns="threads", values="eff_vs_omp1").round(2).to_string())
    return r
r = cpu()
g = sorted(glob.glob(str(D / "data/pagp_gpu_v3/*/summary.csv")))[-1]; gs = pd.read_csv(g); print("\nGPU summary (%s)" % g.split("/")[-2]); print(gs.drop(columns=[c for c in gs.columns if c.endswith("_ms") and c not in ("gpu_ms",)], errors="ignore").head(60).round(3).to_string())
gsm = pd.read_csv(g.replace("summary", "samples")); gg = gsm.groupby(["workload", "config"]).ns.agg(n="count", p50=lambda x: np.median(x) / 1e3, p95=lambda x: np.percentile(x, 95) / 1e3, p99=lambda x: np.percentile(x, 99) / 1e3).reset_index(); gg.to_csv(D / "data/pagp_gpu_v3_analysis.csv", index=False); print("gpu min n:", gg.n.min(), "configs <30:", int((gg.n < 30).sum()))
