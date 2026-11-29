"""Data layer of the PAGP study page (viewer route #/pagp). Reads ONLY files produced by the PAGP scripts and passes
their numbers through unchanged; it never measures, never edits and never overwrites a result.

  python -m bench.pagp_report export   -> viewer/public/pagp/data.json (git-ignored, regenerated from the results)
  python -m bench.pagp_report tests    run PAGP, full Python and frontend tests -> bench/results/pagp_tests/<ts>/
  python -m bench.pagp_report demo     verify if there is no saved verification, export, start the PAGP live service
                                       (bench.pagp_live; skipped if port 8010 is already in use, so stop an old one
                                       first) and the viewer. It does NOT start the correction server (port 8000)

Sources under bench/results/: pagp_cpu*/ (stage 2), pagp_gpu/<ts>/ (stage 3), pagp_gpu_repeat/<ts>/, pagp_verify/<ts>/,
pagp_tests/<ts>/. Smoke runs (*_quick) are excluded. A byte-identical copy of a session is listed, not shown twice.
Derived values computed here: medians of cold-start and nothing else. Speedup and efficiency come from the CSV files
(the benchmark scripts derived them); further ratios are computed, and labelled as derived, in the page."""
from __future__ import annotations
import argparse
import csv
import hashlib
import json
import re
import socket
import struct
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np

from bench import pagp_cpu, pagp_gpu
from native import tolerances as T
from native.harness import hybrid_options

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "bench/results"
OUT = ROOT / "viewer/public/pagp/data.json"
SCHEMA = 1
TEXT_COLUMNS = {"workload", "config", "size", "set"}
MODELS = {0: "no observer model", 1: "matrix (Machado or Vienot)", 2: "Brettel"}


def number(value: str):
    """CSV cell -> int, float or None (empty = not measured). Never a made-up zero."""
    if value == "":
        return None
    f = float(value)
    return int(f) if f.is_integer() and "." not in value and "e" not in value.lower() else f


def read_csv(path: Path) -> list:
    with path.open(newline="") as f:
        return [{k: (v if k in TEXT_COLUMNS else number(v)) for k, v in row.items()} for row in csv.DictReader(f)]


def describe_config(name: str, options: list) -> dict:
    """Backend and settings of a benchmark configuration, read from the options the benchmark script passes."""
    opt = dict(zip(options[::2], options[1::2]))
    backend = opt.get("--backend", "seq")
    out = dict(name=name, backend=backend, threads=None, schedule=None, gpu_fraction=None, cpu_backend=None,
               min_gpu_distances=None, options=options, note=None)
    if backend == "omp":
        out.update(threads=int(opt["--threads"]), schedule=opt["--schedule"])
        if opt.get("--min-parallel") == "0":
            out["note"] = "forced parallel: serial cut-off disabled"
    if backend == "hybrid":
        out.update(gpu_fraction=float(opt["--gpu-fraction"]), cpu_backend=opt["--hybrid-cpu"],
                   min_gpu_distances=int(opt["--min-gpu"]) if "--min-gpu" in opt else None)
        if out["cpu_backend"] == "omp":
            out.update(threads=int(opt["--threads"]), schedule=opt["--schedule"])
    if name == "seq-novec":
        out["note"] = "sequential built without compiler auto-vectorisation"
    return out


def session_configs(kind: str, policy: dict | None) -> dict:
    if kind == "cpu":
        table = {k: v[1] for k, v in (pagp_cpu.configs() | pagp_cpu.FORCED).items()}
    else:
        table = dict(pagp_gpu.base_configs())
        if policy is not None:
            threshold = policy["threshold"] if policy["threshold"] is not None else 10 ** 12
            table["hybrid-policy"] = hybrid_options(policy["fraction"], min_gpu=threshold)
    return {name: describe_config(name, options) for name, options in table.items()}


