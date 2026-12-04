"""One command: rerun the existing benchmarks and the Explore replay at 500 ms, then write docs/RESULTS.md.

  .venv/bin/python scripts/final_eval.py                   rerun (can take over an hour)
  .venv/bin/python scripts/final_eval.py --only k3_ablation explore_replay
  .venv/bin/python scripts/final_eval.py --collect-only    no run: tabulate the CSVs already saved

A rerun writes only into bench/results/final_eval/<timestamp>/, so saved results are never overwritten. Each step is
tried once; one that fails or passes --timeout is reported as such, and no saved CSV is substituted for it."""
from __future__ import annotations
import argparse
import csv
import subprocess
import sys
import time
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESULTS_MD = ROOT / "docs/RESULTS.md"
SAVED_DIRS = ("bench/results", "extras/results")
TIMEOUT_S = 300
MAX_ROWS = 60                                  # longer tables, and per-sample files, are listed but not printed
RAW_SUFFIXES = ("_raw", "_rows", "_pairs")
DUMP = "extras/dumps/market_protan.json"

# runner configs that have their own report module (it runs the experiment and writes the derived tables)
REPORTS = {"k3_ablation": "bench.ablation", "metric_disagreement": "bench.metric_report", "profile_error": "bench.robust_report"}
RUNNER = ("solver_compare", "observer_gap", "calibration_recovery", "stability_ablation", "importance_eval",
          "allocator_scaling", "allocator_bandit", "allocator_quality", "allocator_quality_50", "allocator_predictor",
          "traffic_census", "traffic_replay", "transfer", "transfer_b500")
OTHER = {"learned_solver": "bench.learned_report", "learned_arch": "bench.learned_arch"}

NOT_RERUN = [
    ("PAGP (bench.pagp_cpu, pagp_gpu, pagp_live)", "its own native harness and result store (docs/PAGP_DEMO.md)"),
    ("bench.allocator_report, cvd_verify, critical_verify", "fixed output paths: a run would overwrite saved results"),
    ("bench.gate_verify, gate_experiment", "fixed output paths; the gate is scored by the observer it accepts changes under"),
    ("bench.importance_report", "rewrites core/importance/mlp.npz (core is frozen); the importance_eval run is included"),
    ("bench.pareto", "writes a plot file, no CSV"),
]

LIMITATIONS = """## Limitations (read before the tables)
- **K2 is negative.** In the recorded profile-error runs (docs/PROGRESS.md) posterior-robust correction did not beat
  point-estimate correction. The posteriors are synthetic, not from real calibration sessions.
- **K5 black-box is missing.** `blackbox/` is empty: there is no perception front end and no white-box versus black-box
  comparison. The held-out dashboard scene had no critical pair in the recorded runs, so transfer of colour separation
  is untested.
- **E3 was not run in a browser.** The crop labeller has mocked unit tests only. No accuracy number exists.
- **Observers are computational.** No human participants, no clinical claim.
- **Budgets are wall-clock**, so budgeted results depend on the machine and its load and are not bit-reproducible.
- **Explore replay is not held-out evidence.** The saved dump uses a train observer, which the solver optimises for. One
  snapshot, one scene, no stabiliser and no lamp gate. `changed` is measured without vision simulation.
- **Explore itself is checked headless only** (renderer mocked): no GPU frame time, no browser check.
"""


@dataclass(frozen=True)
class Step:
    name: str
    commands: tuple[tuple[str, ...], ...]


def steps(out: Path, n_seeds: int | None = None, dump: str = DUMP, python: str = sys.executable) -> list[Step]:
    seeds = ("--n-seeds", str(n_seeds)) if n_seeds else ()
    mod = lambda *a: (python, "-m", *a)
    found = [Step(n, (mod(m, "--out", str(out), *seeds),)) for n, m in REPORTS.items()]
    for n in RUNNER:
        commands = [mod("bench", "run", "--config", n, "--out", str(out), *seeds)]
        if n.startswith("transfer"):               # table, tests and censoring CSVs, written next to the raw file
            commands.append(mod("bench.experiments.transfer", str(out / f"{n}_raw.csv")))
        found.append(Step(n, tuple(commands)))
    found += [Step(n, (mod(m, "--out", str(out)),)) for n, m in OTHER.items()]
    found.append(Step("explore_replay", (mod("extras.explore_replay", dump, "--budgets", "500", "--out", str(out)),)))
    return found


def run_step(step: Step, log_dir: Path, timeout: float) -> dict:
    """-> {name, status, seconds}. The timeout covers the whole step."""
    log = log_dir / f"{step.name}.log"
    started, status = time.monotonic(), "ok"
    with log.open("w") as f:
        for command in step.commands:
            try:
                left = max(0.001, timeout - (time.monotonic() - started))
                code = subprocess.run(command, cwd=ROOT, stdout=f, stderr=subprocess.STDOUT, timeout=left).returncode
            except subprocess.TimeoutExpired:
                status = f"timed out after {timeout:g} s"
                break
            if code:
                status = f"failed (exit {code})"
                break
    return {"name": step.name, "status": status, "seconds": round(time.monotonic() - started, 1)}


