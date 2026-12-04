"""CIEDE2000 (core.perception.color) vs the Sharma/Wu/Dalal 2005 pairs (independent data, colour-science test suite)."""
import json, pathlib, numpy as np
from core.perception import color as C

def test_sharma_pairs():
    d = json.load(open(pathlib.Path(__file__).resolve().parents[1] / "artifacts/final-validation/phase3/sharma.json"))
    got = C.ciede2000(np.array(d["lab1"]), np.array(d["lab2"]))
    assert len(d["dE"]) == 33 and np.abs(got - np.array(d["dE"])).max() < 1e-4
