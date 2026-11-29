"""The PAGP dashboard's data layer: values pass through unchanged, nothing is invented, quick runs and copies are not
shown as sessions. Fixture numbers are test inputs, not benchmark results."""
import csv
import hashlib
import json
import struct

import pytest

from bench import pagp_report as D
from native import tolerances as T

ENV = {"machdep.cpu.brand_string": "Test chip", "hw.memsize": str(16 * 2 ** 30), "macos": "0", "compiler": "cc",
       "rounds": 3, "before": {"time": "2026-01-01 10:00:00", "low_power_mode": "1",
                               "power": "Now drawing from 'Battery Power' 41%; discharging", "loadavg": [1, 1, 1]},
       "after": {"time": "2026-01-01 10:05:00"}}
HEADER = ["workload", "config", "size", "samples", "median_us", "p95_us", "speedup", "efficiency", "gpu_ms", "set"]
ROWS = [["w", "seq", "S", "45", "123.456", "130.5", "1.0", "", "", "held_out"],
        ["w", "metal", "S", "45", "2.5e+01", "31", "4.93824", "", "0.0125", "held_out"]]


def write_session(folder, rows=ROWS, env=ENV, policy=None):
    folder.mkdir(parents=True)
    with (folder / "summary.csv").open("w", newline="") as f:
        csv.writer(f).writerows([HEADER, *rows])
    (folder / "env.json").write_text(json.dumps(env))
    if policy:
        (folder / "policy.json").write_text(json.dumps(policy))


@pytest.fixture()
def results(tmp_path):
    r = tmp_path / "bench/results"
    write_session(r / "pagp_cpu")
    write_session(r / "pagp_cpu_copy")
    write_session(r / "pagp_cpu_quick")
    write_session(r / "pagp_gpu/20260101-100000", rows=[ROWS[1]], policy={"threshold": None, "fraction": 0.9})
    (r / "pagp_gpu/20260101-110000").mkdir(parents=True)  # interrupted run: no files
    return r


def test_values_pass_through_and_empty_cells_stay_missing(results):
    data = D.collect(results)
    cpu = next(s for s in data["sessions"] if s["kind"] == "cpu")
    seq, metal = cpu["rows"]
    assert seq["median_us"] == 123.456 and seq["samples"] == 45 and metal["median_us"] == 25.0
    assert seq["efficiency"] is None and seq["gpu_ms"] is None      # never a made-up zero
    assert metal["gpu_ms"] == 0.0125 and metal["speedup"] == 4.93824


def test_copies_and_quick_runs_and_partial_runs_are_not_sessions(results):
    data = D.collect(results)
    assert [s["source"] for s in data["sessions"]] == ["bench/results/pagp_cpu", "bench/results/pagp_gpu/20260101-100000"]
    assert data["duplicates"] == [{"source": "bench/results/pagp_cpu_copy", "same_as": "bench/results/pagp_cpu"}]
    reasons = {e["source"]: e["reason"] for e in data["excluded"]}
    assert "smoke" in reasons["bench/results/pagp_cpu_quick"]
    assert "incomplete" in reasons["bench/results/pagp_gpu/20260101-110000"]


def test_no_results_means_no_numbers(tmp_path):
    data = D.collect(tmp_path / "bench/results")
    assert data["sessions"] == [] and data["repeats"] == [] and data["workloads"] == {}
    assert data["verification"] is None and data["gpu_edges"] is None and data["tests"] is None


def test_export_does_not_modify_results(results, tmp_path):
    before = {p: p.read_bytes() for p in results.rglob("*") if p.is_file()}
    out = tmp_path / "out/data.json"
    D.export(out, results)
    assert {p: p.read_bytes() for p in results.rglob("*") if p.is_file()} == before
    assert json.loads(out.read_text())["schema"] == D.SCHEMA


@pytest.mark.parametrize("lpm,power,provisional", [
    ("1", "'Battery Power' 40%", True), ("0", "'Battery Power' 90%", True), ("1", "'AC Power' 100%", True),
    ("unknown", "'AC Power'", True), ("0", "", True), ("0", "'AC Power' 100%", False)])
def test_provisional_unless_power_conditions_are_verified(lpm, power, provisional):
    c = D.conditions({"before": {"low_power_mode": lpm, "power": power}})
    assert c["provisional"] is provisional and bool(c["provisional_reasons"]) is provisional


