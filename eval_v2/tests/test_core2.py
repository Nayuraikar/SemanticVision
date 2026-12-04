import sys, pathlib, numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import observers2 as o2, constraints as C, metrics2 as M
from colours import lin, de00, oklab
def test_identity_sev0():
    x = np.random.default_rng(0).random((50, 3))
    for m in o2.MODELS: assert np.allclose(o2.Obs(m, "deutan", 0)(x), x)
def test_sim_range_and_cvd_confuses():
    red, green = lin([200, 40, 30]), lin([60, 150, 40])
    for m in o2.MODELS:
        o = o2.Obs(m, "deutan", 1.0); assert (o(red[None]) >= 0).all() and (o(red[None]) <= 1).all()
        assert de00(o(red), o(green)) < de00(red, green)
def test_repair_constraints_fuzz():
    rng = np.random.default_rng(1)
    for _ in range(10000):
        lin0 = rng.random(3) ** rng.choice([1, 3]); ok0 = oklab(lin0); nat = rng.choice(["light", "veg", "free"])
        cand = ok0 + rng.normal(0, 0.4, 3); out = C.repair_one(cand, ok0, nat)
        assert np.isfinite(out).all() and (out >= -1e-6).all() and (out <= 1 + 1e-6).all()
        v = C.violations(lin0[None], out[None], np.array([nat]), np.array([False]), np.array([0])); assert v["cap"] == 0 and v["nat"] == 0, (nat, v)
def test_tier1_violation_detected():
    a = np.array([[0.2, 0.3, 0.4]]); b = a + 0.1
    assert C.violations(a, b, np.array(["free"]), np.array([True]), np.array([0]))["tier1"] == 1
