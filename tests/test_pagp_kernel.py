"""PAGP stage 1: the sequential C++ kernel against the Python reference. Tolerances: native/tolerances.py."""
import json
import os
import re
import struct
from pathlib import Path

import numpy as np
import pytest

from core.perception import color as C
from native import harness as H, tolerances as T, workloads as W
from tests.test_perception import SHARMA

ROOT = Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.skipif(not Path(os.environ.get("CXX", "/usr/bin/clang++")).exists(), reason="no C++ compiler")


@pytest.fixture(scope="module", params=[False, True], ids=["release", "sanitised"])
def binary(request):
    return H.build(san=request.param)


@pytest.fixture(scope="module")
def synthetic():
    return {c.name: c for c in W.synthetic()}


def _passes(binary, case, tmp_path):
    row = H.compare(case, *H.run_kernel(binary, case, tmp_path))
    assert row["failures"] == 0, row
    return row


def test_embedded_constants_are_the_reference_constants(binary):
    got = {line.split()[0]: np.array(line.split()[1:], float)
           for line in H.run_binary(binary, "constants").stdout.splitlines()}
    assert len(got) == 7
    for name, values in got.items():
        assert np.abs(values - np.ravel(getattr(C, name))).max() <= T.CONSTANT, name


def _de00(binary, a, b, tmp_path):
    np.c_[a, b].astype("<f8").tofile(tmp_path / "in.bin")
    r = H.run_binary(binary, "de00", tmp_path / "in.bin", tmp_path / "out.bin")
    assert r.returncode == 0, r.stderr
    return np.fromfile(tmp_path / "out.bin", "<f8")


def test_published_sharma_values(binary, tmp_path):
    a, b, want = (np.array([row[k] for row in SHARMA], float) for k in range(3))
    for x, y in ((a, b), (b, a)):
        got = _de00(binary, x, y, tmp_path)
        assert np.abs(got - want).max() < T.SHARMA
        assert np.abs(got - C.ciede2000(x, y)).max() < T.DE00


def test_de00_branches_against_python(binary, tmp_path):
    rng = np.random.default_rng(W.SEED)
    lab = lambda n: np.c_[rng.uniform(0, 100, n), rng.uniform(-128, 128, (n, 2))]
    a, b = lab(20000), lab(20000)
    a[:500, 1:] = 0                                   # one side exactly achromatic
    a[500:1000, 1:] = b[500:1000, 1:] = 0             # both
    b[1000:1500] = a[1000:1500]                       # identical -> exactly 0
    b[1500:2000] = a[1500:2000] + 1e-9                # almost identical
    a[2000:2500, 2], b[2000:2500, 2] = 1e-9, -1e-9    # hue wrap at 0 / 360
    a[2000:2500, 1], b[2000:2500, 1] = 40, 41
    ab = rng.uniform(1, 90, (500, 2))                 # hues exactly 180 degrees apart (a discontinuity), both sides of it
    a[2500:3000, 1:], b[2500:3000, 1:] = ab, -ab
    b[2750:3000, 2] += 1e-7
    a[3000:3500, 1:], b[3000:3500, 1:] = (1.0, -60.0), (2.0, -55.0)    # blue: the rotation term is active
    got = _de00(binary, a, b, tmp_path)
    assert np.abs(got - C.ciede2000(a, b)).max() < T.DE00
    assert (got[1000:1500] == 0).all() and np.isfinite(got).all() and (got >= 0).all()


@pytest.mark.parametrize("name", ["syn_grid27", "syn_refine6", "syn_all_models_adapted", "syn_all_models_unadapted",
                                  "syn_large", "syn_edges_adapted", "syn_edges_unadapted"])
def test_synthetic_workload_matches_python(binary, synthetic, tmp_path, name):
    if name == "syn_large" and binary.name.endswith("_san"):
        pytest.skip("4 million distances: release build only")
    _passes(binary, synthetic[name], tmp_path)


