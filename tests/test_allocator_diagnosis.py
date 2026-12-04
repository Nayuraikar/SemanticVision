import json
from pathlib import Path

import numpy as np

from core.allocator.onnx_tier import OnnxTier
from protocol.models import Snapshot
from scripts import allocator_diagnosis as A

DUMP = Path(__file__).resolve().parents[1] / "extras" / "dumps" / "market_protan.json"


def test_skip_reasons():
    ben, cost = np.zeros((5, 5)), np.zeros((5, 5))
    ben[2:, 3] = 1.0
    cost[2, 3], cost[3, 3], cost[4, 3] = 900.0, 10.0, 10.0
    got = A.skip_reasons([0, 0, 0, 0, 3], np.array([False, True, True, True, True]), ben, cost, 500.0)
    assert got == {"inactive": 1, "zero_predicted_gain": 1, "est_cost_over_budget_alone": 1, "lost_knapsack": 1}


def test_diagnose_counts_and_restores_wrappers():
    snap = Snapshot.model_validate(json.loads(DUMP.read_text())["snapshot"])
    snap = snap.model_copy(update={"objects": snap.objects[:60], "session_id": None, "events": []})
    before = OnnxTier.check
    r = A.diagnose(snap)
    assert OnnxTier.check is before
    assert sum(json.loads(r["skip_reasons"]).values()) == r["skipped_groups"]
    checks = json.loads(r["learned_checks"])
    assert r["learned_first_check"] == (checks[0]["reason"] if checks else "not_called")
    for c in checks:
        if "failing" in c:
            assert c["failing"] == c["already_failing"] + c["new"]
