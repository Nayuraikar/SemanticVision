"""PAGP stage 2: OpenMP and ARM NEON against the sequential reference (and Python). Tolerances are unchanged; outputs are
additionally required to be BIT-IDENTICAL to sequential. Stress repeats are not a race detector (none works here)."""
import os
from pathlib import Path

import numpy as np
import pytest

from core.perception import color as C
from native import harness as H, tolerances as T, workloads as W
from tests.test_pagp_kernel import INVALID, _valid

pytestmark = pytest.mark.skipif(not Path(os.environ.get("CXX", "/usr/bin/clang++")).exists(), reason="no C++ compiler")
CONFIGS = H.verification_configs()
PARALLEL = [n for n in CONFIGS if n != "seq"]
BACKENDS = {"neon": CONFIGS["neon"], "omp": CONFIGS["omp10-static"]}


@pytest.fixture(scope="module", params=[False, True], ids=["release", "checked"])
def binary(request):
    return H.build(san=request.param)


@pytest.fixture(scope="module")
def cases():
    found = {c.name: c for c in W.synthetic() if c.name != "syn_large"}
    rng = np.random.default_rng(W.SEED + 2)
    observers = W.all_model_observers()
    for E, P, M in [(1, 1, 3), (2, 3, 2), (3, 2, 25), (5, 7, 2), (7, 1, 1)]:   # odd sizes: NEON scalar tails
        found[f"tail_E{E}_P{P}"] = H.make_case(f"tail_E{E}_P{P}", "synthetic", rng.uniform(0, 1, (3, E, 3)),
                                               observers[-M:], rng.integers(0, E, (P, 2)), W.WHITE_FOG)
    return found


def _bytes(binary, case, tmp_path, name):
    de, lab = H.run_kernel(binary, case, tmp_path / name, CONFIGS[name])
    return de, lab, de.tobytes() + lab.tobytes()


@pytest.mark.parametrize("name", PARALLEL)
def test_backend_is_bit_identical_to_sequential_and_matches_python(binary, cases, tmp_path, name):
    for case in cases.values():
        de, lab, got = _bytes(binary, case, tmp_path, name)
        assert got == _bytes(binary, case, tmp_path, "seq")[2], (case.name, name)
        assert H.compare(case, de, lab)["failures"] == 0, (case.name, name)


def test_captured_batches_on_every_backend(tmp_path):
    binary = H.build()
    for case in W.captured():
        want = _bytes(binary, case, tmp_path, "seq")[2]
        for name in PARALLEL:
            de, lab, got = _bytes(binary, case, tmp_path, name)
            assert got == want and H.compare(case, de, lab)["failures"] == 0, (case.name, name)


def test_neon_ciede2000_on_hue_and_neutral_edge_cases(binary, tmp_path):
    """The two lanes of one register take DIFFERENT branches here: hard cases are interleaved with ordinary ones."""
    rng = np.random.default_rng(W.SEED + 3)
    lab = lambda n: np.c_[rng.uniform(0, 100, n), rng.uniform(-128, 128, (n, 2))]
    n = 6001                                              # odd: the last pair uses the scalar tail
    a, b = lab(n), lab(n)
    hard = np.arange(0, n - 1, 2)                         # lane 0 hard, lane 1 ordinary
    kinds = np.array_split(hard, 6)
    a[kinds[0], 1:] = 0                                   # one side achromatic
    b[kinds[1]] = a[kinds[1]]                             # identical
    a[kinds[2], 1:] = rng.normal(0, 1e-13, (len(kinds[2]), 2))   # near neutral: hue is noise
    ab = rng.uniform(1, 90, (len(kinds[3]), 2))
    a[kinds[3], 1:], b[kinds[3], 1:] = ab, -ab            # exactly 180 degrees apart
    b[kinds[3][::2], 2] += 1e-9                           # and either side of it
    a[kinds[4], 1:], b[kinds[4], 1:] = (41, 1e-9), (40, -1e-9)     # wrap at 0 / 360
    a[kinds[5], 1:], b[kinds[5], 1:] = (1.0, -60.0), (-0.0, -0.0)  # signed zeros
    for x, y in ((a, b), (b, a)):
        np.c_[x, y].astype("<f8").tofile(tmp_path / "in.bin")
        out = {}
        for backend in ("seq", "neon"):
            r = H.run_binary(binary, "de00", tmp_path / "in.bin", tmp_path / f"{backend}.bin", "--backend", backend)
            assert r.returncode == 0, r.stderr
            out[backend] = np.fromfile(tmp_path / f"{backend}.bin", "<f8")
        assert out["neon"].tobytes() == out["seq"].tobytes()
        assert np.abs(out["neon"] - C.ciede2000(x, y)).max() < T.DE00_NEAR_NEUTRAL
        ordinary = np.ones(n, bool)
        ordinary[kinds[2]] = False
        assert np.abs(out["neon"] - C.ciede2000(x, y))[ordinary].max() < T.DE00


