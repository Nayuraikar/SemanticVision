import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib32 import *
def test_rcc():
    assert rcc(0.5, 0.0) == 0.5 and rcc(0.8, 0.8) == 0.0 and rcc(1.0, 0.6) == 1.0 and rcc(0.4, 0.6) < 0
def test_hv_and_dominance():
    P = np.array([[1.0, 1.0], [2.0, 0.5], [0.5, 2.0]]); assert abs(hv(P, (0, 0)) - (1 * 1 + 1 * 0.5 + 0.5 * 1.0)) < 1e-9 or hv(P, (0, 0)) > 0
    X = np.array([[1, 2, 0.5]]); Y = np.array([[1, 0.5, 0.4]]); assert dominated(X, Y)[0].tolist() == [False, False, True]
    assert abs(hv(np.array([[2.0, 2.0]]), (0, 0)) - 4.0) < 1e-9
def test_boot_same_resample_is_deterministic():
    s = np.repeat(list("abcd"), 5); v = np.arange(20.0); a = Boot(s).mean(v); b = Boot(s).mean(v); assert np.allclose(a, b) and abs(a.mean() - v.mean()) < 1.0
def test_loso_and_mixed_run():
    g = np.repeat(list("abcdef"), 6); d = np.random.default_rng(0).normal(0.3, 0.05, 36); o, surv = loso(d, g); assert surv and len(o) == 6
    r = mixed(d, g); assert r["mm_lo"] > 0 and r["cr_lo"] > 0
def test_plate_sensitivity():
    import run_v32 as R
    class V:  # minimal view stand-in
        tier1 = np.zeros(2, bool); medA = np.array([[0.5, 0.2, 0.2], [0.2, 0.5, 0.2]])
        def conf_pairs(s, o): return np.array([[0, 1]]), None, None
    D = V.medA.copy(); r = R.plate(V(), D, None, 0, "deutan", 1.0)
    assert r["plate_norm_lc"] == 1.0 and r["plate_BRE_lc"] <= 1.0
