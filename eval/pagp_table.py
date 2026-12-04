"""PAGP reporting table from SAVED sessions only (bench/results/pagp_gpu/*/summary.csv, bench/results/pagp_verify/*/report.csv). No new timing, no cross-paper numbers.
Derived columns: throughput = distances / median; speedup and efficiency are the saved columns (efficiency saved only for omp configs = speedup / threads); bit-exactness from verify."""
import pandas as pd, pathlib, json
ROOT = pathlib.Path(__file__).resolve().parents[1]; B = ROOT / "bench/results"; OUT = ROOT / "eval/results"
SESS = ["20261202-043634", "20261203-002429"]; CFG = ["seq", "neon", "omp4-static", "omp10-guided", "metal", "hybrid-75", "hybrid-policy"]
rows = []
for s in SESS:
    d = pd.read_csv(B / "pagp_gpu" / s / "summary.csv"); env = json.loads((B / "pagp_gpu" / s / "env.json").read_text())
    for r in d[d.config.isin(CFG)].itertuples():
        rows.append(dict(session=s, workload=r.workload, size=r.size, distances=int(r.distances), config=r.config, threads=int(r.threads_used), median_ms=r.median_us / 1000, p95_ms=r.p95_us / 1000, speedup=r.speedup,
                         efficiency=r.efficiency, throughput_Mdist_s=r.distances / r.median_us, max_abs_de00_vs_seq=r.max_abs_de00_vs_seq, samples=int(r.samples)))
t = pd.DataFrame(rows); t.to_csv(OUT / "pagp_table_full.csv", index=False)
v = pd.read_csv(B / "pagp_verify/20261202-194633-verify/report.csv")
ver = v.groupby("kind").agg(runs=("config", "size"), bit_identical=("bit_identical", "sum"), outside_tolerance=("outside_tolerance_vs_seq", "sum"), worst_diff_seq_de00=("max_diff_seq_de00", "max"), worst_diff_seq_lab=("max_diff_seq_lab", "max")); ver.to_csv(OUT / "pagp_verify_summary.csv")
f = lambda x, n=2: "" if pd.isna(x) else f"{x:.{n}f}"
md = []
for s in SESS:
    md.append(f"\nSession `{s}` (median ms; speedup vs seq; parallel efficiency = speedup/threads, saved for OpenMP configs only; throughput in M distances/s; max |dE00 - seq|)\n")
    md.append("| workload | distances | config | thr | median ms | speedup | eff. | Mdist/s | max abs dE00 vs seq |\n|---|---|---|---|---|---|---|---|---|")
    x = t[(t.session == s)]; order = x.drop_duplicates("workload").sort_values("distances")
    for w in order.workload:
        if w in ("day150_b1", "day150_b6", "day150_b27", "night_b1", "night_b27", "day150_all", "fog_all", "night_all", "syn_large"):
            for r in x[x.workload == w].set_index("config").loc[[c for c in CFG if c in set(x[x.workload == w].config)]].reset_index().itertuples():
                md.append(f"| {r.workload} | {r.distances} | {r.config} | {r.threads} | {f(r.median_ms, 3)} | {f(r.speedup)} | {f(r.efficiency)} | {f(r.throughput_Mdist_s, 1)} | {r.max_abs_de00_vs_seq:.1e} |")
md.append("\nBit-exactness (verify run 20261202-194633, `bench/results/pagp_verify`): \n\n" + "| kind | runs | bit-identical to seq | outside tolerance | worst diff vs seq (dE00) | worst diff vs seq (Lab) |\n|---|---|---|---|---|---|\n" + "\n".join(f"| {k} | {int(r.runs)} | {int(r.bit_identical)} | {int(r.outside_tolerance)} | {r.worst_diff_seq_de00:.1e} | {r.worst_diff_seq_lab:.1e} |" for k, r in ver.iterrows()))
(OUT / "pagp_table.md").write_text("\n".join(md)); print("\n".join(md)[:3000])
