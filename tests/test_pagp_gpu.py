"""PAGP stage 3: Metal and hybrid CPU+GPU against the sequential reference and Python. Tolerances are unchanged.
Skipped as a whole if there is no usable Metal device."""
import dataclasses
import os
import subprocess

import numpy as np
import pytest

from native import harness as H, tolerances as T, workloads as W
from tests.test_pagp_kernel import INVALID, _valid


def _device_works() -> bool:
    try:
        return H.has_gpu(H.build()) and len(H.run_binary(H.BUILD / "pagp_kernel", "backends").stdout) > 0 \
            and _probe(0, [1.0], [2.0])[0] == 3.0
    except Exception:
        return False


def _probe(op, a, b, tmp=None):
    tmp = tmp or H.BUILD / "probe"
    tmp.mkdir(parents=True, exist_ok=True)
    np.c_[a, b].astype("<f8").tofile(tmp / "in.bin")
    r = H.run_binary(H.BUILD / "pagp_kernel", "metal-probe", op, tmp / "in.bin", tmp / "out.bin")
    if r.returncode:
        raise RuntimeError(r.stderr)
    return np.fromfile(tmp / "out.bin", "<f8")


pytestmark = pytest.mark.skipif(not _device_works(), reason="no usable Metal device / compiler")
METAL = ["--backend", "metal"]


def _as_dd(x):
    """The value the GPU really receives: the double split into two floats."""
    hi = np.float32(x)
    return hi.astype(float) + np.float32(x - hi.astype(float)).astype(float)


# op, input ranges, reference, bound. "rel": relative error; "abs": absolute (for functions with zeros)
PROBES = {
    "add": (0, (-200, 200), (-200, 200), lambda a, b: a + b, "abs", 5e-12),
    "mul": (2, (-200, 200), (-200, 200), lambda a, b: a * b, "rel", 5e-14),
    "div": (3, (-200, 200), (0.5, 200), lambda a, b: a / b, "rel", 5e-14),
    "sqrt": (4, (1e-12, 1e6), (0, 1), lambda a, b: np.sqrt(a), "rel", 5e-14),
    "cbrt": (5, (0.008856, 4), (0, 1), lambda a, b: np.cbrt(a), "rel", 5e-14),
    "exp": (6, (-60, 0), (0, 1), lambda a, b: np.exp(a), "rel", 5e-13),
    "sin": (7, (-26, 26), (0, 1), lambda a, b: np.sin(a), "abs", 5e-14),
    "cos": (8, (-26, 26), (0, 1), lambda a, b: np.cos(a), "abs", 5e-14),
    "atan2": (9, (-128, 128), (-128, 128), np.arctan2, "abs", 5e-14),
    "hypot": (10, (-128, 128), (-128, 128), np.hypot, "rel", 5e-14),
    "pow7": (11, (0, 200), (0, 1), lambda a, b: a ** 7, "rel", 5e-13),
}


@pytest.mark.parametrize("name", PROBES)
def test_gpu_double_float_function_accuracy(name, tmp_path):
    op, ra, rb, f, kind, bound = PROBES[name]
    rng = np.random.default_rng([W.SEED, op])
    a, b = rng.uniform(*ra, 100000), rng.uniform(*rb, 100000)
    got, want = _probe(op, a, b, tmp_path), f(_as_dd(a), _as_dd(b))
    err = np.abs(got - want)
    if kind == "rel":
        err = err[want != 0] / np.abs(want[want != 0])
    assert np.isfinite(got).all() and err.max() < bound, err.max()


def test_gpu_special_arguments(tmp_path):
    y = np.array([0.0, -0.0, 0.0, -0.0, 1e-13, -1e-13, 5.0, 0.0])
    x = np.array([1.0, 1.0, -1.0, -1.0, -5.0, -5.0, 0.0, 0.0])
    assert np.abs(_probe(9, y, x, tmp_path) - np.arctan2(y, x)).max() < 2e-7      # +-pi at signed zeros: float
    assert _probe(10, [0.0, 3e-20], [0.0, 4e-20], tmp_path) == pytest.approx([0.0, 5e-20], rel=1e-6)
    assert _probe(4, [0.0, -1.0], [0, 0], tmp_path).tolist() == [0.0, 0.0]
    assert _probe(6, [0.0, -500.0], [0, 0], tmp_path).tolist() == [1.0, 0.0]


@pytest.fixture(scope="module")
def binary():
    return H.build()


@pytest.fixture(scope="module")
def cases():
    found = {c.name: c for c in W.synthetic() if c.name != "syn_large"}
    found["gpu_hue_boundaries"] = W.hue_boundaries()
    rng = np.random.default_rng(W.SEED + 9)
    for B, E, P, M in [(1, 1, 1, 3), (3, 2, 3, 2), (7, 5, 7, 25), (5, 7, 1, 1)]:
        name = f"odd_B{B}_E{E}_P{P}"
        found[name] = H.make_case(name, "synthetic", rng.uniform(0, 1, (B, E, 3)), W.all_model_observers()[-M:],
                                  rng.integers(0, E, (P, 2)), W.WHITE_NIGHT)
    return found


