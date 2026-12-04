import numpy as np

from protocol.models import Snapshot
from scripts import darkness_diagnosis as D
from tests.test_perf_identity import load


def test_ratio_summary_ignores_black_originals():
    r = D.ratios(np.array([0.1, 0.9, 5.0]), np.array([1.0, 1.0, 0.0]))
    assert D.summary(r) == {"n": 2, "mean": 0.5, "min": 0.1, "darker_30pct": 1}


def test_diagnose_reports_every_object_and_restores_to_overrides():
    snap = Snapshot.model_validate(load("market"))
    snap = snap.model_copy(update={"objects": snap.objects[:60], "session_id": None, "events": []})
    before = D.Scene.to_overrides
    rows, s = D.diagnose(snap)
    assert D.Scene.to_overrides is before
    assert len(rows) == s["objects"] == 60
    assert s["to_overrides_roundtrip_max_abs_rgb_error"] < 1e-3
