"""PAGP stage 2 CPU benchmark: sequential C++ vs OpenMP vs NEON on identical double-precision workloads.

  python -m bench.pagp_cpu            full run -> bench/results/pagp_cpu/  (OVERWRITES it: copy it first;
                                      about 6 minutes on the M4 used)
  python -m bench.pagp_cpu --quick    smoke run (not for quoting) -> bench/results/pagp_cpu_quick/

Gate: before any timing, every configuration must reproduce the sequential output bit for bit on every benchmark
workload, and the sequential output must match Python within native/tolerances.py. Otherwise nothing is timed.
Timed region (inside the C++ process, steady_clock): one backend call = validation + result allocation + calculation.
Excluded: compilation, process start, reading and writing files, comparing and freeing results.
Each (workload, configuration) is run in `rounds` separate processes, in a seeded random order that interleaves
configurations, each with its own warm-up; all samples are pooled. Calls are back to back, so OpenMP worker threads
are already awake: a first call after idle would cost more and is NOT measured. No settings were tuned from results."""
from __future__ import annotations
import argparse
import csv
import json
import os
import platform
import subprocess
import time
from pathlib import Path

import numpy as np

from native import harness as H, workloads as W

SEED = 20261129
ROUNDS = 3
SIZES = {"small": (50, 300), "medium": (3, 20), "large": (2, 7)}      # (warm-up, measured calls) per process
OUT = Path("bench/results/pagp_cpu")


def configs() -> dict:
    """name -> (binary variant, options). The thread counts and two schedules were fixed before measuring."""
    c = {"seq": ("", []), "seq-novec": ("_novec", []), "neon": ("", ["--backend", "neon"])}
    c |= {f"omp{t}-static": ("", H.omp_options(t)) for t in H.THREAD_COUNTS}
    c |= {f"omp{t}-guided": ("", H.omp_options(t, "guided")) for t in (4, 10)}
    return c


FORCED = {f"omp{t}-forced": ("", H.omp_options(t, min_parallel=0)) for t in (4, 10)}   # small workloads: overhead


def first_batch(case, size: int, tag: str):
    """One real solver batch of `size` candidates cut out of a captured case (the first of that size)."""
    start = 0
    for n in case.meta["batch_sizes"]:
        if n == size:
            return H.Case(tag, case.source, case.rgb[start:start + n], case.observers, case.pairs, case.white_xyz,
                          case.ref_de00[start:start + n], case.ref_lab[start:start + n])
        start += n
    raise ValueError(f"{case.name} has no batch of {size}")


def perception_only(case):
    """Same colours and observers with zero pairs: the colour pipeline without CIEDE2000."""
    none = np.zeros((0, 2), np.int64)
    return H.Case(case.name + "_perception", case.source, case.rgb, case.observers, none, case.white_xyz,
                  case.ref_de00[:, :, :0], case.ref_lab)


def bench_workloads() -> list:
    """-> [(size class, Case)]. Fixed before measuring."""
    app = {c.name: c for c in W.captured()}
    large_syn = next(c for c in W.synthetic() if c.name == "syn_large")
    day, night, toy = app["app_viewer_traffic_150"], app["app_traffic_night"], app["app_toy_scene"]
    pick = lambda c, n, tag: first_batch(c, n, tag)
    whole = lambda c, tag: H.Case(tag, c.source, c.rgb, c.observers, c.pairs, c.white_xyz, c.ref_de00, c.ref_lab)
    out = [("small", pick(toy, 6, "toy_b6")), ("small", pick(day, 1, "day_b1")), ("small", pick(day, 6, "day_b6")),
           ("small", pick(day, 27, "day_b27")), ("small", pick(night, 6, "night_b6")),
           ("medium", pick(night, 27, "night_b27")), ("medium", whole(day, "day_all")),
           ("large", whole(night, "night_all")), ("large", whole(large_syn, "syn_large"))]
    return out + [("large", perception_only(c)) for size, c in out[-2:]]