def _within_tolerance(case, got, seq):
    assert H.compare(case, *got)["failures"] == 0, (case.name, H.compare(case, *got))          # vs Python
    vs = dataclasses.replace(case, ref_de00=seq[0], ref_lab=seq[1])
    assert H.compare(vs, *got)["failures"] == 0, (case.name, H.compare(vs, *got))              # vs sequential


@pytest.mark.parametrize("name", list(H.gpu_configs()))
def test_gpu_and_hybrid_match_within_tolerance(binary, cases, tmp_path, name):
    options = H.gpu_configs()[name]
    for case in cases.values():
        seq = H.run_kernel(binary, case, tmp_path / "s")
        _within_tolerance(case, H.run_kernel(binary, case, tmp_path / name, options), seq)


def test_gpu_captured_batches(binary, tmp_path):
    for case in W.captured():
        seq = H.run_kernel(binary, case, tmp_path / "s")
        for name in ("metal", "hybrid-omp-050"):
            _within_tolerance(case, H.run_kernel(binary, case, tmp_path / name, H.gpu_configs()[name]), seq)


def test_hue_boundaries_are_routed_to_the_double_reference(binary, cases, tmp_path):
    case, info = cases["gpu_hue_boundaries"], {}
    seq = H.run_kernel(binary, case, tmp_path / "s")
    got = H.run_kernel(binary, case, tmp_path / "m", METAL, info)
    _within_tolerance(case, got, seq)
    pairs = [k for k, (i, j) in enumerate(case.pairs) if j - i == 12 and i < 12]          # the exact opposites
    assert len(pairs) == 12 and got[0][0, 0, pairs].tobytes() == seq[0][0, 0, pairs].tobytes()
    assert info["fallback_pairs"] >= len(pairs)


def test_the_cpu_fallback_is_necessary(binary, tmp_path):
    """Held-out ill-conditioned inputs: correct with the fallback, outside tolerance without it."""
    case = list(W.gpu_stress(7001))[1]
    seq = H.run_kernel(binary, case, tmp_path / "s")
    info: dict = {}
    _within_tolerance(case, H.run_kernel(binary, case, tmp_path / "on", METAL, info), seq)
    raw = H.run_kernel(binary, case, tmp_path / "off", METAL + ["--fallback", "off"])
    assert H.compare(case, *raw)["failures"] > 50 and info["fallback_pairs"] > 1000


@pytest.mark.parametrize("candidates", [1, 2, 7])
@pytest.mark.parametrize("fraction", [0.0, 0.07, 0.25, 0.5, 0.64, 0.93, 1.0])
def test_hybrid_partitions_cover_every_candidate_once(binary, tmp_path, candidates, fraction):
    rng = np.random.default_rng(W.SEED + candidates)
    case = H.make_case("part", "synthetic", rng.uniform(0, 1, (candidates, 9, 3)), W.all_model_observers()[1:4],
                       rng.integers(0, 9, (11, 2)), W.WHITE_FOG)
    seq = H.run_kernel(binary, case, tmp_path / "s")
    metal = H.run_kernel(binary, case, tmp_path / "m", METAL)
    info: dict = {}
    got = H.run_kernel(binary, case, tmp_path / "h", H.hybrid_options(fraction, min_gpu=0) + ["--min-parallel", "0"],
                       info)
    gpu = H.gpu_candidates(fraction, candidates)
    assert (info["gpu_candidates"], info["cpu_candidates"]) == (gpu, candidates - gpu)
    for g, s, m in zip(got, seq, metal):                         # each slice is exactly where it belongs
        assert g[:candidates - gpu].tobytes() == s[:candidates - gpu].tobytes()
        assert g[candidates - gpu:].tobytes() == m[candidates - gpu:].tobytes()


def test_hybrid_small_workloads_do_not_touch_the_gpu(binary, cases, tmp_path):
    case, info = cases["syn_grid27"], {}
    got = H.run_kernel(binary, case, tmp_path, H.hybrid_options(1.0, min_gpu=10**9), info)
    assert (info["gpu_candidates"], info["gpu_ms"], info["bytes_up"]) == (0, 0, 0)
    assert got[0].tobytes() == H.run_kernel(binary, case, tmp_path / "s")[0].tobytes()


@pytest.mark.parametrize("B, E, M, P", [(0, 4, 2, 3), (2, 4, 0, 3), (2, 4, 2, 0), (2, 0, 1, 0), (0, 0, 0, 0)])
@pytest.mark.parametrize("backend", ["metal", "hybrid"])
def test_gpu_empty_shapes(binary, tmp_path, backend, B, E, M, P):
    case = H.make_case("empty", "synthetic", np.full((B, E, 3), 0.4), W.all_model_observers()[:M], [(0, 1)] * P, None)
    options = METAL if backend == "metal" else H.hybrid_options(0.5)
    de, lab = H.run_kernel(binary, case, tmp_path, options)
    assert de.shape == (B, M, P)
    assert H.compare(case, de, lab)["failures"] == 0       # with P = 0 the GPU still delivers Lab


