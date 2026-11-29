"""Correctness of every backend on every workload: against the Python reference (tolerances: native/tolerances.py) and
against the sequential C++ output. No timing.
  CPU backends: must be BIT-IDENTICAL to sequential.
  Metal and hybrid: double-float on the GPU, so they must be within the SAME tolerances of sequential and of Python.
  Hybrid additionally: its CPU slice bit-identical to sequential, its GPU slice bit-identical to the pure Metal run on
  the same candidates (every result in its own place, none missing or doubled).
`python -m native.verify [--san]` -> table, native/build/verify_report.csv (one row per workload x configuration),
workload files and sequential outputs in native/build/workloads. Exit code 1 on any failure."""
from __future__ import annotations
import csv
import dataclasses
import json
import platform
import sys
import time
from pathlib import Path

import numpy as np

from native import tolerances as T
from native.harness import (BUILD, build, compare, gpu_candidates, gpu_configs, has_gpu, run_kernel,
                            verification_configs)
from native.workloads import all_cases, gpu_stress, hue_boundaries

STRESS_SEEDS = (7001, 7002, 7003)
HISTORY = Path("bench/results/pagp_verify")      # one new folder per run; nothing is overwritten


def save_history(kind: str, rows: list, passed: bool, checked_build: bool, root: Path = HISTORY) -> Path:
    """A timestamped copy of a verification run (native/build is wiped by `make clean`); read by the dashboard."""
    folder = root / f"{time.strftime('%Y%m%d-%H%M%S')}-{kind}{'-checked' if checked_build else ''}"
    folder.mkdir(parents=True, exist_ok=False)
    with (folder / "report.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    (folder / "meta.json").write_text(json.dumps(dict(
        kind=kind, time=time.strftime("%Y-%m-%d %H:%M:%S"), build="checked" if checked_build else "release",
        passed=passed, runs=len(rows), macos=platform.mac_ver()[0], machine=platform.machine()), indent=1))
    return folder


def against_sequential(case, got, seq) -> dict:
    (de, lab), (de_s, lab_s) = got, seq
    top = lambda a, b: float(np.abs(a - b).max()) if a.size else 0.0
    as_reference = dataclasses.replace(case, ref_de00=de_s, ref_lab=lab_s)       # same tolerances, seq as the truth
    return dict(max_diff_seq_de00=top(de, de_s), max_diff_seq_lab=top(lab, lab_s),
                outside_tolerance_vs_seq=compare(as_reference, de, lab)["failures"],
                bit_identical=de.tobytes() == de_s.tobytes() and lab.tobytes() == lab_s.tobytes())


def slices_in_place(fraction, got, seq, metal) -> bool:
    cut = got[0].shape[0] - gpu_candidates(fraction, got[0].shape[0])
    return all(g[:cut].tobytes() == s[:cut].tobytes() and g[cut:].tobytes() == m[cut:].tobytes()
               for g, s, m in zip(got, seq, metal))


def gpu_edges(binary, checked_build: bool = False) -> int:
    """Extra GPU cases outside the 14: hue boundaries and three seeded ill-conditioned stress sets, with the CPU fallback
    on (must pass) and off (diagnostic: shows what the fallback protects against)."""
    failures, rows = 0, []
    for case in [hue_boundaries(), *[c for key in STRESS_SEEDS for c in gpu_stress(key)]]:
        seq = run_kernel(binary, case, BUILD / "gpu_edges" / "seq")
        for fallback in ("on", "off"):
            info: dict = {}
            got = run_kernel(binary, case, BUILD / "gpu_edges" / fallback,
                             ["--backend", "metal", "--fallback", fallback], info)
            vs, python = against_sequential(case, got, seq), compare(case, *got)
            print(f"{case.name:22s} seed={case.meta.get('seed', ['-'])[-1]} fallback={fallback:3s} "
                  f"distances={python['distances']:7d} sent_to_cpu={int(info['fallback_pairs']):7d} "
                  f"({100 * info['fallback_pairs'] / python['distances']:4.1f}%) max|dE00-seq|="
                  f"{vs['max_diff_seq_de00']:.2e} outside_tolerance: vs_seq={vs['outside_tolerance_vs_seq']} "
                  f"vs_python={python['failures']}")
            if fallback == "on":
                failures += vs["outside_tolerance_vs_seq"] + python["failures"]
            rows.append(dict(case=case.name, seed=case.meta.get("seed", [""])[-1], fallback=fallback,
                             distances=python["distances"], sent_to_cpu=int(info["fallback_pairs"]),
                             max_diff_seq_de00=vs["max_diff_seq_de00"],
                             outside_tolerance_vs_seq=vs["outside_tolerance_vs_seq"],
                             outside_tolerance_vs_python=python["failures"]))
    print("PASS" if not failures else f"FAIL: {failures} values outside tolerance with the fallback on")
    print(f"-> {save_history('gpu-edges', rows, not failures, checked_build)}")
    return 1 if failures else 0


