import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import maskval as mv, maskval_v5b as v
def fake(checks):
    return lambda *a, **k: dict(checks={n: dict(passed=ok) for n, ok in checks.items()}, reasons=[f"{n}:x" for n, ok in checks.items() if not ok], **{"pass": all(checks.values())})
def test_b_dropped_others_kept(monkeypatch):
    monkeypatch.setattr(mv, "validate_capture", fake(dict(a=True, b=False, c=True, d=True, e=True))); r = v.validate_capture("x", "y"); assert r["pass"] and "b" not in r["checks"] and not r["reasons"]
    for bad in "acde":
        monkeypatch.setattr(mv, "validate_capture", fake({**dict(a=True, b=False, c=True, d=True, e=True), bad: False})); r = v.validate_capture("x", "y"); assert not r["pass"] and r["reasons"] == [f"{bad}:x"]
def test_params_unchanged(): assert v.P is mv.P and mv.P["chroma_tol"] == 0.25 and mv.P["agree_min"] == 0.85 and mv.P["d_tol_frac"] == 0.0
