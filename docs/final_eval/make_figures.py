import pandas as pd, numpy as np, glob, pathlib, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
R = pathlib.Path(__file__).resolve().parents[2]; D = R / "docs/final_eval/data"; F = R / "docs/final_eval/figures"; F.mkdir(exist_ok=True)
C = ["#4C78A8", "#F58518", "#54A24B", "#B279A2", "#E45756"]
raw = pd.read_csv(D / "bench/k3_ablation/k3_ablation_raw.csv"); f = raw[raw.metric == "f1"].copy(); f[["light", "rung"]] = f.arm.str.split("|", expand=True)
g = f.groupby(["light", "rung"]).value.mean().unstack()[["albedo", "sh2", "sh2_shadow", "sh2_cat16", "sh2_full"]]
ax = g.plot.bar(figsize=(8, 4), color=C); ax.set_ylabel("F1 (mean of 20 seeds)"); ax.set_title("K3 lighting ladder, fresh run"); plt.tight_layout(); plt.savefig(F / "k3_f1.png", dpi=130); plt.close()
w = pd.read_csv(D / "webgl_final/cells_final.csv"); p = w.pivot_table(index=["scene", "kind"], columns="variant", values="rend_R_all")[["standard", "enhanced", "b1"]]
p.plot.bar(figsize=(8, 4), color=C[:3]); plt.ylabel("rendered R_all (real WebGL, Metal)"); plt.title("Real-WebGL cells (n=1 per bar)"); plt.tight_layout(); plt.savefig(F / "webgl_rall.png", dpi=130); plt.close()
s = pd.read_csv(D / "server_latency.csv"); s = s[s["mode"].isin(["cold_sequential", "warm_sequential"])]
fig, ax = plt.subplots(figsize=(6, 4))
for i, (m, d) in enumerate(s.groupby("mode")): ax.errorbar(d.n_objects, d.p50_ms, yerr=[np.zeros(len(d)), d.p95_ms - d.p50_ms], marker="o", label=m, color=C[i], capsize=3)
ax.set_xlabel("objects"); ax.set_ylabel("ms (p50, bar to p95)"); ax.set_title("/correct latency"); ax.legend(); plt.tight_layout(); plt.savefig(F / "server_latency.png", dpi=130); plt.close()
c = pd.read_csv(D / "pagp_cpu_fresh/summary.csv"); fig, ax = plt.subplots(figsize=(6, 4))
for i, cfg in enumerate(["neon", "omp4-static", "omp10-static"]): d = c[c.config == cfg].sort_values("distances"); ax.plot(d.distances, d.speedup, marker=".", label=cfg, color=C[i])
ax.set_xscale("log"); ax.axhline(1, color="grey", lw=.5); ax.set_xlabel("distances per call"); ax.set_ylabel("speedup vs sequential C++"); ax.legend(); ax.set_title("PAGP CPU (M1)"); plt.tight_layout(); plt.savefig(F / "pagp_cpu_speedup.png", dpi=130); plt.close()
print(sorted(x.name for x in F.iterdir()))