def conditions(env: dict) -> dict:
    """The recorded machine state, and why (if so) the numbers are provisional."""
    before, after = env.get("before", {}), env.get("after", {})
    lpm, power = str(before.get("low_power_mode", "unknown")), before.get("power", "")
    reasons = []
    if lpm != "0":
        reasons.append("Low Power Mode was on" if lpm == "1" else "Low Power Mode state unknown")
    if "AC Power" not in power:
        reasons.append("running on battery" if "Battery Power" in power else "power source unknown")
    charge = re.search(r"(\d+)%", power)
    return dict(started=before.get("time"), finished=after.get("time"), low_power_mode=lpm,
                power_source="AC power" if "AC Power" in power else "battery" if "Battery Power" in power else "unknown",
                battery_percent=int(charge.group(1)) if charge else None, load_before=before.get("loadavg"),
                load_after=after.get("loadavg"), thermal=before.get("thermal"),
                provisional=bool(reasons), provisional_reasons=reasons)


def hardware(env: dict) -> dict:
    mem = env.get("hw.memsize")
    return dict(chip=env.get("machdep.cpu.brand_string"), model=env.get("hw.model"),
                performance_cores=env.get("hw.perflevel0.physicalcpu"),
                efficiency_cores=env.get("hw.perflevel1.physicalcpu"),
                memory_gb=round(int(mem) / 2 ** 30) if mem else None, macos=env.get("macos"),
                compiler=env.get("compiler"))


def read_session(folder: Path, kind: str, root: Path) -> dict | None:
    if not (folder / "summary.csv").exists() or not (folder / "env.json").exists():
        return None
    env = json.loads((folder / "env.json").read_text())
    policy = json.loads((folder / "policy.json").read_text()) if (folder / "policy.json").exists() else None
    cold = []
    if (folder / "cold.csv").exists():
        groups: dict = {}
        for r in read_csv(folder / "cold.csv"):
            groups.setdefault((r["workload"], r["config"]), []).append(r)
        cold = [dict(workload=w, config=c, processes=len(v),                       # derived: median over processes
                     setup_ms=float(np.median([x["setup_ms"] for x in v])),
                     first_call_ms=float(np.median([x["first_call_ms"] for x in v]))) for (w, c), v in groups.items()]
    rel = folder.relative_to(root).as_posix()
    return dict(id=rel, source=rel, kind=kind, quick=bool(env.get("quick", False)), rounds=env.get("rounds", 3),
                hardware=hardware(env), conditions=conditions(env), policy=policy,
                configs=session_configs(kind, policy), rows=read_csv(folder / "summary.csv"), cold=cold)


def workload_header(path: Path) -> dict:
    """Shape, adaptation and observer models, read from a binary workload file (native/README.md)."""
    data = path.read_bytes()
    assert data[:8] == b"PAGPW001", path
    B, E, M, P, flags, _ = struct.unpack_from("<6I", data, 8)
    white = struct.unpack_from("<3d", data, 32)
    models: dict = {}
    for m in range(M):
        code = struct.unpack_from("<I", data, 72 + m * 264)[0]
        models[MODELS.get(code, "unknown")] = models.get(MODELS.get(code, "unknown"), 0) + 1
    return dict(B=B, E=E, M=M, P=P, distances=B * M * P, adaptation=bool(flags),
                white_xyz=list(white) if flags else None, observer_models=models, bytes=len(data))


def describe_workload(name: str) -> dict:
    """Where a workload comes from. Text only; every number is read from the files."""
    regenerated = "Scene recorded from the app; candidate colours regenerated by re-running the deterministic solver."
    scenes = {"day150": "Viewer request, traffic day, step 150", "day384": "Viewer request, traffic day, step 384",
              "day": "Viewer request, traffic day, step 150", "night": "Recorded traffic night stream",
              "fog": "Recorded traffic fog stream", "toy": "Recorded toy scene stream"}
    base = name.removesuffix("_perception")
    prefix = base.split("_")[0]
    if prefix == "syn":
        return dict(family="synthetic", captured=False, description="Seeded random colours, generated by native/workloads.py.")
    if prefix not in scenes:
        return dict(family="other", captured=False, description="No description recorded for this workload.")
    family = "tiny" if prefix == "toy" else "day" if prefix.startswith("day") else prefix
    size = base.split("_", 1)[1]
    cut = ("all recorded batches joined together (not one live solver call)" if size == "all"
           else f"a slice of {size[1:]} candidate palette(s)")
    extra = " Pairs removed: measures colour conversion only." if name.endswith("_perception") else ""
    return dict(family=family, captured=True, description=f"{scenes[prefix]}: {cut}. {regenerated}{extra}")