def markdown_table(rows: list[list[str]]) -> str:
    cell = lambda v: str(v).replace("|", "\\|").replace("\n", " ")
    head, *body = rows
    return "\n".join(["| " + " | ".join(map(cell, r)) + " |" for r in (head, ["---"] * len(head), *body)])


def csv_section(path: Path, shown: str, note: str = "") -> str:
    with path.open(newline="") as f:
        rows = list(csv.reader(f))
    title = f"### {path.stem}\n`{shown}`{note}"
    if len(rows) < 2:
        return f"{title}\n\nNo data rows."
    if path.stem.endswith(RAW_SUFFIXES) or len(rows) - 1 > MAX_ROWS:
        return f"{title}\n\n{len(rows) - 1} rows, not printed."
    return f"{title}\n\n{markdown_table(rows)}"


def saved_csvs(root: Path = ROOT) -> list[Path]:
    """top level of each saved-results folder; superseded *_v1_* files are left out"""
    return [p for d in SAVED_DIRS for p in sorted((root / d).glob("*.csv")) if "_v1_" not in p.name]


def shown_path(p: Path) -> str:
    return p.relative_to(ROOT).as_posix() if p.is_relative_to(ROOT) else str(p)


def render(mode: str, command: str, status: list[dict], sections: list[str], when: datetime) -> str:
    parts = ["# Results", f"Generated {when:%Y-%m-%d %H:%M} by `{command}`. {mode} Do not edit by hand.", LIMITATIONS]
    if status:
        parts.append("## Steps\n" + markdown_table(
            [["step", "status", "seconds"]] + [[s["name"], s["status"], s["seconds"]] for s in status]))
    parts.append("## Not rerun by this script\n" + markdown_table([["item", "why"]] + [list(r) for r in NOT_RERUN]))
    parts.append("## Tables")
    parts += sections or ["No CSV."]
    return "\n\n".join(p.rstrip() for p in parts) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="scripts/final_eval.py", description=__doc__.split("\n")[0])
    ap.add_argument("--collect-only", action="store_true")
    ap.add_argument("--only", nargs="+", metavar="STEP")
    ap.add_argument("--n-seeds", type=int, help="override the configs' seed count (recorded in RESULTS.md)")
    ap.add_argument("--timeout", type=float, default=TIMEOUT_S, help="seconds per step")
    ap.add_argument("--out", type=Path)
    ap.add_argument("--results", type=Path, default=RESULTS_MD)
    args = ap.parse_args(argv)
    command = " ".join(["scripts/final_eval.py", *(sys.argv[1:] if argv is None else map(str, argv))])
    when, status, sections = datetime.now(), [], []

    if args.collect_only:
        mode = ("**Nothing was rerun.** These are CSVs saved by earlier runs, possibly with older code; "
                "each shows its file date. Check docs/PROGRESS.md for the run behind it.")
        for p in saved_csvs():
            sections.append(csv_section(p, shown_path(p), f", saved {datetime.fromtimestamp(p.stat().st_mtime):%Y-%m-%d %H:%M}"))
    else:
        out = (args.out or ROOT / "bench/results/final_eval" / f"{when:%Y%m%d-%H%M%S}").resolve()
        out.mkdir(parents=True, exist_ok=True)
        todo = steps(out, args.n_seeds)
        if args.only:
            unknown = sorted(set(args.only) - {s.name for s in todo})
            if unknown:
                ap.error(f"unknown step {', '.join(unknown)}; known: {', '.join(s.name for s in todo)}")
            todo = [s for s in todo if s.name in args.only]
        for step in todo:
            print(f"{step.name} ...", flush=True)
            status.append(run_step(step, out, args.timeout))
            print(f"{step.name}: {status[-1]['status']} ({status[-1]['seconds']} s)", flush=True)
        seeds = f"Seed count overridden to {args.n_seeds}." if args.n_seeds else "Seed counts are the configs' own."
        scope = f" Only these steps were selected: {', '.join(args.only)}." if args.only else ""
        mode = f"Rerun. {seeds}{scope} A step that is not `ok` may have partial or no tables. Logs and CSVs: `{shown_path(out)}`."
        sections = [csv_section(p, shown_path(p)) for p in sorted(out.glob("*.csv"))]

    args.results.parent.mkdir(parents=True, exist_ok=True)
    args.results.write_text(render(mode, command, status, sections, when))
    print(args.results)
    return 1 if any(s["status"] != "ok" for s in status) else 0


if __name__ == "__main__":
    sys.exit(main())