def test_captured_application_batches_match_python(tmp_path):
    """Real viewer requests + recorded streams; expected values are what Problem.distance_tensor itself returned."""
    binary, cases = H.build(), list(W.captured())
    assert len(cases) == 7 and {27, 6, 1} <= set(cases[0].meta["batch_sizes"])
    for case in cases:
        assert case.source == "captured" and case.ref_de00.size > 0
        _passes(binary, case, tmp_path)
        # the recorded application output and the harness's own reference agree, so the two references are one
        assert np.abs(case.ref_de00 - H.reference_de00(case.ref_lab, case.pairs)).max() < T.DE00


def test_output_order_and_pair_semantics(binary, synthetic, tmp_path):
    c = synthetic["syn_grid27"]
    got, _ = H.run_kernel(binary, c, tmp_path)
    raw = np.frombuffer((tmp_path / "syn_grid27.result.bin").read_bytes(), "<f8", offset=24)
    b, m, p = 5, 2, 7
    assert raw[(b * c.ref_de00.shape[1] + m) * c.ref_de00.shape[2] + p] == got[b, m, p]
    i, j = c.pairs[p]
    assert abs(got[b, m, p] - C.ciede2000(c.ref_lab[b, m, i], c.ref_lab[b, m, j])) < T.DE00


def test_out_of_range_colours_are_clipped_only_under_an_observer_model(binary, tmp_path):
    rgb = np.array([[[1.6, -0.2, 0.5], [1.0, 0.0, 0.5], [0.3, 0.3, 0.3]]])
    observers = [None, W.all_model_observers()[3]]
    case = H.make_case("clip", "synthetic", rgb, observers, [(0, 1)], None)
    got, _ = H.run_kernel(binary, case, tmp_path)
    assert got[0, 1, 0] == 0 and got[0, 0, 0] > 1
    _passes(binary, case, tmp_path)


@pytest.mark.parametrize("B, E, M, P", [(0, 4, 2, 3), (2, 4, 0, 3), (2, 4, 2, 0), (2, 0, 1, 0), (0, 0, 0, 0)])
def test_empty_dimensions(binary, tmp_path, B, E, M, P):
    observers = W.all_model_observers()[:M]
    case = H.make_case("empty", "synthetic", np.zeros((B, E, 3)), observers, [(0, 1)] * P, None)
    got, _ = H.run_kernel(binary, case, tmp_path)
    assert got.shape == (B, M, P)


def _valid(**change):
    """A small valid workload, or one with exactly one thing wrong."""
    kw = dict(rgb=np.full((2, 3, 3), 0.5), observers=[W.all_model_observers()[3]], pairs=[(0, 1)],
              white_xyz=np.array(W.WHITE_FOG))
    kw.update(change)
    la = kw.pop("la", H.L_A)
    return H.pack_workload(kw["rgb"], kw["observers"], np.array(kw["pairs"]), kw["white_xyz"], la=la)


def _patch(data, offset, fmt, value):
    return data[:offset] + struct.pack(fmt, value) + data[offset + struct.calcsize(fmt):]


def _bad_rgb(v):
    rgb = np.full((2, 3, 3), 0.5)
    rgb[1, 2, 0] = v
    return rgb