def applicable(case, size) -> dict:
    if case.name.endswith("_perception"):
        keep = ("seq", "neon", "omp10-static")
        return {k: v for k, v in configs().items() if k in keep}
    return configs() | FORCED if size == "small" else configs()


def summarise(samples: list, threads_used: dict) -> list:
    """samples: dicts(workload, size, config, round, ns). Speedup = median(seq) / median(config) on the same workload;
    efficiency = speedup / threads actually used (OpenMP runs on more than one thread only)."""
    keys, by = [], {}
    for s in samples:
        k = (s["workload"], s["config"])
        if k not in by:
            keys.append(k)
            by[k] = {"size": s["size"], "ns": [], "rounds": {}}
        by[k]["ns"].append(s["ns"])
        by[k]["rounds"].setdefault(s["round"], []).append(s["ns"])
    rows = []
    for workload, config in keys:
        d = by[workload, config]
        median, base = float(np.median(d["ns"])), float(np.median(by[workload, "seq"]["ns"]))
        per_round = [float(np.median(v)) for v in d["rounds"].values()]
        t = threads_used[workload, config]
        speedup = base / median
        rows.append(dict(workload=workload, size=d["size"], config=config, threads_used=t, samples=len(d["ns"]),
                         median_us=median / 1e3, p95_us=float(np.percentile(d["ns"], 95)) / 1e3,
                         round_median_min_us=min(per_round) / 1e3, round_median_max_us=max(per_round) / 1e3,
                         speedup=speedup, efficiency=speedup / t if config.startswith("omp") and t > 1 else None))
    return rows


def _sh(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True).stdout.strip()


def machine_state() -> dict:
    return dict(time=time.strftime("%Y-%m-%d %H:%M:%S"), power=_sh("pmset", "-g", "batt").replace("\n", " | "),
                low_power_mode=next((ln.split()[-1] for ln in _sh("pmset", "-g").splitlines() if "lowpowermode" in ln),
                                    "unknown"),
                thermal=_sh("pmset", "-g", "therm").replace("\n", " | "), loadavg=list(os.getloadavg()),
                busiest=_sh("ps", "-Ao", "pcpu,comm", "-r").splitlines()[1:6])


def environment() -> dict:
    keys = ["machdep.cpu.brand_string", "hw.model", "hw.perflevel0.physicalcpu", "hw.perflevel1.physicalcpu",
            "hw.memsize"]
    make = subprocess.run(["make", "-C", str(H.ROOT), "-Bn"], capture_output=True, text=True).stdout
    return {**{k: _sh("sysctl", "-n", k) for k in keys}, "macos": platform.mac_ver()[0],
            "compiler": _sh("/usr/bin/clang++", "--version").splitlines()[0],
            "compile_commands": [ln for ln in make.splitlines() if "clang++" in ln],
            "omp_env": {k: v for k, v in os.environ.items() if k.startswith(("OMP_", "KMP_"))}}


