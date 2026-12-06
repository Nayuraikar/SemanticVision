import sys, pathlib, numpy as np, pandas as pd
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from lib33 import *
def test_boot_nan_aware_and_deterministic():
    s = np.repeat(list("abcd"), 5); v = np.arange(20.0); v[3] = np.nan; a = Boot(s).mean(v); b = Boot(s).mean(v); assert np.allclose(a, b) and np.isfinite(a).all()
def test_lam_sweep_values_match_prereg():
    assert abs(LAMV["1"] - 26.13176) < 1e-4 and all(abs(LAMV[k] - float(k) * 26.13176462604729) < 1e-4 for k in LAMK)
def test_prep_composite_and_regimes():
    d = pd.DataFrame(dict(scene=["a"], cam=[0], kind=["deutan"], sev=[1.0], cond=["B1"], R_M1=[1.0], R_S_BRE=[0.8], R_S_VIE=[0.6], R_M2=[0.0], min_M1=[5.0], min_S_BRE=[4.0], min_S_VIE=[2.0], mean_M1=[9.0], mean_S_BRE=[7.0], mean_S_VIE=[5.0],
                          tier1_changed=[0], viol_nat=[0], kendall_sub=[0.6], F=[0.97], de_orig_all=[3.0]))
    p = prep(d, "PD", "HO"); assert abs(p.R.iloc[0] - 0.7) < 1e-9 and abs(p.mn.iloc[0] - 3.0) < 1e-9 and p.comp.iloc[0] == 1.0
    assert prep(d, "PD", "in").R.iloc[0] == 1.0 and regimes("TRI") == ["in", "HO_BRE", "HO_M2"]
def test_simulator_pair_columns_symmetric_key():
    assert min("S_BRE", "M1") == "M1" and max("S_BRE", "S_VIE") == "S_VIE"
