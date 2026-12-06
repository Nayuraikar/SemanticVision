"""R8 (PREREG_V3_2 10): (1) speedup baselines: sequential C++ build vs Python reference, both reported; (2) WEAK scaling (candidates replicated k = threads; efficiency T1(b0)/Tk(k*b0));
(3) compute-bound probe: arithmetic intensity varied by subsampling the pairs at fixed colours (input bytes constant, flops per input byte proportional to the pair fraction).
Uses the repository harness (native/harness.py, bench/pagp_cpu.py helpers) read-only. Idle machine only (the caller checks load < 1.5). usage: python docs/final_eval_v3/v3_2/code/pagp_v32.py [--quick]"""
import sys, os, json, time, subprocess, pathlib, numpy as np, pandas as pd
ROOT = pathlib.Path(__file__).resolve().parents[4]; sys.path.insert(0, str(ROOT)); os.chdir(ROOT)
from native import harness as H
import bench.pagp_cpu as P
OUT = ROOT / "docs" / "final_eval_v3" / "v3_2" / "data" / "pagp_v32"; OUT.mkdir(parents=True, exist_ok=True)
QUICK = "--quick" in sys.argv; ROUNDS = 1 if QUICK else 5; REPS = 2 if QUICK else 4; SEED = 20261129
def bench(binary, case, options, warm=1):
    w = OUT / f"{case.name}.workload.bin"; w.write_bytes(H.pack_workload(case.rgb, case.observers, case.pairs, case.white_xyz))
    r = subprocess.run([str(binary), "bench", str(w), str(OUT / "timed.bin"), "--warmup", str(warm), "--reps", str(REPS), *options], capture_output=True, text=True, env=P.clean_env())
    if r.returncode: raise SystemExit(r.stderr[:300])
    return [int(x[3:]) for x in r.stdout.split() if x.startswith("ns=")], int(r.stdout.split("threads_used=")[1].split()[0])
def boot(a, b, n=10000):
    rng = np.random.default_rng(31337); a, b = np.asarray(a, float), np.asarray(b, float); ra = np.median(a[rng.integers(0, len(a), (n, len(a)))], 1); rb = np.median(b[rng.integers(0, len(b), (n, len(b)))], 1); r = ra / rb
    return float(np.median(a) / np.median(b)), float(np.percentile(r, 2.5)), float(np.percentile(r, 97.5))
H.build(); binary = H.BUILD / "pagp_kernel"; app = {c.name: c for c in P.W.captured()}; night, day = app["app_traffic_night"], app["app_viewer_traffic_150"]
base = H.Case("night_all", night.source, night.rgb, night.observers, night.pairs, night.white_xyz, night.ref_de00, night.ref_lab)
state0 = P.machine_state(); print("load", state0["loadavg"], flush=True); rows = {}
rng = np.random.default_rng(SEED)
# ---- (1) Python reference vs sequential C++ (same scope: perceive + dE2000 for every candidate/observer/pair; C++ timed region includes validation + allocation)
res = []
for nm, c in (("day_all", day), ("night_all", night)):
    tp = []
    for _ in range(3 if not QUICK else 1):
        t0 = time.perf_counter(); lab = H.reference_lab(c.rgb, c.observers, c.white_xyz); H.reference_de00(lab, c.pairs); tp.append(time.perf_counter() - t0)
    cc = H.Case(nm, c.source, c.rgb, c.observers, c.pairs, c.white_xyz, c.ref_de00, c.ref_lab); ns = {}
    for cfg, opt in (("seq", []), ("neon", ["--backend", "neon"]), ("omp4-static", H.omp_options(4)), ("omp8-static", H.omp_options(8)), ("omp10-guided", H.omp_options(10, "guided"))):
        s = []
        for _ in range(ROUNDS): s += bench(binary, cc, opt)[0]
        ns[cfg] = np.array(s) / 1e9
    for cfg, s in ns.items():
        r_seq = boot(ns["seq"], s); r_py = boot(np.array(tp), s)
        res.append(dict(workload=nm, config=cfg, distances=int(c.ref_de00.size), median_s=float(np.median(s)), speedup_vs_seqC=r_seq[0], seqC_lo=r_seq[1], seqC_hi=r_seq[2], speedup_vs_python=r_py[0], py_lo=r_py[1], py_hi=r_py[2], python_median_s=float(np.median(tp)), python_reps=len(tp)))