def clean_env() -> dict:
    return {k: v for k, v in os.environ.items() if not k.startswith(("OMP_", "KMP_", "GOMP_"))}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m bench.pagp_cpu")
    ap.add_argument("--quick", action="store_true")
    a = ap.parse_args(argv)
    out = Path(str(OUT) + ("_quick" if a.quick else ""))
    rounds = 1 if a.quick else ROUNDS
    work = out / "work"
    work.mkdir(parents=True, exist_ok=True)

    H.build()
    r = subprocess.run(["make", "-C", str(H.ROOT), "NOVEC=1"], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr)
    binaries = {"": H.BUILD / "pagp_kernel", "_novec": H.BUILD / "pagp_kernel_novec"}
    env = environment()
    state0 = machine_state()
    print(f"power: {state0['power']}\nlow power mode: {state0['low_power_mode']}  load: {state0['loadavg']}", flush=True)

    # ---- correctness gate ----
    items = bench_workloads()
    expected = {}
    for size, case in items:
        seq = H.run_kernel(binaries[""], case, work / "seq")
        if H.compare(case, *seq)["failures"]:
            raise SystemExit(f"gate: sequential differs from Python on {case.name}")
        expected[case.name] = seq[0].tobytes()
        for name, (variant, options) in applicable(case, size).items():
            got = H.run_kernel(binaries[variant], case, work / "gate", options)
            if got[0].tobytes() != seq[0].tobytes() or got[1].tobytes() != seq[1].tobytes():
                raise SystemExit(f"gate: {name} differs from sequential on {case.name}")
    print(f"gate passed: {sum(len(applicable(c, s)) for s, c in items)} (workload, configuration) pairs", flush=True)

    # ---- timing ----
    rng = np.random.default_rng(SEED)
    samples, threads_used = [], {}
    for rnd in range(rounds):
        jobs = [(size, case, name) for size, case in items for name in applicable(case, size)]
        for k in rng.permutation(len(jobs)):
            size, case, name = jobs[k]
            variant, options = applicable(case, size)[name]
            warm, reps = (1, 3) if a.quick else SIZES[size]
            result = work / "timed.bin"
            r = subprocess.run([str(binaries[variant]), "bench", str(work / "seq" / f"{case.name}.workload.bin"),
                                str(result), "--warmup", str(warm), "--reps", str(reps), *options],
                               capture_output=True, text=True, env=clean_env())
            if r.returncode or "unstable_repeats=0" not in r.stdout:
                raise SystemExit(f"{case.name} {name}: {r.stdout[:300]} {r.stderr}")
            if H.read_result(result).tobytes() != expected[case.name]:
                raise SystemExit(f"{case.name} {name}: timed output differs from sequential")
            lines = r.stdout.split()
            threads_used[case.name, name] = int(r.stdout.split("threads_used=")[1].split()[0])
            samples += [dict(workload=case.name, size=size, config=name, round=rnd, ns=int(x[3:]))
                        for x in lines if x.startswith("ns=")]
        print(f"round {rnd + 1}/{rounds} done  load: {os.getloadavg()}", flush=True)

    shapes = {c.name: dict(B=c.ref_de00.shape[0], E=c.rgb.shape[1], M=c.ref_de00.shape[1], P=c.ref_de00.shape[2],
                           distances=int(c.ref_de00.size)) for _, c in items}
    rows = [{**row, **shapes[row["workload"]]} for row in summarise(samples, threads_used)]
    order = {c.name: i for i, (_, c) in enumerate(items)}
    names = list(configs() | FORCED)
    rows.sort(key=lambda r: (order[r["workload"]], names.index(r["config"])))
    for name, table in (("samples", samples), ("summary", rows)):
        with (out / f"{name}.csv").open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(table[0]))
            w.writeheader()
            w.writerows(table)
    (out / "env.json").write_text(json.dumps(dict(**env, quick=a.quick, rounds=rounds, sizes=SIZES, seed=SEED,
                                                  before=state0, after=machine_state()), indent=1))
    current = None
    for r_ in rows:
        if r_["workload"] != current:
            current = r_["workload"]
            print(f"\n{current} [{r_['size']}] B={r_['B']} M={r_['M']} P={r_['P']} E={r_['E']} "
                  f"distances={r_['distances']}")
        eff = "" if r_["efficiency"] is None else f"eff={r_['efficiency']:.2f}"
        print(f"  {r_['config']:13s} threads={r_['threads_used']:2d} n={r_['samples']:4d} median={r_['median_us']:11.1f}us "
              f"p95={r_['p95_us']:11.1f}us rounds=[{r_['round_median_min_us']:.1f}, {r_['round_median_max_us']:.1f}] "
              f"speedup={r_['speedup']:5.2f} {eff}")
    print(f"\n-> {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