OBSERVER_AT = 8 + 24 + 40          # magic, six u32, white + L_A + F
INVALID = {
    "NaN colour": (_valid(rgb=_bad_rgb(np.nan)), "NaN or infinite"),
    "infinite colour": (_valid(rgb=_bad_rgb(np.inf)), "NaN or infinite"),
    "huge colour overflows": (_valid(rgb=_bad_rgb(1e308), observers=[None], pairs=[(0, 2)]), "not finite"),
    "pair out of range": (_valid(pairs=[(0, 3)]), "pair index out of range"),
    "unknown model": (_patch(_valid(), OBSERVER_AT, "<I", 7), "unknown observer model"),
    "blend above 1": (_patch(_valid(), OBSERVER_AT + 8, "<d", 1.5), "blend"),
    "blend NaN": (_patch(_valid(), OBSERVER_AT + 8, "<d", float("nan")), "blend"),
    "matrix NaN": (_patch(_valid(), OBSERVER_AT + 16, "<d", float("nan")), "not finite"),
    "zero white point": (_valid(white_xyz=np.zeros(3)), "white point"),
    "NaN white point": (_valid(white_xyz=np.array([np.nan, 1, 1])), "adaptation"),
    "negative luminance": (_valid(la=-1.0), "adaptation"),
    "bad magic": (b"NOTPAGP1" + _valid()[8:], "not a PAGPW001"),
    "truncated": (_valid()[:-8], "truncated"),
    "header only": (_valid()[:20], "truncated"),
    "trailing bytes": (_valid() + b"\0", "trailing"),
    "absurd colour count": (_patch(_patch(_valid(), 8, "<I", 2**32 - 1), 12, "<I", 2**32 - 1), "truncated"),
    "absurd observer count": (_patch(_valid(), 16, "<I", 2**32 - 1), "truncated"),
    "absurd pair count": (_patch(_valid(), 20, "<I", 2**32 - 1), "truncated"),
    "unknown flags": (_patch(_valid(), 24, "<I", 2), "flags"),
}


@pytest.mark.parametrize("name", INVALID)
def test_invalid_input_is_rejected_with_a_message(binary, tmp_path, name):
    data, message = INVALID[name]
    (tmp_path / "w.bin").write_bytes(data)
    r = H.run_binary(binary, "run", tmp_path / "w.bin", tmp_path / "d.bin")
    assert r.returncode == 1 and message in r.stderr, (r.returncode, r.stderr)      # 1: a clean refusal, not a crash
    assert not (tmp_path / "d.bin").exists()


def test_command_line_errors(binary, tmp_path):
    (tmp_path / "w.bin").write_bytes(_valid())
    assert "candidates=2 entries=3" in H.run_binary(binary, "info", tmp_path / "w.bin").stdout
    assert H.run_binary(binary).returncode == 2 and H.run_binary(binary, "nonsense").returncode == 2
    assert "cannot open" in H.run_binary(binary, "info", tmp_path / "missing.bin").stderr
    for values, message in (([1.0] * 5, "6 doubles"), ([np.nan] * 6, "NaN or infinite")):
        np.array(values).tofile(tmp_path / "lab.bin")
        r = H.run_binary(binary, "de00", tmp_path / "lab.bin", tmp_path / "o.bin")
        assert r.returncode == 1 and message in r.stderr


def test_repeated_runs_are_byte_identical(synthetic, tmp_path):
    binary = H.build()
    for d in ("a", "b"):
        H.run_kernel(binary, synthetic["syn_all_models_adapted"], tmp_path / d)
    name = "syn_all_models_adapted.result.bin"
    assert (tmp_path / "a" / name).read_bytes() == (tmp_path / "b" / name).read_bytes()


def test_the_comparison_can_fail(synthetic, tmp_path):
    """Negative controls: an error just over tolerance, and a kernel run for a slightly different observer."""
    binary, case = H.build(), synthetic["syn_grid27"]
    got, lab = H.run_kernel(binary, case, tmp_path)
    nudged = got.copy()
    nudged[3, 1, 4] += 2 * T.DE00
    assert H.compare(case, nudged, lab)["failures"] == 1
    wrong = H.make_case("wrong", "synthetic", case.rgb, case.observers, case.pairs, case.white_xyz)
    wrong.observers = [W._obs("machado", "protan", 0.9001), *case.observers[1:]]     # reference keeps severity 0.9
    assert H.compare(wrong, *H.run_kernel(binary, wrong, tmp_path))["failures"] > 100


def test_the_application_does_not_use_the_native_module():
    users = [p for d in ("core", "protocol", "calibration", "learning", "adapters") for p in (ROOT / d).rglob("*.py")
             if re.search(r"^\s*(from|import) native\b", p.read_text(), re.M)]
    assert users == []