pd.DataFrame(res).to_csv(OUT / "speedup_baselines.csv", index=False); print(pd.DataFrame(res).round(3).to_string(index=False), flush=True)
# ---- (2) weak scaling
ws, samples = [], {}
def rep(case, k): return H.Case(f"{case.name}_x{k}", case.source, np.tile(case.rgb, (k, 1, 1)), case.observers, case.pairs, case.white_xyz, np.tile(case.ref_de00, (k, 1, 1)), np.tile(case.ref_lab, (k, 1, 1, 1)))
KS = (1, 2, 4, 8); cases = {k: rep(base, k) for k in KS}
exp = H.run_kernel(binary, cases[1], OUT / "gate")[0].tobytes()      # gate: omp output = seq output on the replicated workload (k copies of the same batches)
for k in (2, 8):
    a = H.run_kernel(binary, cases[k], OUT / "gate", H.omp_options(k))[0]; b = H.run_kernel(binary, cases[k], OUT / "gate")[0]
    assert a.tobytes() == b.tobytes(), f"weak-scaling gate failed k={k}"
for rnd in range(ROUNDS):
    for k in rng.permutation(KS):
        for cfg, opt in ((f"omp{k}-static", H.omp_options(int(k))), ("seq", [])):
            s, tu = bench(binary, cases[int(k)], opt); samples.setdefault((int(k), cfg), []).extend(np.array(s) / 1e9)
t1 = np.array(samples[(1, "omp1-static")])
for k in KS:
    tk = np.array(samples[(k, f"omp{k}-static")]); e, lo, hi = boot(t1, tk); ts = np.array(samples[(k, "seq")]); ws.append(dict(k=k, threads=k, distances=int(cases[k].ref_de00.size), t_omp_s=float(np.median(tk)), weak_eff=e, eff_lo=lo, eff_hi=hi, t_seq_s=float(np.median(ts)), seq_per_unit_s=float(np.median(ts)) / k, n_samples=len(tk)))
pd.DataFrame(ws).to_csv(OUT / "weak_scaling.csv", index=False); print(pd.DataFrame(ws).round(3).to_string(index=False), flush=True)
# ---- (3) arithmetic-intensity probe
fr = (1 / 16, 1 / 8, 1 / 4, 1 / 2, 1.0); pr = []; cp = {}
for f in fr:
    sel = np.sort(np.random.default_rng(SEED).permutation(len(base.pairs))[: max(1, int(len(base.pairs) * f))]); cp[f] = H.Case(f"night_p{f:.4f}", base.source, base.rgb, base.observers, base.pairs[sel], base.white_xyz, base.ref_de00[:, :, sel], base.ref_lab)
sm = {}
for rnd in range(ROUNDS):
    for f in rng.permutation(fr):
        for cfg, opt in (("seq", []), ("omp8-static", H.omp_options(8))): sm.setdefault((float(f), cfg), []).extend(np.array(bench(binary, cp[float(f)], opt)[0]) / 1e9)
in_bytes = base.rgb.size * 8
for cfg in ("seq", "omp8-static"):
    x = np.array([np.log(cp[f].ref_de00.size) for f in fr]); y = np.array([np.log(np.median(sm[(f, cfg)])) for f in fr]); sl = float(np.polyfit(x, y, 1)[0])
    for f in fr: pr.append(dict(config=cfg, pair_fraction=f, distances=int(cp[f].ref_de00.size), median_s=float(np.median(sm[(f, cfg)])), ns_per_distance=float(np.median(sm[(f, cfg)])) * 1e9 / cp[f].ref_de00.size, input_rgb_bytes=in_bytes, out_bytes=int(cp[f].ref_de00.size * 8), loglog_slope_time_vs_distances=sl))
pr = pd.DataFrame(pr); pr.to_csv(OUT / "intensity_probe.csv", index=False); print(pr.round(4).to_string(index=False), flush=True)
a = np.zeros(2 ** 26); t0 = time.perf_counter(); b = a.copy(); bw = 2 * a.nbytes / (time.perf_counter() - t0) / 1e9
full = pr[(pr.config == "omp8-static") & (pr.pair_fraction == 1.0)].iloc[0]; traffic = (in_bytes + full.out_bytes) / full.median_s / 1e9
json.dump(dict(numpy_copy_bandwidth_GBs=bw, lower_bound_traffic_GBs_omp8_full=traffic, traffic_fraction_of_bw=traffic / bw, before=state0, after=P.machine_state()), open(OUT / "bandwidth_and_state.json", "w"), indent=1, default=str)
print("copy bandwidth GB/s", round(bw, 1), "| lower-bound traffic omp8 full GB/s", round(traffic, 3), "| fraction", round(traffic / bw, 4))
