"""PAGP stage 3 benchmark: sequential, NEON, OpenMP, Metal and hybrid CPU+GPU on identical workloads.

  python -m bench.pagp_gpu            -> bench/results/pagp_gpu/<timestamp>/   (never overwrites)
  python -m bench.pagp_gpu --quick    smoke run, not for quoting
  python -m bench.pagp_gpu --repeat-check
                                      variation of identical settings across processes
                                      -> bench/results/pagp_gpu_repeat/<timestamp>/

Gate before timing: CPU outputs bit-identical to sequential; Metal/hybrid outputs within native/tolerances.py of both
sequential and Python. Every timed output must equal the gated output of that configuration.

HYBRID POLICY, rule fixed before measuring. Phase 1 measures TUNING workloads (viewer day frame 150, prefixes of 1..601
candidates, and syn_large). From phase 1 only:
  threshold T = geometric mean of (largest tuning size where the best CPU backend is at least as fast as every GPU
                path) and the next tuning size; 0 if a GPU path always wins, no GPU at all if one never does;
  fraction    = the GPU share in {0.25, 0.5, 0.75, 0.9, 1.0 (pure Metal)} with the highest geometric-mean speedup over
                tuning workloads of at least T distances.
Phase 2 measures HELD-OUT workloads (other scenes) including that fixed policy as 'hybrid-policy'.

Times (per call, steady_clock in the C++ process):
  end-to-end  the whole backend call: for GPU paths allocation, upload conversion, encoding, waiting, readback and the
              double-precision fallback included;
  kernel-only GPU paths: GPU execution time reported by Metal; CPU backends: the call itself;
  cold        one-time Metal setup (run-time shader compilation, pipelines) and the first call of each process.
Excluded everywhere: C++ compilation, process start, workload file reading, result writing and comparison.
Each (workload, configuration) runs in 3 separate processes in seeded random order; calls inside a process are back to
back after a warm-up, so neither a sleeping GPU nor sleeping CPU threads are measured. P/E core placement not fixed."""
from __future__ import annotations
import argparse
import csv
import dataclasses
import json
import subprocess
import time
from pathlib import Path

import numpy as np

from bench.pagp_cpu import clean_env, environment, first_batch, machine_state, summarise
from native import harness as H, workloads as W

SEED = 20261201
ROUNDS = 3
SIZES = {"tiny": (20, 100), "small": (15, 60), "medium": (3, 15), "large": (2, 5)}   # (warm-up, calls) per process
FRACTIONS = (0.25, 0.5, 0.75, 0.9)
OUT = Path("bench/results/pagp_gpu")
STAGES = ("alloc_ms", "upload_ms", "encode_ms", "gpu_ms", "wait_ms", "inflight_ms", "readback_ms", "fallback_ms",
          "fallback_pairs", "bytes_up", "bytes_down", "cpu_candidates", "gpu_candidates", "split_ms", "cpu_ms",
          "merge_ms")


def size_class(distances: int) -> str:
    return "tiny" if distances < 1000 else "small" if distances < 50_000 else "medium" if distances < 1_000_000 else "large"


def cpu_configs() -> dict:
    return {"seq": [], "neon": ["--backend", "neon"], "omp4-static": H.omp_options(4),
            "omp10-static": H.omp_options(10), "omp10-guided": H.omp_options(10, "guided")}


def base_configs() -> dict:
    return cpu_configs() | {"metal": ["--backend", "metal"]} | {
        f"hybrid-{int(f * 100):02d}": H.hybrid_options(f) for f in FRACTIONS} | {
        "hybrid-neon-50": H.hybrid_options(0.5, "neon")}


def is_gpu(name: str) -> bool:
    return name == "metal" or name.startswith("hybrid")


def prefix(case, candidates: int, tag: str):
    return H.Case(tag, case.source, case.rgb[:candidates], case.observers, case.pairs, case.white_xyz,
                  case.ref_de00[:candidates], case.ref_lab[:candidates])


