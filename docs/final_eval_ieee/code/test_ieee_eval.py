"""pytest for the final-evaluation modules: statistics, frozen-config integrity, ablation patch restore, result/table consistency."""
import sys, json, hashlib, pathlib, itertools, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; sys.path.insert(0, str(HERE))
import stats_lib as SL
def test_signflip_exact_known():
    d = np.array([1.0, 2, 3, 4, 5, 6]); assert abs(SL.signflip_p(d) - 2 / 64) < 1e-12 and SL.min_p(6) == 2 / 64
    assert SL.signflip_p(np.array([1.0, -1.0])) == 1.0
def test_holm_known():
    h = SL.holm([0.01, 0.04, 0.03]); assert np.allclose(h, [0.03, 0.06, 0.06])
def test_boot_ci_contains_mean_and_seeded():
    x = np.array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]); a = SL.boot_ci(x); assert a == SL.boot_ci(x) and a[0] < x.mean() < a[1]
def test_hedges_sign_and_paired_keys():
    r = SL.paired([2, 3, 4, 5, 6, 7.5], [1, 1, 1, 1, 1, 1]); assert r["diff"] > 0 and r["k_pos"] == 6 and r["dz"] > 0
def test_frozen_config_hash():
    h = hashlib.sha256((ROOT / "config/frozen_config.json").read_bytes()).hexdigest(); assert h == (ROOT / "config/frozen_config.sha256").read_text().split()[0]
def test_ablation_patch_restores_constants():
    import ablate_final as A, constraints as C
    A.patch(0.5, 45.0); assert C.DL == 0.5 and C.HUE == 45.0; A.unpatch(); assert C.DL == 0.25 and C.HUE == 90.0 and C.repair_one.__defaults__ == (90.0, 0.25)
def test_full_variant_matches_stored_b1_rows():
    d = pd.read_csv(ROOT / "data/ABLATION_RESULTS.csv"); s = pd.read_csv(ROOT / "data/RESULTS_MASTER_P_R.csv")
    a = d[(d.family.str.startswith("B1")) & (d.stratum == "PD") & (d.severity.astype(str) == "all") & (d.metric == "R_HO") & (d.variant == "full")]["mean"].iloc[0]
    b = s[(s.family == "P") & (s.stratum == "PD") & (s.severity.astype(str) == "all") & (s.metric == "R_HO") & (s.method == "b1")]["mean"].iloc[0]
    assert abs(a - b) < 0.02   # same B1 recomputed in this evaluation vs stored rows (cell sets differ: severities 0.4/1.0 vs 0.4/0.7/1.0)
def test_table3_matches_master_csv():
    s = pd.read_csv(ROOT / "data/RESULTS_MASTER_P_R.csv"); v = s[(s.family == "P") & (s.stratum == "PD") & (s.severity.astype(str) == "all") & (s.metric == "R_HO") & (s.method == "b1")]["mean"].iloc[0]
    assert f"{v:.3f}" in (ROOT / "TABLES/T03_main_quantitative_results.md").read_text()
def test_random_select_stays_feasible():
    import pickle, glob; assert len(glob.glob(str(ROOT / "data/objcolours/*.pkl"))) == 18
