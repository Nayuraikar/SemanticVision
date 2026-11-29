"""bench/pagp_cpu.py: the slicing and statistics behind the reported numbers (no timing is run here)."""
import numpy as np
import pytest

from bench import pagp_cpu as B
from native import harness as H, workloads as W


def test_speedup_efficiency_and_percentiles():
    samples = [dict(workload="w", size="large", config=c, round=r, ns=ns)
               for c, values in (("seq", [(1000, 1100, 1200), (900, 1000, 1100)]),
                                 ("omp4-static", [(250, 250, 250), (500, 500, 500)]),
                                 ("omp10-static", [(1000,) * 3] * 2))
               for r, v in enumerate(values) for ns in v]
    rows = {r["config"]: r for r in B.summarise(samples, {("w", "seq"): 1, ("w", "omp4-static"): 4,
                                                          ("w", "omp10-static"): 1})}
    assert rows["seq"]["median_us"] == 1.05 and rows["seq"]["speedup"] == 1 and rows["seq"]["efficiency"] is None
    r = rows["omp4-static"]
    assert r["speedup"] == pytest.approx(1050 / 375) and r["efficiency"] == pytest.approx(r["speedup"] / 4)
    assert (r["round_median_min_us"], r["round_median_max_us"], r["samples"]) == (0.25, 0.5, 6)
    assert r["p95_us"] == pytest.approx(np.percentile([250] * 3 + [500] * 3, 95) / 1e3)
    assert rows["omp10-static"]["efficiency"] is None          # it ran on one thread: no parallel efficiency to report


def test_batch_slices_are_real_solver_batches():
    case = next(c for c in W.captured() if c.name == "app_toy_scene")
    for size in (1, 6, 27):
        cut = B.first_batch(case, size, "t")
        assert cut.rgb.shape[0] == size
        assert np.abs(H.reference_de00(cut.ref_lab, cut.pairs) - cut.ref_de00).max() < 1e-9   # slices stay aligned
        none = B.perception_only(cut)
        assert none.ref_de00.shape == (size, cut.ref_de00.shape[1], 0) and len(none.pairs) == 0
    with pytest.raises(ValueError):
        B.first_batch(case, 5, "t")


def test_benchmark_configurations_are_the_declared_ones():
    names = set(B.configs())
    assert {f"omp{t}-static" for t in (1, 2, 4, 6, 8, 10)} <= names and {"seq", "seq-novec", "neon"} <= names
    assert all("--min-parallel" in v[1] for v in B.FORCED.values())
    assert all("--min-parallel" not in v[1] for v in B.configs().values())