def workload_sets():
    """-> (tuning, held_out): lists of Case. Fixed before measuring."""
    app = {c.name: c for c in W.captured()}
    day, other, night = app["app_viewer_traffic_150"], app["app_viewer_traffic_384"], app["app_traffic_night"]
    fog, toy = app["app_traffic_fog"], app["app_toy_scene"]
    syn = next(c for c in W.synthetic() if c.name == "syn_large")
    tuning = [prefix(day, n, f"day150_b{n}") for n in (1, 2, 3, 6, 12, 27, 54)]
    tuning += [prefix(day, len(day.rgb), "day150_all"), prefix(syn, len(syn.rgb), "syn_large")]
    held = [first_batch(toy, 6, "toy_b6"), first_batch(night, 1, "night_b1"), first_batch(other, 6, "day384_b6"),
            first_batch(other, 27, "day384_b27"), first_batch(night, 6, "night_b6"),
            first_batch(night, 27, "night_b27"), prefix(fog, len(fog.rgb), "fog_all"),
            prefix(other, len(other.rgb), "day384_all"), prefix(night, len(night.rgb), "night_all")]
    return tuning, held


def derive_policy(rows: list) -> dict:
    """rows: summary rows of the TUNING workloads only. Implements the rule in the module docstring."""
    by = {}
    for r in rows:
        by.setdefault((r["distances"], r["workload"]), {})[r["config"]] = r["median_us"]
    sizes = sorted(by)
    cpu_wins = [min(v for k, v in by[s].items() if not is_gpu(k)) <= min(v for k, v in by[s].items() if is_gpu(k))
                for s in sizes]
    if not any(cpu_wins):
        threshold = 0
    elif all(cpu_wins):
        return dict(threshold=None, fraction=0.0, reason="no GPU path beat the CPU on any tuning workload")
    else:
        last = max(i for i, w in enumerate(cpu_wins) if w)
        if last == len(sizes) - 1:
            return dict(threshold=None, fraction=0.0, reason="the CPU won at the largest tuning workload")
        threshold = int(round(float(np.sqrt(sizes[last][0] * sizes[last + 1][0]))))
    shares = {"hybrid-25": 0.25, "hybrid-50": 0.5, "hybrid-75": 0.75, "hybrid-90": 0.9, "metal": 1.0}
    score = {name: float(np.exp(np.mean([np.log(by[s]["seq"] / by[s][name]) for s in sizes if s[0] >= threshold])))
             for name in shares}
    best = max(score, key=score.get)
    return dict(threshold=threshold, fraction=shares[best], chosen=best,
                geometric_mean_speedup={k: round(v, 3) for k, v in score.items()},
                tuning_sizes_where_cpu_won=[s[0] for s, w in zip(sizes, cpu_wins) if w])


def parse_bench(text: str):
    """-> (header dict, list of per-call dicts with 'ns' and any stage times)."""
    head, calls = {}, []
    for line in text.splitlines():
        if line.startswith("ns="):
            calls.append(H.parse_stats(line))
        elif line.startswith(("backend=", "setup_ms=")):
            head.update(H.parse_stats(line))
    return head, calls


def gate(binary, case, options, name, seq, work):
    got = H.run_kernel(binary, case, work / "gate" / name, options)
    if H.compare(case, *got)["failures"]:
        raise SystemExit(f"gate: {case.name} {name} outside tolerance vs Python")
    if is_gpu(name):
        if H.compare(dataclasses.replace(case, ref_de00=seq[0], ref_lab=seq[1]), *got)["failures"]:
            raise SystemExit(f"gate: {case.name} {name} outside tolerance vs sequential")
    elif got[0].tobytes() != seq[0].tobytes() or got[1].tobytes() != seq[1].tobytes():
        raise SystemExit(f"gate: {case.name} {name} differs from sequential")
    error = float(np.abs(got[0] - seq[0]).max()) if seq[0].size else 0.0
    return got[0].tobytes(), error