def workloads(session_folders: list) -> dict:
    out: dict = {}
    for folder in session_folders:
        for pattern in ("work/seq/*.workload.bin",):
            for path in sorted(folder.glob(pattern)):
                name = path.name.removesuffix(".workload.bin")
                out.setdefault(name, dict(name=name, file=path.relative_to(ROOT).as_posix() if path.is_relative_to(ROOT)
                                          else path.as_posix(), **describe_workload(name), **workload_header(path)))
    return out


def latest(root: Path, pattern: str, needs: str) -> Path | None:
    found = sorted(p for p in root.glob(pattern) if (p / needs).exists())
    return found[-1] if found else None


def verification(results: Path, pattern: str) -> dict | None:
    folder = latest(results / "pagp_verify", pattern, "meta.json")
    if folder is None:
        return None
    rows = []
    with (folder / "report.csv").open(newline="") as f:
        for r in csv.DictReader(f):
            row = {}
            for k, v in r.items():
                row[k] = v if k in ("config", "kind", "case", "source", "fallback") else (
                    v == "True" if v in ("True", "False") else None if v == "" else float(v))
            rows.append(row)
    return dict(source=folder.relative_to(results.parents[1]).as_posix(),
                **json.loads((folder / "meta.json").read_text()), rows=rows)


def collect(results: Path = RESULTS) -> dict:
    root = results.parents[1]
    sessions, duplicates, excluded, seen = [], [], [], {}
    folders = [(p, "cpu") for p in sorted(results.glob("pagp_cpu*")) if p.is_dir()]
    folders += [(p, "gpu") for p in sorted(results.glob("pagp_gpu/*")) if p.is_dir()]
    used = []
    for folder, kind in folders + [(p, "gpu") for p in sorted(results.glob("pagp_gpu_quick/*")) if p.is_dir()]:
        rel = folder.relative_to(root).as_posix()
        if "_quick" in rel:
            excluded.append(dict(source=rel, reason="smoke run (--quick): not for quoting"))
            continue
        session = read_session(folder, kind, root)
        if session is None:
            excluded.append(dict(source=rel, reason="incomplete: no summary.csv or env.json"))
            continue
        digest = hashlib.sha256((folder / "summary.csv").read_bytes()).hexdigest()
        if digest in seen:
            duplicates.append(dict(source=rel, same_as=seen[digest]))
            continue
        seen[digest] = rel
        sessions.append(session)
        used.append(folder)
    sessions.sort(key=lambda s: (s["conditions"]["started"] or "", s["id"]))
    repeats = []
    for folder in sorted(results.glob("pagp_gpu_repeat/*")):
        if (folder / "repeat.csv").exists():
            env = json.loads((folder / "env.json").read_text())
            repeats.append(dict(source=folder.relative_to(root).as_posix(), conditions=conditions(env),
                                rows=read_csv(folder / "repeat.csv")))
    tests = latest(results / "pagp_tests", "*", "summary.json")
    return dict(
        schema=SCHEMA, generated=time.strftime("%Y-%m-%d %H:%M:%S"),
        tolerances=dict(de00=T.DE00, de00_near_neutral=T.DE00_NEAR_NEUTRAL, near_neutral_chroma=T.NEAR_NEUTRAL_CHROMA,
                        lab=T.LAB, constants=T.CONSTANT, sharma=T.SHARMA),
        sessions=sessions, duplicates=duplicates, excluded=excluded, repeats=repeats, workloads=workloads(used),
        verification=verification(results, "*-verify"), verification_checked=verification(results, "*-verify-checked"),
        gpu_edges=verification(results, "*-gpu-edges"),
        tests=None if tests is None else dict(source=tests.relative_to(root).as_posix(),
                                              **json.loads((tests / "summary.json").read_text())))


