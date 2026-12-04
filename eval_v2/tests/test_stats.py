import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1])); import stats2 as S
def test_holm_monotone(): a = S.holm([0.01, 0.04, 0.03]); assert (a >= np.array([0.01, 0.04, 0.03])).all() and a.max() <= 1
def test_hypervolume_unit_cube(): assert abs(S.hypervolume(np.array([[1.0, 1, 1]]), np.zeros(3)) - 1) < 1e-9; assert abs(S.hypervolume(np.array([[1.0, 1, 0.5], [0.5, 0.5, 1]]), np.zeros(3)) - (0.5 + 0.125)) < 1e-9
def test_compare_detects_effect():
    r = np.random.default_rng(0); rows = []
    for s in range(8):
        for c in range(6): v = r.random(); rows += [dict(scene=f"s{s}", cam=c, kind="d", sev=0.5, cond="A", m=v + 0.3), dict(scene=f"s{s}", cam=c, kind="d", sev=0.5, cond="B", m=v)]
    o = S.compare(pd.DataFrame(rows), [("A", "B")], "m"); assert o["diff"][0] > 0.29 and o["ci_lo"][0] > 0 and o["p_holm"][0] < 0.001
def test_friedman_nemenyi():
    r = np.random.default_rng(1); M = pd.DataFrame({c: r.random(10) + i for i, c in enumerate("ABC")}); st, p, ranks, P = S.friedman_nemenyi(M); assert p < 0.01 and ranks["C"] == 1.0