def measure(binary, cases, configs, rounds, quick, work, rng, log):
    expected, errors = {}, {}
    for case in cases:
        seq = H.run_kernel(binary, case, work / "seq")
        for name, options in configs.items():
            expected[case.name, name], errors[case.name, name] = gate(binary, case, options, name, seq, work)
    log(f"gate passed: {len(expected)} (workload, configuration) pairs; worst GPU-path |dE00 - seq| = "
        f"{max(v for (_, n), v in errors.items() if is_gpu(n)):.2e}")
    samples, cold, threads = [], [], {}
    for rnd in range(rounds):
        jobs = [(case, name) for case in cases for name in configs]
        for k in rng.permutation(len(jobs)):
            case, name = jobs[k]
            size = size_class(case.ref_de00.size)
            warm, reps = (1, 2) if quick else SIZES[size]
            result = work / "timed.bin"
            r = subprocess.run([str(binary), "bench", str(work / "seq" / f"{case.name}.workload.bin"), str(result),
                                "--warmup", str(warm), "--reps", str(reps), *configs[name]],
                               capture_output=True, text=True, env=clean_env())
            if r.returncode or "unstable_repeats=0" not in r.stdout:
                raise SystemExit(f"{case.name} {name}: {r.stdout[:300]} {r.stderr}")
            if H.read_result(result).tobytes() != expected[case.name, name]:
                raise SystemExit(f"{case.name} {name}: timed output differs from the gated output")
            head, calls = parse_bench(r.stdout)
            threads[case.name, name] = int(head["threads_used"])
            cold.append(dict(workload=case.name, config=name, round=rnd, setup_ms=head["setup_ms"],
                             first_call_ms=head["first_ns"] / 1e6))
            samples += [dict(workload=case.name, size=size, config=name, round=rnd, ns=int(c["ns"]),
                             **{s: c.get(s, "") for s in STAGES}) for c in calls]
        log(f"  round {rnd + 1}/{rounds} done")
    rows = summarise(samples, threads)
    for row in rows:
        mine = [s for s in samples if s["workload"] == row["workload"] and s["config"] == row["config"]]
        for s in STAGES:
            values = [x[s] for x in mine if x[s] != ""]
            row[s] = float(np.median(values)) if values else ""
        # commit -> completion minus GPU execution: meaningful only when the host waits at once (pure Metal). In hybrid
        # the host first runs the CPU part, so that difference would contain CPU time; there, use wait_ms.
        row["launch_sync_ms"] = row["inflight_ms"] - row["gpu_ms"] if row["config"] == "metal" else ""
        row["kernel_only_us"] =row["gpu_ms"] * 1e3 if row["config"] == "metal" else (
            "" if is_gpu(row["config"]) else row["median_us"])
        case = next(c for c in cases if c.name == row["workload"])
        row.update(B=case.ref_de00.shape[0], M=case.ref_de00.shape[1], P=case.ref_de00.shape[2],
                   distances=int(case.ref_de00.size), efficiency=row["efficiency"],
                   max_abs_de00_vs_seq=errors[row["workload"], row["config"]])
    rows.sort(key=lambda r_: ([c.name for c in cases].index(r_["workload"]), list(configs).index(r_["config"])))
    return samples, rows, cold


def write_csv(path, table):
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(table[0]))
        w.writeheader()
        w.writerows(table)


def report(rows, log):
    names = []
    for r in rows:
        if r["workload"] not in names:
            names.append(r["workload"])
    for name in names:
        mine = [r for r in rows if r["workload"] == name]
        log(f"\n{name} distances={mine[0]['distances']} (B={mine[0]['B']} M={mine[0]['M']} P={mine[0]['P']})")
        for r in mine:
            extra = "" if r["gpu_ms"] == "" else (
                f" | gpu={r['gpu_ms']:.3f}ms enc={r['encode_ms']:.3f} up={r['upload_ms']:.3f} "
                f"back={r['readback_ms']:.3f} fallback={r['fallback_ms']:.3f}ms({int(r['fallback_pairs'])})"
                + (f" launch+sync={r['launch_sync_ms']:.3f}" if r["cpu_ms"] == "" else
                   f" cpu={r['cpu_ms']:.3f}ms waited_for_gpu={r['wait_ms']:.3f} split={r['split_ms']:.3f} "
                   f"merge={r['merge_ms']:.3f} cand cpu/gpu={int(r['cpu_candidates'])}/{int(r['gpu_candidates'])}"))
            log(f"  {r['config']:15s} median={r['median_us'] / 1e3:9.3f}ms p95={r['p95_us'] / 1e3:9.3f} "
                f"rounds=[{r['round_median_min_us'] / 1e3:.3f},{r['round_median_max_us'] / 1e3:.3f}] "
                f"speedup={r['speedup']:6.2f}{extra}")


