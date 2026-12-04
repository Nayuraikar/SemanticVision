import sys, pathlib, importlib, numpy as np, pytest
R = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(R / "eval_v2")); sys.path.insert(0, str(R / "eval"))
import cells, metrics2 as M, constraints as C
from observers2 import Obs
pytest.importorskip("cma")
DATA = (R / "eval_v2" / "data" / "g01").exists()
@pytest.fixture(scope="module")
def view(): return M.View(cells.source_cell("g01", 0))
@pytest.mark.skipif(not DATA, reason="g01 capture missing")
@pytest.mark.parametrize("name", ["b1", "b2", "b3", "b4", "b6", "b7", "x1", "x2", "x3", "x4", "x5", "x6"])
def test_method_constraints_and_identity(view, name):
    if name[0] == "x": mod = importlib.import_module(f"baselines.{name}"); prm = {}
    else: mod = importlib.import_module(f"methods.{name}"); prm = mod.sample(np.random.default_rng(3))
    obs = Obs("M1", "deutan", 0.7); D = mod.run(view, obs, prm)
    assert D.shape == view.medA.shape and np.isfinite(D[view.vis]).all() and (D[view.vis] >= -1e-6).all() and (D[view.vis] <= 1 + 1e-6).all()
    if name[0] == "b":
        v = C.violations(view.medA, D, view.nat, view.tier1, view.vis); assert v["tier1"] == 0 and v["cap"] == 0 and v["nat"] == 0
        Z = mod.run(view, Obs("M1", "deutan", 0.0), prm); assert np.abs(Z[view.vis] - view.medA[view.vis]).max() < 1e-9      # severity 0 = identity