def main(argv=None) -> int:
    args = sys.argv[1:] if argv is None else argv
    binary = build(san="--san" in args)
    if "--gpu-edges" in args:
        return gpu_edges(binary, "--san" in args)
    cpu = verification_configs()
    gpu = gpu_configs() if has_gpu(binary) else {}
    configs, rows = cpu | gpu, []
    for case in all_cases():
        outputs = {}
        for name, options in configs.items():
            info: dict = {}
            workdir = BUILD / "workloads" if name == "seq" else BUILD / "backend_outputs" / name
            if name.startswith("hybrid-omp"):
                options = [*options, "--min-parallel", "0"]
            outputs[name] = run_kernel(binary, case, workdir, options, info)
            row = dict(config=name, kind="gpu" if name in gpu else "cpu", threads_used=info["threads_used"],
                       **compare(case, *outputs[name]), **against_sequential(case, outputs[name], outputs["seq"]),
                       fallback_pairs=int(info.get("fallback_pairs", 0)),
                       cpu_candidates=int(info.get("cpu_candidates", -1)),
                       gpu_candidates=int(info.get("gpu_candidates", -1)), slices_in_place="")
            if row["kind"] == "cpu":
                row["failures"] += int(not row["bit_identical"])
            else:
                row["failures"] += row["outside_tolerance_vs_seq"]
            if name.startswith("hybrid"):
                f = float(options[options.index("--gpu-fraction") + 1])
                row["slices_in_place"] = slices_in_place(f, outputs[name], outputs["seq"], outputs["metal"])
                expected = gpu_candidates(f, row["B"])
                row["failures"] += int(not row["slices_in_place"] or row["gpu_candidates"] != expected
                                       or row["cpu_candidates"] != row["B"] - expected)
            rows.append(row)
        mine = rows[-len(configs):]
        g = [r for r in mine if r["kind"] == "gpu"]
        metal = next((r for r in g if r["config"] == "metal"), None)
        print(f"{case.name:28s} distances={mine[0]['distances']:8d} cpu_identical="
              f"{sum(r['bit_identical'] for r in mine if r['kind'] == 'cpu')}/{len(cpu)}"
              + ("" if metal is None else
                 f" | metal vs seq: dE00={metal['max_diff_seq_de00']:.2e} lab={metal['max_diff_seq_lab']:.2e} "
                 f"cpu_fallback_pairs={metal['fallback_pairs']} | gpu_configs_ok="
                 f"{sum(not r['failures'] for r in g)}/{len(g)}")
              + (" ok" if not any(r["failures"] for r in mine) else " FAIL"), flush=True)
    with (BUILD / "verify_report.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    bad = [r for r in rows if r["failures"]]
    print(f"\n{'config':16s} runs identical max|dE00-seq| max|Lab-seq|  vs_python(general / near-neutral / lab)  "
          "slices_ok")
    for name in configs:
        x = [r for r in rows if r["config"] == name]
        placed = "" if not name.startswith("hybrid") else f"{sum(r['slices_in_place'] for r in x)}/{len(x)}"
        print(f"{name:16s} {len(x):4d} {sum(r['bit_identical'] for r in x):9d} "
              f"{max(r['max_diff_seq_de00'] for r in x):12.2e} {max(r['max_diff_seq_lab'] for r in x):12.2e}  "
              f"{max(r['max_err_general'] for r in x):.2e} / {max(r['max_err_near_neutral'] for r in x):.2e} / "
              f"{max(r['max_err_lab'] for r in x):.2e}  {placed}")
    print(f"tolerances (unchanged): dE00 {T.DE00:g}, near-neutral {T.DE00_NEAR_NEUTRAL:g}, Lab {T.LAB:g}")
    if not gpu:
        print("this build has no Metal backend: GPU configurations NOT run")
    print(f"PASS ({len(rows)} runs)" if not bad else f"FAIL: {[(r['case'], r['config']) for r in bad][:10]}")
    print(f"-> {save_history('verify', rows, not bad, '--san' in args)}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