def export(out: Path = OUT, results: Path = RESULTS) -> dict:
    data = collect(results)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, allow_nan=False, separators=(",", ":")))
    print(f"exported {len(data['sessions'])} benchmark sessions, {len(data['repeats'])} repeat checks, "
          f"{len(data['workloads'])} workloads, verification={'yes' if data['verification'] else 'NONE'}, "
          f"tests={'yes' if data['tests'] else 'NONE'} -> {out}")
    return data


def junit_counts(path: Path) -> dict:
    suite = ET.parse(path).getroot()
    suite = suite if suite.tag == "testsuite" else suite.find("testsuite")
    total, failed, errors, skipped = (int(suite.get(k, 0)) for k in ("tests", "failures", "errors", "skipped"))
    xfail = sum(1 for s in suite.iter("skipped") if s.get("type") == "pytest.xfail")
    return dict(passed=total - failed - errors - skipped, failed=failed + errors, skipped=skipped - xfail,
                expected_failures=xfail, seconds=float(suite.get("time", 0)))


def run_tests(results: Path = RESULTS) -> int:
    folder = results / "pagp_tests" / time.strftime("%Y%m%d-%H%M%S")
    folder.mkdir(parents=True, exist_ok=False)
    suites, bad = [], 0
    pagp = sorted(str(p.relative_to(ROOT)) for p in (ROOT / "tests").glob("test_pagp_*.py"))
    for name, targets in (("PAGP (Python)", pagp), ("Full Python suite", [])):
        xml = folder / f"{name.split()[0].lower()}.xml"
        r = subprocess.run([sys.executable, "-m", "pytest", *targets, "-q", f"--junitxml={xml}"], cwd=ROOT)
        bad += r.returncode != 0
        suites.append(dict(name=name, exit_code=r.returncode, **junit_counts(xml)))
    report = folder / "vitest.json"
    r = subprocess.run(["npx", "vitest", "run", "--reporter=json", f"--outputFile={report}"], cwd=ROOT / "viewer")
    bad += r.returncode != 0
    v = json.loads(report.read_text())
    suites.append(dict(name="Frontend (vitest)", exit_code=r.returncode, passed=v["numPassedTests"],
                       failed=v["numFailedTests"], skipped=v["numPendingTests"], expected_failures=0,
                       seconds=None))
    (folder / "summary.json").write_text(json.dumps(
        dict(time=time.strftime("%Y-%m-%d %H:%M:%S"), suites=suites), indent=1))
    for s in suites:
        print(f"{s['name']:20s} passed={s['passed']} failed={s['failed']} skipped={s['skipped']} "
              f"expected_failures={s['expected_failures']}")
    print(f"-> {folder}")
    return 1 if bad else 0


def demo(results: Path = RESULTS) -> int:
    if verification(results, "*-verify") is None:
        print("no saved verification run: running `python -m native.verify` first (a few minutes)")
        if subprocess.run([sys.executable, "-W", "ignore", "-m", "native.verify"], cwd=ROOT).returncode:
            return 1
    data = export(results=results)
    if not data["sessions"]:
        print("no benchmark sessions found: run `python -m bench.pagp_gpu` (and bench.pagp_cpu) first")
    live = None
    if port_free(8010):
        live = subprocess.Popen([sys.executable, "-W", "ignore", "-m", "bench.pagp_live"], cwd=ROOT)
    if port_free(8000):
        print("\nNOTE: the correction server is not running. The panel's live frames need it. In another terminal:\n"
              "  .venv/bin/uvicorn core.server:app --port 8000")
    print("\nstarting the viewer; open  http://localhost:5173  (use the port Vite prints if 5173 is busy), enter a scene"
          " and press PAGP. The report page alone is at #/pagp.\n")
    try:
        return subprocess.run(["npm", "run", "dev"], cwd=ROOT / "viewer").returncode
    finally:
        if live is not None:
            live.terminate()
            live.wait(timeout=10)


def port_free(port: int) -> bool:
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) != 0

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m bench.pagp_report")
    ap.add_argument("command", choices=("export", "tests", "demo"))
    command = ap.parse_args(argv).command
    if command == "export":
        export()
        return 0
    return run_tests() if command == "tests" else demo()


if __name__ == "__main__":
    raise SystemExit(main())