@pytest.mark.parametrize("B, E, M, P", [(0, 4, 2, 3), (2, 4, 0, 3), (2, 4, 2, 0), (2, 0, 1, 0), (0, 0, 0, 0),
                                        (1, 2, 1, 1)])
@pytest.mark.parametrize("backend", BACKENDS)
def test_empty_and_tiny_shapes(binary, tmp_path, backend, B, E, M, P):
    case = H.make_case("tiny", "synthetic", np.full((B, E, 3), 0.4), W.all_model_observers()[:M], [(0, 1)] * P, None)
    de, _ = H.run_kernel(binary, case, tmp_path, BACKENDS[backend])
    assert de.shape == (B, M, P)


@pytest.mark.parametrize("name", INVALID)
@pytest.mark.parametrize("backend", BACKENDS)
def test_backends_refuse_invalid_input_the_same_way(binary, tmp_path, backend, name):
    """Includes the non-finite RESULT case: OpenMP must report it after the parallel region, not crash inside it."""
    data, message = INVALID[name]
    (tmp_path / "w.bin").write_bytes(data)
    r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", *BACKENDS[backend])
    assert r.returncode == 1 and message in r.stderr, (r.returncode, r.stderr)
    assert not (tmp_path / "d.bin").exists()


@pytest.mark.parametrize("schedule", ["static", "guided", "dynamic"])
def test_repeated_runs_are_stable_within_and_across_processes(cases, tmp_path, schedule):
    binary, case = H.build(), cases["syn_all_models_adapted"]
    want = H.run_kernel(binary, case, tmp_path / "s", CONFIGS["seq"])[0].tobytes()
    (tmp_path / "w.bin").write_bytes(H.pack_workload(case.rgb, case.observers, case.pairs, case.white_xyz))
    for threads in (2, 7, 10, 16):          # 7 and 16: uneven partition, and more threads than cores
        for process in range(3):
            r = H.run_binary(binary, "bench", tmp_path / "w.bin", tmp_path / "d.bin", "--warmup", 0, "--reps", 8,
                             *H.omp_options(threads, schedule, 0))
            assert r.returncode == 0 and f"threads_used={threads} unstable_repeats=0" in r.stdout, r.stdout + r.stderr
            assert H.read_result(tmp_path / "d.bin").tobytes() == want, (threads, process)


def test_small_workloads_stay_serial_and_the_cutoff_is_controllable(cases, tmp_path):
    binary, small, large = H.build(), cases["tail_E5_P7"], cases["syn_all_models_adapted"]
    used = lambda case, options: (lambda info: (H.run_kernel(binary, case, tmp_path, options, info),
                                                info["threads_used"])[1])({})
    assert used(small, H.omp_options(10)) == 1                         # below 2000 work units
    assert used(small, H.omp_options(10, min_parallel=0)) == 10
    assert used(large, H.omp_options(10)) == 10
    assert used(large, H.omp_options(1)) == 1


@pytest.mark.parametrize("options, message", [
    (["--backend", "gpu"], "unknown backend"), (["--backend", "omp", "--threads", "0"], "integer"),
    (["--backend", "omp", "--threads", "257"], "integer"), (["--backend", "omp", "--threads", "4x"], "integer"),
    (["--backend", "omp", "--schedule", "auto"], "unknown schedule"), (["--threads", "4"], "need --backend omp"),
    (["--backend", "neon", "--threads", "4"], "need --backend omp"), (["--backend"], "needs a value")])
def test_bad_options_are_usage_errors(tmp_path, options, message):
    (tmp_path / "w.bin").write_bytes(_valid())
    r = H.run_binary(H.build(), "run", tmp_path / "w.bin", tmp_path / "d.bin", *options)
    assert r.returncode == 2 and message in r.stderr


@pytest.mark.parametrize("flags, suffix, has", [(["OPENMP=0", "METAL=0"], "_noomp_nometal", "seq neon"),
                                                (["NEON=0", "METAL=0"], "_noneon_nometal", "seq omp"),
                                                (["OPENMP=0", "NEON=0", "METAL=0"], "_noomp_noneon_nometal", "seq")])
def test_openmp_and_neon_are_independently_selectable(cases, tmp_path, flags, suffix, has):
    import subprocess
    r = subprocess.run(["make", "-C", str(H.ROOT), *flags], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    binary = H.BUILD / f"pagp_kernel{suffix}"
    assert H.run_binary(binary, "backends").stdout.strip() == has
    case = cases["syn_grid27"]
    want = H.run_kernel(binary, case, tmp_path / "seq")[0].tobytes()
    assert want == H.run_kernel(H.build(), case, tmp_path / "full")[0].tobytes()   # the reference does not change
    (tmp_path / "w.bin").write_bytes(_valid())
    for backend in ("omp", "neon"):
        r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", "--backend", backend)
        assert r.returncode == (0 if backend in has else 1)
        assert backend in has or "not in this build" in r.stderr
