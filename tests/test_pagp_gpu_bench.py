"""bench/pagp_gpu.py: the policy rule and output parsing behind the reported numbers (no timing is run here)."""
import pytest

from bench import pagp_gpu as G


def _rows(table):
    return [dict(workload=f"w{d}", distances=d, config=c, median_us=t) for d, times in table.items()
            for c, t in times.items()]


def _times(seq, omp, h25, h50, h75, h90, metal):
    return {"seq": seq, "omp10-static": omp, "hybrid-25": h25, "hybrid-50": h50, "hybrid-75": h75, "hybrid-90": h90,
            "metal": metal}


def test_threshold_lies_between_the_last_cpu_win_and_the_first_gpu_win():
    rows = _rows({1000: _times(100, 20, 90, 90, 90, 90, 90), 4000: _times(400, 80, 300, 300, 300, 300, 300),
                  16000: _times(1600, 320, 200, 150, 120, 100, 110),
                  64000: _times(6400, 1280, 700, 600, 400, 300, 350)})
    p = G.derive_policy(rows)
    assert p["threshold"] == 8000 and p["fraction"] == 0.9 and p["tuning_sizes_where_cpu_won"] == [1000, 4000]
    assert p["geometric_mean_speedup"]["hybrid-90"] == pytest.approx((16 * 6400 / 300) ** 0.5, abs=1e-2)


@pytest.mark.parametrize("small, large, threshold, fraction", [
    (_times(100, 90, 99, 99, 99, 99, 99), _times(400, 80, 99, 99, 99, 99, 99), None, 0.0),   # GPU never wins
    (_times(100, 90, 99, 99, 99, 99, 9), _times(400, 99, 99, 99, 99, 99, 9), 0, 1.0),        # GPU always wins
    (_times(100, 90, 99, 99, 99, 99, 9), _times(400, 8, 99, 99, 99, 99, 99), None, 0.0)])    # CPU wins at the top
def test_policy_edge_cases(small, large, threshold, fraction):
    p = G.derive_policy(_rows({10: small, 1000: large}))
    assert (p["threshold"], p["fraction"]) == (threshold, fraction)


def test_bench_output_parsing_and_workload_split():
    head, calls = G.parse_bench("backend=metal threads_used=1 unstable_repeats=0\nsetup_ms=21.5 first_ns=900\n"
                                "first_stages alloc_ms=1\nns=1200 gpu_ms=0.5 fallback_pairs=3\nns=1300 gpu_ms=0.6\n")
    assert head["setup_ms"] == 21.5 and [c["ns"] for c in calls] == [1200, 1300] and calls[0]["fallback_pairs"] == 3
    tuning, held = G.workload_sets()
    assert not {c.name for c in tuning} & {c.name for c in held}
    assert all(not c.name.startswith(("night", "fog", "toy", "day384")) for c in tuning)       # other scenes held out
    assert [G.size_class(c) for c in (999, 1000, 50_000, 1_000_000)] == ["tiny", "small", "medium", "large"]
    assert "hybrid-policy" not in G.base_configs()
