"""Explore sends every lamp: off-view ones have screen_area 0 and a zero-size box left of the viewport."""
import numpy as np
from fastapi.testclient import TestClient

from core.server import create_app
from core.solver.problem import Scene
from protocol.models import Snapshot


def _obj(i, cls, rgb, x, area, emissive=(0, 0, 0)):
    side = area ** 0.5
    return {"id": f"{cls}{i}", "class": cls, "state": "default", "albedo_rgb": rgb, "emissive_rgb": list(emissive),
            "screen_area": area, "bbox": {"x": x, "y": 0.0 if not area else 0.4, "w": side, "h": side}, "depth": 5.0,
            "task_tags": ["signal"] if cls == "light" else []}


def _snapshot():
    objs = [_obj(0, "car", [0.5, 0.05, 0.05], 0.3, 0.01), _obj(1, "car", [0.15, 0.2, 0.03], 0.42, 0.01)]
    objs += [_obj(k, "light", [0.4, 0.05, 0.05] if k % 2 else [0.05, 0.4, 0.05], -2 - 0.4 * k, 0.0,
                  (0.8, 0, 0) if k % 2 else (0, 0.8, 0)) for k in range(6)]
    return {"schema_version": "1.0", "frame": 0, "t": 0.0, "objects": objs, "events": [], "observer_id": "tr-0-000",
            "budget_ms": 200, "lighting": {"kind": "sh2", "coeffs": [[3.5449] * 3] + [[0, 0, 0]] * 8, "exposure": 1.0}}


def test_offscreen_lamps_are_adjacent_to_nothing():
    sc = Scene.from_snapshot(Snapshot.model_validate(_snapshot()))
    assert not sc.adjacency[2:].any()
    assert np.isfinite(sc.size_deg).all() and np.isfinite(sc.colors).all()


def test_correct_accepts_offscreen_lamps(tmp_path):
    client = TestClient(create_app(gt_dir=tmp_path, profiles_db=tmp_path / "p.sqlite"))
    r = client.post("/correct", json=_snapshot())
    assert r.status_code == 200, r.text
    out = r.json()["palette_overrides"]
    assert all(np.isfinite(p["albedo"]).all() and np.isfinite(p["emissive"]).all() for p in out)