def test_config_descriptions_come_from_benchmark_options():
    gpu = D.session_configs("gpu", {"threshold": None, "fraction": 0.9})
    assert gpu["metal"]["backend"] == "metal" and gpu["hybrid-policy"]["gpu_fraction"] == 0.9
    assert gpu["hybrid-policy"]["min_gpu_distances"] == 10 ** 12
    assert {c["backend"] for c in gpu.values()} == {"seq", "neon", "omp", "metal", "hybrid"}
    cpu = D.session_configs("cpu", None)
    assert cpu["omp4-static"]["threads"] == 4 and "forced" in cpu["omp4-forced"]["note"]


def test_workload_header_is_read_from_the_binary(tmp_path):
    B, E, M, P = 2, 3, 2, 5
    models = b"".join(struct.pack("<I", code) + bytes(260) for code in (1, 2))
    path = tmp_path / "x.workload.bin"
    path.write_bytes(b"PAGPW001" + struct.pack("<6I", B, E, M, P, 1, 0) + struct.pack("<3d", .9, 1.0, 1.1)
                     + bytes(16) + models)
    h = D.workload_header(path)
    assert (h["B"], h["E"], h["M"], h["P"], h["distances"]) == (2, 3, 2, 5, 20)
    assert h["white_xyz"] == [.9, 1.0, 1.1]
    assert h["observer_models"] == {"matrix (Machado or Vienot)": 1, "Brettel": 1}


def test_workload_descriptions():
    assert D.describe_workload("toy_b6")["family"] == "tiny"
    assert D.describe_workload("day384_all") == D.describe_workload("day384_all")
    assert "not one live solver call" in D.describe_workload("night_all")["description"]
    assert D.describe_workload("syn_large")["captured"] is False
    assert D.describe_workload("mystery")["family"] == "other"


def test_junit_counts_separate_expected_failures(tmp_path):
    xml = tmp_path / "r.xml"
    xml.write_text('<testsuites><testsuite tests="5" failures="1" errors="0" skipped="2" time="1.5">'
                   '<testcase><skipped type="pytest.skip"/></testcase>'
                   '<testcase><skipped type="pytest.xfail"/></testcase></testsuite></testsuites>')
    assert D.junit_counts(xml) == {"passed": 2, "failed": 1, "skipped": 1, "expected_failures": 1, "seconds": 1.5}


def test_dashboard_tolerances_are_the_native_ones(results):
    t = D.collect(results)["tolerances"]
    assert (t["de00"], t["de00_near_neutral"], t["lab"]) == (T.DE00, T.DE00_NEAR_NEUTRAL, T.LAB)


@pytest.mark.skipif(not list(D.RESULTS.glob("pagp_gpu/*/summary.csv")), reason="no local benchmark results")
def test_export_matches_the_real_result_files():
    data = D.collect()
    assert data["sessions"]
    for session in data["sessions"]:
        with (D.ROOT / session["source"] / "summary.csv").open(newline="") as f:
            source = {(r["workload"], r["config"]): r for r in csv.DictReader(f)}
        assert len(source) == len(session["rows"])
        for row in session["rows"]:
            original = source[row["workload"], row["config"]]
            for key, value in row.items():
                if key in D.TEXT_COLUMNS:
                    assert value == original[key]
                else:
                    assert value == (None if original[key] == "" else float(original[key])), (session["id"], key)
            assert row["config"] in session["configs"]
        if session["kind"] == "gpu":
            assert {session["configs"][r["config"]]["backend"] for r in session["rows"]} == \
                {"seq", "neon", "omp", "metal", "hybrid"}


def test_saved_copies_of_a_workload_are_identical_across_sessions():
    """The page shows one saved input file per workload name; that is only right if every session timed the same bytes."""
    copies: dict = {}
    for path in D.RESULTS.glob("pagp_*/**/work/seq/*.workload.bin"):
        if "_quick" not in path.as_posix():
            copies.setdefault(path.name, set()).add(hashlib.sha256(path.read_bytes()).hexdigest())
    if not copies:
        pytest.skip("no local benchmark results")
    assert [name for name, digests in copies.items() if len(digests) != 1] == []