def repeat_check(processes: int = 8) -> int:
    """How much do IDENTICAL settings differ from one process to the next? Median per process, alternating the
    configurations. -> bench/results/pagp_gpu_repeat/<timestamp>/repeat.csv"""
    out = Path(str(OUT) + "_repeat") / time.strftime("%Y%m%d-%H%M%S")
    out.mkdir(parents=True, exist_ok=False)
    binary = H.build()
    app = {c.name: c for c in W.captured()}
    night = app["app_traffic_night"]
    cases = [(first_batch(night, 6, "night_b6"), 60), (prefix(night, len(night.rgb), "night_all"), 5)]
    configs = {k: v for k, v in base_configs().items() if k in ("omp10-guided", "metal", "hybrid-90")}
    configs["hybrid-100"] = H.hybrid_options(1.0)
    rows, state = [], machine_state()
    for case, reps in cases:
        H.run_kernel(binary, case, out / "work")
        for k in range(processes):
            for name, options in configs.items():
                r = subprocess.run([str(binary), "bench", str(out / "work" / f"{case.name}.workload.bin"),
                                    str(out / "work" / "r.bin"), "--warmup", "3", "--reps", str(reps), *options],
                                   capture_output=True, text=True, env=clean_env())
                if r.returncode or "unstable_repeats=0" not in r.stdout:
                    raise SystemExit(f"{case.name} {name}: {r.stdout[:200]} {r.stderr}")
                ms = float(np.median([c["ns"] for c in parse_bench(r.stdout)[1]])) / 1e6
                rows.append(dict(workload=case.name, config=name, process=k, median_ms=ms))
        for name in configs:
            v = [x["median_ms"] for x in rows if x["workload"] == case.name and x["config"] == name]
            print(f"{case.name:10s} {name:13s} processes={len(v)} median_ms min={min(v):.3f} "
                  f"median={np.median(v):.3f} max={max(v):.3f} max/min={max(v) / min(v):.2f}")
    write_csv(out / "repeat.csv", rows)
    (out / "env.json").write_text(json.dumps(dict(before=state, after=machine_state()), indent=1))
    print(f"power: {state['power']}\nlow power mode: {state['low_power_mode']}  load: {state['loadavg']}\n-> {out}")
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m bench.pagp_gpu")
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--repeat-check", action="store_true")
    a = ap.parse_args(argv)
    if a.repeat_check:
        return repeat_check()
    out = Path(str(OUT) + ("_quick" if a.quick else "")) / time.strftime("%Y%m%d-%H%M%S")
    out.mkdir(parents=True, exist_ok=False)
    work = out / "work"
    lines = []

    def log(text):
        print(text, flush=True)
        lines.append(text)

    binary = H.build()
    if not H.has_gpu(binary):
        raise SystemExit("this build has no Metal backend")
    env, before = environment(), machine_state()
    log(f"power: {before['power']}\nlow power mode: {before['low_power_mode']}  load: {before['loadavg']}")
    rounds, rng = (1 if a.quick else ROUNDS), np.random.default_rng(SEED)
    tuning, held = workload_sets()

    log("phase 1: tuning workloads")
    s1, rows1, cold1 = measure(binary, tuning, base_configs(), rounds, a.quick, work, rng, log)
    policy = derive_policy(rows1)
    log(f"policy from tuning data: {json.dumps(policy)}")
    configs = base_configs()
    fraction, threshold = policy["fraction"], policy["threshold"]
    configs["hybrid-policy"] = H.hybrid_options(fraction, min_gpu=threshold if threshold is not None else 10 ** 12)

    log("phase 2: held-out workloads")
    s2, rows2, cold2 = measure(binary, held, configs, rounds, a.quick, work, rng, log)
    for tag, rows in (("tuning", rows1), ("held_out", rows2)):
        for r in rows:
            r["set"] = tag
    write_csv(out / "summary.csv", rows1 + [{k: r[k] for k in rows1[0]} for r in rows2])
    write_csv(out / "samples.csv", s1 + s2)
    write_csv(out / "cold.csv", cold1 + cold2)
    (out / "policy.json").write_text(json.dumps(policy, indent=1))
    (out / "env.json").write_text(json.dumps(dict(**env, quick=a.quick, rounds=rounds, sizes=SIZES, seed=SEED,
                                                  before=before, after=machine_state()), indent=1))
    report(rows1 + rows2, log)
    gpu_cold = [c for c in cold1 + cold2 if is_gpu(c["config"])]
    setups = sorted(c["setup_ms"] for c in gpu_cold)
    log(f"\ncold: Metal setup per process median={np.median(setups):.1f}ms min={setups[0]:.1f} max={setups[-1]:.1f} "
        f"(n={len(setups)})")
    (out / "report.txt").write_text("\n".join(lines) + "\n")
    print(f"\n-> {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
