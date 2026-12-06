import sys, json, pathlib, numpy as np, pandas as pd
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import loadgate, valcap_v5 as vc, analysis_v5 as an

def test_loadgate_ok_and_timeout():
    seq = iter([3.0, 2.0, 1.0]); assert loadgate.wait(1.5, 100, getload=lambda: next(seq), sleep=lambda s: None)[0]
    clock = [0.0]; def_ = lambda s: clock.__setitem__(0, clock[0] + s)
    ok, l = loadgate.wait(1.5, 60, poll=10, getload=lambda: 4.0, sleep=def_, now=lambda: clock[0]); assert not ok and l == 4.0 and clock[0] >= 60

def test_cam_geometry():
    c = dict(target=[0, 0.8, 0], azimuth_deg=0, elevation_deg=20, radius=12.439); cd = vc.cam_dict(c, (3400 // 3, 760))
    assert abs(np.linalg.norm(np.array(cd["pos"]) - np.array(cd["target"])) - 12.439) < 1e-9 and cd["pos"][2] > 0 and cd["pos"][1] > 0.8
    assert vc.cam_dict(c, (1000, 500))["fov"] == 45.0 and vc.cam_dict(c, (500, 500))["fov"] > 45.0

def test_holm_monotone_and_known():
    a = an.holm([0.01, 0.04, 0.03]); assert np.allclose(a, [0.03, 0.06, 0.06]); assert all(an.holm([0.2]) == 0.2)

def test_cr_test_effect_and_zero():
    g = np.repeat(list("abcdefgh"), 6); r = an.cr_test(np.full(48, 0.5) + np.tile([0.0, 0.1], 24) * 0, g, 0.05); assert r["G"] == 8 and r["p_one_sided"] == 0.0 and abs(r["diff"] - 0.5) < 1e-9
    z = an.cr_test(np.zeros(48), g, 0.05); assert z["p_one_sided"] == 1.0 and an.label(z, False) == "TIE"
    rng = np.random.default_rng(0); n = an.cr_test(rng.normal(0.3, 0.2, 48), g, 0.05); assert n["ci95_lo"] < n["diff"] < n["ci95_hi"] and n["df" if False else "G"] == 8
    assert an.cr_test(np.ones(5), np.array(list("aaaaa")), 0.05)["G"] == 1 and an.label(dict(G=1), True).startswith("NOT")

def test_loso_shape():
    g = np.repeat(list("abcd"), 5); x = an.loso(np.arange(20) / 20, g, 0.05); assert list(x.left_out) == list("abcd") and len(x) == 4

def test_complete_scenes(tmp_path):
    combos = {("protan", 0.4), ("deutan", 1.0)}
    for s in ("s01", "s02", "s03"):
        for k, v in combos:
            rows = [dict(cam=c, cond="C0") for c in (0, 1, 2)]
            if s == "s02" and k == "deutan": rows.append(dict(cam=0, cond="B1", error="x"))
            if s == "s03" and k == "protan": continue
            (tmp_path / f"t__{s}_{k}{v:g}.json").write_text(json.dumps(rows))
    inc, exc = an.complete_scenes("t", tmp_path, combos, ["s01", "s02", "s03", "s04"])
    assert inc == ["s01"] and set(exc) == {"s02", "s03", "s04"} and "error" in exc["s02"] and "no rows" in exc["s03"]

def test_thresholds_unchanged_from_prereg_v4():
    assert (an.TH, an.K, an.S, an.DSUP, an.DNI, an.TIE) == (0.5, 0.56, 0.96, 0.05, 0.15, 0.05)
    assert 'kendall_sub >= 0.56' in open(HERE.parents[1] / "final_eval_v4/PREREG_V4.md").read()

def test_gate_blocks_unvalidated(tmp_path):
    import run_v5
    r = run_v5.job5(("s99", "protan", 1.0, "t", str(tmp_path), str(tmp_path), str(tmp_path)))
    assert r[0] is None and "GATE FAIL" in r[1]