@pytest.mark.parametrize("name", INVALID)
@pytest.mark.parametrize("options", [METAL, H.hybrid_options(0.5)], ids=["metal", "hybrid"])
def test_gpu_backends_refuse_invalid_input(binary, tmp_path, options, name):
    data, message = INVALID[name]
    (tmp_path / "w.bin").write_bytes(data)
    r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", *options)
    allowed = [message] + (["outside the Metal backend's range"] if name == "huge colour overflows" else [])
    assert r.returncode == 1 and any(m in r.stderr for m in allowed), (r.returncode, r.stderr)
    assert not (tmp_path / "d.bin").exists()


@pytest.mark.parametrize("value, ok", [(1e4, True), (-1e4, True), (1.0001e4, False), (1e40, False)])
def test_gpu_input_range_limit_is_explicit(binary, tmp_path, value, ok):
    rgb = np.full((2, 3, 3), 0.5)
    rgb[1, 2, 0] = value
    (tmp_path / "w.bin").write_bytes(_valid(rgb=rgb))
    r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", *METAL)
    assert (r.returncode == 0) == ok and (ok or "outside the Metal backend's range" in r.stderr)


@pytest.mark.parametrize("options", [METAL, H.hybrid_options(0.5, min_gpu=0), H.hybrid_options(0.75, "neon")],
                         ids=["metal", "hybrid-omp", "hybrid-neon"])
def test_gpu_repeated_runs_are_stable(binary, cases, tmp_path, options):
    case = cases["syn_all_models_adapted"]
    first = H.run_kernel(binary, case, tmp_path / "a", options)[0].tobytes()
    (tmp_path / "w.bin").write_bytes(H.pack_workload(case.rgb, case.observers, case.pairs, case.white_xyz))
    for _ in range(3):                                             # across processes and within one
        r = H.run_binary(binary, "bench", tmp_path / "w.bin", tmp_path / "d.bin", "--warmup", 1, "--reps", 10, *options)
        assert r.returncode == 0 and "unstable_repeats=0" in r.stdout, r.stdout + r.stderr
        assert H.read_result(tmp_path / "d.bin").tobytes() == first


def test_gpu_stage_times_are_reported(binary, cases, tmp_path):
    info: dict = {}
    H.run_kernel(binary, cases["syn_all_models_adapted"], tmp_path, METAL, info)
    assert info["setup_ms"] > 0 and info["gpu_ms"] > 0 and info["inflight_ms"] >= info["gpu_ms"] * 0.5
    assert info["bytes_up"] > 64 * 32 * 3 * 8 and info["bytes_down"] > 480000 * 8


def test_gpu_with_metal_validation_layers(binary, cases, tmp_path, monkeypatch):
    """Metal's API validation and GPU shader validation (out-of-bounds accesses) over odd, edge and boundary inputs."""
    monkeypatch.setitem(os.environ, "MTL_DEBUG_LAYER", "1")
    monkeypatch.setitem(os.environ, "MTL_SHADER_VALIDATION", "1")
    for name in ("syn_grid27", "syn_edges_adapted", "gpu_hue_boundaries", "odd_B7_E5_P7", "odd_B1_E1_P1"):
        case = cases[name]
        seq = H.run_kernel(binary, case, tmp_path / "s")
        _within_tolerance(case, H.run_kernel(binary, case, tmp_path / "v", METAL), seq)


@pytest.mark.parametrize("options, message", [
    (["--backend", "hybrid", "--gpu-fraction", "1.5"], "in [0, 1]"),
    (["--backend", "hybrid", "--gpu-fraction", "nan"], "in [0, 1]"),
    (["--backend", "metal", "--gpu-fraction", "0.5"], "need --backend hybrid"),
    (["--backend", "hybrid", "--hybrid-cpu", "gpu"], "unknown hybrid CPU"),
    (["--backend", "hybrid", "--hybrid-cpu", "neon", "--threads", "4"], "need --backend omp"),
    (["--backend", "seq", "--fallback", "off"], "needs a GPU backend")])
def test_gpu_bad_options(binary, tmp_path, options, message):
    (tmp_path / "w.bin").write_bytes(_valid())
    r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", *options)
    assert r.returncode == 2 and message in r.stderr, r.stderr


def test_metal_is_independently_selectable(cases, tmp_path):
    r = subprocess.run(["make", "-C", str(H.ROOT), "METAL=0"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    binary = H.BUILD / "pagp_kernel_nometal"
    assert H.run_binary(binary, "backends").stdout.strip() == "seq omp neon"
    case = cases["syn_grid27"]
    assert H.run_kernel(binary, case, tmp_path / "a")[0].tobytes() == \
        H.run_kernel(H.build(), case, tmp_path / "b")[0].tobytes()
    (tmp_path / "w.bin").write_bytes(_valid())
    for backend in ("metal", "hybrid"):
        r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin", "--backend", backend)
        assert r.returncode == 1 and "not in this build" in r.stderr


def test_safe_math_is_set_in_the_host():
    source = (H.ROOT / "src/metal_backend.mm").read_text()
    assert "options.mathMode = MTLMathModeSafe" in source and "MTLMathModeFast" not in source
