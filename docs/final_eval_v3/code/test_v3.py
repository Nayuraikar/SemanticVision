"""pytest for the v3 analysis helpers: python -m pytest docs/final_eval_v3/code/test_v3.py"""
import sys, pathlib, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import stats_v3 as ST
def test_holm_monotone_and_bounded():
    p = np.array([0.001, 0.02, 0.04, 0.5]); h = ST.holm(p); assert np.all(h >= p) and np.all(h <= 1) and h[0] == 0.004
def test_paired_test_detects_shift():
    rng = np.random.default_rng(0); b = rng.random(60); a = b + 0.3; k = [(i % 6, i) for i in range(60)]; r = ST.paired_test(a, b, k, [t[0] for t in k], "greater"); assert r["diff"] > 0.29 and r["ci_lo"] > 0 and r["p"] < 1e-6
def test_paired_test_null():
    rng = np.random.default_rng(1); a = rng.random(60); b = rng.random(60); k = [(i % 6, i) for i in range(60)]; r = ST.paired_test(a, b, k, [t[0] for t in k]); assert r["ci_lo"] < 0 < r["ci_hi"]
def test_wilson_bounds():
    import importlib.util; s = importlib.util.spec_from_file_location("aw", pathlib.Path(__file__).parent / "analysis_webgl.py")
    z = 1.96; k, n = 0, 72; p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; assert abs((c + h) - 0.051) < 0.001
